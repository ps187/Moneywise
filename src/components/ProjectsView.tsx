import React, { useState } from 'react';
import { Brain, FolderPlus, Pencil, Trash2 } from 'lucide-react';
import type { MemoryItem, OrchestratedTask, Project, ProjectStatus } from '../types/nexus';

interface ProjectsViewProps {
  projects: Project[];
  activeProjectId: string;
  tasks: OrchestratedTask[];
  memoryItems: MemoryItem[];
  onSelectProject: (projectId: string) => void;
  onCreateProject: (name: string, objective: string) => void;
  onUpdateProject: (project: Project) => void;
  onRequestDeleteProject: (project: Project) => void;
  onOpenProjectMemory: (projectId: string) => void;
}

export function ProjectsView({
  projects,
  activeProjectId,
  tasks,
  memoryItems,
  onSelectProject,
  onCreateProject,
  onUpdateProject,
  onRequestDeleteProject,
  onOpenProjectMemory,
}: ProjectsViewProps) {
  const [name, setName] = useState('');
  const [objective, setObjective] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editObjective, setEditObjective] = useState('');
  const [editStatus, setEditStatus] = useState<ProjectStatus>('active');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Project name is required.');
      return;
    }
    if (!objective.trim()) {
      setError('Define a clear project objective.');
      return;
    }
    setError(null);
    onCreateProject(name.trim(), objective.trim());
    setName('');
    setObjective('');
  };

  const startEdit = (p: Project) => {
    setEditingId(p.id);
    setEditName(p.name);
    setEditObjective(p.objective);
    setEditStatus(p.status);
  };

  const saveEdit = (p: Project) => {
    if (!editName.trim() || !editObjective.trim()) return;
    onUpdateProject({
      ...p,
      name: editName.trim(),
      objective: editObjective.trim(),
      status: editStatus,
      updatedAt: new Date().toISOString(),
    });
    setEditingId(null);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-50">My Projects</h1>
          <p className="text-sm text-slate-400 mt-1">
            Each project maintains isolated memory, objectives, tasks, and approval history.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-400">
          {projects.length} total projects
        </span>
      </div>

      {/* Create Project Form */}
      <form
        onSubmit={handleCreate}
        className="bg-[#0D1322] border border-slate-800 rounded-xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <FolderPlus className="w-4 h-4 text-blue-400" />
          <h2 className="font-display text-base font-semibold text-slate-100">
            Create New Project
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-1">
            <label htmlFor="new-project-name" className="block text-xs font-medium text-slate-400 mb-1.5">
              Project Name
            </label>
            <input
              id="new-project-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Q3 Security Compliance Audit"
              className="w-full bg-[#070B14] border border-slate-700/80 rounded-lg px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="new-project-objective" className="block text-xs font-medium text-slate-400 mb-1.5">
              Primary Objective
            </label>
            <input
              id="new-project-objective"
              type="text"
              value={objective}
              onChange={(e) => setObjective(e.target.value)}
              placeholder="Describe the core outcome and constraints agents must respect..."
              className="w-full bg-[#070B14] border border-slate-700/80 rounded-lg px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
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
            className="px-4 py-2 text-sm font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors whitespace-nowrap"
          >
            Create Project
          </button>
        </div>
      </form>

      {/* Projects List */}
      <div className="bg-[#0D1322] border border-slate-800 rounded-xl divide-y divide-slate-800">
        {projects.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No projects yet. Create your first project above to start orchestrating tasks.
          </div>
        ) : (
          projects.map((p) => {
            const pTasks = tasks.filter((t) => t.projectId === p.id);
            const pMem = memoryItems.filter((m) => m.projectId === p.id);
            const isActive = p.id === activeProjectId;
            const isEditing = editingId === p.id;

            return (
              <div key={p.id} className="p-6">
                {isEditing ? (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <input
                        type="text"
                        aria-label="Edit project name"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                      />
                      <input
                        type="text"
                        aria-label="Edit project objective"
                        value={editObjective}
                        onChange={(e) => setEditObjective(e.target.value)}
                        className="md:col-span-2 bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <select
                        aria-label="Edit project status"
                        value={editStatus}
                        onChange={(e) => setEditStatus(e.target.value as ProjectStatus)}
                        className="bg-[#070B14] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200"
                      >
                        <option value="active">Active</option>
                        <option value="paused">Paused</option>
                        <option value="completed">Completed</option>
                        <option value="archived">Archived</option>
                      </select>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 rounded-md"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(p)}
                          className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-md"
                        >
                          Save Changes
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h3 className="font-display text-base font-semibold text-slate-100">
                          {p.name}
                        </h3>
                        <span className="text-xs text-slate-500" aria-hidden="true">·</span>
                        <span
                          className={`text-xs font-medium capitalize ${
                            p.status === 'active'
                              ? 'text-emerald-400'
                              : p.status === 'paused'
                                ? 'text-amber-400'
                                : 'text-slate-400'
                          }`}
                        >
                          {p.status}
                        </span>
                        {isActive && (
                          <>
                            <span className="text-xs text-slate-500" aria-hidden="true">·</span>
                            <span className="text-xs font-medium text-blue-400">Active Context</span>
                          </>
                        )}
                      </div>
                      <p className="text-sm text-slate-400 leading-relaxed max-w-3xl">
                        {p.objective}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums pt-0.5">
                        {pTasks.length} orchestrated tasks · {pMem.length} memory records
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onSelectProject(p.id)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          isActive
                            ? 'bg-blue-600/20 text-blue-300'
                            : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        {isActive ? 'Selected' : 'Set Active'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenProjectMemory(p.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white border border-slate-700 hover:border-slate-600 rounded-md whitespace-nowrap"
                      >
                        <Brain className="w-3.5 h-3.5" />
                        Memory
                      </button>
                      {p.status !== 'archived' && (
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          aria-label={`Edit project ${p.name}`}
                          className="p-1.5 text-slate-400 hover:text-slate-100 rounded-md hover:bg-slate-800"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRequestDeleteProject(p)}
                        aria-label={`Delete project ${p.name}`}
                        className="p-1.5 text-slate-400 hover:text-red-400 rounded-md hover:bg-slate-800"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
