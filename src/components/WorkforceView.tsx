import React, { useState } from 'react';
import { Pencil, Plus, Power, ShieldCheck, Trash2, X } from 'lucide-react';
import type {
  AgentProfile,
  ExecutionMethod,
  ProviderName,
} from '../types/nexus';
import {
  AgentService,
  ROLE_RESPONSIBILITY_PRESETS,
  type AgentInputDraft,
} from '../services/AgentService';

interface WorkforceViewProps {
  agents: AgentProfile[];
  nativeAiAvailable: boolean;
  onCreateAgent: (draft: AgentInputDraft) => void;
  onUpdateAgent: (agent: AgentProfile, updates: Partial<AgentInputDraft>) => void;
  onToggleAgent: (agent: AgentProfile) => void;
  onRequestDeleteAgent: (agent: AgentProfile) => void;
}

const EMPTY_DRAFT: AgentInputDraft = {
  name: '',
  provider: 'Gemini',
  specialisation: '',
  description: '',
  responsibilities: [],
  capabilities: [],
  restrictions: [],
  preferredExecutionMethod: 'native_ai',
  systemInstructions: '',
  enabled: true,
};

function connectionLabel(status: AgentProfile['connectionStatus']): { text: string; cls: string } {
  switch (status) {
    case 'native_ready':
      return { text: 'Native AI Ready', cls: 'text-emerald-400' };
    case 'browser_handoff_only':
      return { text: 'Browser Handoff Profile', cls: 'text-amber-400' };
    case 'not_connected':
      return { text: 'API Not Connected', cls: 'text-slate-400' };
    default:
      return { text: 'Unavailable', cls: 'text-red-400' };
  }
}

