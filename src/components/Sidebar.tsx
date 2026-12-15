import React from 'react';
import {
  Activity,
  Bot,
  Brain,
  FolderKanban,
  GitBranch,
  LayoutDashboard,
  Plug,
  Route,
  Settings,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/nexus';

interface SidebarProps {
  activeSection: NavSection;
  onSelect: (section: NavSection) => void;
  pendingApprovalCount: number;
  activeTaskCount: number;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'command-centre', label: 'Command Centre', icon: LayoutDashboard },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'workforce', label: 'AI Workforce', icon: Bot },
  { id: 'router', label: 'Task Router', icon: Route },
  { id: 'workflows', label: 'Workflows', icon: GitBranch },
  { id: 'activity', label: 'Activity Monitor', icon: Activity },
  { id: 'integrations', label: 'Integrations', icon: Plug },
  { id: 'memory', label: 'Memory', icon: Brain },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({
  activeSection,
  onSelect,
  pendingApprovalCount,
  activeTaskCount,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const content = (
    <div className="flex flex-col h-full bg-[#0D1322] border-r border-slate-800/80 w-64 shrink-0">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center shrink-0">
            <span className="font-display font-bold text-xs text-white tracking-tight">NX</span>
          </div>
          <span className="font-display font-bold text-base text-slate-50 tracking-tight whitespace-nowrap">
            NEXUS AI
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-400 hover:text-slate-100 rounded-md"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="Primary workspace navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          const count =
            item.id === 'command-centre' && pendingApprovalCount > 0
              ? pendingApprovalCount
              : item.id === 'router' && activeTaskCount > 0
                ? activeTaskCount
                : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600/15 text-blue-300'
                  : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${isActive ? 'text-blue-400' : 'text-slate-500'}`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {count !== null && (
                <span
                  className={`font-mono tabular-nums text-xs ${
                    item.id === 'command-centre' ? 'text-amber-400' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-slate-800/80 text-xs text-slate-500">
        <p className="text-slate-400 font-medium">Personal Orchestration</p>
        <p className="mt-0.5">Multi-agent routing &amp; safety layer</p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:flex h-screen sticky top-0 shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full">{content}</aside>
        </div>
      )}
    </>
  );
}
