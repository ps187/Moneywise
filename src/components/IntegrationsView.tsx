import React from 'react';
import {
  Ban,
  CheckCircle2,
  ExternalLink,
  Plug,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import type { IntegrationProviderRecord, NativeAiHealth } from '../types/nexus';
import { IntegrationService } from '../services/IntegrationService';

interface IntegrationsViewProps {
  nativeHealth: NativeAiHealth | null;
  checkingHealth: boolean;
  onRefreshHealth: () => void;
}

const TIER_META: Array<{
  tier: IntegrationProviderRecord['tier'];
  title: string;
  subtitle: string;
}> = [
  {
    tier: 'native_ai',
    title: '1. Native AI Runtime',
    subtitle:
      'Built-in server-side execution powered by Google AI Studio. Zero third-party API keys required.',
  },
  {
    tier: 'browser_handoff',
    title: '2. Browser Handoff Workspaces',
    subtitle:
      'Structured prompt preparation and manual result import for external AI web apps. Never misrepresents live API connections.',
  },
  {
    tier: 'api_integration',
    title: '3. External API Integrations (Modular Adapters)',
    subtitle:
      'Isolated backend provider slots ready for future authorised server-side integrations. Currently not connected.',
  },
  {
    tier: 'unavailable',
    title: '4. Unavailable Integrations',
    subtitle:
      'Capabilities explicitly unsupported by NEXUS AI to preserve security, transparency, and account integrity.',
  },
];

export function IntegrationsView({
  nativeHealth,
  checkingHealth,
  onRefreshHealth,
}: IntegrationsViewProps) {
  const records = IntegrationService.getProviderRegistry(nativeHealth);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-slate-50">
            Integration Manager
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Transparent connection status across every AI provider. NEXUS AI never fabricates external connections or requests third-party API keys in the browser.
          </p>
        </div>

        <button
          type="button"
          disabled={checkingHealth}
          onClick={onRefreshHealth}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checkingHealth ? 'animate-spin' : ''}`} />
          Verify Runtime Status
        </button>
      </div>

      <div className="space-y-6">
        {TIER_META.map((group) => {
          const items = records.filter((r) => r.tier === group.tier);
          return (
            <section
              key={group.tier}
              className="bg-[#0D1322] border border-slate-800 rounded-xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-800">
                <h2 className="font-display text-base font-semibold text-slate-100">
                  {group.title}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">{group.subtitle}</p>
              </div>

              <div className="divide-y divide-slate-800/80">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-4"
                  >
                    <div className="space-y-2 max-w-3xl">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <h3 className="font-display text-sm font-semibold text-slate-100">
                          {item.displayName}
                        </h3>
                        <span className="text-slate-600" aria-hidden="true">·</span>
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                            item.connectionStatus === 'native_ready'
                              ? 'text-emerald-400'
                              : item.connectionStatus === 'browser_handoff_only'
                                ? 'text-amber-400'
                                : item.connectionStatus === 'unavailable'
                                  ? 'text-red-400'
                                  : 'text-slate-400'
                          }`}
                        >
                          {item.connectionStatus === 'native_ready' && (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          )}
                          {item.connectionStatus === 'browser_handoff_only' && (
                            <ShieldAlert className="w-3.5 h-3.5" />
                          )}
                          {item.connectionStatus === 'not_connected' && (
                            <Plug className="w-3.5 h-3.5" />
                          )}
                          {item.connectionStatus === 'unavailable' && (
                            <Ban className="w-3.5 h-3.5" />
                          )}
                          {item.statusLabel}
                        </span>
                      </div>

                      <p className="text-sm text-slate-300 leading-relaxed">{item.description}</p>
                      <p className="text-xs text-slate-400 leading-relaxed">
                        <span className="text-slate-500 font-medium">Connection truth: </span>
                        {item.honestyDisclosure}
                      </p>
                      <p className="text-xs text-slate-500">
                        Capabilities: {item.capabilities.join(' · ')}
                      </p>
                    </div>

                    {item.handoffUrl && item.tier === 'browser_handoff' && (
                      <a
                        href={item.handoffUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap shrink-0 self-start"
                      >
                        Open External Workspace
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
