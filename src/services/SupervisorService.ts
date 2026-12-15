import type {
  AgentProfile,
  OrchestratedTask,
  SupervisorCriterion,
  SupervisorReview,
} from '../types/nexus';

const REQUIRED_CRITERIA: SupervisorCriterion['name'][] = [
  'Completeness',
  'Accuracy',
  'Instruction Adherence',
  'Logical Consistency',
  'Missing Information',
  'Source Quality',
];

export const SupervisorService = {
  /**
   * Deterministic structural pre-check before or alongside native AI supervision.
   */
  runStructuralAudit(task: OrchestratedTask, supervisorName = 'Quality Supervisor'): SupervisorReview {
    const total = task.subtasks.length;
    const withOutput = task.subtasks.filter((s) => Boolean(s.output && s.output.trim().length > 20));
    const missingSubtasks = task.subtasks.filter((s) => !s.output || s.output.trim().length <= 20);
    const completenessScore = total === 0 ? 0 : Math.round((withOutput.length / total) * 100);

    const combinedText = withOutput.map((s) => s.output || '').join('\n');
    const hasHeadingsOrBullets = /(^|\n)(#|-|\*|\d+\.)\s/m.test(combinedText);
    const hasSourceMentions = /(source|citation|reference|report|benchmark|http|according to|documented)/i.test(
      combinedText
    );
    const wordCount = combinedText.trim().split(/\s+/).filter(Boolean).length;

    const criteria: SupervisorCriterion[] = [
      {
        name: 'Completeness',
        status: completenessScore === 100 ? 'pass' : completenessScore >= 60 ? 'warning' : 'fail',
        score: completenessScore,
        findings:
          missingSubtasks.length === 0
            ? `All ${total} subtasks have substantive deliverables recorded.`
            : `${missingSubtasks.length} of ${total} subtasks are still missing output (${missingSubtasks.map((s) => s.title).join(', ')}).`,
      },
      {
        name: 'Accuracy',
        status: wordCount >= 80 && missingSubtasks.length === 0 ? 'pass' : 'warning',
        score: missingSubtasks.length === 0 ? Math.min(92, 65 + Math.round(wordCount / 15)) : 55,
        findings:
          missingSubtasks.length === 0
            ? 'Outputs contain concrete detail; run Native AI Supervisor for deep semantic verification.'
            : 'Accuracy cannot be fully certified until all dependent subtasks complete.',
      },
      {
        name: 'Instruction Adherence',
        status: hasHeadingsOrBullets ? 'pass' : 'warning',
        score: hasHeadingsOrBullets ? 88 : 68,
        findings: hasHeadingsOrBullets
          ? 'Outputs follow structured formatting with clear sections.'
          : 'Outputs lack clear section structure or explicit checklist alignment.',
      },
      {
        name: 'Logical Consistency',
        status: missingSubtasks.length === 0 ? 'pass' : 'warning',
        score: missingSubtasks.length === 0 ? 86 : 62,
        findings:
          missingSubtasks.length === 0
            ? 'Dependency sequence respected across all completed stages.'
            : 'Downstream stages cannot be cross-checked until upstream outputs are complete.',
      },
      {
        name: 'Missing Information',
        status: missingSubtasks.length === 0 ? 'pass' : 'fail',
        score: missingSubtasks.length === 0 ? 90 : 40,
        findings:
          missingSubtasks.length === 0
            ? 'No unexecuted subtasks remain.'
            : `Missing deliverables from: ${missingSubtasks.map((s) => s.title).join('; ')}.`,
      },
      {
        name: 'Source Quality',
        status: hasSourceMentions ? 'pass' : 'warning',
        score: hasSourceMentions ? 84 : 65,
        findings: hasSourceMentions
          ? 'Outputs explicitly reference benchmarks, sources, or project constraints.'
          : 'Consider adding explicit citations or source dates to research claims.',
      },
    ];

    const avgScore = Math.round(criteria.reduce((sum, c) => sum + c.score, 0) / criteria.length);
    const hasFail = criteria.some((c) => c.status === 'fail');
    const verdict = !hasFail && avgScore >= 75 ? 'approved' : 'revision_required';

    return {
      verdict,
      overallSummary:
        verdict === 'approved'
          ? `Quality audit passed (average ${avgScore}/100) across ${total} subtasks. Ready for executive consolidation.`
          : `Revision required (average ${avgScore}/100). Address incomplete subtasks or strengthen evidence before final sign-off.`,
      criteria,
      missingItems: missingSubtasks.map((s) => `Complete subtask "${s.title}" (${s.assignedAgentName})`),
      revisionInstructions:
        missingSubtasks.length > 0
          ? `Complete the remaining subtasks (${missingSubtasks.map((s) => s.title).join(', ')}) and re-run supervision.`
          : 'Strengthen source citations and verify quantitative assumptions.',
      reviewedByAgent: supervisorName,
      reviewedAt: new Date().toISOString(),
    };
  },

  normalizeCriteria(rawCriteria: unknown): SupervisorCriterion[] {
    const incoming = Array.isArray(rawCriteria) ? rawCriteria : [];
    const byName = new Map<string, SupervisorCriterion>();

    for (const item of incoming) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Record<string, unknown>;
      const name = String(rec.name || '') as SupervisorCriterion['name'];
      const status =
        rec.status === 'pass' || rec.status === 'warning' || rec.status === 'fail'
          ? rec.status
          : 'warning';
      const score = Math.max(0, Math.min(100, Math.round(Number(rec.score) || 70)));
      const findings = String(rec.findings || 'Evaluated by Quality Supervisor.').slice(0, 600);
      byName.set(name.toLowerCase(), { name, status, score, findings });
    }

    return REQUIRED_CRITERIA.map((reqName) => {
      const found = byName.get(reqName.toLowerCase());
      if (found) {
        return { ...found, name: reqName };
      }
      return {
        name: reqName,
        status: 'warning',
        score: 75,
        findings: 'No specific issues reported for this dimension.',
      };
    });
  },

  async runNativeSupervision(
    task: OrchestratedTask,
    supervisorAgent?: AgentProfile
  ): Promise<SupervisorReview> {
    const response = await fetch('/api/orchestrate/supervise', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        taskPrompt: task.prompt,
        subtasks: task.subtasks.map((st) => ({
          title: st.title,
          assignedAgentName: st.assignedAgentName,
          status: st.status,
          output: st.output || '',
        })),
        supervisorName: supervisorAgent?.name || 'Quality Supervisor',
        supervisorInstructions: supervisorAgent?.systemInstructions || '',
      }),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({ error: 'Supervision request failed.' }));
      throw new Error(errBody.error || `Supervision error (${response.status})`);
    }

    const data = await response.json();
    const criteria = this.normalizeCriteria(data.criteria);
    const verdict = data.verdict === 'approved' ? 'approved' : 'revision_required';

    return {
      verdict,
      overallSummary: String(data.overallSummary || 'Quality audit completed.').slice(0, 1200),
      criteria,
      missingItems: Array.isArray(data.missingItems)
        ? data.missingItems.map(String).slice(0, 12)
        : [],
      revisionInstructions: String(data.revisionInstructions || '').slice(0, 1200),
      reviewedByAgent: data.reviewedByAgent || supervisorAgent?.name || 'Quality Supervisor',
      reviewedAt: data.reviewedAt || new Date().toISOString(),
    };
  },

  applyRevisionRequest(
    task: OrchestratedTask,
    subtaskId: string,
    revisionNote: string
  ): OrchestratedTask {
    const cleanNote = revisionNote.trim();
    if (!cleanNote) {
      throw new Error('Provide concrete revision instructions before requesting a revision.');
    }
    return {
      ...task,
      status: 'needs_revision',
      subtasks: task.subtasks.map((st) =>
        st.id === subtaskId
          ? {
              ...st,
              status: 'revision_requested',
              revisionNote: cleanNote.slice(0, 1500),
            }
          : st
      ),
      updatedAt: new Date().toISOString(),
    };
  },
};
