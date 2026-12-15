import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  CheckCircle2,
  ClipboardCopy,
  ExternalLink,
  Layers,
  Loader2,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  AgentProfile,
  ApprovalRequest,
  OrchestratedTask,
  Project,
  ProviderName,
  Subtask,
} from '../types/nexus';
import { TaskService } from '../services/TaskService';
import { IntegrationService, PROVIDER_WEB_URLS } from '../services/IntegrationService';
import { FormattedText } from './FormattedText';

interface TaskRouterViewProps {
  tasks: OrchestratedTask[];
  selectedTaskId: string;
  onSelectTask: (taskId: string) => void;
  agents: AgentProfile[];
  projects: Project[];
  approvals: ApprovalRequest[];
  runningSubtaskId: string | null;
  supervisingTaskId: string | null;
  consolidatingTaskId: string | null;
  actionError: string | null;
  onReassignSubtask: (task: OrchestratedTask, subtaskId: string, newAgentId: string) => void;
  onRunNativeSubtask: (task: OrchestratedTask, subtask: Subtask) => Promise<void>;
  onSubmitHandoffResult: (task: OrchestratedTask, subtaskId: string, resultText: string) => void;
  onApproveSubtaskGate: (task: OrchestratedTask, subtask: Subtask) => void;
  onRunSupervisor: (task: OrchestratedTask, mode: 'native' | 'structural') => Promise<void>;
  onRequestRevision: (task: OrchestratedTask, subtaskId: string, note: string) => void;
  onConsolidateTask: (task: OrchestratedTask) => Promise<void>;
  onSaveDeliverableToMemory: (task: OrchestratedTask) => void;
}

function subtaskStatusInfo(status: Subtask['status']): { label: string; cls: string } {
  switch (status) {
    case 'completed':
      return { label: 'Completed', cls: 'text-emerald-400' };
    case 'running':
      return { label: 'Running Native AI', cls: 'text-blue-400' };
    case 'waiting_handoff':
      return { label: 'Waiting Browser Handoff', cls: 'text-amber-400' };
    case 'awaiting_approval':
      return { label: 'Approval Required', cls: 'text-amber-400' };
    case 'revision_requested':
      return { label: 'Revision Requested', cls: 'text-violet-400' };
    case 'failed':
      return { label: 'Execution Failed', cls: 'text-red-400' };
    case 'ready':
      return { label: 'Ready', cls: 'text-blue-300' };
    default:
      return { label: 'Blocked by Dependency', cls: 'text-slate-500' };
  }
}

