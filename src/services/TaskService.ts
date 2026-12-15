import type {
  AgentProfile,
  OrchestratedTask,
  Subtask,
  TaskStatus,
} from '../types/nexus';
import { IntegrationService } from './IntegrationService';

export const TaskService = {
  /**
   * Recomputes which pending subtasks are now unblocked based on completed dependencies.
   * Preserves running, waiting_handoff, completed, revision_requested, and failed states.
   */
  recomputeSubtaskReadiness(
    subtasks: Subtask[],
    approvedSubtaskIds: Set<string> = new Set()
  ): Subtask[] {
    const statusById = new Map(subtasks.map((s) => [s.id, s.status]));

    return subtasks.map((st) => {
      if (
        st.status === 'completed' ||
        st.status === 'running' ||
        st.status === 'waiting_handoff' ||
        st.status === 'revision_requested' ||
        st.status === 'failed'
      ) {
        return st;
      }

      const depsSatisfied = st.dependsOnIds.every((depId) => statusById.get(depId) === 'completed');
      if (!depsSatisfied) {
        return { ...st, status: 'pending' };
      }

      if (st.requiresApproval && !approvedSubtaskIds.has(st.id)) {
        return { ...st, status: 'awaiting_approval' };
      }

      return { ...st, status: 'ready' };
    });
  },

  /**
   * Derives the overall OrchestratedTask status from its subtasks and supervisor review.
   */
  deriveTaskStatus(task: OrchestratedTask): TaskStatus {
    if (task.status === 'archived') return 'archived';
    const sts = task.subtasks;
    if (sts.length === 0) return 'routing';
    if (sts.some((s) => s.status === 'failed')) return 'failed';
    if (sts.some((s) => s.status === 'revision_requested')) return 'needs_revision';
    if (sts.some((s) => s.status === 'running')) return 'in_progress';
    if (sts.some((s) => s.status === 'waiting_handoff')) return 'waiting_handoff';
    if (sts.some((s) => s.status === 'awaiting_approval')) return 'awaiting_approval';

    const allCompleted = sts.every((s) => s.status === 'completed');
    if (allCompleted) {
      if (task.supervisorReview?.verdict === 'revision_required') {
        return 'needs_revision';
      }
      if (task.supervisorReview?.verdict === 'approved' && task.consolidatedOutput.trim().length > 0) {
        return 'completed';
      }
      return 'in_review';
    }
    return 'in_progress';
  },

  /**
   * Manually reassigns a subtask to a different registered agent and refreshes its execution method and handoff brief.
   */
  reassignSubtask(
    task: OrchestratedTask,
    subtaskId: string,
    newAgent: AgentProfile,
    projectContext: string
  ): OrchestratedTask {
    const dependencyMap = new Map(task.subtasks.map((s) => [s.id, s]));
    const updatedSubtasks = task.subtasks.map((st) => {
      if (st.id !== subtaskId) return st;
      const depOutputs = st.dependsOnIds
        .map((id) => dependencyMap.get(id))
        .filter((d): d is Subtask => Boolean(d && d.output))
        .map((d) => ({ title: d.title, agentName: d.assignedAgentName, output: d.output || '' }));

      const next: Subtask = {
        ...st,
        assignedAgentId: newAgent.id,
        assignedAgentName: newAgent.name,
        assignedProvider: newAgent.provider,
        executionMethod: newAgent.preferredExecutionMethod,
        routingReason: `Manually reassigned to ${newAgent.name} (${newAgent.provider} · ${newAgent.specialisation}).`,
        handoffUrl: IntegrationService.getProviderUrl(newAgent.provider),
        status: st.status === 'waiting_handoff' || st.status === 'failed' ? 'ready' : st.status,
        errorMessage: undefined,
      };

      if (next.executionMethod === 'browser_handoff') {
        next.handoffPrompt = IntegrationService.buildBrowserHandoffPrompt({
          taskPrompt: task.prompt,
          subtask: next,
          agent: newAgent,
          projectContext,
          dependencyOutputs: depOutputs,
        });
      }
      return next;
    });

    const nextTask: OrchestratedTask = {
      ...task,
      subtasks: updatedSubtasks,
      updatedAt: new Date().toISOString(),
    };
    return {
      ...nextTask,
      status: this.deriveTaskStatus(nextTask),
    };
  },

  /**
   * Records a user-submitted output from a Browser Handoff session and unblocks downstream dependent subtasks.
   */
  submitBrowserHandoffResult(
    task: OrchestratedTask,
    subtaskId: string,
    submittedOutput: string,
    approvedSubtaskIds: Set<string> = new Set()
  ): OrchestratedTask {
    const cleaned = submittedOutput.trim();
    if (!cleaned) {
      throw new Error('Please paste or enter the external agent output before submitting.');
    }

    const updated = task.subtasks.map((st) =>
      st.id === subtaskId
        ? {
            ...st,
            output: cleaned.slice(0, 15000),
            status: 'completed' as const,
            errorMessage: undefined,
            revisionNote: undefined,
            executedAt: new Date().toISOString(),
          }
        : st
    );

    const recomputed = this.recomputeSubtaskReadiness(updated, approvedSubtaskIds);
    const nextTask: OrchestratedTask = {
      ...task,
      subtasks: recomputed,
      updatedAt: new Date().toISOString(),
    };
    return {
      ...nextTask,
      status: this.deriveTaskStatus(nextTask),
    };
  },

  /**
   * Groups subtasks into ordered execution layers (supporting parallel lanes and sequential stages).
   */
  getExecutionLayers(subtasks: Subtask[]): Subtask[][] {
    const layers: Subtask[][] = [];
    const placed = new Set<string>();
    const remaining = [...subtasks];
    let guard = 0;

    while (remaining.length > 0 && guard < 25) {
      guard++;
      const layer = remaining.filter((st) =>
        st.dependsOnIds.every((depId) => placed.has(depId) || !subtasks.some((s) => s.id === depId))
      );
      if (layer.length === 0) {
        layers.push([...remaining]);
        break;
      }
      layers.push(layer);
      for (const st of layer) {
        placed.add(st.id);
        const idx = remaining.indexOf(st);
        if (idx >= 0) remaining.splice(idx, 1);
      }
    }
    return layers;
  },

  async executeNativeSubtask(params: {
    taskPrompt: string;
    subtask: Subtask;
    agent: AgentProfile;
    projectContext: string;
    dependencyOutputs: Array<{ title: string; agentName: string; output: string }>;
  }): Promise<{ output: string; model: string; executedAt: string }> {
    const response = await fetch('/api/orchestrate/execute', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({ error: 'Native execution failed.' }));
      throw new Error(errBody.error || `Execution error (${response.status})`);
    }
    return response.json();
  },

  async consolidateTaskOutputs(params: {
    taskPrompt: string;
    subtasks: Subtask[];
    projectContext: string;
  }): Promise<{ consolidatedOutput: string }> {
    const response = await fetch('/api/orchestrate/consolidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });

    if (!response.ok) {
      const errBody = await response.json().catch(() => ({ error: 'Consolidation failed.' }));
      throw new Error(errBody.error || `Consolidation error (${response.status})`);
    }
    return response.json();
  },
};
