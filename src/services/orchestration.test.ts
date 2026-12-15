import test from 'node:test';
import assert from 'node:assert/strict';
import { AgentService, createDefaultAgents, deriveHonestConnectionStatus } from './AgentService';
import { IntegrationService } from './IntegrationService';
import { RoutingService } from './RoutingService';
import { TaskService } from './TaskService';
import { WorkflowService, createDefaultWorkflows } from './WorkflowService';
import { MemoryService } from './MemoryService';
import { SupervisorService } from './SupervisorService';
import { createSeedWorkspaceState } from './seedData';

const nowIso = '2026-11-21T10:00:00.000Z';

test('AgentService enforces honest provider connection status and prevents fake native APIs for external providers', () => {
  const defaults = createDefaultAgents('user_1', nowIso);
  assert.equal(defaults.length, 5);

  const perplexity = defaults.find((a) => a.provider === 'Perplexity');
  const claude = defaults.find((a) => a.provider === 'Claude');
  const chatgpt = defaults.find((a) => a.provider === 'ChatGPT');
  const gemini = defaults.find((a) => a.provider === 'Gemini');

  assert.equal(perplexity?.connectionStatus, 'browser_handoff_only');
  assert.equal(claude?.connectionStatus, 'browser_handoff_only');
  assert.equal(chatgpt?.connectionStatus, 'browser_handoff_only');
  assert.equal(gemini?.connectionStatus, 'native_ready');

  // Even if caller attempts to set native_ai on Claude, AgentService honestly constrains it to browser_handoff
  const created = AgentService.createAgent('user_1', {
    name: 'Backend Engineer',
    provider: 'Claude',
    specialisation: 'Backend APIs',
    description: 'Handles API design',
    responsibilities: ['Backend development'],
    capabilities: ['backend_engineering'],
    restrictions: ['No production writes'],
    preferredExecutionMethod: 'native_ai',
    systemInstructions: 'Design safe REST endpoints.',
    enabled: true,
  });
  assert.equal(created.preferredExecutionMethod, 'browser_handoff');
  assert.equal(created.connectionStatus, 'browser_handoff_only');
  assert.equal(deriveHonestConnectionStatus('Gemini', 'native_ai', false), 'unavailable');
});

test('IntegrationService strictly separates Native AI, Browser Handoff, API Integrations, and Unavailable tiers', () => {
  const registry = IntegrationService.getProviderRegistry({
    status: 'ok',
    nativeAiAvailable: true,
    model: 'gemini-4-hydrogen',
    runtime: 'Google AI Studio Native Runtime',
  });

  const tiers = new Set(registry.map((r) => r.tier));
  assert.deepEqual(tiers, new Set(['native_ai', 'browser_handoff', 'api_integration', 'unavailable']));

  const apiRecords = registry.filter((r) => r.tier === 'api_integration');
  assert.ok(apiRecords.every((r) => r.connectionStatus === 'not_connected'));

  const unavailable = registry.filter((r) => r.tier === 'unavailable');
  assert.ok(unavailable.length >= 1);
  assert.equal(unavailable[0].connectionStatus, 'unavailable');
});

test('RoutingService classifies capabilities, scores enabled agents, and detects safety gates', () => {
  const agents = createDefaultAgents('user_1', nowIso);
  const prompt =
    'Research competitor SaaS pricing, design backend architecture migration, and publish release announcement to customers.';

  const caps = RoutingService.classifyCapabilities(prompt);
  assert.ok(caps.includes('web_research'));
  assert.ok(caps.includes('architecture'));

  const complexity = RoutingService.estimateComplexity(prompt, caps);
  assert.ok(complexity === 'medium' || complexity === 'high');

  const safety = RoutingService.detectSafetyGate(prompt);
  assert.equal(safety.requiresApproval, true);
  assert.equal(safety.approvalType, 'publish_content');

  // Disabled agents never get selected
  const agentsWithDisabled = agents.map((a) =>
    a.id === 'agent_research_perplexity' ? { ...a, enabled: false } : a
  );
  const best = RoutingService.selectBestAgent(agentsWithDisabled, 'web_research', 'high');
  assert.notEqual(best.agent.id, 'agent_research_perplexity');
  assert.ok(best.reason.length > 5);
});

test('RoutingService deterministic decomposition builds valid DAG layers and handoff prompts', () => {
  const agents = createDefaultAgents('user_1', nowIso);
  const workflows = createDefaultWorkflows('user_1', nowIso);
  const plan = RoutingService.buildDeterministicPlan({
    prompt: 'Research AI ops market and architect our multi-agent workflow engine',
    agents,
    projectContext: 'Project: Atlas\nObjective: Ship v1 cleanly.',
    workflow: workflows[0],
  });

  assert.equal(plan.subtasks.length, 5);
  const layers = TaskService.getExecutionLayers(plan.subtasks);
  assert.ok(layers.length >= 3);

  const handoffSubtask = plan.subtasks.find((s) => s.executionMethod === 'browser_handoff');
  assert.ok(handoffSubtask);
  assert.ok(handoffSubtask.handoffPrompt?.includes('NEXUS AI Browser Handoff Brief'));
});