export function TaskRouterView({
  tasks,
  selectedTaskId,
  onSelectTask,
  agents,
  projects,
  runningSubtaskId,
  supervisingTaskId,
  consolidatingTaskId,
  actionError,
  onReassignSubtask,
  onRunNativeSubtask,
  onSubmitHandoffResult,
  onApproveSubtaskGate,
  onRunSupervisor,
  onRequestRevision,
  onConsolidateTask,
  onSaveDeliverableToMemory,
}: TaskRouterViewProps) {
  const activeTask = tasks.find((t) => t.id === selectedTaskId) || tasks[0] || null;
  const [handoffSubtaskId, setHandoffSubtaskId] = useState<string | null>(null);
  const [handoffProviderOverride, setHandoffProviderOverride] = useState<ProviderName>('Perplexity');
  const [handoffDraftOutput, setHandoffDraftOutput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [revisionSubtaskId, setRevisionSubtaskId] = useState<string>('');
  const [revisionNote, setRevisionNote] = useState('');
  const [savedMemoryToast, setSavedMemoryToast] = useState<string | null>(null);
  const handoffSectionRef = useRef<HTMLElement | null>(null);

  if (!activeTask) {
    return (
      <div className="bg-[#0D1322] border border-slate-800 rounded-xl p-10 text-center space-y-2">
        <h1 className="font-display text-lg font-semibold text-slate-100">Task Router Empty</h1>
        <p className="text-sm text-slate-400">
          Submit a task from the Command Centre to view intelligent agent selection, task decomposition, browser handoff, and supervisor quality checks.
        </p>
      </div>
    );
  }

  const project = projects.find((p) => p.id === activeTask.projectId);
  const layers = TaskService.getExecutionLayers(activeTask.subtasks);
  const enabledAgents = agents.filter((a) => a.enabled);
  const handoffSubtask =
    activeTask.subtasks.find((s) => s.id === handoffSubtaskId) || null;
  const completedCount = activeTask.subtasks.filter((s) => s.status === 'completed').length;

  const openHandoffWorkbench = (st: Subtask) => {
    setHandoffSubtaskId(st.id);
    setHandoffProviderOverride(st.assignedProvider);
    setHandoffDraftOutput(st.output || '');
    setTimeout(() => {
      handoffSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 50);
  };

  const handleCopyPrompt = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Fallback selection copy
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    }
  };

  const handleHandoffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!handoffSubtask || !handoffDraftOutput.trim()) return;
    onSubmitHandoffResult(activeTask, handoffSubtask.id, handoffDraftOutput);
    setHandoffSubtaskId(null);
    setHandoffDraftOutput('');
  };

  const handleRevisionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = revisionSubtaskId || activeTask.subtasks[0]?.id;
    if (!targetId || !revisionNote.trim()) return;
    onRequestRevision(activeTask, targetId, revisionNote);
    setRevisionNote('');
  };

  const handoffBriefText = handoffSubtask
    ? handoffSubtask.handoffPrompt ||
      IntegrationService.buildBrowserHandoffPrompt({
        taskPrompt: activeTask.prompt,
        subtask: handoffSubtask,
        agent: agents.find((a) => a.id === handoffSubtask.assignedAgentId),
        projectContext: project ? `${project.name}: ${project.objective}` : '',
        dependencyOutputs: activeTask.subtasks
          .filter((s) => handoffSubtask.dependsOnIds.includes(s.id) && s.output)
          .map((s) => ({ title: s.title, agentName: s.assignedAgentName, output: s.output || '' })),
      })
    : '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-50">
            Task Router &amp; Execution Workbench
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Inspect routing rationale, reassign specialists, execute native or browser-handoff subtasks, audit quality, and consolidate deliverables.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="router-task-selector" className="text-xs text-slate-400 whitespace-nowrap">
            Active Task
          </label>
          <select
            id="router-task-selector"
            value={activeTask.id}
            onChange={(e) => {
              onSelectTask(e.target.value);
              setHandoffSubtaskId(null);
            }}
            className="bg-[#0D1322] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:border-blue-500 focus:outline-none max-w-xs sm:max-w-sm"
          >
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title} ({t.status.replace(/_/g, ' ')})
              </option>
            ))}
          </select>
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="bg-red-950/40 border border-red-500/40 text-red-300 text-xs rounded-lg px-4 py-3 flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Task Classification & Routing Explanation Banner */}
      <section className="bg-[#0D1322] border border-slate-800 rounded-xl p-6 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-100">{activeTask.title}</h2>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-400">
              <span>{project?.name || 'Project'}</span>
              <span aria-hidden="true">·</span>
              <span className="capitalize">Complexity: {activeTask.complexity}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-blue-300">
                {completedCount}/{activeTask.subtasks.length} Subtasks Completed
              </span>
            </div>
          </div>
          <span className="text-xs font-mono text-slate-400 whitespace-nowrap">
            Capabilities: {activeTask.requiredCapabilities.join(' · ')}
          </span>
        </div>

        <p className="text-sm text-slate-300 leading-relaxed">{activeTask.prompt}</p>
        <div className="pt-3 border-t border-slate-800/80 text-xs text-slate-400 leading-relaxed">
          <span className="text-slate-200 font-medium">Routing Rationale: </span>
          {activeTask.routingSummary}
        </div>
      </section>

      {/* Visual Task Decomposer (Sequential & Parallel Execution Layers) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-violet-400" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              Visual Workflow Decomposition ({layers.length} {layers.length === 1 ? 'Stage' : 'Stages'})
            </h2>
          </div>
          <span className="text-xs text-slate-500">
            Parallel lanes execute concurrently; sequential stages unlock when prerequisites complete.
          </span>
        </div>

        <div className="space-y-4">
          {layers.map((layer, layerIdx) => (
            <div key={layerIdx} className="space-y-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span className="font-mono tabular-nums text-slate-300 font-medium">
                  Stage {layerIdx + 1}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {layer.length > 1
                    ? `Parallel Execution Lane (${layer.length} concurrent subtasks)`
                    : 'Sequential Stage'}
                </span>
              </div>

              <div
                className={`grid gap-4 ${
                  layer.length > 1 ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
                }`}
              >
                {layer.map((st) => {
                  const stInfo = subtaskStatusInfo(st.status);
                  const isRunning = runningSubtaskId === st.id;
                  const canRunNative =
                    st.executionMethod === 'native_ai' &&
                    (st.status === 'ready' ||
                      st.status === 'revision_requested' ||
                      st.status === 'failed' ||
                      st.status === 'completed');
                  const isHandoff = st.executionMethod === 'browser_handoff';
                  const depNames = st.dependsOnIds
                    .map((id) => activeTask.subtasks.find((s) => s.id === id)?.title)
                    .filter(Boolean);

                  return (
                    <div
                      key={st.id}
                      className="bg-[#0D1322] border border-slate-800 rounded-xl p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-display text-sm font-semibold text-slate-100">
                              {st.title}
                            </h3>
                            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                              <span className={stInfo.cls}>{stInfo.label}</span>
                              <span className="text-slate-600" aria-hidden="true">·</span>
                              <span className="text-slate-400 font-mono">
                                {st.executionMethod === 'native_ai'
                                  ? 'Native Gemini'
                                  : `${st.assignedProvider} Browser Handoff`}
                              </span>
                            </div>
                          </div>

                          {/* Manual Reassignment Dropdown */}
                          <div className="shrink-0">
                            <label htmlFor={`reassign-${st.id}`} className="sr-only">
                              Assign agent for {st.title}
                            </label>
                            <select
                              id={`reassign-${st.id}`}
                              value={st.assignedAgentId}
                              onChange={(e) =>
                                onReassignSubtask(activeTask, st.id, e.target.value)
                              }
                              className="bg-[#070B14] border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-200 focus:border-blue-500 focus:outline-none max-w-[235px]"
                            >
                              {enabledAgents.map((ag) => (
                                <option key={ag.id} value={ag.id}>
                                  {ag.name} ({ag.provider})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        <p className="text-xs text-slate-300 leading-relaxed">{st.description}</p>

                        <div className="text-xs text-slate-400 space-y-1">
                          <p>
                            <span className="text-slate-500">Selection reason: </span>
                            {st.routingReason}
                          </p>
                          {depNames.length > 0 && (
                            <p>
                              <span className="text-slate-500">Depends on: </span>
                              {depNames.join(', ')}
                            </p>
                          )}
                        </div>

                        {st.revisionNote && (
                          <div className="text-xs text-violet-300 bg-violet-950/30 border border-violet-500/30 rounded-lg px-3 py-2">
                            <span className="font-semibold">Supervisor Revision Note: </span>
                            {st.revisionNote}
                          </div>
                        )}

                        {st.errorMessage && (
                          <div className="text-xs text-red-300 bg-red-950/30 border border-red-500/30 rounded-lg px-3 py-2">
                            {st.errorMessage}
                          </div>
                        )}

                        {st.output && (
                          <div className="pt-2 border-t border-slate-800/80">
                            <p className="text-xs font-medium text-emerald-400 mb-1.5">
                              Recorded Agent Output
                            </p>
                            <div className="max-h-52 overflow-y-auto bg-[#070B14] border border-slate-800/80 rounded-lg p-3.5">
                              <FormattedText text={st.output} />
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Action Footer */}
                      <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                        {st.status === 'awaiting_approval' ? (
                          <div className="flex flex-wrap items-center justify-between w-full gap-2">
                            <span className="text-xs text-amber-400 inline-flex items-center gap-1.5">
                              <ShieldAlert className="w-3.5 h-3.5" />
                              {st.approvalReason || 'Operator safety approval required'}
                            </span>
                            <button
                              type="button"
                              onClick={() => onApproveSubtaskGate(activeTask, st)}
                              className="px-3.5 py-1.5 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 text-white rounded-md whitespace-nowrap"
                            >
                              Approve &amp; Unlock
                            </button>
                          </div>
                        ) : st.status === 'pending' ? (
                          <span className="text-xs text-slate-500">
                            Waiting for upstream dependencies to complete.
                          </span>
                        ) : isHandoff ? (
                          <div className="flex items-center justify-between w-full gap-2">
                            <span className="text-xs text-amber-400">
                              Manual Browser Handoff ({st.assignedProvider})
                            </span>
                            <button
                              type="button"
                              onClick={() => openHandoffWorkbench(st)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-amber-600 hover:bg-amber-500 text-white rounded-md transition-colors whitespace-nowrap"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              {st.output ? 'Update Handoff Result' : 'Prepare Browser Handoff'}
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between w-full gap-2">
                            <span className="text-xs text-slate-400">
                              Native Google AI Studio Runtime
                            </span>
                            <button
                              type="button"
                              disabled={!canRunNative || isRunning}
                              onClick={() => onRunNativeSubtask(activeTask, st)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-md transition-colors whitespace-nowrap"
                            >
                              {isRunning ? (
                                <>
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                  Running...
                                </>
                              ) : (
                                <>
                                  <Play className="w-3.5 h-3.5" />
                                  {st.output ? 'Re-Run Native Agent' : 'Run Native Agent'}
                                </>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Browser Handoff Workbench Panel (Opens when user clicks Prepare Browser Handoff) */}
      {handoffSubtask && (
        <section
          ref={handoffSectionRef}
          aria-labelledby="handoff-workbench-heading"
          className="bg-[#0D1322] border border-amber-500/40 rounded-xl p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2
                id="handoff-workbench-heading"
                className="font-display text-base font-semibold text-slate-100"
              >
                Browser Handoff Workbench — {handoffSubtask.title}
              </h2>
              <p className="text-xs text-amber-300/90 mt-1">
                Honest Disclosure: NEXUS AI prepares your structured prompt and captures your pasted output. It does not automatically control or submit prompts to external AI websites.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setHandoffSubtaskId(null)}
              className="text-xs text-slate-400 hover:text-slate-100 whitespace-nowrap self-start sm:self-center"
            >
              Close Workbench
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Step 1: Copy & Open External Provider */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <label htmlFor="handoff-provider-select" className="text-xs text-slate-400">
                    External Workspace
                  </label>
                  <select
                    id="handoff-provider-select"
                    value={handoffProviderOverride}
                    onChange={(e) => setHandoffProviderOverride(e.target.value as ProviderName)}
                    className="bg-[#070B14] border border-slate-700 rounded-md px-2.5 py-1 text-xs text-slate-200"
                  >
                    <option value="Perplexity">Perplexity Web</option>
                    <option value="Claude">Claude Web</option>
                    <option value="ChatGPT">ChatGPT Web</option>
                    <option value="Gemini">Google AI Studio Web</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopyPrompt(handoffBriefText, handoffSubtask.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-md whitespace-nowrap"
                  >
                    {copiedId === handoffSubtask.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Copied Brief
                      </>
                    ) : (
                      <>
                        <ClipboardCopy className="w-3.5 h-3.5" />
                        Copy Prompt
                      </>
                    )}
                  </button>
                  {PROVIDER_WEB_URLS[handoffProviderOverride] && (
                    <a
                      href={PROVIDER_WEB_URLS[handoffProviderOverride]}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-md whitespace-nowrap"
                    >
                      Open {handoffProviderOverride}
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              <label htmlFor="handoff-brief-readonly" className="sr-only">
                Prepared task prompt for external AI provider
              </label>
              <textarea
                id="handoff-brief-readonly"
                readOnly
                rows={10}
                value={handoffBriefText}
                className="w-full bg-[#070B14] border border-slate-800 rounded-lg p-3.5 font-mono text-xs text-slate-300 leading-relaxed focus:outline-none"
              />
            </div>

            {/* Step 2: Paste External Output & Submit */}
            <form onSubmit={handleHandoffSubmit} className="space-y-3 flex flex-col">
              <label
                htmlFor="handoff-result-input"
                className="text-xs font-medium text-slate-200"
              >
                Step 2: Paste Verified Output from {handoffProviderOverride}
              </label>
              <textarea
                id="handoff-result-input"
                rows={10}
                value={handoffDraftOutput}
                onChange={(e) => setHandoffDraftOutput(e.target.value)}
                placeholder={`Run the copied prompt in ${handoffProviderOverride}, then paste the resulting analysis or code here to unlock downstream subtasks...`}
                className="flex-1 w-full bg-[#070B14] border border-slate-700 focus:border-blue-500 focus:outline-none rounded-lg p-3.5 text-xs text-slate-100 placeholder:text-slate-500 leading-relaxed"
              />
              <div className="flex items-center justify-between gap-3 pt-1">
                <span className="text-xs text-slate-500">
                  Status: {handoffSubtask.status.replace(/_/g, ' ')}
                </span>
                <button
                  type="submit"
                  disabled={!handoffDraftOutput.trim()}
                  className="px-4 py-2 text-xs font-medium bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg whitespace-nowrap"
                >
                  Submit Handoff Result
                </button>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* Quality Supervisor Layer & Consolidated Deliverable */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Quality Supervisor (7 cols) */}
        <section className="xl:col-span-7 bg-[#0D1322] border border-slate-800 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-violet-400" />
              <div>
                <h2 className="font-display text-base font-semibold text-slate-100">
                  Quality Supervisor Audit
                </h2>
                <p className="text-xs text-slate-400">
                  Evaluates completeness, accuracy, adherence, consistency, missing info, and source quality.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={supervisingTaskId === activeTask.id}
                onClick={() => onRunSupervisor(activeTask, 'structural')}
                className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 hover:bg-slate-700 rounded-md whitespace-nowrap"
              >
                Quick Audit
              </button>
              <button
                type="button"
                disabled={supervisingTaskId === activeTask.id}
                onClick={() => onRunSupervisor(activeTask, 'native')}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white rounded-md whitespace-nowrap"
              >
                {supervisingTaskId === activeTask.id ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Auditing...
                  </>
                ) : (
                  'Run AI Supervisor'
                )}
              </button>
            </div>
          </div>

          {activeTask.supervisorReview ? (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span
                  className={`font-semibold ${
                    activeTask.supervisorReview.verdict === 'approved'
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                  }`}
                >
                  Verdict:{' '}
                  {activeTask.supervisorReview.verdict === 'approved'
                    ? 'Approved for Consolidation'
                    : 'Revision Required'}
                </span>
                <span className="text-slate-500">
                  Reviewed by {activeTask.supervisorReview.reviewedByAgent}
                </span>
              </div>

              <p className="text-sm text-slate-300 leading-relaxed">
                {activeTask.supervisorReview.overallSummary}
              </p>

              {/* 6-Dimension Audit Table */}
              <div className="border border-slate-800 rounded-lg divide-y divide-slate-800/80 overflow-hidden">
                {activeTask.supervisorReview.criteria.map((c) => (
                  <div key={c.name} className="p-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 bg-[#070B14]/40">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-medium text-slate-200">{c.name}</span>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span
                          className={
                            c.status === 'pass'
                              ? 'text-emerald-400'
                              : c.status === 'warning'
                                ? 'text-amber-400'
                                : 'text-red-400'
                          }
                        >
                          {c.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-xs text-slate-400">{c.findings}</p>
                    </div>
                    <span className="font-mono tabular-nums text-xs text-slate-300 shrink-0">
                      {c.score}/100
                    </span>
                  </div>
                ))}
              </div>

              {activeTask.supervisorReview.missingItems.length > 0 && (
                <div className="text-xs text-amber-300/90 space-y-1">
                  <p className="font-medium">Flagged Gaps:</p>
                  <ul className="list-disc pl-4 space-y-0.5 text-slate-300">
                    {activeTask.supervisorReview.missingItems.map((m, i) => (
                      <li key={i}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <p className="text-xs text-slate-400">
              No supervisor audit recorded yet. Run an audit once subtasks have outputs to verify completeness, accuracy, and consistency.
            </p>
          )}

          {/* Request Revision Form */}
          <form onSubmit={handleRevisionSubmit} className="pt-4 border-t border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
              <RotateCcw className="w-3.5 h-3.5 text-violet-400" />
              <span>Request Subtask Revision</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <select
                aria-label="Target subtask for revision"
                value={revisionSubtaskId || activeTask.subtasks[0]?.id || ''}
                onChange={(e) => setRevisionSubtaskId(e.target.value)}
                className="bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 sm:w-56"
              >
                {activeTask.subtasks.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.title}
                  </option>
                ))}
              </select>
              <input
                type="text"
                aria-label="Revision instructions"
                value={revisionNote}
                onChange={(e) => setRevisionNote(e.target.value)}
                placeholder="Specify missing evidence, edge cases, or formatting fixes..."
                className="flex-1 bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-violet-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!revisionNote.trim()}
                className="px-3.5 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 rounded-lg whitespace-nowrap"
              >
                Request Revision
              </button>
            </div>
          </form>
        </section>

        {/* Consolidated Deliverable (5 cols) */}
        <section className="xl:col-span-5 bg-[#0D1322] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Consolidated Result
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Unified deliverable synthesized across all completed agents.
              </p>
            </div>
            <button
              type="button"
              disabled={completedCount === 0 || consolidatingTaskId === activeTask.id}
              onClick={() => onConsolidateTask(activeTask)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-md whitespace-nowrap"
            >
              {consolidatingTaskId === activeTask.id ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Synthesizing...
                </>
              ) : (
                'Consolidate Results'
              )}
            </button>
          </div>

          {activeTask.consolidatedOutput ? (
            <div className="space-y-3">
              <div className="max-h-[420px] overflow-y-auto bg-[#070B14] border border-slate-800 rounded-lg p-4">
                <FormattedText text={activeTask.consolidatedOutput} />
              </div>
              <div className="flex items-center justify-between gap-2">
                {savedMemoryToast ? (
                  <span className="text-xs text-emerald-400 inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {savedMemoryToast}
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">
                    Store this synthesis in isolated project memory.
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onSaveDeliverableToMemory(activeTask);
                    setSavedMemoryToast('Saved to Project Memory');
                    setTimeout(() => setSavedMemoryToast(null), 2500);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md whitespace-nowrap"
                >
                  <BookmarkPlus className="w-3.5 h-3.5" />
                  Save to Memory
                </button>
              </div>
            </div>
          ) : (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm text-slate-300">No consolidated deliverable yet</p>
              <p className="text-xs text-slate-500">
                Complete at least one subtask (via Native Gemini or Browser Handoff) and click &ldquo;Consolidate Results&rdquo;.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