export function WorkforceView({
  agents,
  nativeAiAvailable,
  onCreateAgent,
  onUpdateAgent,
  onToggleAgent,
  onRequestDeleteAgent,
}: WorkforceViewProps) {
  const [activeTab, setActiveTab] = useState<'registry' | 'roles'>('registry');
  const [formOpen, setFormOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<AgentProfile | null>(null);
  const [draft, setDraft] = useState<AgentInputDraft>(EMPTY_DRAFT);
  const [respInput, setRespInput] = useState('');
  const [capInput, setCapInput] = useState('');
  const [restInput, setRestInput] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  // Role Manager inline state
  const [selectedRoleAgentId, setSelectedRoleAgentId] = useState<string>(agents[0]?.id || '');
  const [newRoleItem, setNewRoleItem] = useState('');
  const [newRestrictionItem, setNewRestrictionItem] = useState('');

  const selectedRoleAgent =
    agents.find((a) => a.id === selectedRoleAgentId) || agents[0] || null;

  const openCreateForm = () => {
    setEditingAgent(null);
    setDraft(EMPTY_DRAFT);
    setRespInput('');
    setCapInput('');
    setRestInput('');
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (agent: AgentProfile) => {
    setEditingAgent(agent);
    setDraft({
      name: agent.name,
      provider: agent.provider,
      specialisation: agent.specialisation,
      description: agent.description,
      responsibilities: [...agent.responsibilities],
      capabilities: [...agent.capabilities],
      restrictions: [...agent.restrictions],
      preferredExecutionMethod: agent.preferredExecutionMethod,
      systemInstructions: agent.systemInstructions,
      enabled: agent.enabled,
    });
    setRespInput(agent.responsibilities.join(', '));
    setCapInput(agent.capabilities.join(', '));
    setRestInput(agent.restrictions.join('\n'));
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveAgent = (e: React.FormEvent) => {
    e.preventDefault();
    const compiled: AgentInputDraft = {
      ...draft,
      responsibilities: respInput
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
      capabilities: capInput
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
      restrictions: restInput
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };

    const validationError = AgentService.validateDraft(compiled);
    if (validationError) {
      setFormError(validationError);
      return;
    }

    if (editingAgent) {
      onUpdateAgent(editingAgent, compiled);
    } else {
      onCreateAgent(compiled);
    }
    setFormOpen(false);
    setEditingAgent(null);
    setFormError(null);
  };

  const handleAddRoleResponsibility = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoleAgent || !newRoleItem.trim()) return;
    if (selectedRoleAgent.responsibilities.includes(newRoleItem.trim())) return;
    onUpdateAgent(selectedRoleAgent, {
      responsibilities: [...selectedRoleAgent.responsibilities, newRoleItem.trim()],
    });
    setNewRoleItem('');
  };

  const handleRemoveRoleResponsibility = (item: string) => {
    if (!selectedRoleAgent) return;
    onUpdateAgent(selectedRoleAgent, {
      responsibilities: selectedRoleAgent.responsibilities.filter((r) => r !== item),
    });
  };

  const handleAddRestriction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRoleAgent || !newRestrictionItem.trim()) return;
    onUpdateAgent(selectedRoleAgent, {
      restrictions: [...selectedRoleAgent.restrictions, newRestrictionItem.trim()],
    });
    setNewRestrictionItem('');
  };

  const handleRemoveRestriction = (item: string) => {
    if (!selectedRoleAgent) return;
    onUpdateAgent(selectedRoleAgent, {
      restrictions: selectedRoleAgent.restrictions.filter((r) => r !== item),
    });
  };

  const handleApplyPreset = (presetName: string) => {
    if (!selectedRoleAgent) return;
    const presetItems = ROLE_RESPONSIBILITY_PRESETS[presetName];
    if (!presetItems) return;
    const merged = Array.from(new Set([...selectedRoleAgent.responsibilities, ...presetItems])).slice(
      0,
      20
    );
    onUpdateAgent(selectedRoleAgent, { responsibilities: merged });
  };

  const isExternalProvider =
    draft.provider === 'Perplexity' ||
    draft.provider === 'Claude' ||
    draft.provider === 'ChatGPT';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-50">AI Workforce</h1>
          <p className="text-sm text-slate-400 mt-1">
            Register specialist profiles, define granular responsibilities, and verify honest provider execution methods.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center p-1 bg-[#0D1322] border border-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('registry')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'registry'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Agent Registry
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('roles')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                activeTab === 'roles'
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Role Manager
            </button>
          </div>

          {activeTab === 'registry' && (
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Register Agent
            </button>
          )}
        </div>
      </div>

      {/* Create / Edit Agent Form */}
      {formOpen && (
        <form
          onSubmit={handleSaveAgent}
          className="bg-[#0D1322] border border-blue-500/40 rounded-xl p-6 space-y-5"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="font-display text-base font-semibold text-slate-100">
              {editingAgent ? `Edit Agent: ${editingAgent.name}` : 'Register New AI Specialist'}
            </h2>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              aria-label="Close agent form"
              className="p-1 text-slate-400 hover:text-slate-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="agent-name" className="block text-xs font-medium text-slate-400 mb-1.5">
                Agent Name
              </label>
              <input
                id="agent-name"
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="e.g. Security Auditor"
                className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="agent-provider" className="block text-xs font-medium text-slate-400 mb-1.5">
                Provider
              </label>
              <select
                id="agent-provider"
                value={draft.provider}
                onChange={(e) => {
                  const p = e.target.value as ProviderName;
                  const method: ExecutionMethod =
                    p === 'Gemini' || p === 'Custom' ? 'native_ai' : 'browser_handoff';
                  setDraft({ ...draft, provider: p, preferredExecutionMethod: method });
                }}
                className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              >
                <option value="Gemini">Gemini (Google AI Studio Native)</option>
                <option value="Perplexity">Perplexity (Browser Handoff Profile)</option>
                <option value="Claude">Claude (Browser Handoff Profile)</option>
                <option value="ChatGPT">ChatGPT (Browser Handoff Profile)</option>
                <option value="Custom">Custom (Native Runtime Profile)</option>
              </select>
            </div>

            <div>
              <label htmlFor="agent-execution" className="block text-xs font-medium text-slate-400 mb-1.5">
                Execution Method
              </label>
              <select
                id="agent-execution"
                value={draft.preferredExecutionMethod}
                onChange={(e) =>
                  setDraft({ ...draft, preferredExecutionMethod: e.target.value as ExecutionMethod })
                }
                className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              >
                {!isExternalProvider && (
                  <option value="native_ai">
                    Native AI ({nativeAiAvailable ? 'Ready' : 'Runtime Unavailable'})
                  </option>
                )}
                <option value="browser_handoff">Browser Handoff (Manual External Workspace)</option>
                <option value="api_unconfigured">External API Adapter (Not Connected)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="agent-spec" className="block text-xs font-medium text-slate-400 mb-1.5">
                Specialisation
              </label>
              <input
                id="agent-spec"
                type="text"
                value={draft.specialisation}
                onChange={(e) => setDraft({ ...draft, specialisation: e.target.value })}
                placeholder="e.g. Threat Modeling & Compliance"
                className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="agent-desc" className="block text-xs font-medium text-slate-400 mb-1.5">
                Profile Description
              </label>
              <input
                id="agent-desc"
                type="text"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Concise summary of when the router should pick this specialist..."
                className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="agent-resp" className="block text-xs font-medium text-slate-400 mb-1.5">
                Assigned Responsibilities (comma-separated)
              </label>
              <input
                id="agent-resp"
                type="text"
                value={respInput}
                onChange={(e) => setRespInput(e.target.value)}
                placeholder="Threat modeling, Access control audit, Dependency review"
                className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="agent-caps" className="block text-xs font-medium text-slate-400 mb-1.5">
                Routing Capabilities (comma-separated)
              </label>
              <input
                id="agent-caps"
                type="text"
                value={capInput}
                onChange={(e) => setCapInput(e.target.value)}
                placeholder="security_audit, architecture, analysis"
                className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="agent-instructions" className="block text-xs font-medium text-slate-400 mb-1.5">
                Custom System Instructions
              </label>
              <textarea
                id="agent-instructions"
                rows={4}
                value={draft.systemInstructions}
                onChange={(e) => setDraft({ ...draft, systemInstructions: e.target.value })}
                placeholder="Define persona, output structure, verification expectations, and tone..."
                className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="agent-restrictions" className="block text-xs font-medium text-slate-400 mb-1.5">
                Restrictions &amp; Safety Guardrails (one per line)
              </label>
              <textarea
                id="agent-restrictions"
                rows={4}
                value={restInput}
                onChange={(e) => setRestInput(e.target.value)}
                placeholder="Never fabricate citations&#10;Require approval before external publishing"
                className="w-full bg-[#070B14] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {formError && (
            <p role="alert" className="text-xs text-red-400">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="px-4 py-2 text-xs font-medium text-slate-300 bg-slate-800 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg"
            >
              {editingAgent ? 'Save Agent Profile' : 'Create Agent Profile'}
            </button>
          </div>
        </form>
      )}

      {activeTab === 'registry' ? (
        <div className="bg-[#0D1322] border border-slate-800 rounded-xl divide-y divide-slate-800">
          {agents.map((agent) => {
            const status = connectionLabel(agent.connectionStatus);
            return (
              <div
                key={agent.id}
                className={`p-6 transition-opacity ${agent.enabled ? 'opacity-100' : 'opacity-60'}`}
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-2 min-w-0 max-w-4xl">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      <h3 className="font-display text-base font-semibold text-slate-100">
                        {agent.name}
                      </h3>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className="text-xs font-medium text-blue-300">{agent.provider}</span>
                      <span className="text-slate-600" aria-hidden="true">·</span>
                      <span className={`text-xs font-medium ${status.cls}`}>{status.text}</span>
                      {!agent.enabled && (
                        <>
                          <span className="text-slate-600" aria-hidden="true">·</span>
                          <span className="text-xs text-slate-500">Disabled</span>
                        </>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 font-medium">{agent.specialisation}</p>
                    <p className="text-sm text-slate-400 leading-relaxed">{agent.description}</p>

                    <div className="pt-2 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                      <div>
                        <p className="text-slate-500 font-medium mb-1">Responsibilities</p>
                        <p className="text-slate-300 leading-relaxed">
                          {agent.responsibilities.length > 0
                            ? agent.responsibilities.join(' · ')
                            : 'None assigned'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 font-medium mb-1">Capabilities</p>
                        <p className="text-slate-300 font-mono leading-relaxed">
                          {agent.capabilities.length > 0
                            ? agent.capabilities.join(', ')
                            : 'General'}
                        </p>
                      </div>
                      <div>
                        <p className="text-slate-500 font-medium mb-1">Restrictions</p>
                        <p className="text-slate-400 leading-relaxed">
                          {agent.restrictions.length > 0
                            ? agent.restrictions.join(' · ')
                            : 'Standard safety policy'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleAgent(agent)}
                      aria-label={`${agent.enabled ? 'Disable' : 'Enable'} ${agent.name}`}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        agent.enabled
                          ? 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                          : 'bg-emerald-600/20 text-emerald-300 hover:bg-emerald-600/30'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      {agent.enabled ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditForm(agent)}
                      aria-label={`Edit ${agent.name}`}
                      className="p-2 text-slate-400 hover:text-slate-100 rounded-md hover:bg-slate-800"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRequestDeleteAgent(agent)}
                      aria-label={`Delete ${agent.name}`}
                      className="p-2 text-slate-400 hover:text-red-400 rounded-md hover:bg-slate-800"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Role Manager View */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-4 bg-[#0D1322] border border-slate-800 rounded-xl divide-y divide-slate-800">
            <div className="px-5 py-3.5">
              <h2 className="font-display text-sm font-semibold text-slate-200">
                Select Specialist Role
              </h2>
            </div>
            {agents.map((agent) => {
              const active = selectedRoleAgent?.id === agent.id;
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => setSelectedRoleAgentId(agent.id)}
                  className={`w-full text-left px-5 py-4 transition-colors ${
                    active ? 'bg-blue-600/15' : 'hover:bg-slate-800/40'
                  }`}
                >
                  <p className={`text-sm font-medium ${active ? 'text-blue-300' : 'text-slate-200'}`}>
                    {agent.name}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {agent.provider} · {agent.responsibilities.length} responsibilities
                  </p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-8 bg-[#0D1322] border border-slate-800 rounded-xl p-6 space-y-6">
            {selectedRoleAgent ? (
              <>
                <div className="border-b border-slate-800 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-100">
                      {selectedRoleAgent.name} — Responsibility Matrix
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      {selectedRoleAgent.specialisation} · {selectedRoleAgent.provider}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {Object.keys(ROLE_RESPONSIBILITY_PRESETS).map((presetKey) => (
                      <button
                        key={presetKey}
                        type="button"
                        onClick={() => handleApplyPreset(presetKey)}
                        className="px-2.5 py-1 text-xs text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap"
                      >
                        + {presetKey.split(' ')[0]} Preset
                      </button>
                    ))}
                  </div>
                </div>

                {/* Responsibilities Editor */}
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-200">
                    Assigned Responsibilities ({selectedRoleAgent.responsibilities.length}/20)
                  </h3>
                  <ul className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-[#070B14]/60">
                    {selectedRoleAgent.responsibilities.length === 0 ? (
                      <li className="px-4 py-3 text-xs text-slate-500">
                        No responsibilities assigned yet.
                      </li>
                    ) : (
                      selectedRoleAgent.responsibilities.map((resp) => (
                        <li
                          key={resp}
                          className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm text-slate-200"
                        >
                          <span>{resp}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveRoleResponsibility(resp)}
                            aria-label={`Remove responsibility ${resp}`}
                            className="text-xs text-slate-500 hover:text-red-400"
                          >
                            Remove
                          </button>
                        </li>
                      ))
                    )}
                  </ul>

                  <form onSubmit={handleAddRoleResponsibility} className="flex gap-2">
                    <label htmlFor="add-responsibility-input" className="sr-only">
                      Add new responsibility
                    </label>
                    <input
                      id="add-responsibility-input"
                      type="text"
                      value={newRoleItem}
                      onChange={(e) => setNewRoleItem(e.target.value)}
                      placeholder="Add responsibility (e.g. Source verification, API contract review)..."
                      className="flex-1 bg-[#070B14] border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-lg whitespace-nowrap"
                    >
                      Add Responsibility
                    </button>
                  </form>
                </div>

                {/* Restrictions Editor */}
                <div className="space-y-3 pt-4 border-t border-slate-800">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-violet-400" />
                    <h3 className="text-sm font-semibold text-slate-200">
                      Role Restrictions &amp; Boundaries ({selectedRoleAgent.restrictions.length}/20)
                    </h3>
                  </div>
                  <ul className="divide-y divide-slate-800/80 border border-slate-800 rounded-lg bg-[#070B14]/60">
                    {selectedRoleAgent.restrictions.map((rest) => (
                      <li
                        key={rest}
                        className="px-4 py-2.5 flex items-center justify-between gap-3 text-sm text-slate-300"
                      >
                        <span>{rest}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveRestriction(rest)}
                          aria-label={`Remove restriction ${rest}`}
                          className="text-xs text-slate-500 hover:text-red-400"
                        >
                          Remove
                        </button>
                      </li>
                    ))}
                  </ul>
                  <form onSubmit={handleAddRestriction} className="flex gap-2">
                    <label htmlFor="add-restriction-input" className="sr-only">
                      Add role restriction
                    </label>
                    <input
                      id="add-restriction-input"
                      type="text"
                      value={newRestrictionItem}
                      onChange={(e) => setNewRestrictionItem(e.target.value)}
                      placeholder="Add boundary rule (e.g. Never estimate financials without project baseline)..."
                      className="flex-1 bg-[#070B14] border border-slate-700 rounded-lg px-3.5 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg whitespace-nowrap"
                    >
                      Add Restriction
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-400">Register an agent first to configure roles.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
