import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Loader2,
  Play,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import type {
  AgentProfile,
  ApprovalRequest,
  NativeAiHealth,
  NavSection,
  OrchestratedTask,
  Project,
  WorkflowTemplate,
} from '../types/nexus';

interface CommandCentreViewProps {
  projects: Project[];
  activeProjectId: string;
  onSelectProject: (projectId: string) => void;
  agents: AgentProfile[];
  workflows: WorkflowTemplate[];
  tasks: OrchestratedTask[];
  approvals: ApprovalRequest[];
  nativeHealth: NativeAiHealth | null;
  orchestrating: boolean;
  orchestrateError: string | null;
  selectedWorkflowId: string;
  onSelectWorkflow: (workflowId: string) => void;
  onSubmitTask: (prompt: string, projectId: string, workflowId: string | null) => Promise<void>;
  onOpenTask: (taskId: string) => void;
  onResolveApproval: (approvalId: string, decision: 'approved' | 'rejected', note: string) => void;
  onNavigate: (section: NavSection) => void;
}

const EXAMPLE_PROMPTS = [
  'Research B2B AI orchestration competitors, design our Q3 API rate-limiting architecture, and run a Quality Supervisor check.',
  'Analyze onboarding funnel drop-off from our project requirements and draft a 30-day technical remediation plan.',
  'Prepare a release summary for our billing cutover and draft stakeholder update notes for approval.',
];

function formatTaskStatus(status: OrchestratedTask['status']): { label: string; colorClass: string } {
  switch (status) {
    case 'completed':
      return { label: 'Completed', colorClass: 'text-emerald-400' };
    case 'waiting_handoff':
      return { label: 'Waiting Handoff', colorClass: 'text-amber-400' };
    case 'awaiting_approval':
      return { label: 'Awaiting Approval', colorClass: 'text-amber-400' };
    case 'needs_revision':
      return { label: 'Revision Requested', colorClass: 'text-violet-400' };
    case 'failed':
      return { label: 'Failed', colorClass: 'text-red-400' };
    case 'in_review':
      return { label: 'Ready for Supervision', colorClass: 'text-blue-400' };
    default:
      return { label: 'In Progress', colorClass: 'text-blue-400' };
  }
}

