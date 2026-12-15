import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  ActivityLogEntry,
  AgentProfile,
  OrchestratedTask,
  Project,
} from '../types/nexus';

interface ActivityMonitorViewProps {
  tasks: OrchestratedTask[];
  agents: AgentProfile[];
  projects: Project[];
  activityLogs: ActivityLogEntry[];
  onOpenTask: (taskId: string) => void;
}

type FilterTab = 'all' | 'active' | 'waiting' | 'completed' | 'failed';

function classifyTaskBucket(task: OrchestratedTask): Exclude<FilterTab, 'all'> {
  if (task.status === 'completed') return 'completed';
  if (task.status === 'failed') return 'failed';
  if (
    task.status === 'waiting_handoff' ||
    task.status === 'awaiting_approval' ||
    task.status === 'needs_revision'
  ) {
    return 'waiting';
  }
  return 'active';
}

export function ActivityMonitorView({
  tasks,
  agents,
  projects,
  activityLogs,
  onOpenTask,
}: ActivityMonitorViewProps) {
  const [filter, setFilter] = useState<FilterTab>('all');

  const taskCounts = useMemo(() => {
    const counts = { active: 0, waiting: 0, completed: 0, failed: 0 };
    for (const t of tasks) {
      counts[classifyTaskBucket(t)]++;
    }
    return counts;
  }, [tasks]);

  const statusChartData = useMemo(
    () => [
      { name: 'Active', count: taskCounts.active, fill: '#3B82F6' },
      { name: 'Waiting', count: taskCounts.waiting, fill: '#F59E0B' },
      { name: 'Completed', count: taskCounts.completed, fill: '#10B981' },
      { name: 'Failed', count: taskCounts.failed, fill: '#EF4444' },
    ],
    [taskCounts]
  );

  const agentWorkloadData = useMemo(() => {
    const shorten = (raw: string) =>
      raw
        .replace(' Specialist', '')
        .replace('Strategic Planner', 'Strategy')
        .replace('Quality Supervisor', 'Supervisor')
        .slice(0, 14);
    const map = new Map<string, { name: string; completed: number; pending: number }>();
    for (const a of agents) {
      map.set(a.name, { name: shorten(a.name), completed: 0, pending: 0 });
    }
    for (const task of tasks) {
      for (const st of task.subtasks) {
        const entry = map.get(st.assignedAgentName) || {
          name: shorten(st.assignedAgentName),
          completed: 0,
          pending: 0,
        };
        if (st.status === 'completed') {
          entry.completed += 1;
        } else {
          entry.pending += 1;
        }
        map.set(st.assignedAgentName, entry);
      }
    }
    return Array.from(map.values());
  }, [agents, tasks]);

  const filteredTasks = useMemo(() => {
    if (filter === 'all') return tasks;
    return tasks.filter((t) => classifyTaskBucket(t) === filter);
  }, [tasks, filter]);

  const sortedLogs = useMemo(
    () => [...activityLogs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [activityLogs]
  );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-50">Activity Monitor</h1>
        <p className="text-sm text-slate-400 mt-1">
          Real-time operational overview of active, waiting, completed, and failed orchestration work alongside immutable execution logs.
        </p>
      </div>

      {/* 4-column Task State Summary */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-800 rounded-xl bg-[#0D1322] divide-y lg:divide-y-0 lg:divide-x divide-slate-800">
        <div className="p-5">
          <p className="text-xs text-slate-400">Active Tasks</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-blue-400">
            {taskCounts.active}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-400">Waiting (Handoff / Approval)</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-amber-400">
            {taskCounts.waiting}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-400">Completed Tasks</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-emerald-400">
            {taskCounts.completed}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-slate-400">Failed Tasks</p>
          <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-red-400">
            {taskCounts.failed}
          </p>
        </div>
      </section>

      {/* High-Quality Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-[#0D1322] border border-slate-800 rounded-xl p-6 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-100">
              Task Pipeline Distribution
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Count of orchestrated tasks grouped by current lifecycle state.
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusChartData} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="name"
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={{ stroke: '#1E293B' }}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0D1322',
                    borderColor: '#334155',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F8FAFC',
                  }}
                />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={48}>
                  {statusChartData.map((entry, idx) => (
                    <Cell key={idx} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-[#0D1322] border border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Agent Activity &amp; Subtask Load
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Completed versus open subtasks assigned across your registered workforce.
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-400 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" aria-hidden="true" />
                Completed
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-violet-500 inline-block" aria-hidden="true" />
                Open
              </span>
            </div>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={agentWorkloadData}
                margin={{ top: 8, right: 12, left: -18, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis
                  dataKey="name"
                  interval={0}
                  stroke="#94A3B8"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#1E293B' }}
                />
                <YAxis
                  allowDecimals={false}
                  stroke="#94A3B8"
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148, 163, 184, 0.08)' }}
                  contentStyle={{
                    backgroundColor: '#0D1322',
                    borderColor: '#334155',
                    borderRadius: 8,
                    fontSize: 12,
                    color: '#F8FAFC',
                  }}
                />
                <Bar dataKey="completed" name="Completed" stackId="a" fill="#10B981" maxBarSize={40} />
                <Bar
                  dataKey="pending"
                  name="Open / Waiting"
                  stackId="a"
                  fill="#8B5CF6"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={40}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Filterable Task Queue */}
      <section className="bg-[#0D1322] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-slate-100">Task Status Queue</h2>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#070B14] border border-slate-800 rounded-lg">
            {(['all', 'active', 'waiting', 'completed', 'failed'] as FilterTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`px-3 py-1 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap ${
                  filter === tab
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3 px-6 font-medium">Task</th>
                <th className="py-3 px-4 font-medium">Project</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Subtasks</th>
                <th className="py-3 px-6 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {filteredTasks.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-6 text-center text-xs text-slate-500">
                    No tasks match the &ldquo;{filter}&rdquo; filter.
                  </td>
                </tr>
              ) : (
                filteredTasks.map((task) => {
                  const proj = projects.find((p) => p.id === task.projectId);
                  const done = task.subtasks.filter((s) => s.status === 'completed').length;
                  return (
                    <tr key={task.id} className="hover:bg-slate-800/20">
                      <td className="py-3.5 px-6 text-slate-100 font-medium">{task.title}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-400">{proj?.name || '—'}</td>
                      <td className="py-3.5 px-4 text-xs capitalize text-slate-300">
                        {task.status.replace(/_/g, ' ')}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-right text-slate-300">
                        {done}/{task.subtasks.length}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => onOpenTask(task.id)}
                          className="text-xs font-medium text-blue-400 hover:text-blue-300 whitespace-nowrap"
                        >
                          Open
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Immutable Execution Audit Log */}
      <section className="bg-[#0D1322] border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-slate-100">Execution History Log</h2>
          <span className="text-xs font-mono tabular-nums text-slate-400">
            {sortedLogs.length} events
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3 px-6 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">Agent / Layer</th>
                <th className="py-3 px-4 font-medium">Event</th>
                <th className="py-3 px-4 font-medium">Outcome</th>
                <th className="py-3 px-6 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-xs">
              {sortedLogs.map((log) => (
                <tr key={log.id} className="hover:bg-slate-800/20">
                  <td className="py-3 px-6 font-mono tabular-nums text-slate-400 whitespace-nowrap">
                    {new Date(log.createdAt).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </td>
                  <td className="py-3 px-4 text-slate-200 font-medium whitespace-nowrap">
                    {log.agentName}
                  </td>
                  <td className="py-3 px-4 text-slate-400 capitalize whitespace-nowrap">
                    {log.eventType.replace(/_/g, ' ')}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={
                        log.status === 'completed'
                          ? 'text-emerald-400'
                          : log.status === 'waiting'
                            ? 'text-amber-400'
                            : log.status === 'failed'
                              ? 'text-red-400'
                              : 'text-blue-400'
                      }
                    >
                      {log.status}
                    </span>
                  </td>
                  <td className="py-3 px-6 text-slate-300 leading-relaxed">{log.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
