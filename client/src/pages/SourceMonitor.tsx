import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  RefreshCw,
  Clock,
  Database,
  BarChart2,
  Zap,
} from 'lucide-react';

interface SourceDoc {
  _id: string;
  name: string;
  sourceType: string;
  category: string;
  stateUT: string;
  govType: string;
  isActive: boolean;
  isUnsupported: boolean;
  consecutiveFailures: number;
  lastSuccessfulSync?: string;
  lastFetchAttemptAt?: string;
  lastError?: string;
  totalCollected: number;
  endpointUrl: string;
}

interface SourceHealth {
  summary: {
    total: number;
    active: number;
    degraded: number;
    unsupported: number;
    inactive: number;
  };
  sources: {
    active: SourceDoc[];
    degraded: SourceDoc[];
    unsupported: SourceDoc[];
    inactive: SourceDoc[];
  };
}

interface CycleStats {
  cycleSummaries: any[];
  categoryBreakdown: { _id: string; count: number }[];
  govTypeBreakdown: { _id: string; count: number }[];
  recentErrors: any[];
}

interface Counts {
  total: number;
  active: number;
  byCategory: { _id: string; count: number }[];
  byGovType: { _id: string; count: number }[];
  byStateUT: { _id: string; count: number }[];
}

const fmtDate = (d?: string) =>
  d ? new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) : '—';

const StatusBadge: React.FC<{ source: SourceDoc }> = ({ source }) => {
  if (source.isUnsupported)
    return (
      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-700 text-[10px] font-bold">
        <AlertTriangle className="w-3 h-3" />
        <span>Unsupported</span>
      </span>
    );
  if (!source.isActive)
    return (
      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px] font-bold">
        <XCircle className="w-3 h-3" />
        <span>Inactive</span>
      </span>
    );
  if (source.consecutiveFailures >= 3)
    return (
      <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
        <XCircle className="w-3 h-3" />
        <span>Degraded ({source.consecutiveFailures} fails)</span>
      </span>
    );
  return (
    <span className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-full bg-green-100 text-green-700 text-[10px] font-bold">
      <CheckCircle2 className="w-3 h-3" />
      <span>Active</span>
    </span>
  );
};

