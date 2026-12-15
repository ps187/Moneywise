import type {
  AgentProfile,
  SafetyActionType,
  Subtask,
  TaskComplexity,
  WorkflowTemplate,
} from '../types/nexus';
import { createSafeId } from './AgentService';
import { IntegrationService } from './IntegrationService';

export interface CapabilityRule {
  capability: string;
  keywords: string[];
  defaultSubtaskTitle: string;
  defaultSubtaskDescription: string;
}

const CAPABILITY_RULES: CapabilityRule[] = [
  {
    capability: 'web_research',
    keywords: ['research', 'market', 'competitor', 'pricing', 'industry', 'benchmark', 'trends', 'sources', 'verify'],
    defaultSubtaskTitle: 'Market & Competitive Evidence Gathering',
    defaultSubtaskDescription:
      'Collect verifiable market data, competitor benchmarks, and primary sources relevant to the objective.',
  },
  {
    capability: 'strategic_planning',
    keywords: ['strategy', 'roadmap', 'plan', 'go-to-market', 'gtm', 'launch', 'positioning', 'prioritise', 'prioritize', 'risk'],
    defaultSubtaskTitle: 'Strategic Roadmap & Risk Framing',
    defaultSubtaskDescription:
      'Structure phased milestones, trade-offs, risk mitigations, and decision criteria for leadership review.',
  },
  {
    capability: 'architecture',
    keywords: ['architecture', 'code', 'frontend', 'backend', 'api', 'database', 'debug', 'refactor', 'migration', 'software', 'build', 'implement', 'deploy'],
    defaultSubtaskTitle: 'Technical Architecture & Implementation Spec',
    defaultSubtaskDescription:
      'Design system boundaries, data flow, interface contracts, and concrete implementation steps.',
  },
  {
    capability: 'analysis',
    keywords: ['analyze', 'analyse', 'analysis', 'metrics', 'kpi', 'financial', 'compare', 'matrix', 'requirements', 'audit', 'evaluate', 'synthesize'],
    defaultSubtaskTitle: 'Structured Analytical Synthesis',
    defaultSubtaskDescription:
      'Synthesize requirements, evaluate options against measurable criteria, and document key assumptions.',
  },
  {
    capability: 'quality_audit',
    keywords: ['review', 'supervise', 'quality', 'verify', 'test', 'qa', 'compliance', 'check'],
    defaultSubtaskTitle: 'Supervisor Readiness & Quality Check',
    defaultSubtaskDescription:
      'Verify completeness, logical consistency, adherence to constraints, and readiness for consolidation.',
  },
];

const SAFETY_PATTERNS: Array<{ type: SafetyActionType; keywords: string[]; reason: string }> = [
  {
    type: 'external_communication',
    keywords: ['send email', 'email clients', 'outreach', 'message customers', 'notify stakeholders', 'slack broadcast'],
    reason: 'Involves sending external communications to recipients outside NEXUS AI.',
  },
  {
    type: 'publish_content',
    keywords: ['publish', 'post publicly', 'press release', 'deploy to production', 'release announcement'],
    reason: 'Involves publishing content or releasing changes externally.',
  },
  {
    type: 'modify_files',
    keywords: ['modify production files', 'overwrite repo', 'migrate database schema', 'edit config files'],
    reason: 'Involves modifying important project files or system configurations.',
  },
  {
    type: 'delete_data',
    keywords: ['delete', 'purge', 'wipe', 'drop table', 'remove records'],
    reason: 'Involves deleting project data or irreversible records.',
  },
];

export interface AgentScoreResult {
  agent: AgentProfile;
  score: number;
  reasons: string[];
}

export interface RoutingPlanResult {
  title: string;
  complexity: TaskComplexity;
  requiredCapabilities: string[];
  routingSummary: string;
  subtasks: Subtask[];
  engine: 'native_gemini' | 'deterministic_router';
}

