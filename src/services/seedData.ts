import type { WorkspaceState } from '../types/nexus';
import { createDefaultAgents } from './AgentService';
import { createDefaultWorkflows } from './WorkflowService';

export function createSeedWorkspaceState(ownerId = 'local_operator'): WorkspaceState {
  const now = new Date();
  const hoursAgo = (h: number) => new Date(now.getTime() - h * 3600_000).toISOString();
  const nowIso = now.toISOString();

  const agents = createDefaultAgents(ownerId, hoursAgo(72));
  const workflows = createDefaultWorkflows(ownerId, hoursAgo(72));

  const projects = [
    {
      id: 'proj_atlas_launch',
      ownerId,
      name: 'Atlas B2B Platform Launch',
      objective:
        'Coordinate competitive pricing intelligence, multi-tenant architecture review, and Q2 launch roadmap with human-approved external releases.',
      status: 'active' as const,
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(2),
    },
    {
      id: 'proj_core_migration',
      ownerId,
      name: 'Billing Engine Zero-Downtime Migration',
      objective:
        'Decompose and audit database schema migration, API compatibility contract, and staged rollout checklist without disrupting active subscribers.',
      status: 'active' as const,
      createdAt: hoursAgo(144),
      updatedAt: hoursAgo(6),
    },
  ];

  const tasks = [
    {
      id: 'task_pricing_arch_brief',
      ownerId,
      projectId: 'proj_atlas_launch',
      title: 'Q2 Enterprise Pricing Benchmark & Tier Architecture',
      prompt:
        'Research top 4 developer platform pricing tiers, evaluate margin impact for seat-plus-usage pricing, and draft our Q2 enterprise launch strategy with a Quality Supervisor audit.',
      status: 'waiting_handoff' as const,
      complexity: 'high' as const,
      requiredCapabilities: ['web_research', 'analysis', 'strategic_planning', 'quality_audit'],
      routingSummary:
        'Decomposed into 3 coordinated subtasks: parallel discovery across Research Specialist (Perplexity Browser Handoff) and Analysis Specialist (Native Gemini), feeding into Strategic Planner (ChatGPT Browser Handoff).',
      workflowId: 'wf_executive_brief',
      subtasks: [
        {
          id: 'st_pricing_research',
          title: 'Competitor Enterprise Pricing Benchmark',
          description:
            'Gather verified 2026 pricing tiers, seat minimums, and usage overage structures for four competing B2B developer platforms.',
          requiredCapability: 'web_research',
          assignedAgentId: 'agent_research_perplexity',
          assignedAgentName: 'Research Specialist',
          assignedProvider: 'Perplexity' as const,
          routingReason:
            'Direct capability match ("web_research") · Specialisation aligns with Market & Competitive Intelligence · Available via Perplexity Browser Handoff',
          executionMethod: 'browser_handoff' as const,
          status: 'waiting_handoff' as const,
          dependsOnIds: [],
          parallelGroup: 0,
          requiresApproval: false,
          handoffUrl: 'https://www.perplexity.ai/',
          handoffPrompt: `# NEXUS AI Browser Handoff Brief\nTarget Specialist: Research Specialist (Perplexity)\nSubtask: Competitor Enterprise Pricing Benchmark\n\n## Assigned Subtask Instructions\nGather verified 2026 pricing tiers, seat minimums, and usage overage structures for four competing B2B developer platforms. Cite primary pricing page URLs and publication dates.`,
        },
        {
          id: 'st_margin_model',
          title: 'Seat-Plus-Usage Margin Sensitivity Analysis',
          description:
            'Model gross margin thresholds at 78%+ target across Starter, Growth, and Enterprise cohorts using recorded project cost constraints.',
          requiredCapability: 'analysis',
          assignedAgentId: 'agent_analysis_gemini',
          assignedAgentName: 'Analysis Specialist',
          assignedProvider: 'Gemini' as const,
          routingReason:
            'Direct capability match ("analysis") · Native AI runtime ready for immediate execution',
          executionMethod: 'native_ai' as const,
          status: 'completed' as const,
          dependsOnIds: [],
          parallelGroup: 0,
          requiresApproval: false,
          executedAt: hoursAgo(3),
          output: `### Seat-Plus-Usage Margin Model Summary\n- **Baseline COGS**: $4.20/active seat + $0.008 per 1,000 orchestrated workflow runs.\n- **Recommended Floor**:\n  - Starter ($39/seat): 84.6% projected gross margin at median usage.\n  - Growth ($89/seat + pooled runs): 82.1% projected gross margin with 25% overage buffer.\n  - Enterprise (Custom annual commit, 25-seat min): 86.4% gross margin with dedicated SLA add-on.\n- **Key Sensitivity**: Heavy burst automation accounts (>50k runs/seat) require tiered volume bundles rather than uncapped usage to preserve the 78% floor.`,
        },
        {
          id: 'st_gtm_roadmap',
          title: 'Q2 Enterprise Launch & Migration Communication Plan',
          description:
            'Combine external competitor pricing benchmarks and internal margin bounds into a phased Q2 rollout memo.',
          requiredCapability: 'strategic_planning',
          assignedAgentId: 'agent_strategy_chatgpt',
          assignedAgentName: 'Strategic Planner',
          assignedProvider: 'ChatGPT' as const,
          routingReason:
            'Direct capability match ("strategic_planning") · Available via ChatGPT Browser Handoff',
          executionMethod: 'browser_handoff' as const,
          status: 'pending' as const,
          dependsOnIds: ['st_pricing_research', 'st_margin_model'],
          parallelGroup: 1,
          requiresApproval: true,
          approvalType: 'external_communication' as const,
          approvalReason: 'Final customer pricing announcement requires explicit operator approval before external distribution.',
          handoffUrl: 'https://chatgpt.com/',
        },
      ],
      consolidatedOutput: '',
      supervisorReview: null,
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(2),
    },
    {
      id: 'task_billing_cutover_audit',
      ownerId,
      projectId: 'proj_core_migration',
      title: 'Zero-Downtime Ledger Dual-Write Verification',
      prompt:
        'Analyze dual-write failure modes for the billing ledger cutover and run Quality Supervisor validation on rollback triggers.',
      status: 'completed' as const,
      complexity: 'medium' as const,
      requiredCapabilities: ['analysis', 'quality_audit'],
      routingSummary:
        'Routed natively to Analysis Specialist (Gemini) and audited by Quality Supervisor (Gemini) with zero external handoff latency.',
      workflowId: 'wf_native_fast_track',
      subtasks: [
        {
          id: 'st_dual_write_spec',
          title: 'Dual-Write Failure Modes & Parity Checkpoints',
          description:
            'Enumerate write divergence scenarios, idempotency key invariants, and automated drift reconciliation thresholds.',
          requiredCapability: 'analysis',
          assignedAgentId: 'agent_analysis_gemini',
          assignedAgentName: 'Analysis Specialist',
          assignedProvider: 'Gemini' as const,
          routingReason:
            'Direct capability match ("analysis") · Native AI runtime ready for immediate execution',
          executionMethod: 'native_ai' as const,
          status: 'completed' as const,
          dependsOnIds: [],
          parallelGroup: 0,
          requiresApproval: false,
          executedAt: hoursAgo(9),
          output: `### Dual-Write Parity & Rollback Controls\n1. **Idempotency Keys**: Enforce deterministic UUIDv5 keys derived from \`invoice_id + revision_seq\` across legacy and v2 ledgers.\n2. **Shadow Reconciliation**: Run asynchronous row-hash diffing every 5 minutes; alert immediately if discrepancy exceeds 0.00% on settled invoices.\n3. **Rollback Trigger**: Automatic write-path revert to legacy primary if p99 commit latency exceeds 450ms for 3 consecutive minutes or parity mismatch > 0.\n4. **Cutover Gate**: Require 72 hours of zero-drift shadow traffic before switching read traffic.`,
        },
      ],
      consolidatedOutput: `## Executive Deliverable: Zero-Downtime Ledger Cutover Readiness\n\n**Contributors:** Analysis Specialist (Gemini · Native AI) · Audited by Quality Supervisor (Gemini)\n\n### Approved Controls\n- **Idempotency Guarantee**: Deterministic keys on \`invoice_id + revision_seq\` prevent duplicate ledger entries during retries.\n- **Continuous Drift Detection**: 5-minute hash parity checks with strict zero-tolerance on settled invoice totals.\n- **Automated Rollback Thresholds**: Immediate revert triggered on p99 latency > 450ms (3-minute window) or any settled-total mismatch.\n\n### Recommended Next Step\nSchedule the 72-hour shadow verification window and gate production read-cutover behind an explicit NEXUS AI safety approval.`,
      supervisorReview: {
        verdict: 'approved' as const,
        overallSummary:
          'All cutover invariants, drift checks, and deterministic rollback triggers are explicitly defined and logically consistent.',
        criteria: [
          {
            name: 'Completeness' as const,
            status: 'pass' as const,
            score: 94,
            findings: 'Covers idempotency, shadow reconciliation, latency thresholds, and cutover gating.',
          },
          {
            name: 'Accuracy' as const,
            status: 'pass' as const,
            score: 92,
            findings: 'Technical dual-write mechanics and parity controls are sound.',
          },
          {
            name: 'Instruction Adherence' as const,
            status: 'pass' as const,
            score: 95,
            findings: 'Directly answers failure-mode analysis and rollback trigger criteria.',
          },
          {
            name: 'Logical Consistency' as const,
            status: 'pass' as const,
            score: 93,
            findings: 'Thresholds and 72-hour soak window align cleanly with zero-downtime constraints.',
          },
          {
            name: 'Missing Information' as const,
            status: 'pass' as const,
            score: 88,
            findings: 'Minor note: specify on-call escalation owner prior to cutover execution.',
          },
          {
            name: 'Source Quality' as const,
            status: 'pass' as const,
            score: 89,
            findings: 'Grounded in recorded project memory SLA requirements.',
          },
        ],
        missingItems: ['Assign named on-call owner for the 72-hour shadow cutover window.'],
        revisionInstructions: '',
        reviewedByAgent: 'Quality Supervisor',
        reviewedAt: hoursAgo(8),
      },
      createdAt: hoursAgo(12),
      updatedAt: hoursAgo(8),
    },
  ];

  const memoryItems = [
    {
      id: 'mem_atlas_margin_floor',
      ownerId,
      projectId: 'proj_atlas_launch',
      category: 'requirement' as const,
      title: 'Gross Margin Floor Requirement (78%)',
      content:
        'All proposed Q2 enterprise and growth pricing bundles must sustain a minimum 78% blended gross margin at p75 orchestration volume.',
      sourceAgent: 'Operator',
      createdAt: hoursAgo(60),
      updatedAt: hoursAgo(60),
    },
    {
      id: 'mem_atlas_positioning',
      ownerId,
      projectId: 'proj_atlas_launch',
      category: 'decision' as const,
      title: 'Transparent Multi-Provider Handoff Positioning',
      content:
        'Decision locked: Public launch materials must clearly distinguish native runtime features from manual browser handoff integrations with zero exaggerated automation claims.',
      sourceAgent: 'Strategic Planner',
      createdAt: hoursAgo(32),
      updatedAt: hoursAgo(32),
    },
    {
      id: 'mem_billing_sla',
      ownerId,
      projectId: 'proj_core_migration',
      category: 'objective' as const,
      title: 'Zero-Downtime SLA & Drift Tolerance',
      content:
        'Migration must maintain 99.99% checkout availability and 0.00% discrepancy on settled customer invoices during dual-write validation.',
      sourceAgent: 'Operator',
      createdAt: hoursAgo(120),
      updatedAt: hoursAgo(120),
    },
    {
      id: 'mem_billing_output',
      ownerId,
      projectId: 'proj_core_migration',
      category: 'completed_task' as const,
      title: 'Verified Dual-Write Rollback Protocol',
      content:
        'Approved rollback triggers: p99 commit latency > 450ms for 3 minutes or any non-zero settled-invoice hash mismatch.',
      sourceAgent: 'Quality Supervisor',
      createdAt: hoursAgo(8),
      updatedAt: hoursAgo(8),
    },
  ];

  const approvals = [
    {
      id: 'appr_q2_pricing_memo',
      ownerId,
      projectId: 'proj_atlas_launch',
      taskId: 'task_pricing_arch_brief',
      actionType: 'external_communication' as const,
      title: 'Approve Q2 Enterprise Pricing Announcement Draft',
      description:
        'Subtask "Q2 Enterprise Launch & Migration Communication Plan" involves external stakeholder communication. Explicit operator sign-off is required before marking ready for release.',
      status: 'pending' as const,
      requestedByAgent: 'Strategic Planner',
      decisionNote: null,
      createdAt: hoursAgo(2),
      updatedAt: hoursAgo(2),
    },
  ];

  const activityLogs = [
    {
      id: 'log_01',
      ownerId,
      projectId: 'proj_atlas_launch',
      agentName: 'Analysis Specialist',
      eventType: 'execution' as const,
      summary: 'Completed "Seat-Plus-Usage Margin Sensitivity Analysis" via Native Gemini runtime.',
      status: 'completed' as const,
      createdAt: hoursAgo(3),
    },
    {
      id: 'log_02',
      ownerId,
      projectId: 'proj_atlas_launch',
      agentName: 'Research Specialist',
      eventType: 'browser_handoff' as const,
      summary: 'Prepared Perplexity Browser Handoff brief for "Competitor Enterprise Pricing Benchmark"; awaiting operator submission.',
      status: 'waiting' as const,
      createdAt: hoursAgo(2.5),
    },
    {
      id: 'log_03',
      ownerId,
      projectId: 'proj_atlas_launch',
      agentName: 'Strategic Planner',
      eventType: 'approval' as const,
      summary: 'Execution safety gate triggered for external pricing communication prior to execution.',
      status: 'waiting' as const,
      createdAt: hoursAgo(2),
    },
    {
      id: 'log_04',
      ownerId,
      projectId: 'proj_core_migration',
      agentName: 'Quality Supervisor',
      eventType: 'supervision' as const,
      summary: 'Approved "Zero-Downtime Ledger Dual-Write Verification" across all 6 quality criteria (avg 92/100).',
      status: 'completed' as const,
      createdAt: hoursAgo(8),
    },
    {
      id: 'log_05',
      ownerId,
      projectId: 'proj_core_migration',
      agentName: 'Analysis Specialist',
      eventType: 'execution' as const,
      summary: 'Completed native architectural risk analysis for billing ledger dual-write cutover.',
      status: 'completed' as const,
      createdAt: hoursAgo(9),
    },
  ];

  const settings = {
    ownerId,
    displayName: 'Personal Operator',
    requireApprovalExternalComms: true,
    requireApprovalPublish: true,
    requireApprovalModifyFiles: true,
    requireApprovalDeleteData: true,
    requireApprovalExternalActions: true,
    autoRunSupervisor: true,
    createdAt: hoursAgo(96),
    updatedAt: nowIso,
  };

  return {
    projects,
    agents,
    workflows,
    tasks,
    memoryItems,
    approvals,
    activityLogs,
    settings,
  };
}