export const SourceMonitor: React.FC = () => {
  const [health, setHealth] = useState<SourceHealth | null>(null);
  const [stats, setStats] = useState<CycleStats | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'degraded' | 'unsupported' | 'inactive'>('active');

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [hRes, sRes, cRes] = await Promise.all([
        api.get('/admin/sources'),
        api.get('/admin/stats'),
        api.get('/admin/counts'),
      ]);
      if (hRes.data?.success) setHealth(hRes.data);
      if (sRes.data?.success) setStats(sRes.data);
      if (cRes.data?.success) setCounts(cRes.data);
    } catch (e) {
      console.error('SourceMonitor load error', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleManualSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await api.post('/admin/sync');
      setSyncMsg(res.data?.message || 'Sync triggered.');
      // Reload stats after a short delay
      setTimeout(loadAll, 5000);
    } catch (err: any) {
      setSyncMsg(err.response?.data?.message || 'Sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-3" />
        <div className="text-sm text-slate-500 font-medium">Loading source health data…</div>
      </div>
    );
  }

  const tabSources = health?.sources[activeTab] ?? [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-xl font-black text-slate-900 flex items-center space-x-2">
              <Activity className="w-5 h-5 text-blue-600" />
              <span>Source Monitor</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                Admin
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Opportunity collection health, cycle statistics, and manual sync control.
            </p>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={loadAll}
              className="p-2 border border-slate-200 rounded-xl text-slate-500 hover:bg-slate-50 transition"
              title="Refresh"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              onClick={handleManualSync}
              disabled={syncing}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-sm transition"
            >
              <Zap className="w-4 h-4" />
              <span>{syncing ? 'Triggering…' : 'Manual Sync'}</span>
            </button>
          </div>
        </div>
        {syncMsg && (
          <div className="mt-3 p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-700 font-medium">
            {syncMsg}
          </div>
        )}
      </div>

      {/* Summary Cards */}
      {health && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: 'Total Sources', value: health.summary.total, color: 'slate' },
            { label: 'Active', value: health.summary.active, color: 'green' },
            { label: 'Degraded', value: health.summary.degraded, color: 'red' },
            { label: 'Unsupported', value: health.summary.unsupported, color: 'yellow' },
            { label: 'Inactive', value: health.summary.inactive, color: 'slate' },
          ].map((card) => (
            <div
              key={card.label}
              className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-sm text-center"
            >
              <div className="text-2xl font-black text-slate-900">{card.value}</div>
              <div className="text-[11px] text-slate-500 font-medium mt-0.5">{card.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Opportunity Counts */}
      {counts && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div className="flex items-center space-x-2 mb-3">
              <Database className="w-4 h-4 text-blue-600" />
              <span className="text-sm font-bold text-slate-800">Total Opportunities</span>
            </div>
            <div className="text-3xl font-black text-slate-900">{counts.total}</div>
            <div className="text-xs text-slate-500 mt-0.5">{counts.active} active / {counts.total - counts.active} expired</div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div className="flex items-center space-x-2 mb-3">
              <BarChart2 className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-bold text-slate-800">By Category</span>
            </div>
            <div className="space-y-1">
              {counts.byCategory.map((c) => (
                <div key={c._id} className="flex justify-between text-xs">
                  <span className="text-slate-600 capitalize">{c._id?.replace('-', ' ') ?? '—'}</span>
                  <span className="font-bold text-slate-900">{c.count}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div className="flex items-center space-x-2 mb-3">
              <BarChart2 className="w-4 h-4 text-purple-600" />
              <span className="text-sm font-bold text-slate-800">By Gov Type</span>
            </div>
            <div className="space-y-1">
              {counts.byGovType.map((c) => (
                <div key={c._id} className="flex justify-between text-xs">
                  <span className="text-slate-600">{c._id ?? 'Unset'}</span>
                  <span className="font-bold text-slate-900">{c.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Latest Cycle Summary */}
      {stats && stats.cycleSummaries.length > 0 && (
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
          <div className="flex items-center space-x-2 mb-4">
            <Clock className="w-4 h-4 text-slate-500" />
            <span className="text-sm font-bold text-slate-800">Last Collection Cycle</span>
          </div>
          {(() => {
            const c = stats.cycleSummaries[0];
            const cs = c.cycleStats;
            return (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {[
                  { label: 'Sources Checked', value: cs?.sourcesChecked ?? '—' },
                  { label: 'Discovered', value: cs?.discovered ?? '—' },
                  { label: 'Inserted', value: cs?.inserted ?? '—' },
                  { label: 'Duplicates Skipped', value: cs?.duplicatesSkipped ?? '—' },
                  { label: 'Updated', value: cs?.updated ?? '—' },
                  { label: 'Invalid Rejected', value: cs?.invalidRejected ?? '—' },
                  { label: 'Failed Sources', value: cs?.failedSources ?? '—' },
                  { label: 'Run At', value: fmtDate(c.createdAt) },
                ].map((item) => (
                  <div key={item.label} className="bg-slate-50 rounded-xl p-3">
                    <div className="text-[10px] text-slate-400 font-bold uppercase">{item.label}</div>
                    <div className="text-sm font-black text-slate-800 mt-0.5">{item.value}</div>
                  </div>
                ))}
              </div>
            );
          })()}
        </div>
      )}

      {/* Source Health Table */}
      {health && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          {/* Tabs */}
          <div className="flex border-b border-slate-100">
            {(['active', 'degraded', 'unsupported', 'inactive'] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-4 py-3 text-xs font-bold capitalize transition ${
                  activeTab === tab
                    ? 'border-b-2 border-blue-600 text-blue-600'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                {tab} ({health.sources[tab].length})
              </button>
            ))}
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-2.5 text-left font-bold text-slate-500 uppercase">Source</th>
                  <th className="px-4 py-2.5 text-left font-bold text-slate-500 uppercase">Category</th>
                  <th className="px-4 py-2.5 text-left font-bold text-slate-500 uppercase">State/UT</th>
                  <th className="px-4 py-2.5 text-left font-bold text-slate-500 uppercase">Status</th>
                  <th className="px-4 py-2.5 text-left font-bold text-slate-500 uppercase">Last Sync</th>
                  <th className="px-4 py-2.5 text-left font-bold text-slate-500 uppercase">Total Collected</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tabSources.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-6 text-center text-slate-400">
                      No sources in this category.
                    </td>
                  </tr>
                ) : (
                  tabSources.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 font-semibold text-slate-800 max-w-[200px] truncate" title={s.name}>
                        {s.name}
                      </td>
                      <td className="px-4 py-3 text-slate-600 capitalize">{s.category?.replace('-', ' ')}</td>
                      <td className="px-4 py-3 text-slate-600">{s.stateUT}</td>
                      <td className="px-4 py-3">
                        <StatusBadge source={s} />
                      </td>
                      <td className="px-4 py-3 text-slate-500">{fmtDate(s.lastSuccessfulSync)}</td>
                      <td className="px-4 py-3 font-bold text-slate-800">{s.totalCollected}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent Errors */}
      {stats && stats.recentErrors.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="px-5 py-3 border-b border-slate-100 flex items-center space-x-2">
            <XCircle className="w-4 h-4 text-red-500" />
            <span className="text-sm font-bold text-slate-800">Recent Source Errors</span>
          </div>
          <div className="divide-y divide-slate-100">
            {stats.recentErrors.map((e, i) => (
              <div key={i} className="px-5 py-3">
                <div className="flex justify-between items-start">
                  <span className="font-semibold text-slate-700 text-xs">{e.sourceName}</span>
                  <span className="text-[10px] text-slate-400">{fmtDate(e.createdAt)}</span>
                </div>
                {e.errorMessage && (
                  <div className="text-[11px] text-red-600 mt-0.5 truncate">{e.errorMessage}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

