export type ProviderName = 'Gemini' | 'Perplexity' | 'Claude' | 'ChatGPT' | 'Custom';

export type ExecutionMethod = 'native_ai' | 'browser_handoff' | 'api_unconfigured';

export type ConnectionStatus =
  | 'native_ready'
  | 'browser_handoff_only'
  | 'not_connected'
  | 'unavailable';

export type ProjectStatus = 'active' | 'paused' | 'completed' | 'archived';

export type TaskStatus =
  | 'routing'
  | 'awaiting_approval'
  | 'in_progress'
  | 'waiting_handoff'
  | 'in_review'
  | 'needs_revision'
  | 'completed'
  | 'failed'
  | 'archived';

export type SubtaskStatus =
  | 'pending'
  | 'ready'
  | 'awaiting_approval'
  | 'running'
  | 'waiting_handoff'
  | 'completed'
  | 'revision_requested'
  | 'failed';

export type TaskComplexity = 'low' | 'medium' | 'high';

export type MemoryCategory =
  | 'objective'
  | 'requirement'
  | 'decision'
  | 'document'
  | 'completed_task'
  | 'agent_output';

export type SafetyActionType =
  | 'external_communication'
  | 'publish_content'
  | 'modify_files'
  | 'delete_data'
  | 'external_action';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type ActivityEventType =
  | 'routing'
  | 'execution'
  | 'browser_handoff'
  | 'supervision'
  | 'approval'
  | 'memory'
  | 'system';

export type ActivityStatus = 'active' | 'waiting' | 'completed' | 'failed';

export type NavSection =
  | 'command-centre'
  | 'projects'
  | 'workforce'
  | 'router'
  | 'workflows'
  | 'activity'
  | 'integrations'
  | 'memory'
  | 'settings';

export interface AgentProfile {
  id: string;
  ownerId: string;
  name: string;
  provider: ProviderName;
  specialisation: string;
  description: string;
  responsibilities: string[];
  capabilities: string[];
  restrictions: string[];
  preferredExecutionMethod: ExecutionMethod;
  connectionStatus: ConnectionStatus;
  systemInstructions: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  ownerId: string;
  name: string;
  objective: string;
  status: ProjectStatus;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowStage {
  id: string;
  name: string;
  description: string;
  preferredSpecialisation: string;
  executionMode: 'sequential' | 'parallel';
  parallelGroup?: number;
  requiresApproval?: boolean;
}

export interface WorkflowTemplate {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  stages: WorkflowStage[];
  createdAt: string;
  updatedAt: string;
}

export interface Subtask {
  id: string;
  title: string;
  description: string;
  requiredCapability: string;
  assignedAgentId: string;
  assignedAgentName: string;
  assignedProvider: ProviderName;
  routingReason: string;
  executionMethod: ExecutionMethod;
  status: SubtaskStatus;
  dependsOnIds: string[];
  parallelGroup: number;
  requiresApproval: boolean;
  approvalType?: SafetyActionType;
  approvalReason?: string;
  approvalId?: string;
  handoffPrompt?: string;
  handoffUrl?: string;
  output?: string;
  errorMessage?: string;
  revisionNote?: string;
  executedAt?: string;
}

export interface SupervisorCriterion {
  name:
    | 'Completeness'
    | 'Accuracy'
    | 'Instruction Adherence'
    | 'Logical Consistency'
    | 'Missing Information'
    | 'Source Quality';
  status: 'pass' | 'warning' | 'fail';
  score: number;
  findings: string;
}

export interface SupervisorReview {
  verdict: 'approved' | 'revision_required';
  overallSummary: string;
  criteria: SupervisorCriterion[];
  missingItems: string[];
  revisionInstructions: string;
  reviewedByAgent: string;
  reviewedAt: string;
}

export interface OrchestratedTask {
  id: string;
  ownerId: string;
  projectId: string;
  title: string;
  prompt: string;
  status: TaskStatus;
  complexity: TaskComplexity;
  requiredCapabilities: string[];
  routingSummary: string;
  subtasks: Subtask[];
  consolidatedOutput: string;
  supervisorReview?: SupervisorReview | null;
  workflowId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryItem {
  id: string;
  ownerId: string;
  projectId: string;
  category: MemoryCategory;
  title: string;
  content: string;
  sourceAgent?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalRequest {
  id: string;
  ownerId: string;
  projectId: string;
  taskId?: string | null;
  actionType: SafetyActionType;
  title: string;
  description: string;
  status: ApprovalStatus;
  requestedByAgent: string;
  decisionNote?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLogEntry {
  id: string;
  ownerId: string;
  projectId: string;
  agentName: string;
  eventType: ActivityEventType;
  summary: string;
  status: ActivityStatus;
  createdAt: string;
}

export interface UserWorkspaceSettings {
  ownerId: string;
  displayName: string;
  requireApprovalExternalComms: boolean;
  requireApprovalPublish: boolean;
  requireApprovalModifyFiles: boolean;
  requireApprovalDeleteData: boolean;
  requireApprovalExternalActions: boolean;
  autoRunSupervisor: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface IntegrationProviderRecord {
  id: string;
  provider: ProviderName | 'Browser Automation';
  displayName: string;
  tier: 'native_ai' | 'browser_handoff' | 'api_integration' | 'unavailable';
  connectionStatus: ConnectionStatus;
  statusLabel: string;
  description: string;
  capabilities: string[];
  handoffUrl?: string;
  honestyDisclosure: string;
}

export interface NativeAiHealth {
  status: 'ok' | 'degraded';
  nativeAiAvailable: boolean;
  model: string;
  runtime: string;
}

export interface WorkspaceState {
  projects: Project[];
  agents: AgentProfile[];
  workflows: WorkflowTemplate[];
  tasks: OrchestratedTask[];
  memoryItems: MemoryItem[];
  approvals: ApprovalRequest[];
  activityLogs: ActivityLogEntry[];
  settings: UserWorkspaceSettings;
}
