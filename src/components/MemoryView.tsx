import React, { useMemo, useState } from 'react';
import { FileUp, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { MemoryCategory, MemoryItem, Project } from '../types/nexus';
import {
  MEMORY_CATEGORY_LABELS,
  MemoryService,
  type MemoryDraft,
} from '../services/MemoryService';

interface MemoryViewProps {
  projects: Project[];
  activeProjectId: string;
  onSelectProject: (projectId: string) => void;
  memoryItems: MemoryItem[];
  onCreateMemory: (draft: MemoryDraft) => void;
  onUpdateMemory: (item: MemoryItem) => void;
  onRequestDeleteMemory: (item: MemoryItem) => void;
}

const CATEGORIES: MemoryCategory[] = [
  'objective',
  'requirement',
  'decision',
  'document',
  'completed_task',
  'agent_output',
];

export function MemoryView({
  projects,
  activeProjectId,
  onSelectProject,
  memoryItems,
  onCreateMemory,
  onUpdateMemory,
  onRequestDeleteMemory,
}: MemoryViewProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | MemoryCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('requirement');
  const [content, setContent] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<MemoryCategory>('requirement');
  const [editContent, setEditContent] = useState('');

  const scopedMemory = useMemo(() => {
    const byProject = MemoryService.getProjectMemory(memoryItems, activeProjectId);
    return byProject.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.content.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [memoryItems, activeProjectId, categoryFilter, searchQuery]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const draft: MemoryDraft = {
      projectId: activeProjectId,
      category,
      title,
      content,
      sourceAgent: 'Operator',
    };
    const err = MemoryService.validateDraft(draft);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    onCreateMemory(draft);
    setTitle('');
    setContent('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 150_000) {
      setFormError('Text documents must be under 150 KB for project memory indexing.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (text.trim()) {
        setCategory('document');
        setTitle(file.name.slice(0, 180));
        setContent(text.slice(0, 15000));
        setFormError(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const startEdit = (item: MemoryItem) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditCategory(item.category);
    setEditContent(item.content);
  };

  const saveEdit = (item: MemoryItem) => {
    if (!editTitle.trim() || !editContent.trim()) return;
    onUpdateMemory({
      ...item,
      title: editTitle.trim(),
      category: editCategory,
      content: editContent.trim(),
      updatedAt: new Date().toISOString(),
    });
    setEditingId(null);
  };

  const activeProject = projects.find((p) => p.id === activeProjectId);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-50">Project Memory</h1>
          <p className="text-sm text-slate-400 mt-1">
            Isolated per-project memory injected into routing and agent briefs. Editing or deleting memory stays strictly scoped to the selected project.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label htmlFor="memory-project-select" className="text-xs text-slate-400 whitespace-nowrap">
            Isolated Project
          </label>
          <select
            id="memory-project-select"
            value={activeProjectId}
            onChange={(e) => onSelectProject(e.target.value)}
            className="bg-[#0D1322] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:border-blue-500 focus:outline-none max-w-[240px]"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Add Memory / Upload Document Form */}
      <form
        onSubmit={handleCreate}
        className="bg-[#0D1322] border border-slate-800 rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-blue-400" />
            <h2 className="font-display text-base font-semibold text-slate-100">
              Record Project Memory ({activeProject?.name || 'Selected Project'})
            </h2>
          </div>

          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-md cursor-pointer whitespace-nowrap self-start sm:self-auto">
            <FileUp className="w-3.5 h-3.5" />
            Import Text / Markdown Document
            <input
              type="file"
              accept=".txt,.md,.json,.csv"
              onChange={handleFileUpload}
              className="sr-only"
            />
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label htmlFor="mem-title" className="block text-xs text-slate-400 mb-1.5">
              Title
            </label>
            <input
              id="mem-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. API Backward Compatibility Requirement"
              className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="mem-category" className="block text-xs text-slate-400 mb-1.5">
              Memory Category
            </label>
            <select
              id="mem-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as MemoryCategory)}
              className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {MEMORY_CATEGORY_LABELS[c]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="mem-content" className="block text-xs text-slate-400 mb-1.5">
            Memory Content
          </label>
          <textarea
            id="mem-content"
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Record decisions, non-negotiable constraints, uploaded specifications, or verified agent findings..."
            className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
          />
        </div>

        {formError && (
          <p role="alert" className="text-xs text-red-400">
            {formError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg whitespace-nowrap"
          >
            Store in Project Memory
          </button>
        </div>
      </form>

      {/* Filter & Search Bar + Memory Records */}
      <section className="bg-[#0D1322] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#070B14] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                categoryFilter === 'all'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              All
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategoryFilter(c)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  categoryFilter === c
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {MEMORY_CATEGORY_LABELS[c]}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <label htmlFor="memory-search" className="sr-only">
              Search project memory
            </label>
            <input
              id="memory-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search memory..."
              className="w-full bg-[#070B14] border border-slate-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
            />
          </div>
        </div>

        {scopedMemory.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-400">
            No memory items match the current project and filter.
          </div>
        ) : (
          <div className="divide-y divide-slate-800/80">
            {scopedMemory.map((item) => {
              const isEditing = editingId === item.id;
              return (
                <div key={item.id} className="p-6">
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <input
                          type="text"
                          aria-label="Edit memory title"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="md:col-span-2 bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                        />
                        <select
                          aria-label="Edit memory category"
                          value={editCategory}
                          onChange={(e) => setEditCategory(e.target.value as MemoryCategory)}
                          className="bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                        >
                          {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {MEMORY_CATEGORY_LABELS[c]}
                            </option>
                          ))}
                        </select>
                      </div>
                      <textarea
                        rows={4}
                        aria-label="Edit memory content"
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-slate-800 rounded-md"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => saveEdit(item)}
                          className="px-3.5 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-md"
                        >
                          Save Memory
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0 max-w-4xl">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-400">
                          <span className="text-blue-400 font-medium">
                            {MEMORY_CATEGORY_LABELS[item.category]}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Source: {item.sourceAgent || 'Operator'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            Updated {new Date(item.updatedAt).toLocaleDateString()}
                          </span>
                        </div>
                        <h3 className="font-display text-sm font-semibold text-slate-100">
                          {item.title}
                        </h3>
                        <p className="text-sm text-slate-300 whitespace-pre-wrap leading-relaxed">
                          {item.content}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          aria-label={`Edit memory ${item.title}`}
                          className="p-1.5 text-slate-400 hover:text-slate-100 rounded-md hover:bg-slate-800"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteMemory(item)}
                          aria-label={`Delete memory ${item.title}`}
                          className="p-1.5 text-slate-400 hover:text-red-400 rounded-md hover:bg-slate-800"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
