import React, { useState } from 'react';
import { ArrowRight, GitBranch, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import type { AgentProfile, WorkflowStage, WorkflowTemplate } from '../types/nexus';
import { WorkflowService, type WorkflowDraft } from '../services/WorkflowService';

interface WorkflowsViewProps {
  workflows: WorkflowTemplate[];
  agents: AgentProfile[];
  onCreateWorkflow: (draft: WorkflowDraft) => void;
  onRequestDeleteWorkflow: (workflow: WorkflowTemplate) => void;
  onApplyWorkflowToCommand: (workflowId: string) => void;
}

const DEFAULT_STAGE: Omit<WorkflowStage, 'id'> = {
  name: '',
  description: '',
  preferredSpecialisation: 'Analysis Specialist',
  executionMode: 'sequential',
  requiresApproval: false,
};

export function WorkflowsView({
  workflows,
  agents,
  onCreateWorkflow,
  onRequestDeleteWorkflow,
  onApplyWorkflowToCommand,
}: WorkflowsViewProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [stages, setStages] = useState<Omit<WorkflowStage, 'id'>[]>([
    {
      name: 'Research',
      description: 'Gather verified domain context and market benchmarks.',
      preferredSpecialisation: 'Research Specialist',
      executionMode: 'sequential',
      requiresApproval: false,
    },
    {
      name: 'Analysis',
      description: 'Synthesize constraints and architecture trade-offs.',
      preferredSpecialisation: 'Analysis Specialist',
      executionMode: 'sequential',
      requiresApproval: false,
    },
  ]);
  const [error, setError] = useState<string | null>(null);

  const roleOptions = Array.from(
    new Set([
      'Research Specialist',
      'Strategic Planner',
      'Development Specialist',
      'Analysis Specialist',
      'Quality Supervisor',
      ...agents.map((a) => a.name),
    ])
  );

  const handleAddStage = () => {
    if (stages.length >= 15) return;
    setStages([...stages, { ...DEFAULT_STAGE }]);
  };

  const handleUpdateStage = (idx: number, patch: Partial<Omit<WorkflowStage, 'id'>>) => {
    setStages((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  };

  const handleRemoveStage = (idx: number) => {
    setStages((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const draft: WorkflowDraft = { name, description, stages };
    const err = WorkflowService.validateDraft(draft);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    onCreateWorkflow(draft);
    setName('');
    setDescription('');
    setStages([
      {
        name: 'Discovery',
        description: 'Collect primary inputs and requirements.',
        preferredSpecialisation: 'Research Specialist',
        executionMode: 'sequential',
        requiresApproval: false,
      },
      {
        name: 'Supervision',
        description: 'Verify completeness and accuracy.',
        preferredSpecialisation: 'Quality Supervisor',
        executionMode: 'sequential',
        requiresApproval: false,
      },
    ]);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-50">Workflow Manager</h1>
        <p className="text-sm text-slate-400 mt-1">
          Build reusable multi-stage orchestration pipelines with sequential dependencies, parallel lanes, and safety approval gates.
        </p>
      </div>

      {/* Existing Reusable Workflows */}
      <div className="space-y-4">
        {workflows.map((wf) => (
          <section
            key={wf.id}
            className="bg-[#0D1322] border border-slate-800 rounded-xl p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <GitBranch className="w-4 h-4 text-blue-400 shrink-0" />
                  <h2 className="font-display text-base font-semibold text-slate-100">{wf.name}</h2>
                </div>
                <p className="text-sm text-slate-400 mt-1">{wf.description}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onApplyWorkflowToCommand(wf.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-md whitespace-nowrap"
                >
                  Use in Command Centre
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onRequestDeleteWorkflow(wf)}
                  aria-label={`Delete workflow ${wf.name}`}
                  className="p-1.5 text-slate-400 hover:text-red-400 rounded-md hover:bg-slate-800"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Stage Sequence Visualization */}
            <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {wf.stages.map((stg, idx) => (
                <div
                  key={stg.id}
                  className="bg-[#070B14] border border-slate-800/90 rounded-lg p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-500">
                    <span>0{idx + 1}</span>
                    <span className={stg.executionMode === 'parallel' ? 'text-violet-400' : 'text-blue-400'}>
                      {stg.executionMode}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-slate-100">{stg.name}</p>
                  <p className="text-xs text-slate-400">{stg.preferredSpecialisation}</p>
                  {stg.requiresApproval && (
                    <p className="text-xs text-amber-400 inline-flex items-center gap-1 pt-0.5">
                      <ShieldAlert className="w-3 h-3" />
                      Approval Gate
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Create New Reusable Workflow */}
      <form
        onSubmit={handleCreate}
        className="bg-[#0D1322] border border-slate-800 rounded-xl p-6 space-y-5"
      >
        <div className="border-b border-slate-800 pb-3">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Create Reusable Workflow
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Define an ordered sequence of specialist stages you can reuse across projects.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="wf-name" className="block text-xs font-medium text-slate-400 mb-1.5">
              Workflow Name
            </label>
            <input
              id="wf-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Technical RFC → Architecture → Security Review"
              className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="wf-desc" className="block text-xs font-medium text-slate-400 mb-1.5">
              Description
            </label>
            <input
              id="wf-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="When should this workflow be used?"
              className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-slate-300">
              Pipeline Stages ({stages.length})
            </h3>
            <button
              type="button"
              onClick={handleAddStage}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Stage
            </button>
          </div>

          <div className="space-y-3">
            {stages.map((stg, idx) => (
              <div
                key={idx}
                className="bg-[#070B14] border border-slate-800 rounded-lg p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
              >
                <div className="md:col-span-3">
                  <label className="block text-xs text-slate-500 mb-1">Stage {idx + 1} Name</label>
                  <input
                    type="text"
                    value={stg.name}
                    onChange={(e) => handleUpdateStage(idx, { name: e.target.value })}
                    placeholder="Stage title"
                    className="w-full bg-[#0D1322] border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs text-slate-500 mb-1">Preferred Specialist</label>
                  <select
                    value={stg.preferredSpecialisation}
                    onChange={(e) =>
                      handleUpdateStage(idx, { preferredSpecialisation: e.target.value })
                    }
                    className="w-full bg-[#0D1322] border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    {roleOptions.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="md:col-span-2">
                  <label className="block text-xs text-slate-500 mb-1">Mode</label>
                  <select
                    value={stg.executionMode}
                    onChange={(e) =>
                      handleUpdateStage(idx, {
                        executionMode: e.target.value as 'sequential' | 'parallel',
                      })
                    }
                    className="w-full bg-[#0D1322] border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                  >
                    <option value="sequential">Sequential</option>
                    <option value="parallel">Parallel</option>
                  </select>
                </div>
                <div className="md:col-span-3">
                  <label className="block text-xs text-slate-500 mb-1">Instructions</label>
                  <input
                    type="text"
                    value={stg.description}
                    onChange={(e) => handleUpdateStage(idx, { description: e.target.value })}
                    placeholder="Stage focus..."
                    className="w-full bg-[#0D1322] border border-slate-700 rounded-md px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </div>
                <div className="md:col-span-1 flex items-center justify-between md:justify-end gap-2">
                  <label className="inline-flex items-center gap-1 text-xs text-slate-400 cursor-pointer" title="Require safety approval">
                    <input
                      type="checkbox"
                      checked={Boolean(stg.requiresApproval)}
                      onChange={(e) =>
                        handleUpdateStage(idx, { requiresApproval: e.target.checked })
                      }
                      className="rounded border-slate-600 bg-slate-900"
                    />
                    <span className="md:sr-only">Gate</span>
                  </label>
                  {stages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveStage(idx)}
                      aria-label={`Remove stage ${idx + 1}`}
                      className="p-1 text-slate-500 hover:text-red-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <p role="alert" className="text-xs text-red-400">
            {error}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg whitespace-nowrap"
          >
            Save Workflow Template
          </button>
        </div>
      </form>
    </div>
  );
}
