import type { WorkflowStage, WorkflowTemplate } from '../types/nexus';
import { createSafeId } from './AgentService';

export function createDefaultWorkflows(ownerId: string, nowIso: string): WorkflowTemplate[] {
  return [
    {
      id: 'wf_product_delivery',
      ownerId,
      name: 'Research → Planning → Development → Testing → Supervision',
      description:
        'End-to-end product delivery pipeline combining external research, strategic planning, engineering architecture, verification, and quality supervision.',
      stages: [
        {
          id: 'stg_research',
          name: 'Research',
          description: 'Gather market evidence, competitor benchmarks, and verifiable source references.',
          preferredSpecialisation: 'Research Specialist',
          executionMode: 'sequential',
        },
        {
          id: 'stg_planning',
          name: 'Planning',
          description: 'Define scope, phased roadmap, trade-offs, and measurable acceptance criteria.',
          preferredSpecialisation: 'Strategic Planner',
          executionMode: 'sequential',
        },
        {
          id: 'stg_development',
          name: 'Development',
          description: 'Architect system interfaces, implementation plan, and engineering deliverables.',
          preferredSpecialisation: 'Development Specialist',
          executionMode: 'sequential',
        },
        {
          id: 'stg_testing',
          name: 'Testing',
          description: 'Analyze failure modes, edge cases, and verification matrices in parallel.',
          preferredSpecialisation: 'Analysis Specialist',
          executionMode: 'parallel',
        },
        {
          id: 'stg_supervision',
          name: 'Supervision',
          description: 'Audit completeness, logical consistency, and instruction adherence before release.',
          preferredSpecialisation: 'Quality Supervisor',
          executionMode: 'sequential',
          requiresApproval: true,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wf_executive_brief',
      ownerId,
      name: 'Parallel Intelligence & Executive Synthesis',
      description:
        'Runs market research and internal data synthesis in parallel, followed by strategic roadmap framing and quality supervision.',
      stages: [
        {
          id: 'stg_mkt',
          name: 'Market Scan',
          description: 'Survey external market shifts and competitive pricing models.',
          preferredSpecialisation: 'Research Specialist',
          executionMode: 'sequential',
        },
        {
          id: 'stg_data',
          name: 'Internal Requirements Analysis',
          description: 'Analyze internal constraints, project memory, and KPI sensitivity.',
          preferredSpecialisation: 'Analysis Specialist',
          executionMode: 'parallel',
        },
        {
          id: 'stg_brief',
          name: 'Executive Brief & Decision Memo',
          description: 'Synthesize findings into clear strategic recommendations.',
          preferredSpecialisation: 'Strategic Planner',
          executionMode: 'sequential',
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'wf_native_fast_track',
      ownerId,
      name: 'Native Gemini Analysis & QA Fast-Track',
      description:
        'Fully native execution workflow using registered Gemini specialists with zero browser handoffs required.',
      stages: [
        {
          id: 'stg_decompose',
          name: 'Structured Analysis',
          description: 'Extract requirements, edge cases, and concrete implementation options natively.',
          preferredSpecialisation: 'Analysis Specialist',
          executionMode: 'sequential',
        },
        {
          id: 'stg_audit',
          name: 'Quality Audit',
          description: 'Verify logic, completeness, and missing information via Quality Supervisor.',
          preferredSpecialisation: 'Quality Supervisor',
          executionMode: 'sequential',
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export interface WorkflowDraft {
  name: string;
  description: string;
  stages: Omit<WorkflowStage, 'id'>[];
}

export const WorkflowService = {
  validateDraft(draft: WorkflowDraft): string | null {
    if (!draft.name.trim() || draft.name.trim().length > 140) {
      return 'Workflow name is required (max 140 characters).';
    }
    if (!draft.description.trim() || draft.description.trim().length > 800) {
      return 'Workflow description is required (max 800 characters).';
    }
    if (!draft.stages || draft.stages.length === 0) {
      return 'Add at least one workflow stage.';
    }
    if (draft.stages.length > 15) {
      return 'Workflows are limited to 15 stages.';
    }
    for (const stg of draft.stages) {
      if (!stg.name.trim()) {
        return 'Every workflow stage must have a name.';
      }
    }
    return null;
  },

  createWorkflow(ownerId: string, draft: WorkflowDraft): WorkflowTemplate {
    const now = new Date().toISOString();
    return {
      id: createSafeId('wf'),
      ownerId,
      name: draft.name.trim().slice(0, 140),
      description: draft.description.trim().slice(0, 800),
      stages: draft.stages.slice(0, 15).map((s, idx) => ({
        id: createSafeId(`stg${idx + 1}`),
        name: s.name.trim().slice(0, 100),
        description: s.description.trim().slice(0, 400) || `Execute ${s.name.trim()} stage.`,
        preferredSpecialisation: s.preferredSpecialisation.trim() || 'Analysis Specialist',
        executionMode: s.executionMode === 'parallel' ? 'parallel' : 'sequential',
        requiresApproval: Boolean(s.requiresApproval),
      })),
      createdAt: now,
      updatedAt: now,
    };
  },
};