export const RoutingService = {
  classifyCapabilities(prompt: string): string[] {
    const lower = prompt.toLowerCase();
    const matched = new Set<string>();
    for (const rule of CAPABILITY_RULES) {
      if (rule.keywords.some((kw) => lower.includes(kw))) {
        matched.add(rule.capability);
      }
    }
    if (matched.size === 0) {
      matched.add('analysis');
      matched.add('strategic_planning');
    }
    return Array.from(matched);
  },

  estimateComplexity(prompt: string, capabilities: string[]): TaskComplexity {
    const wordCount = prompt.trim().split(/\s+/).filter(Boolean).length;
    if (capabilities.length >= 3 || wordCount >= 30) return 'high';
    if (capabilities.length >= 2 || wordCount >= 14) return 'medium';
    return 'low';
  },

  detectSafetyGate(text: string): {
    requiresApproval: boolean;
    approvalType?: SafetyActionType;
    approvalReason?: string;
  } {
    const lower = text.toLowerCase();
    for (const pattern of SAFETY_PATTERNS) {
      if (pattern.keywords.some((kw) => lower.includes(kw))) {
        return {
          requiresApproval: true,
          approvalType: pattern.type,
          approvalReason: pattern.reason,
        };
      }
    }
    return { requiresApproval: false };
  },

  scoreAgentForCapability(
    agent: AgentProfile,
    requiredCapability: string,
    complexity: TaskComplexity,
    preferNative = false
  ): AgentScoreResult {
    if (!agent.enabled) {
      return { agent, score: -1, reasons: ['Agent is disabled'] };
    }

    let score = 10;
    const reasons: string[] = [];
    const capLower = requiredCapability.toLowerCase();

    const exactCapMatch = agent.capabilities.some((c) => c.toLowerCase() === capLower);
    const partialCapMatch =
      !exactCapMatch &&
      agent.capabilities.some(
        (c) => c.toLowerCase().includes(capLower) || capLower.includes(c.toLowerCase())
      );

    if (exactCapMatch) {
      score += 50;
      reasons.push(`Direct capability match ("${requiredCapability}")`);
    } else if (partialCapMatch) {
      score += 32;
      reasons.push(`Related capability match for "${requiredCapability}"`);
    }

    const specTokens = `${agent.specialisation} ${agent.responsibilities.join(' ')}`.toLowerCase();
    const keywordMatches = capLower
      .split(/[_\s-]+/)
      .filter((t) => t.length > 2 && specTokens.includes(t));
    if (keywordMatches.length > 0) {
      score += 20;
      reasons.push(`Specialisation aligns with ${agent.specialisation}`);
    }

    if (agent.connectionStatus === 'native_ready') {
      score += preferNative ? 22 : 12;
      reasons.push('Native AI runtime ready for immediate execution');
    } else if (agent.connectionStatus === 'browser_handoff_only') {
      score += preferNative ? 2 : 8;
      reasons.push(`Available via ${agent.provider} Browser Handoff`);
    } else {
      score -= 10;
      reasons.push('Integration currently not connected');
    }

    if (complexity === 'high' && agent.responsibilities.length >= 4) {
      score += 6;
      reasons.push('Broad responsibility coverage suited for high-complexity work');
    }

    return { agent, score, reasons };
  },

  selectBestAgent(
    agents: AgentProfile[],
    requiredCapability: string,
    complexity: TaskComplexity,
    preferredSpecialisation?: string
  ): { agent: AgentProfile; reason: string } {
    const enabled = agents.filter((a) => a.enabled);
    if (enabled.length === 0) {
      throw new Error('No enabled agents are available in the AI Workforce.');
    }

    const scored = enabled.map((agent) => {
      const base = this.scoreAgentForCapability(agent, requiredCapability, complexity);
      if (
        preferredSpecialisation &&
        (agent.name.toLowerCase().includes(preferredSpecialisation.toLowerCase()) ||
          agent.specialisation.toLowerCase().includes(preferredSpecialisation.toLowerCase()))
      ) {
        base.score += 35;
        base.reasons.unshift(`Matched workflow stage role ("${preferredSpecialisation}")`);
      }
      return base;
    });

    scored.sort((a, b) => b.score - a.score);
    const winner = scored[0];
    return {
      agent: winner.agent,
      reason: winner.reasons.join(' · '),
    };
  },

  buildDeterministicPlan(params: {
    prompt: string;
    agents: AgentProfile[];
    projectContext: string;
    workflow?: WorkflowTemplate | null;
  }): RoutingPlanResult {
    const { prompt, agents, projectContext, workflow } = params;
    const capabilities = this.classifyCapabilities(prompt);
    const complexity = this.estimateComplexity(prompt, capabilities);
    const safety = this.detectSafetyGate(prompt);
    const cleanTitle =
      prompt.trim().length > 72 ? `${prompt.trim().slice(0, 69)}...` : prompt.trim();

    const subtasks: Subtask[] = [];

    if (workflow && workflow.stages.length > 0) {
      let prevStageIds: string[] = [];
      let currentParallelIds: string[] = [];
      let currentGroup = 0;

      workflow.stages.forEach((stage, idx) => {
        const cap = capabilities[idx % capabilities.length] || 'analysis';
        const { agent, reason } = this.selectBestAgent(
          agents,
          cap,
          complexity,
          stage.preferredSpecialisation
        );
        const subtaskId = createSafeId(`st${idx + 1}`);
        const isParallel = stage.executionMode === 'parallel' && idx > 0;
        const dependsOnIds = isParallel ? [...prevStageIds] : [...(currentParallelIds.length ? currentParallelIds : prevStageIds)];

        if (!isParallel) {
          if (currentParallelIds.length > 0) {
            prevStageIds = [...currentParallelIds];
            currentParallelIds = [];
          }
          currentGroup = idx;
          currentParallelIds = [subtaskId];
        } else {
          currentParallelIds.push(subtaskId);
        }

        const needsGate = Boolean(stage.requiresApproval) || (idx === workflow.stages.length - 1 && safety.requiresApproval);
        const st: Subtask = {
          id: subtaskId,
          title: stage.name,
          description: `${stage.description} — Applied to: ${prompt.trim().slice(0, 260)}`,
          requiredCapability: cap,
          assignedAgentId: agent.id,
          assignedAgentName: agent.name,
          assignedProvider: agent.provider,
          routingReason: reason,
          executionMethod: agent.preferredExecutionMethod,
          status: dependsOnIds.length === 0 ? (needsGate ? 'awaiting_approval' : 'ready') : 'pending',
          dependsOnIds,
          parallelGroup: currentGroup,
          requiresApproval: needsGate,
          approvalType: needsGate ? safety.approvalType || 'external_action' : undefined,
          approvalReason: needsGate
            ? safety.approvalReason || `Workflow stage "${stage.name}" requires explicit user approval.`
            : undefined,
          handoffUrl: IntegrationService.getProviderUrl(agent.provider),
        };
        if (st.executionMethod === 'browser_handoff') {
          st.handoffPrompt = IntegrationService.buildBrowserHandoffPrompt({
            taskPrompt: prompt,
            subtask: st,
            agent,
            projectContext,
            dependencyOutputs: [],
          });
        }
        subtasks.push(st);
      });
    } else {
      // Decompose by classified capabilities with parallel discovery + sequential synthesis
      const selectedRules = CAPABILITY_RULES.filter((r) => capabilities.includes(r.capability));
      const rulesToRun = selectedRules.length > 0 ? selectedRules : [CAPABILITY_RULES[3]];
      const discoveryIds: string[] = [];

      rulesToRun.forEach((rule, idx) => {
        const { agent, reason } = this.selectBestAgent(agents, rule.capability, complexity);
        const subtaskId = createSafeId(`st${idx + 1}`);
        const isParallelDiscovery = idx < 2 && rulesToRun.length >= 2 && rule.capability !== 'quality_audit';
        const dependsOnIds = isParallelDiscovery ? [] : [...discoveryIds];
        if (isParallelDiscovery) {
          discoveryIds.push(subtaskId);
        }

        const isLast = idx === rulesToRun.length - 1;
        const needsGate = isLast && safety.requiresApproval;

        const st: Subtask = {
          id: subtaskId,
          title: rule.defaultSubtaskTitle,
          description: `${rule.defaultSubtaskDescription} Task focus: ${prompt.trim().slice(0, 240)}`,
          requiredCapability: rule.capability,
          assignedAgentId: agent.id,
          assignedAgentName: agent.name,
          assignedProvider: agent.provider,
          routingReason: reason,
          executionMethod: agent.preferredExecutionMethod,
          status: dependsOnIds.length === 0 ? (needsGate ? 'awaiting_approval' : 'ready') : 'pending',
          dependsOnIds,
          parallelGroup: isParallelDiscovery ? 0 : idx,
          requiresApproval: needsGate,
          approvalType: needsGate ? safety.approvalType : undefined,
          approvalReason: needsGate ? safety.approvalReason : undefined,
          handoffUrl: IntegrationService.getProviderUrl(agent.provider),
        };
        if (st.executionMethod === 'browser_handoff') {
          st.handoffPrompt = IntegrationService.buildBrowserHandoffPrompt({
            taskPrompt: prompt,
            subtask: st,
            agent,
            projectContext,
            dependencyOutputs: [],
          });
        }
        subtasks.push(st);
      });
    }

    const uniqueAgents = Array.from(new Set(subtasks.map((s) => `${s.assignedAgentName} (${s.assignedProvider})`)));
    return {
      title: cleanTitle,
      complexity,
      requiredCapabilities: capabilities,
      routingSummary: `Classified as ${complexity} complexity across ${capabilities.length} capabilities. Routed ${subtasks.length} subtasks to ${uniqueAgents.join(', ')}.`,
      subtasks,
      engine: 'deterministic_router',
    };
  },

  async analyzeAndRouteTask(params: {
    prompt: string;
    agents: AgentProfile[];
    projectContext: string;
    workflow?: WorkflowTemplate | null;
  }): Promise<RoutingPlanResult> {
    const { prompt, agents, projectContext, workflow } = params;
    const response = await fetch('/api/orchestrate/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        prompt,
        agents,
        projectContext,
        workflowName: workflow?.name || '',
        workflowStages: workflow?.stages || [],
      }),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({ error: 'Analysis request failed.' }));
      throw new Error(errBody.error || `Server returned ${response.status}`);
    }

    const data = await response.json();
    const enabledAgents = agents.filter((a) => a.enabled);
    const agentById = new Map(enabledAgents.map((a) => [a.id, a]));
    const rawSubtasks = Array.isArray(data.subtasks) ? data.subtasks.slice(0, 12) : [];

    if (rawSubtasks.length === 0) {
      return this.buildDeterministicPlan(params);
    }

    const generatedIds = rawSubtasks.map((_: unknown, idx: number) => createSafeId(`st${idx + 1}`));
    const complexity: TaskComplexity =
      data.complexity === 'low' || data.complexity === 'medium' || data.complexity === 'high'
        ? data.complexity
        : this.estimateComplexity(prompt, data.requiredCapabilities || []);

    const subtasks: Subtask[] = rawSubtasks.map(
      (
        raw: {
          title?: string;
          description?: string;
          requiredCapability?: string;
          assignedAgentId?: string;
          routingReason?: string;
          dependsOnIndices?: number[];
          parallelGroup?: number;
          requiresApproval?: boolean;
          approvalType?: string;
          approvalReason?: string;
        },
        idx: number
      ) => {
        const matchedAgent =
          (raw.assignedAgentId && agentById.get(raw.assignedAgentId)) ||
          this.selectBestAgent(enabledAgents, raw.requiredCapability || 'analysis', complexity).agent;

        const validDeps = Array.isArray(raw.dependsOnIndices)
          ? raw.dependsOnIndices
              .filter((depIdx) => Number.isInteger(depIdx) && depIdx >= 0 && depIdx < idx)
              .map((depIdx) => generatedIds[depIdx])
          : [];

        const safetyFallback = this.detectSafetyGate(`${raw.title || ''} ${raw.description || ''}`);
        const requiresApproval = Boolean(raw.requiresApproval) || safetyFallback.requiresApproval;
        const validApprovalTypes: SafetyActionType[] = [
          'external_communication',
          'publish_content',
          'modify_files',
          'delete_data',
          'external_action',
        ];
        const approvalType = validApprovalTypes.includes(raw.approvalType as SafetyActionType)
          ? (raw.approvalType as SafetyActionType)
          : safetyFallback.approvalType || (requiresApproval ? 'external_action' : undefined);

        const st: Subtask = {
          id: generatedIds[idx],
          title: (raw.title || `Subtask ${idx + 1}`).slice(0, 160),
          description: (raw.description || prompt).slice(0, 1400),
          requiredCapability: (raw.requiredCapability || 'analysis').slice(0, 80),
          assignedAgentId: matchedAgent.id,
          assignedAgentName: matchedAgent.name,
          assignedProvider: matchedAgent.provider,
          routingReason:
            raw.routingReason ||
            `Matched ${matchedAgent.name} (${matchedAgent.specialisation}) via ${matchedAgent.preferredExecutionMethod}.`,
          executionMethod: matchedAgent.preferredExecutionMethod,
          status: validDeps.length === 0 ? (requiresApproval ? 'awaiting_approval' : 'ready') : 'pending',
          dependsOnIds: validDeps,
          parallelGroup: typeof raw.parallelGroup === 'number' ? raw.parallelGroup : idx,
          requiresApproval,
          approvalType,
          approvalReason:
            raw.approvalReason ||
            safetyFallback.approvalReason ||
            (requiresApproval ? 'Flagged by execution safety policy for explicit user review.' : undefined),
          handoffUrl: IntegrationService.getProviderUrl(matchedAgent.provider),
        };

        if (st.executionMethod === 'browser_handoff') {
          st.handoffPrompt = IntegrationService.buildBrowserHandoffPrompt({
            taskPrompt: prompt,
            subtask: st,
            agent: matchedAgent,
            projectContext,
            dependencyOutputs: [],
          });
        }
        return st;
      }
    );

    return {
      title: String(data.title || prompt.slice(0, 72)).slice(0, 180),
      complexity,
      requiredCapabilities: Array.isArray(data.requiredCapabilities)
        ? data.requiredCapabilities.map(String).slice(0, 12)
        : this.classifyCapabilities(prompt),
      routingSummary: String(data.routingSummary || 'Task analyzed and decomposed across registered agents.').slice(
        0,
        1800
      ),
      subtasks,
      engine: 'native_gemini',
    };
  },
};
