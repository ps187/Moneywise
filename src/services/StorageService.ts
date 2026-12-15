import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  ActivityLogEntry,
  AgentProfile,
  ApprovalRequest,
  MemoryItem,
  OrchestratedTask,
  Project,
  UserWorkspaceSettings,
  WorkflowTemplate,
  WorkspaceState,
} from '../types/nexus';
import { createSeedWorkspaceState } from './seedData';

const LOCAL_STORAGE_KEY = 'nexus_ai_workspace_v1';

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string' && val.length > 0) {
    return val;
  }
  return new Date().toISOString();
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): T {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result as T;
}

export const StorageService = {
  loadLocalWorkspace(): WorkspaceState {
    try {
      const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as WorkspaceState;
        if (parsed && Array.isArray(parsed.agents) && Array.isArray(parsed.projects)) {
          return parsed;
        }
      }
    } catch {
      // Fall back to fresh deterministic seed
    }
    const seed = createSeedWorkspaceState('local_operator');
    this.saveLocalWorkspace(seed);
    return seed;
  },

  saveLocalWorkspace(state: WorkspaceState): void {
    try {
      window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.error('Failed to persist local workspace:', err);
    }
  },

  resetLocalWorkspace(): WorkspaceState {
    const seed = createSeedWorkspaceState('local_operator');
    this.saveLocalWorkspace(seed);
    return seed;
  },

  async ensureCloudSeeded(uid: string, displayName: string): Promise<void> {
    const settingsRef = doc(db, 'users', uid);
    try {
      const snap = await getDoc(settingsRef);
      if (snap.exists()) return;
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `users/${uid}`);
    }

    const seed = createSeedWorkspaceState(uid);
    const settingsPayload = {
      ownerId: uid,
      displayName: (displayName || 'NEXUS Operator').slice(0, 120),
      requireApprovalExternalComms: seed.settings.requireApprovalExternalComms,
      requireApprovalPublish: seed.settings.requireApprovalPublish,
      requireApprovalModifyFiles: seed.settings.requireApprovalModifyFiles,
      requireApprovalDeleteData: seed.settings.requireApprovalDeleteData,
      requireApprovalExternalActions: seed.settings.requireApprovalExternalActions,
      autoRunSupervisor: seed.settings.autoRunSupervisor,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(settingsRef, settingsPayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
    }

    // Seed Projects FIRST to satisfy Firestore Global Consistency Invariant (ownsProject)
    for (const p of seed.projects) {
      await this.cloudCreateProject({ ...p, ownerId: uid });
    }
    for (const a of seed.agents) {
      await this.cloudCreateAgent({ ...a, ownerId: uid });
    }
    for (const w of seed.workflows) {
      await this.cloudCreateWorkflow({ ...w, ownerId: uid });
    }
    for (const t of seed.tasks) {
      await this.cloudCreateTask({ ...t, ownerId: uid });
    }
    for (const m of seed.memoryItems) {
      await this.cloudCreateMemory({ ...m, ownerId: uid });
    }
    for (const ap of seed.approvals) {
      await this.cloudCreateApproval({ ...ap, ownerId: uid });
    }
    for (const log of seed.activityLogs) {
      await this.cloudCreateActivityLog({ ...log, ownerId: uid });
    }
  },

  subscribeCloudWorkspace(
    uid: string,
    handlers: {
      onSettings: (settings: UserWorkspaceSettings) => void;
      onProjects: (projects: Project[]) => void;
      onAgents: (agents: AgentProfile[]) => void;
      onWorkflows: (workflows: WorkflowTemplate[]) => void;
      onTasks: (tasks: OrchestratedTask[]) => void;
      onMemory: (items: MemoryItem[]) => void;
      onApprovals: (approvals: ApprovalRequest[]) => void;
      onActivity: (logs: ActivityLogEntry[]) => void;
      onError: (err: Error) => void;
    }
  ): Unsubscribe {
    const unsubs: Unsubscribe[] = [];

    const handleErr = (op: OperationType, path: string) => (err: unknown) => {
      try {
        handleFirestoreError(err, op, path);
      } catch (wrapped) {
        handlers.onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    };

    unsubs.push(
      onSnapshot(
        doc(db, 'users', uid),
        (snap) => {
          if (snap.exists()) {
            const d = snap.data();
            handlers.onSettings({
              ownerId: d.ownerId,
              displayName: d.displayName,
              requireApprovalExternalComms: Boolean(d.requireApprovalExternalComms),
              requireApprovalPublish: Boolean(d.requireApprovalPublish),
              requireApprovalModifyFiles: Boolean(d.requireApprovalModifyFiles),
              requireApprovalDeleteData: Boolean(d.requireApprovalDeleteData),
              requireApprovalExternalActions: Boolean(d.requireApprovalExternalActions),
              autoRunSupervisor: Boolean(d.autoRunSupervisor),
              createdAt: toIsoString(d.createdAt),
              updatedAt: toIsoString(d.updatedAt),
            });
          }
        },
        handleErr(OperationType.GET, `users/${uid}`)
      )
    );

    const watchCollection = <T extends { createdAt: string; updatedAt?: string }>(
      colName: string,
      cb: (items: T[]) => void
    ) => {
      const q = query(collection(db, colName), where('ownerId', '==', uid));
      unsubs.push(
        onSnapshot(
          q,
          (snap) => {
            const items = snap.docs.map((docSnap) => {
              const d = docSnap.data();
              return {
                ...d,
                id: docSnap.id,
                createdAt: toIsoString(d.createdAt),
                ...(d.updatedAt !== undefined ? { updatedAt: toIsoString(d.updatedAt) } : {}),
              } as unknown as T;
            });
            cb(items);
          },
          handleErr(OperationType.LIST, colName)
        )
      );
    };

    watchCollection<Project>('projects', handlers.onProjects);
    watchCollection<AgentProfile>('agents', handlers.onAgents);
    watchCollection<WorkflowTemplate>('workflows', handlers.onWorkflows);
    watchCollection<OrchestratedTask>('tasks', handlers.onTasks);
    watchCollection<MemoryItem>('memoryItems', handlers.onMemory);
    watchCollection<ApprovalRequest>('approvals', handlers.onApprovals);
    watchCollection<ActivityLogEntry>('activityLogs', handlers.onActivity);

    return () => {
      unsubs.forEach((u) => u());
    };
  },

  // --- Cloud Mutations (strictly matching firebase-blueprint.json & firestore.rules) ---

  async cloudUpdateSettings(uid: string, settings: UserWorkspaceSettings): Promise<void> {
    const path = `users/${uid}`;
    try {
      await updateDoc(doc(db, 'users', uid), {
        displayName: settings.displayName.slice(0, 120),
        requireApprovalExternalComms: Boolean(settings.requireApprovalExternalComms),
        requireApprovalPublish: Boolean(settings.requireApprovalPublish),
        requireApprovalModifyFiles: Boolean(settings.requireApprovalModifyFiles),
        requireApprovalDeleteData: Boolean(settings.requireApprovalDeleteData),
        requireApprovalExternalActions: Boolean(settings.requireApprovalExternalActions),
        autoRunSupervisor: Boolean(settings.autoRunSupervisor),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async cloudCreateProject(project: Project): Promise<void> {
    const path = `projects/${project.id}`;
    try {
      await setDoc(doc(db, 'projects', project.id), {
        id: project.id,
        ownerId: project.ownerId,
        name: project.name.slice(0, 160),
        objective: project.objective.slice(0, 1200),
        status: project.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async cloudUpdateProject(project: Project): Promise<void> {
    const path = `projects/${project.id}`;
    try {
      await updateDoc(doc(db, 'projects', project.id), {
        name: project.name.slice(0, 160),
        objective: project.objective.slice(0, 1200),
        status: project.status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async cloudDeleteProject(projectId: string, uid: string): Promise<void> {
    const path = `projects/${projectId}`;
    try {
      // Clean up child references owned by user
      for (const colName of ['tasks', 'memoryItems', 'approvals', 'activityLogs']) {
        const q = query(
          collection(db, colName),
          where('ownerId', '==', uid),
          where('projectId', '==', projectId)
        );
        const snap = await getDocs(q);
        for (const d of snap.docs) {
          await deleteDoc(d.ref);
        }
      }
      await deleteDoc(doc(db, 'projects', projectId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async cloudCreateAgent(agent: AgentProfile): Promise<void> {
    const path = `agents/${agent.id}`;
    try {
      await setDoc(doc(db, 'agents', agent.id), {
        id: agent.id,
        ownerId: agent.ownerId,
        name: agent.name.slice(0, 120),
        provider: agent.provider,
        specialisation: agent.specialisation.slice(0, 120),
        description: agent.description.slice(0, 800),
        responsibilities: agent.responsibilities.slice(0, 20).map((r) => r.slice(0, 240)),
        capabilities: agent.capabilities.slice(0, 20).map((c) => c.slice(0, 240)),
        restrictions: agent.restrictions.slice(0, 20).map((r) => r.slice(0, 240)),
        preferredExecutionMethod: agent.preferredExecutionMethod,
        connectionStatus: agent.connectionStatus,
        systemInstructions: agent.systemInstructions.slice(0, 4000),
        enabled: Boolean(agent.enabled),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async cloudUpdateAgent(agent: AgentProfile): Promise<void> {
    const path = `agents/${agent.id}`;
    try {
      await updateDoc(doc(db, 'agents', agent.id), {
        name: agent.name.slice(0, 120),
        provider: agent.provider,
        specialisation: agent.specialisation.slice(0, 120),
        description: agent.description.slice(0, 800),
        responsibilities: agent.responsibilities.slice(0, 20).map((r) => r.slice(0, 240)),
        capabilities: agent.capabilities.slice(0, 20).map((c) => c.slice(0, 240)),
        restrictions: agent.restrictions.slice(0, 20).map((r) => r.slice(0, 240)),
        preferredExecutionMethod: agent.preferredExecutionMethod,
        connectionStatus: agent.connectionStatus,
        systemInstructions: agent.systemInstructions.slice(0, 4000),
        enabled: Boolean(agent.enabled),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async cloudDeleteAgent(agentId: string): Promise<void> {
    const path = `agents/${agentId}`;
    try {
      await deleteDoc(doc(db, 'agents', agentId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async cloudCreateWorkflow(workflow: WorkflowTemplate): Promise<void> {
    const path = `workflows/${workflow.id}`;
    try {
      await setDoc(doc(db, 'workflows', workflow.id), {
        id: workflow.id,
        ownerId: workflow.ownerId,
        name: workflow.name.slice(0, 140),
        description: workflow.description.slice(0, 800),
        stages: workflow.stages.slice(0, 15).map((s) => stripUndefined({ ...s })),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async cloudDeleteWorkflow(workflowId: string): Promise<void> {
    const path = `workflows/${workflowId}`;
    try {
      await deleteDoc(doc(db, 'workflows', workflowId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async cloudCreateTask(task: OrchestratedTask): Promise<void> {
    const path = `tasks/${task.id}`;
    try {
      await setDoc(doc(db, 'tasks', task.id), {
        id: task.id,
        ownerId: task.ownerId,
        projectId: task.projectId,
        title: task.title.slice(0, 200),
        prompt: task.prompt.slice(0, 4000),
        status: task.status,
        complexity: task.complexity,
        requiredCapabilities: task.requiredCapabilities.slice(0, 15).map((c) => c.slice(0, 240)),
        routingSummary: task.routingSummary.slice(0, 2000),
        subtasks: task.subtasks.slice(0, 20).map((st) => stripUndefined({ ...st })),
        consolidatedOutput: task.consolidatedOutput.slice(0, 30000),
        supervisorReview: task.supervisorReview ?? null,
        workflowId: task.workflowId ?? null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async cloudUpdateTask(task: OrchestratedTask): Promise<void> {
    const path = `tasks/${task.id}`;
    try {
      await updateDoc(doc(db, 'tasks', task.id), {
        subtasks: task.subtasks.slice(0, 20).map((st) => stripUndefined({ ...st })),
        consolidatedOutput: task.consolidatedOutput.slice(0, 30000),
        supervisorReview: task.supervisorReview ?? null,
        status: task.status,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async cloudDeleteTask(taskId: string): Promise<void> {
    const path = `tasks/${taskId}`;
    try {
      await deleteDoc(doc(db, 'tasks', taskId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async cloudCreateMemory(item: MemoryItem): Promise<void> {
    const path = `memoryItems/${item.id}`;
    try {
      await setDoc(doc(db, 'memoryItems', item.id), {
        id: item.id,
        ownerId: item.ownerId,
        projectId: item.projectId,
        category: item.category,
        title: item.title.slice(0, 200),
        content: item.content.slice(0, 16000),
        sourceAgent: item.sourceAgent ? item.sourceAgent.slice(0, 120) : null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async cloudUpdateMemory(item: MemoryItem): Promise<void> {
    const path = `memoryItems/${item.id}`;
    try {
      await updateDoc(doc(db, 'memoryItems', item.id), {
        category: item.category,
        title: item.title.slice(0, 200),
        content: item.content.slice(0, 16000),
        sourceAgent: item.sourceAgent ? item.sourceAgent.slice(0, 120) : null,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async cloudDeleteMemory(memoryId: string): Promise<void> {
    const path = `memoryItems/${memoryId}`;
    try {
      await deleteDoc(doc(db, 'memoryItems', memoryId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async cloudCreateApproval(approval: ApprovalRequest): Promise<void> {
    const path = `approvals/${approval.id}`;
    try {
      await setDoc(doc(db, 'approvals', approval.id), {
        id: approval.id,
        ownerId: approval.ownerId,
        projectId: approval.projectId,
        taskId: approval.taskId ?? null,
        actionType: approval.actionType,
        title: approval.title.slice(0, 200),
        description: approval.description.slice(0, 1200),
        status: 'pending',
        requestedByAgent: approval.requestedByAgent.slice(0, 120),
        decisionNote: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async cloudResolveApproval(
    approvalId: string,
    status: 'approved' | 'rejected',
    decisionNote: string
  ): Promise<void> {
    const path = `approvals/${approvalId}`;
    try {
      await updateDoc(doc(db, 'approvals', approvalId), {
        status,
        decisionNote: decisionNote.slice(0, 600),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async cloudCreateActivityLog(log: ActivityLogEntry): Promise<void> {
    const path = `activityLogs/${log.id}`;
    try {
      await setDoc(doc(db, 'activityLogs', log.id), {
        id: log.id,
        ownerId: log.ownerId,
        projectId: log.projectId,
        agentName: log.agentName.slice(0, 120),
        eventType: log.eventType,
        summary: log.summary.slice(0, 600),
        status: log.status,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  },
};
