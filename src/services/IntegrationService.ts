import type {
  AgentProfile,
  IntegrationProviderRecord,
  NativeAiHealth,
  ProviderName,
  Subtask,
} from '../types/nexus';

export const PROVIDER_WEB_URLS: Record<ProviderName, string> = {
  Gemini: 'https://aistudio.google.com/',
  Perplexity: 'https://www.perplexity.ai/',
  Claude: 'https://claude.ai/',
  ChatGPT: 'https://chatgpt.com/',
  Custom: '',
};

export const IntegrationService = {
  getProviderRegistry(health: NativeAiHealth | null): IntegrationProviderRecord[] {
    const nativeReady = health?.nativeAiAvailable ?? false;

    return [
      {
        id: 'int_gemini_native',
        provider: 'Gemini',
        displayName: 'Google AI Studio Native Runtime (Gemini)',
        tier: 'native_ai',
        connectionStatus: nativeReady ? 'native_ready' : 'unavailable',
        statusLabel: nativeReady ? 'Native AI Active' : 'Native Runtime Unavailable',
        description:
          'Server-side native execution runtime powered by Google AI Studio for routing, task decomposition, analytical execution, supervision, and consolidation without requiring third-party API keys.',
        capabilities: [
          'Intelligent task routing & decomposition',
          'Direct server-side agent execution',
          'Automated 6-dimension Supervisor auditing',
          'Multi-agent deliverable consolidation',
        ],
        handoffUrl: PROVIDER_WEB_URLS.Gemini,
        honestyDisclosure: nativeReady
          ? `Connected via server-side runtime (${health?.model ?? 'gemini-4-hydrogen'}). Credentials remain strictly server-side.`
          : 'Server GEMINI_API_KEY is not active in the current runtime. Deterministic routing and browser handoff remain available.',
      },
      {
        id: 'int_perplexity_handoff',
        provider: 'Perplexity',
        displayName: 'Perplexity Web Workspace',
        tier: 'browser_handoff',
        connectionStatus: 'browser_handoff_only',
        statusLabel: 'Browser Handoff Ready',
        description:
          'Structured prompt generation, clipboard copy, and result capture workflow for Perplexity web research sessions.',
        capabilities: [
          'Tailored research prompt package',
          'One-click copy to clipboard',
          'Manual external workspace launch',
          'Verified result submission into task DAG',
        ],
        handoffUrl: PROVIDER_WEB_URLS.Perplexity,
        honestyDisclosure:
          'Not API-connected. NEXUS AI prepares the brief and records pasted results; it does not automatically submit tasks to Perplexity.',
      },
      {
        id: 'int_claude_handoff',
        provider: 'Claude',
        displayName: 'Claude Web Workspace',
        tier: 'browser_handoff',
        connectionStatus: 'browser_handoff_only',
        statusLabel: 'Browser Handoff Ready',
        description:
          'Structured engineering and architecture handoff workflow for running specialised coding tasks in your Claude browser session.',
        capabilities: [
          'Architecture & code review brief export',
          'Upstream dependency context injection',
          'Manual external workspace launch',
          'Output capture for Quality Supervisor review',
        ],
        handoffUrl: PROVIDER_WEB_URLS.Claude,
        honestyDisclosure:
          'Not API-connected. You paste the prepared prompt into Claude and submit the resulting output back into NEXUS AI.',
      },
      {
        id: 'int_chatgpt_handoff',
        provider: 'ChatGPT',
        displayName: 'ChatGPT Web Workspace',
        tier: 'browser_handoff',
        connectionStatus: 'browser_handoff_only',
        statusLabel: 'Browser Handoff Ready',
        description:
          'Structured strategic planning and roadmap handoff workflow for running sessions in your ChatGPT browser workspace.',
        capabilities: [
          'Executive roadmap prompt package',
          'Project memory context injection',
          'Manual external workspace launch',
          'Output capture for consolidation',
        ],
        handoffUrl: PROVIDER_WEB_URLS.ChatGPT,
        honestyDisclosure:
          'Not API-connected. Tasks are handed off manually through your browser and imported back once complete.',
      },
      {
        id: 'int_anthropic_api',
        provider: 'Claude',
        displayName: 'Anthropic Messages API Adapter',
        tier: 'api_integration',
        connectionStatus: 'not_connected',
        statusLabel: 'Not Connected (Modular Adapter)',
        description:
          'Isolated backend adapter slot reserved for future direct server-side Anthropic API execution without altering the orchestration layer.',
        capabilities: ['Direct server-side Claude execution (future server adapter)'],
        honestyDisclosure:
          'Not connected in this zero-API-key release. No API key is requested or stored in the browser.',
      },
      {
        id: 'int_openai_api',
        provider: 'ChatGPT',
        displayName: 'OpenAI Responses API Adapter',
        tier: 'api_integration',
        connectionStatus: 'not_connected',
        statusLabel: 'Not Connected (Modular Adapter)',
        description:
          'Isolated backend adapter slot reserved for future direct server-side OpenAI API execution.',
        capabilities: ['Direct server-side OpenAI execution (future server adapter)'],
        honestyDisclosure:
          'Not connected in this zero-API-key release. Use Browser Handoff for ChatGPT profiles today.',
      },
      {
        id: 'int_perplexity_api',
        provider: 'Perplexity',
        displayName: 'Perplexity Sonar API Adapter',
        tier: 'api_integration',
        connectionStatus: 'not_connected',
        statusLabel: 'Not Connected (Modular Adapter)',
        description:
          'Isolated backend adapter slot reserved for future programmatic web-grounded search calls.',
        capabilities: ['Direct server-side Sonar search execution (future server adapter)'],
        honestyDisclosure:
          'Not connected in this zero-API-key release. Use Browser Handoff for Perplexity profiles today.',
      },
      {
        id: 'int_auto_browser',
        provider: 'Browser Automation',
        displayName: 'Unauthorised External Website Control',
        tier: 'unavailable',
        connectionStatus: 'unavailable',
        statusLabel: 'Explicitly Unsupported',
        description:
          'NEXUS AI does not hijack browser sessions, scrape private provider UIs, or silently submit prompts to external AI websites without authorised APIs.',
        capabilities: ['Blocked by design for account safety and transparency'],
        honestyDisclosure:
          'Unavailable by architectural policy. External web tools always use explicit, user-controlled Browser Handoff.',
      },
    ];
  },

  buildBrowserHandoffPrompt(params: {
    taskPrompt: string;
    subtask: Subtask;
    agent: AgentProfile | undefined;
    projectContext: string;
    dependencyOutputs: Array<{ title: string; agentName: string; output: string }>;
  }): string {
    const { taskPrompt, subtask, agent, projectContext, dependencyOutputs } = params;
    const sections: string[] = [
      `# NEXUS AI Browser Handoff Brief`,
      `Target Specialist: ${subtask.assignedAgentName} (${subtask.assignedProvider})`,
      `Subtask: ${subtask.title}`,
      ``,
      `## Role & System Instructions`,
      agent?.systemInstructions || 'Deliver concise, high-accuracy specialist output.',
    ];

    if (agent && agent.restrictions.length > 0) {
      sections.push(``, `## Constraints & Restrictions`, ...agent.restrictions.map((r) => `- ${r}`));
    }

    sections.push(
      ``,
      `## Parent Objective`,
      taskPrompt,
      ``,
      `## Assigned Subtask Instructions`,
      subtask.description
    );

    if (subtask.revisionNote) {
      sections.push(``, `## Supervisor Revision Request (Required Fixes)`, subtask.revisionNote);
    }

    if (projectContext.trim()) {
      sections.push(``, `## Project Memory Context`, projectContext.trim());
    }

    if (dependencyOutputs.length > 0) {
      sections.push(``, `## Completed Upstream Subtask Outputs`);
      for (const dep of dependencyOutputs) {
        sections.push(`### ${dep.title} (${dep.agentName})`, dep.output, ``);
      }
    }

    sections.push(
      ``,
      `## Deliverable Format`,
      `Provide a clear, structured response with explicit headings, assumptions, and verifiable evidence so it can be audited by the NEXUS AI Quality Supervisor.`
    );

    return sections.join('\n');
  },

  getProviderUrl(provider: ProviderName): string {
    return PROVIDER_WEB_URLS[provider] || '';
  },
};
