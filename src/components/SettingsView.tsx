import React from 'react';
import { Cloud, LogIn, LogOut, RotateCcw, ShieldCheck } from 'lucide-react';
import type { UserWorkspaceSettings } from '../types/nexus';

interface SettingsViewProps {
  settings: UserWorkspaceSettings;
  userEmail: string | null;
  userDisplayName: string | null;
  authLoading: boolean;
  authError: string | null;
  storageMode: 'local' | 'cloud';
  onUpdateSettings: (patch: Partial<UserWorkspaceSettings>) => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
  onRequestResetLocal: () => void;
}

const SAFETY_TOGGLES: Array<{
  key: keyof Pick<
    UserWorkspaceSettings,
    | 'requireApprovalExternalComms'
    | 'requireApprovalPublish'
    | 'requireApprovalModifyFiles'
    | 'requireApprovalDeleteData'
    | 'requireApprovalExternalActions'
    | 'autoRunSupervisor'
  >;
  label: string;
  description: string;
}> = [
  {
    key: 'requireApprovalExternalComms',
    label: 'Require approval before sending external communications',
    description: 'Pause any subtask involving client emails, stakeholder broadcasts, or external outreach.',
  },
  {
    key: 'requireApprovalPublish',
    label: 'Require approval before publishing content',
    description: 'Gate public announcements, documentation releases, and production publications.',
  },
  {
    key: 'requireApprovalModifyFiles',
    label: 'Require approval before modifying important files',
    description: 'Require sign-off prior to schema migrations, repository writes, or configuration edits.',
  },
  {
    key: 'requireApprovalDeleteData',
    label: 'Require approval before deleting project data',
    description: 'Trigger an explicit confirmation gate before removing projects, agents, workflows, or memory records.',
  },
  {
    key: 'requireApprovalExternalActions',
    label: 'Require approval before executing consequential external actions',
    description: 'Hold high-impact external workflow stages until verified by the operator.',
  },
  {
    key: 'autoRunSupervisor',
    label: 'Prompt Quality Supervisor audit upon subtask completion',
    description: 'Keep Quality Supervisor quality checks highlighted before consolidating deliverables.',
  },
];

export function SettingsView({
  settings,
  userEmail,
  userDisplayName,
  authLoading,
  authError,
  storageMode,
  onUpdateSettings,
  onSignInGoogle,
  onSignOut,
  onRequestResetLocal,
}: SettingsViewProps) {
  return (
    <div className="space-y-8 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-50">Settings &amp; Safety</h1>
        <p className="text-sm text-slate-400 mt-1">
          Configure execution safety gates, persistent Firebase cloud synchronization, and operator preferences.
        </p>
      </div>

      {/* Cloud Persistence & Account Sync */}
      <section className="bg-[#0D1322] border border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Cloud className="w-4 h-4 text-blue-400" />
              <h2 className="font-display text-base font-semibold text-slate-100">
                Persistent Storage &amp; Cloud Sync
              </h2>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              {storageMode === 'cloud'
                ? `Signed in as ${userDisplayName || userEmail} (${userEmail}). All projects, agents, workflows, tasks, approvals, and project memory are synced in real time to Firebase Firestore.`
                : 'Currently storing state in your local browser workspace. Sign in with Google to persist and sync your NEXUS AI workspace across sessions and devices via Firebase Firestore.'}
            </p>
          </div>

          <div className="shrink-0">
            {storageMode === 'cloud' ? (
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignOut}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                disabled={authLoading}
                onClick={onSignInGoogle}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-500 rounded-lg whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                {authLoading ? 'Connecting...' : 'Sign in with Google'}
              </button>
            )}
          </div>
        </div>

        {authError && (
          <p role="alert" className="text-xs text-red-400">
            {authError}
          </p>
        )}
      </section>

      {/* Execution Safety Policy */}
      <section className="bg-[#0D1322] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-400" />
          <h2 className="font-display text-base font-semibold text-slate-100">
            Execution Safety Policies
          </h2>
        </div>

        <div className="divide-y divide-slate-800/80">
          {SAFETY_TOGGLES.map((item) => {
            const checked = Boolean(settings[item.key]);
            return (
              <div
                key={item.key}
                className="px-6 py-4 flex items-center justify-between gap-4"
              >
                <div className="space-y-0.5">
                  <label
                    htmlFor={`setting-${item.key}`}
                    className="text-sm font-medium text-slate-200 cursor-pointer"
                  >
                    {item.label}
                  </label>
                  <p className="text-xs text-slate-400">{item.description}</p>
                </div>
                <input
                  id={`setting-${item.key}`}
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => onUpdateSettings({ [item.key]: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-600 bg-slate-900 text-blue-600 focus:ring-blue-500 shrink-0 cursor-pointer"
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Local Workspace Maintenance */}
      {storageMode === 'local' && (
        <section className="bg-[#0D1322] border border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-slate-100">
              Reset Local Workspace
            </h2>
            <p className="text-xs text-slate-400">
              Restore the default example agents, workflows, and starter projects in your local browser storage.
            </p>
          </div>
          <button
            type="button"
            onClick={onRequestResetLocal}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-red-300 border border-red-500/40 hover:bg-red-950/40 rounded-lg whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Local Data
          </button>
        </section>
      )}
    </div>
  );
}
