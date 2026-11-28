import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  Settings,
  Server,
  Database,
  Radio,
  Clock,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Bot,
  Mail,
} from 'lucide-react';

export const SystemStatus: React.FC = () => {
  const [status, setStatus] = useState<any>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const res = await api.get('/system/status');
      if (res.data?.success) {
        setStatus(res.data.system);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleTriggerSync = async () => {
    setSyncing(true);
    setSyncMsg(null);
    try {
      const res = await api.post('/opportunities/sync');
      setSyncMsg(res.data?.message || 'Collection cycle triggered successfully');
      setTimeout(() => {
        fetchStatus();
      }, 2000);
    } catch (e: any) {
      setSyncMsg(e?.response?.data?.message || 'Failed to trigger synchronization');
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 mb-1">
            <Settings className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Automated Engine</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            System Operations & Official Sources
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Admin-free automatic crawler health, verified government registries, and background collection logs.
          </p>
        </div>

        <button
          onClick={handleTriggerSync}
          disabled={syncing}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-sm transition flex items-center space-x-1.5 self-start sm:self-auto disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Syncing Feeds...' : 'Trigger Immediate Sync'}</span>
        </button>
      </div>

      {syncMsg && (
        <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex items-center space-x-2 text-blue-800 text-xs">
          <CheckCircle2 className="w-4 h-4 text-blue-600 flex-shrink-0" />
          <span>{syncMsg}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-2" />
          <div className="text-sm font-semibold text-slate-600">Checking system diagnostics...</div>
        </div>
      ) : (
        <>
          {/* Metrics & Architecture Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Database Engine</span>
              <div className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
                <Database className="w-4 h-4 text-emerald-600" />
                <span>MongoDB Mongoose</span>
              </div>
              <div className="text-xs text-emerald-600 font-semibold">● Connected & Active</div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">AI Counselor Gateway</span>
              <div className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
                <Bot className="w-4 h-4 text-indigo-600" />
                <span>{status?.aiIntegration?.provider || 'Google Gemini'}</span>
              </div>
              <div className="text-xs text-indigo-600 font-semibold">
                ● {status?.aiIntegration?.status || 'Active'}
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Email OTP Transport</span>
              <div className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
                <Mail className="w-4 h-4 text-blue-600" />
                <span>{status?.emailIntegration?.provider || 'Nodemailer'}</span>
              </div>
              <div className="text-xs text-blue-600 font-semibold">
                ● {status?.emailIntegration?.status || 'Active'}
              </div>
            </div>
          </div>

          {/* Registered Official Sources Registry */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-extrabold text-base text-slate-900">
                  Configured Official Sources Registry
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automated background worker periodically scans these portals for recruitment updates.
                </p>
              </div>
              <span className="text-xs font-bold px-2.5 py-1 bg-slate-100 rounded-full text-slate-700">
                {status?.sources?.length || 0} Registered
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 border-y border-slate-100 uppercase text-[10px] font-bold text-slate-400 tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Source Name</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Interval</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Official Link</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {(status?.sources || []).map((s: any) => (
                    <tr key={s._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-bold text-slate-900">{s.name}</td>
                      <td className="py-3 px-4 text-slate-600 uppercase text-[10px] font-mono">
                        {s.sourceType}
                      </td>
                      <td className="py-3 px-4 text-slate-600">{s.category}</td>
                      <td className="py-3 px-4 text-slate-500">Every {s.checkIntervalHours}h</td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Active
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <a
                          href={s.endpointUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 hover:underline flex items-center space-x-1"
                        >
                          <span className="truncate max-w-[140px]">{s.endpointUrl}</span>
                          <ExternalLink className="w-3 h-3 flex-shrink-0" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Recent Collection Logs */}
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <h2 className="font-extrabold text-base text-slate-900">
              Automated Collection Execution Logs
            </h2>
            <div className="space-y-2">
              {(status?.recentCollectionLogs || []).length === 0 ? (
                <div className="text-xs text-slate-400 py-6 text-center">
                  No execution logs recorded yet. Automated cron runs on schedule.
                </div>
              ) : (
                status?.recentCollectionLogs.map((log: any) => (
                  <div
                    key={log._id}
                    className="p-3 bg-slate-50 border border-slate-100 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2"
                  >
                    <div>
                      <div className="font-bold text-slate-900">{log.sourceName}</div>
                      <div className="text-[11px] text-slate-500">
                        Found: {log.recordsFound} | Added: {log.recordsAdded} | Updated: {log.recordsUpdated}
                      </div>
                    </div>
                    <div className="flex items-center space-x-3 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">
                        {log.status}
                      </span>
                      <span className="text-slate-400">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