export function CommandCentreView({
  projects,
  activeProjectId,
  onSelectProject,
  agents,
  workflows,
  tasks,
  approvals,
  nativeHealth,
  orchestrating,
  orchestrateError,
  selectedWorkflowId,
  onSelectWorkflow,
  onSubmitTask,
  onOpenTask,
  onResolveApproval,
  onNavigate,
}: CommandCentreViewProps) {
  const [prompt, setPrompt] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});

  const activeProjects = projects.filter((p) => p.status === 'active');
  const pendingApprovals = approvals.filter((a) => a.status === 'pending');
  const enabledAgents = agents.filter((a) => a.enabled);
  const activeTasks = tasks.filter(
    (t) => t.status !== 'completed' && t.status !== 'archived'
  );
  const completedTasks = tasks.filter((t) => t.status === 'completed');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (cleaned.length < 6) {
      setFormError('Describe your task in at least 6 characters so the router can classify requirements.');
      return;
    }
    if (!activeProjectId) {
      setFormError('Select or create a project first.');
      return;
    }
    setFormError(null);
    await onSubmitTask(cleaned, activeProjectId, selectedWorkflowId || null);
    setPrompt('');
  };

  return (
    <div className="space-y-8">
      {/* Prominent Intelligent Command Input (Primary Focal Anchor) */}
      <section
        aria-labelledby="command-input-heading"
        className="bg-gradient-to-b from-[#11192E] to-[#0D1322] border border-slate-800 rounded-xl p-6 sm:p-7"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h1 id="command-input-heading" className="font-display text-xl sm:text-2xl font-semibold text-slate-50">
              Orchestrate a New Task
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              Describe an objective in natural language. NEXUS AI classifies capabilities, selects specialist profiles, decomposes dependencies, and prepares native or browser-handoff execution.
            </p>
          </div>
          <div className="text-xs text-slate-400 shrink-0 font-mono tabular-nums">
            {nativeHealth?.nativeAiAvailable ? (
              <span className="text-emerald-400">Native Gemini Ready</span>
            ) : (
              <span className="text-amber-400">Deterministic Router Mode</span>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="nexus-command-textarea" className="sr-only">
              Task objective prompt
            </label>
            <textarea
              id="nexus-command-textarea"
              rows={3}
              value={prompt}
              onChange={(e) => {
                setPrompt(e.target.value);
                if (formError) setFormError(null);
              }}
              placeholder="Example: Research enterprise pricing tiers for 4 competitors, model our 78% margin floor, and draft a phased rollout plan..."
              className="w-full bg-[#070B14] border border-slate-700/80 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/25 rounded-lg px-4 py-3 text-sm sm:text-base text-slate-100 placeholder:text-slate-500 resize-y"
            />
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <label htmlFor="cmd-project-select" className="text-xs font-medium text-slate-400 whitespace-nowrap">
                  Project
                </label>
                <select
                  id="cmd-project-select"
                  value={activeProjectId}
                  onChange={(e) => onSelectProject(e.target.value)}
                  className="bg-[#070B14] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-blue-500 focus:outline-none max-w-[220px]"
                >
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-2">
                <label htmlFor="cmd-workflow-select" className="text-xs font-medium text-slate-400 whitespace-nowrap">
                  Workflow
                </label>
                <select
                  id="cmd-workflow-select"
                  value={selectedWorkflowId}
                  onChange={(e) => onSelectWorkflow(e.target.value)}
                  className="bg-[#070B14] border border-slate-700/80 rounded-lg px-3 py-2 text-xs text-slate-200 focus:border-blue-500 focus:outline-none max-w-[260px]"
                >
                  <option value="">Auto-Decompose via Router</option>
                  {workflows.map((wf) => (
                    <option key={wf.id} value={wf.id}>
                      {wf.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={orchestrating}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {orchestrating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing &amp; Routing...
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  Orchestrate Task
                </>
              )}
            </button>
          </div>

          {(formError || orchestrateError) && (
            <div
              role="alert"
              className="text-xs text-red-300 bg-red-950/40 border border-red-500/30 rounded-lg px-3.5 py-2.5"
            >
              {formError || orchestrateError}
            </div>
          )}

          <div className="pt-2 border-t border-slate-800/70 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
            <span className="text-slate-500">Quick templates:</span>
            {EXAMPLE_PROMPTS.map((example, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPrompt(example)}
                className="text-left text-slate-400 hover:text-blue-300 underline decoration-slate-700 hover:decoration-blue-400 underline-offset-4 transition-colors truncate max-w-xs"
              >
                {example.slice(0, 52)}...
              </button>
            ))}
          </div>
        </form>
      </section>

      {/* Operational KPI Strip (4 columns, clean hairline dividers, tabular figures) */}
      <section
        aria-label="Workspace overview metrics"
        className="grid grid-cols-2 lg:grid-cols-4 border border-slate-800 rounded-xl bg-[#0D1322] divide-y lg:divide-y-0 lg:divide-x divide-slate-800"
      >
        <div className="p-5">
          <p className="text-xs text-slate-400">Active Projects</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-50">
            {activeProjects.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {projects.length} total registered
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-400">Active Workforce</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-50">
            {enabledAgents.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {agents.filter((a) => a.connectionStatus === 'native_ready').length} native ·{' '}
            {agents.filter((a) => a.connectionStatus === 'browser_handoff_only').length} handoff
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-400">Tasks in Flight</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-50">
            {activeTasks.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {completedTasks.length} completed &amp; verified
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-400">Pending Approvals</p>
          <p
            className={`mt-1.5 font-mono tabular-nums text-2xl font-semibold ${
              pendingApprovals.length > 0 ? 'text-amber-400' : 'text-emerald-400'
            }`}
          >
            {pendingApprovals.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Execution safety gates active
          </p>
        </div>
      </section>

      {/* Main 2-Column Operations Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left 7 cols: Active Execution Queue & Completed Work */}
        <div className="xl:col-span-7 space-y-6">
          <section className="bg-[#0D1322] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Active Tasks &amp; Agent Assignments
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('router')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 inline-flex items-center gap-1 whitespace-nowrap"
              >
                Open Task Router
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {activeTasks.length === 0 ? (
              <div className="p-8 text-center space-y-2">
                <p className="text-sm font-medium text-slate-300">No active tasks in progress</p>
                <p className="text-xs text-slate-500">
                  Submit a task in the Command Input above to decompose and assign work across your AI workforce.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {activeTasks.map((task) => {
                  const project = projects.find((p) => p.id === task.projectId);
                  const doneCount = task.subtasks.filter((s) => s.status === 'completed').length;
                  const pct = task.subtasks.length
                    ? Math.round((doneCount / task.subtasks.length) * 100)
                    : 0;
                  const st = formatTaskStatus(task.status);

                  return (
                    <div key={task.id} className="p-5 hover:bg-slate-800/20 transition-colors">
                      <div className="flex items-start justify-between gap-4">
                        <div className="min-w-0 space-y-1">
                          <button
                            type="button"
                            onClick={() => onOpenTask(task.id)}
                            className="text-left font-medium text-sm text-slate-100 hover:text-blue-300 transition-colors"
                          >
                            {task.title}
                          </button>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                            <span>{project?.name || 'Unassigned Project'}</span>
                            <span aria-hidden="true">·</span>
                            <span className={st.colorClass}>{st.label}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {doneCount}/{task.subtasks.length} subtasks ({pct}%)
                            </span>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenTask(task.id)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                        >
                          Inspect
                        </button>
                      </div>

                      {/* Progress track */}
                      <div className="mt-3 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-violet-500 transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      {/* Assigned specialists summary */}
                      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                        {task.subtasks.map((sub) => (
                          <span key={sub.id} className="inline-flex items-center gap-1.5">
                            <span className="text-slate-300">{sub.assignedAgentName}</span>
                            <span className="text-slate-500">({sub.assignedProvider})</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Completed Deliverables */}
          <section className="bg-[#0D1322] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Completed &amp; Verified Work
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-400">
                {completedTasks.length} {completedTasks.length === 1 ? 'deliverable' : 'deliverables'}
              </span>
            </div>
            {completedTasks.length === 0 ? (
              <div className="p-6 text-sm text-slate-500">
                Completed and supervisor-verified tasks will appear here.
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {completedTasks.map((task) => {
                  const project = projects.find((p) => p.id === task.projectId);
                  return (
                    <div key={task.id} className="p-5 flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <button
                          type="button"
                          onClick={() => onOpenTask(task.id)}
                          className="text-left text-sm font-medium text-slate-100 hover:text-blue-300 transition-colors"
                        >
                          {task.title}
                        </button>
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                          <span>{project?.name}</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400 inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Supervisor Approved
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenTask(task.id)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white border border-slate-700 hover:border-slate-600 rounded-md whitespace-nowrap shrink-0"
                      >
                        View Result
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right 5 cols: Pending Execution Safety Approvals & Active Projects */}
        <div className="xl:col-span-5 space-y-6">
          <section className="bg-[#0D1322] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Pending Approvals
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-amber-400">
                {pendingApprovals.length} pending
              </span>
            </div>

            {pendingApprovals.length === 0 ? (
              <div className="p-6 text-center space-y-1.5">
                <p className="text-sm text-slate-300">All execution safety gates are clear</p>
                <p className="text-xs text-slate-500">
                  External communications, publishing, file edits, and data deletions pause here for sign-off.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-800/80">
                {pendingApprovals.map((appr) => (
                  <div key={appr.id} className="p-5 space-y-3">
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-slate-100">{appr.title}</p>
                      <p className="text-xs text-slate-400">
                        Requested by {appr.requestedByAgent} ·{' '}
                        <span className="text-amber-400">
                          {appr.actionType.replace(/_/g, ' ')}
                        </span>
                      </p>
                      <p className="text-xs text-slate-300 leading-relaxed pt-1">
                        {appr.description}
                      </p>
                    </div>

                    <div>
                      <label htmlFor={`note-${appr.id}`} className="sr-only">
                        Approval decision note
                      </label>
                      <input
                        id={`note-${appr.id}`}
                        type="text"
                        value={decisionNotes[appr.id] || ''}
                        onChange={(e) =>
                          setDecisionNotes((prev) => ({ ...prev, [appr.id]: e.target.value }))
                        }
                        placeholder="Optional operator note..."
                        className="w-full bg-[#070B14] border border-slate-700/80 rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                      />
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onResolveApproval(
                            appr.id,
                            'approved',
                            decisionNotes[appr.id] || 'Approved by operator.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-md transition-colors whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Approve Action
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onResolveApproval(
                            appr.id,
                            'rejected',
                            decisionNotes[appr.id] || 'Rejected by operator.'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-slate-800 hover:bg-red-950/60 hover:text-red-300 text-slate-300 rounded-md transition-colors whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Active Projects Snapshot */}
          <section className="bg-[#0D1322] border border-slate-800 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Active Projects
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
              >
                Manage All
              </button>
            </div>
            <div className="divide-y divide-slate-800/80">
              {activeProjects.map((project) => {
                const projTasks = tasks.filter((t) => t.projectId === project.id);
                const isSelected = project.id === activeProjectId;
                return (
                  <div
                    key={project.id}
                    className={`p-5 transition-colors ${isSelected ? 'bg-blue-950/20' : ''}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-100">{project.name}</p>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                          {project.objective}
                        </p>
                        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                          <Clock className="w-3.5 h-3.5" />
                          <span>
                            {projTasks.length} {projTasks.length === 1 ? 'task' : 'tasks'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400">{project.status}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectProject(project.id)}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-blue-600/20 text-blue-300'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {isSelected ? 'Selected' : 'Select'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
