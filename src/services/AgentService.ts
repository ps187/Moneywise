import type {
  AgentProfile,
  ConnectionStatus,
  ExecutionMethod,
  ProviderName,
} from '../types/nexus';

export function createSafeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  const stamp = Date.now().toString(36);
  return `${prefix}_${stamp}_${random}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function deriveHonestConnectionStatus(
  provider: ProviderName,
  preferredMethod: ExecutionMethod,
  nativeAiAvailable = true
): ConnectionStatus {
  if (provider === 'Gemini' && preferredMethod === 'native_ai') {
    return nativeAiAvailable ? 'native_ready' : 'unavailable';
  }
  if (preferredMethod === 'browser_handoff') {
    return 'browser_handoff_only';
  }
  if (preferredMethod === 'api_unconfigured') {
    return 'not_connected';
  }
  if (provider === 'Custom' && preferredMethod === 'native_ai') {
    return nativeAiAvailable ? 'native_ready' : 'unavailable';
  }
  return 'browser_handoff_only';
}

export const ROLE_RESPONSIBILITY_PRESETS: Record<string, string[]> = {
  'Research Specialist': [
    'Market research',
    'Competitor analysis',
    'Industry reports',
    'Source verification',
  ],
  'Development Specialist': [
    'Software architecture',
    'Frontend development',
    'Backend development',
    'Debugging',
    'Code review',
  ],
  'Strategic Planner': [
    'Product roadmaps',
    'Go-to-market strategy',
    'Risk assessment',
    'Executive decision memos',
  ],
  'Analysis Specialist': [
    'Data synthesis',
    'Financial & KPI modeling',
    'Requirements extraction',
    'Comparative trade-off matrices',
  ],
  'Quality Supervisor': [
    'Completeness verification',
    'Accuracy & consistency auditing',
    'Instruction adherence checks',
    'Source quality inspection',
  ],
};

export function createDefaultAgents(ownerId: string, nowIso: string): AgentProfile[] {
  return [
    {
      id: 'agent_research_perplexity',
      ownerId,
      name: 'Research Specialist',
      provider: 'Perplexity',
      specialisation: 'Market & Competitive Intelligence',
      description:
        'Configured profile for web-grounded market research, competitor teardowns, and verifiable source gathering via Perplexity browser handoff.',
      responsibilities: [
        'Market research',
        'Competitor analysis',
        'Industry reports',
        'Source verification',
      ],
      capabilities: [
        'web_research',
        'competitor_analysis',
        'source_verification',
        'market_sizing',
      ],
      restrictions: [
        'No direct external API connection configured; requires manual browser handoff',
        'Must cite primary sources and flag unverified claims',
      ],
      preferredExecutionMethod: 'browser_handoff',
      connectionStatus: 'browser_handoff_only',
      systemInstructions:
        'Conduct rigorous market and competitive research. Separate verified facts from assumptions, include publication dates and source titles, and structure findings into executive takeaways.',
      enabled: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'agent_dev_claude',
      ownerId,
      name: 'Development Specialist',
      provider: 'Claude',
      specialisation: 'Software Architecture & Engineering',
      description:
        'Configured profile for system architecture, frontend/backend engineering, debugging, and code review via Claude browser handoff.',
      responsibilities: [
        'Software architecture',
        'Frontend development',
        'Backend development',
        'Debugging',
        'Code review',
      ],
      capabilities: [
        'architecture',
        'frontend_engineering',
        'backend_engineering',
        'debugging',
        'code_review',
      ],
      restrictions: [
        'Cannot modify local repository files without explicit user approval',
        'External Claude workspace is not API-connected; uses browser handoff',
      ],
      preferredExecutionMethod: 'browser_handoff',
      connectionStatus: 'browser_handoff_only',
      systemInstructions:
        'Design clean, maintainable TypeScript systems. Specify interfaces, edge cases, security boundaries, and rollback considerations before proposing implementation steps.',
      enabled: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'agent_strategy_chatgpt',
      ownerId,
      name: 'Strategic Planner',
      provider: 'ChatGPT',
      specialisation: 'Strategy, Roadmaps & Synthesis',
      description:
        'Configured profile for strategic planning, phased roadmaps, positioning briefs, and stakeholder communications via ChatGPT browser handoff.',
      responsibilities: [
        'Product roadmaps',
        'Go-to-market strategy',
        'Risk assessment',
        'Executive decision memos',
      ],
      capabilities: [
        'strategic_planning',
        'roadmap_design',
        'risk_analysis',
        'executive_writing',
      ],
      restrictions: [
        'Cannot publish or send external communications without explicit user approval',
        'External ChatGPT workspace is not API-connected; uses browser handoff',
      ],
      preferredExecutionMethod: 'browser_handoff',
      connectionStatus: 'browser_handoff_only',
      systemInstructions:
        'Translate ambiguous goals into sequenced execution plans with explicit milestones, trade-offs, owners, and measurable success criteria.',
      enabled: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'agent_analysis_gemini',
      ownerId,
      name: 'Analysis Specialist',
      provider: 'Gemini',
      specialisation: 'Deep Analysis & Native Synthesis',
      description:
        'Native Google AI Studio runtime specialist for structured analytical decomposition, requirements modeling, and cross-document synthesis.',
      responsibilities: [
        'Data synthesis',
        'KPI & trade-off modeling',
        'Requirements extraction',
        'Technical & business analysis',
      ],
      capabilities: [
        'analysis',
        'synthesis',
        'requirements_modeling',
        'structured_reasoning',
        'architecture',
        'strategic_planning',
      ],
      restrictions: [
        'Must ground conclusions in provided project memory and upstream outputs',
        'Must explicitly flag missing inputs rather than fabricating data',
      ],
      preferredExecutionMethod: 'native_ai',
      connectionStatus: 'native_ready',
      systemInstructions:
        'Act as a principal systems and business analyst. Break down problems systematically, quantify trade-offs, highlight assumptions, and deliver crisp, structured markdown briefs.',
      enabled: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
    {
      id: 'agent_quality_supervisor',
      ownerId,
      name: 'Quality Supervisor',
      provider: 'Gemini',
      specialisation: 'Quality Assurance & Governance',
      description:
        'Configurable quality-control agent powered by the native Gemini runtime to audit completeness, accuracy, logical consistency, and source rigor.',
      responsibilities: [
        'Completeness verification',
        'Accuracy & consistency auditing',
        'Instruction adherence checks',
        'Source quality inspection',
      ],
      capabilities: [
        'quality_audit',
        'fact_checking',
        'consistency_review',
        'governance',
      ],
      restrictions: [
        'Must never approve outputs with missing required sections or unaddressed constraints',
        'Must produce actionable revision requests when standards are not met',
      ],
      preferredExecutionMethod: 'native_ai',
      connectionStatus: 'native_ready',
      systemInstructions:
        'Audit all subtask outputs against the user prompt, project constraints, and logical coherence. Be strict, objective, and specific about any omissions or unsupported claims.',
      enabled: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    },
  ];
}

export interface AgentInputDraft {
  name: string;
  provider: ProviderName;
  specialisation: string;
  description: string;
  responsibilities: string[];
  capabilities: string[];
  restrictions: string[];
  preferredExecutionMethod: ExecutionMethod;
  systemInstructions: string;
  enabled: boolean;
}

export const AgentService = {
  validateDraft(draft: AgentInputDraft): string | null {
    if (!draft.name.trim() || draft.name.trim().length > 120) {
      return 'Agent name is required (max 120 characters).';
    }
    if (!draft.specialisation.trim() || draft.specialisation.trim().length > 120) {
      return 'Specialisation is required (max 120 characters).';
    }
    if (!draft.description.trim() || draft.description.trim().length > 800) {
      return 'Description is required (max 800 characters).';
    }
    if (!draft.systemInstructions.trim() || draft.systemInstructions.trim().length > 4000) {
      return 'Custom system instructions are required (max 4000 characters).';
    }
    if (draft.responsibilities.length > 20 || draft.capabilities.length > 20 || draft.restrictions.length > 20) {
      return 'Responsibilities, capabilities, and restrictions are each limited to 20 items.';
    }
    return null;
  },

  createAgent(
    ownerId: string,
    draft: AgentInputDraft,
    nativeAiAvailable = true
  ): AgentProfile {
    const now = new Date().toISOString();
    const safeMethod: ExecutionMethod =
      draft.provider === 'Perplexity' || draft.provider === 'Claude' || draft.provider === 'ChatGPT'
        ? draft.preferredExecutionMethod === 'native_ai'
          ? 'browser_handoff'
          : draft.preferredExecutionMethod
        : draft.preferredExecutionMethod;

    return {
      id: createSafeId('agent'),
      ownerId,
      name: draft.name.trim().slice(0, 120),
      provider: draft.provider,
      specialisation: draft.specialisation.trim().slice(0, 120),
      description: draft.description.trim().slice(0, 800),
      responsibilities: draft.responsibilities.map((r) => r.trim()).filter(Boolean).slice(0, 20),
      capabilities: draft.capabilities.map((c) => c.trim()).filter(Boolean).slice(0, 20),
      restrictions: draft.restrictions.map((r) => r.trim()).filter(Boolean).slice(0, 20),
      preferredExecutionMethod: safeMethod,
      connectionStatus: deriveHonestConnectionStatus(draft.provider, safeMethod, nativeAiAvailable),
      systemInstructions: draft.systemInstructions.trim().slice(0, 4000),
      enabled: draft.enabled,
      createdAt: now,
      updatedAt: now,
    };
  },

  updateAgent(
    existing: AgentProfile,
    updates: Partial<AgentInputDraft>,
    nativeAiAvailable = true
  ): AgentProfile {
    const nextProvider = updates.provider ?? existing.provider;
    let nextMethod = updates.preferredExecutionMethod ?? existing.preferredExecutionMethod;
    if (
      (nextProvider === 'Perplexity' || nextProvider === 'Claude' || nextProvider === 'ChatGPT') &&
      nextMethod === 'native_ai'
    ) {
      nextMethod = 'browser_handoff';
    }
    return {
      ...existing,
      ...updates,
      provider: nextProvider,
      preferredExecutionMethod: nextMethod,
      connectionStatus: deriveHonestConnectionStatus(nextProvider, nextMethod, nativeAiAvailable),
      responsibilities: (updates.responsibilities ?? existing.responsibilities)
        .map((r) => r.trim())
        .filter(Boolean)
        .slice(0, 20),
      capabilities: (updates.capabilities ?? existing.capabilities)
        .map((c) => c.trim())
        .filter(Boolean)
        .slice(0, 20),
      restrictions: (updates.restrictions ?? existing.restrictions)
        .map((r) => r.trim())
        .filter(Boolean)
        .slice(0, 20),
      updatedAt: new Date().toISOString(),
    };
  },
};