test('TaskService recomputes DAG readiness, handles browser handoff submission, and manual reassignment', () => {
  const seed = createSeedWorkspaceState('user_1');
  const activeTask = seed.tasks[0];
  const claudeAgent = seed.agents.find((a) => a.provider === 'Claude')!;
  const geminiAgent = seed.agents.find((a) => a.id === 'agent_analysis_gemini')!;

  // Initially st_gtm_roadmap depends on st_pricing_research (waiting_handoff) and st_margin_model (completed)
  assert.equal(activeTask.subtasks[2].status, 'pending');

  // Submitting browser handoff result for st_pricing_research should move st_gtm_roadmap to awaiting_approval (because requiresApproval: true)
  const afterHandoff = TaskService.submitBrowserHandoffResult(
    activeTask,
    'st_pricing_research',
    'Verified competitor pricing benchmarks: Linear ($16/seat), Vercel Pro ($20/seat), Datadog (usage-tiered).'
  );
  assert.equal(afterHandoff.subtasks[0].status, 'completed');
  assert.equal(afterHandoff.subtasks[2].status, 'awaiting_approval');
  assert.equal(afterHandoff.status, 'awaiting_approval');

  // Approving st_gtm_roadmap makes it ready
  const approvedSet = new Set(['st_gtm_roadmap']);
  const afterApproval = TaskService.recomputeSubtaskReadiness(afterHandoff.subtasks, approvedSet);
  assert.equal(afterApproval[2].status, 'ready');

  // Manual reassignment switches execution method and updates routing reason
  const reassigned = TaskService.reassignSubtask(afterHandoff, 'st_gtm_roadmap', geminiAgent, 'Context');
  assert.equal(reassigned.subtasks[2].assignedAgentId, geminiAgent.id);
  assert.equal(reassigned.subtasks[2].executionMethod, 'native_ai');

  const backToClaude = TaskService.reassignSubtask(reassigned, 'st_gtm_roadmap', claudeAgent, 'Context');
  assert.equal(backToClaude.subtasks[2].executionMethod, 'browser_handoff');
  assert.ok(backToClaude.subtasks[2].handoffPrompt?.includes('Competitor Enterprise Pricing Benchmark'));
});

test('SupervisorService evaluates all 6 criteria and applies revision requests cleanly', () => {
  const seed = createSeedWorkspaceState('user_1');
  const completedTask = seed.tasks[1];
  const audit = SupervisorService.runStructuralAudit(completedTask);

  assert.equal(audit.criteria.length, 6);
  const names = audit.criteria.map((c) => c.name);
  assert.deepEqual(names, [
    'Completeness',
    'Accuracy',
    'Instruction Adherence',
    'Logical Consistency',
    'Missing Information',
    'Source Quality',
  ]);
  assert.equal(audit.verdict, 'approved');

  const revised = SupervisorService.applyRevisionRequest(
    completedTask,
    completedTask.subtasks[0].id,
    'Include named on-call escalation owner for the 72-hour soak window.'
  );
  assert.equal(revised.status, 'needs_revision');
  assert.equal(revised.subtasks[0].status, 'revision_requested');
  assert.match(revised.subtasks[0].revisionNote || '', /on-call escalation owner/);
});

test('WorkflowService and MemoryService validate inputs and build isolated project context', () => {
  assert.ok(WorkflowService.validateDraft({ name: '', description: 'x', stages: [] }) !== null);
  const wf = WorkflowService.createWorkflow('user_1', {
    name: 'Audit Pipeline',
    description: 'Two-step verification workflow.',
    stages: [
      { name: 'Analyze', description: 'Run analysis', preferredSpecialisation: 'Analysis Specialist', executionMode: 'sequential' },
      { name: 'Supervise', description: 'Run QA', preferredSpecialisation: 'Quality Supervisor', executionMode: 'sequential' },
    ],
  });
  assert.equal(wf.stages.length, 2);

  const seed = createSeedWorkspaceState('user_1');
  const projA = seed.projects[0];
  const projB = seed.projects[1];
  const memA = MemoryService.getProjectMemory(seed.memoryItems, projA.id);
  const memB = MemoryService.getProjectMemory(seed.memoryItems, projB.id);
  assert.ok(memA.every((m) => m.projectId === projA.id));
  assert.ok(memB.every((m) => m.projectId === projB.id));
  const ctxA = MemoryService.buildProjectContextPrompt(projA, seed.memoryItems);
  assert.ok(ctxA.includes('78%'));
  assert.equal(ctxA.includes('Dual-Write'), false);
});
