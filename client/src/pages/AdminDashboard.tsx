import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  ShieldCheck,
  Users,
  Flag,
  Megaphone,
  History,
  RefreshCw,
  Plus,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Activity,
  Globe,
  Trash2,
  Copy,
} from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { student } = useAuth();
  const [tab, setTab] = useState<'overview' | 'sources' | 'queue' | 'duplicates' | 'students' | 'opportunities' | 'reports' | 'announcements' | 'audit'>('overview');

  const [counts, setCounts] = useState<any>(null);
  const [sourcesData, setSourcesData] = useState<any>(null);
  const [queueData, setQueueData] = useState<any>({ pendingOpportunities: [], unsupportedSources: [] });
  const [duplicates, setDuplicates] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [studentSearch, setStudentSearch] = useState('');
  const [reports, setReports] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [newSource, setNewSource] = useState({
    name: '',
    endpointUrl: '',
    category: 'scholarship',
    stateUT: 'All India',
    govType: 'Central',
    checkIntervalHours: 24,
  });

  // Create Opportunity Form
  const [oppForm, setOppForm] = useState({
    title: '',
    organization: '',
    category: 'scholarship',
    subCategory: '',
    salaryOrStipend: '',
    location: 'All India',
    stateUT: 'All India',
    govType: 'Central',
    officialApplyUrl: '',
    originalSourceUrl: '',
    sourceName: 'Official Portal',
    applicationDeadline: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
    trustTier: 'Officially Verified',
  });

  // Create Announcement Form
  const [annForm, setAnnForm] = useState({
    title: '',
    message: '',
    severity: 'info',
    linkUrl: '/opportunities',
    broadcastNotification: true,
  });

  const isAdmin = student?.role === 'admin';

  const loadTabData = async () => {
    setLoading(true);
    try {
      if (tab === 'overview') {
        const res = await api.get('/admin/counts');
        if (res.data?.success) setCounts(res.data);
      } else if (tab === 'sources') {
        const res = await api.get('/admin/sources');
        if (res.data?.success) setSourcesData(res.data);
      } else if (tab === 'queue' && isAdmin) {
        const res = await api.get('/admin/verification-queue');
        if (res.data?.success) setQueueData(res.data);
      } else if (tab === 'duplicates' && isAdmin) {
        const res = await api.get('/admin/duplicates');
        if (res.data?.success) setDuplicates(res.data.duplicates || []);
      } else if (tab === 'students' && isAdmin) {
        const res = await api.get(`/admin/students?search=${encodeURIComponent(studentSearch)}`);
        if (res.data?.success) setStudents(res.data.students || []);
      } else if (tab === 'reports' && isAdmin) {
        const res = await api.get('/admin/reports');
        if (res.data?.success) setReports(res.data.reports || []);
      } else if (tab === 'announcements' && isAdmin) {
        const res = await api.get('/admin/announcements');
        if (res.data?.success) setAnnouncements(res.data.announcements || []);
      } else if (tab === 'audit' && isAdmin) {
        const res = await api.get('/admin/audit-logs');
        if (res.data?.success) setAuditLogs(res.data.logs || []);
      }
    } catch (e: any) {
      setMsg(e.response?.data?.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTabData();
  }, [tab]);

  if (!isAdmin) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-3">
        <ShieldCheck className="w-10 h-10 text-amber-500 mx-auto" />
        <h2 className="text-lg font-black text-slate-900 dark:text-white">Admin Access Required</h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          This portal is restricted to verified RGUKT Career Connect administrators. If you are an administrator, ensure your account role is set to <code className="bg-slate-100 px-1.5 py-0.5 rounded">admin</code> in MongoDB Atlas.
        </p>
      </div>
    );
  }

  const handleCreateOpp = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await api.post('/admin/opportunities', {
        ...oppForm,
        isPaid: true,
        workMode: 'Remote',
        qualificationRequirements: ['As per official notification'],
        requiredSkills: [],
        requiredDocuments: [],
      });
      if (res.data?.success) {
        setMsg(`Created verified listing: ${res.data.opportunity.title}`);
        setOppForm({ ...oppForm, title: '', organization: '', officialApplyUrl: '', originalSourceUrl: '' });
      }
    } catch (err: any) {
      setMsg(err.response?.data?.message || 'Failed to create opportunity');
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    try {
      const res = await api.post('/admin/announcements', annForm);
      if (res.data?.success) {
        setMsg('Announcement published!');
        setAnnForm({ ...annForm, title: '', message: '' });
        loadTabData();
      }
    } catch (err: any) {
      setMsg(err.response?.data?.message || 'Failed to publish announcement');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-indigo-600 mb-1">
            <ShieldCheck className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Secure Admin Console</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
            RGUKT Career Connect Administration
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Manage students, verify official opportunities, review reported listings, publish announcements, and inspect audit logs.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={async () => {
              try {
                const res = await api.post('/admin/sync');
                setMsg(res.data?.message || 'Automated collection cycle triggered in background.');
              } catch (err: any) {
                setMsg(err.response?.data?.message || 'Failed to trigger sync');
              }
            }}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Run Collector Sync</span>
          </button>
          <button
            onClick={async () => {
              try {
                const res = await api.post('/admin/sync/retry-failed');
                setMsg(res.data?.message || 'Retry failed sources triggered in background.');
              } catch (err: any) {
                setMsg(err.response?.data?.message || 'Failed to retry sources');
              }
            }}
            className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5"
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>Retry Failed Sources</span>
          </button>
        </div>
      </div>

      {msg && (
        <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl text-xs font-semibold text-blue-800 flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-blue-600" />
          <span>{msg}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'overview', label: 'Overview', icon: Activity },
          { id: 'sources', label: 'Sources Directory', icon: Globe },
          { id: 'queue', label: 'Verification Queue', icon: AlertTriangle },
          { id: 'duplicates', label: 'Duplicates', icon: Copy },
          { id: 'students', label: 'Student Accounts', icon: Users },
          { id: 'opportunities', label: 'Add Verified Listing', icon: Plus },
          { id: 'reports', label: 'Reported Listings', icon: Flag },
          { id: 'announcements', label: 'Announcements', icon: Megaphone },
          { id: 'audit', label: 'Audit Log', icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center space-x-1.5 transition ${
                tab === t.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {tab === 'overview' && counts && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-bold text-slate-400 uppercase">Total Opportunities</div>
              <div className="text-3xl font-black text-slate-900 dark:text-white mt-1">{counts.total}</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-bold text-slate-400 uppercase">Active Verified</div>
              <div className="text-3xl font-black text-emerald-600 mt-1">{counts.active}</div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-bold text-slate-400 uppercase">Upcoming / Expired</div>
              <div className="text-xl font-black text-slate-800 dark:text-white mt-1">
                {counts.upcoming ?? 0} <span className="text-xs font-semibold text-slate-400">upcoming</span> / {counts.expired ?? 0} <span className="text-xs font-semibold text-red-500">expired</span>
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-bold text-slate-400 uppercase">Student Alerts</div>
              <div className="text-xl font-black text-blue-600 mt-1">
                {counts.notificationStats?.total ?? 0} <span className="text-xs font-semibold text-slate-400">({counts.notificationStats?.unread ?? 0} unread)</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-bold text-slate-400 uppercase">Categories Covered</div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-2 space-y-1">
                {counts.byCategory?.map((c: any) => (
                  <div key={c._id} className="flex justify-between">
                    <span className="capitalize">{c._id}</span>
                    <strong>{c.count}</strong>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800">
              <div className="text-[11px] font-bold text-slate-400 uppercase">Branch-Wise Coverage</div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-2 space-y-1">
                {counts.byBranch?.map((b: any) => (
                  <div key={b._id} className="flex justify-between">
                    <span>{b._id}</span>
                    <strong>{b.count}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'students' && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
          <div className="flex gap-2">
            <input
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Search student by name, email, or ID..."
              className="flex-1 px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs dark:text-white"
            />
            <button onClick={loadTabData} className="px-4 py-2 bg-blue-600 text-white rounded-xl text-xs font-bold">
              Search
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {students.map((s) => (
              <div key={s._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{s.fullName} ({s.email})</div>
                  <div className="text-slate-500">{s.campus} • {s.branch} • Role: <strong>{s.role || 'student'}</strong></div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={async () => {
                      await api.patch(`/admin/students/${s._id}`, { isActive: !s.isActive });
                      loadTabData();
                    }}
                    className={`px-3 py-1 rounded-lg font-bold ${
                      s.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {s.isActive ? 'Active' : 'Deactivated'}
                  </button>
                  <button
                    onClick={async () => {
                      await api.patch(`/admin/students/${s._id}`, { role: s.role === 'admin' ? 'student' : 'admin' });
                      loadTabData();
                    }}
                    className="px-3 py-1 bg-slate-100 dark:bg-slate-800 rounded-lg font-bold text-slate-700 dark:text-slate-300"
                  >
                    Toggle Role
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'opportunities' && (
        <form onSubmit={handleCreateOpp} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4">
          <h2 className="font-bold text-sm text-slate-900 dark:text-white">Publish Officially Verified Opportunity</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <input required placeholder="Title" value={oppForm.title} onChange={(e) => setOppForm({ ...oppForm, title: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white" />
            <input required placeholder="Organization" value={oppForm.organization} onChange={(e) => setOppForm({ ...oppForm, organization: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white" />
            <select value={oppForm.category} onChange={(e) => setOppForm({ ...oppForm, category: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white">
              <option value="scholarship">Scholarship</option>
              <option value="internship">Internship</option>
              <option value="hackathon">Hackathon</option>
              <option value="fellowship">Fellowship</option>
              <option value="research">Research Programme</option>
              <option value="training-certification">Training & Certification</option>
              <option value="competition-event">Competition / Event</option>
              <option value="startup-grant">Startup / Innovation Grant</option>
              <option value="mentorship-exchange">Mentorship / Exchange</option>
              <option value="apprenticeship">Apprenticeship</option>
              <option value="private-job">Private Job</option>
              <option value="government-job">Government Job</option>
            </select>
            <input placeholder="Sub-category (e.g. NSP, VLSI, SIH)" value={oppForm.subCategory} onChange={(e) => setOppForm({ ...oppForm, subCategory: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white" />
            <input required placeholder="Salary / Stipend / Amount" value={oppForm.salaryOrStipend} onChange={(e) => setOppForm({ ...oppForm, salaryOrStipend: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white" />
            <input required type="date" value={oppForm.applicationDeadline} onChange={(e) => setOppForm({ ...oppForm, applicationDeadline: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white" />
            <input required placeholder="Official Apply URL (https://...)" value={oppForm.officialApplyUrl} onChange={(e) => setOppForm({ ...oppForm, officialApplyUrl: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white" />
            <input required placeholder="Original Source URL (https://...)" value={oppForm.originalSourceUrl} onChange={(e) => setOppForm({ ...oppForm, originalSourceUrl: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white" />
          </div>
          <button type="submit" className="px-5 py-2.5 bg-blue-600 text-white rounded-xl text-xs font-bold">
            Publish Verified Listing
          </button>
        </form>
      )}

      {tab === 'reports' && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
          <h2 className="font-bold text-sm text-slate-900 dark:text-white">Reported Listings ({reports.length})</h2>
          {reports.length === 0 ? (
            <div className="text-xs text-slate-400 py-6 text-center">No listing reports submitted.</div>
          ) : (
            reports.map((r) => (
              <div key={r._id} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {r.opportunityId?.title || 'Opportunity'} — <span className="text-red-600 uppercase">{r.reason}</span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300 mt-0.5">{r.details}</div>
                  <div className="text-[10px] text-slate-400 mt-1">Status: {r.status} • Reported by {r.reportedBy?.email}</div>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={async () => {
                      await api.patch(`/admin/reports/${r._id}`, { status: 'resolved' });
                      loadTabData();
                    }}
                    className="px-3 py-1.5 bg-emerald-600 text-white rounded-lg font-bold"
                  >
                    Resolve
                  </button>
                  <button
                    onClick={async () => {
                      await api.patch(`/admin/reports/${r._id}`, { status: 'dismissed' });
                      loadTabData();
                    }}
                    className="px-3 py-1.5 bg-slate-200 text-slate-700 rounded-lg font-bold"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'announcements' && (
        <div className="space-y-4">
          <form onSubmit={handleCreateAnnouncement} className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
            <h2 className="font-bold text-sm text-slate-900 dark:text-white">Create Website Announcement</h2>
            <input required placeholder="Announcement Title" value={annForm.title} onChange={(e) => setAnnForm({ ...annForm, title: e.target.value })} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white" />
            <textarea required rows={3} placeholder="Announcement Message" value={annForm.message} onChange={(e) => setAnnForm({ ...annForm, message: e.target.value })} className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white" />
            <div className="flex flex-wrap items-center gap-4">
              <select value={annForm.severity} onChange={(e) => setAnnForm({ ...annForm, severity: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl dark:text-white">
                <option value="info">Info</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
              <label className="flex items-center space-x-2 font-semibold text-slate-700 dark:text-slate-300">
                <input type="checkbox" checked={annForm.broadcastNotification} onChange={(e) => setAnnForm({ ...annForm, broadcastNotification: e.target.checked })} />
                <span>Also push real-time notification to all students</span>
              </label>
            </div>
            <button type="submit" className="px-5 py-2 bg-blue-600 text-white rounded-xl font-bold">
              Publish Announcement
            </button>
          </form>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-2">
            {announcements.map((a) => (
              <div key={a._id} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl flex justify-between items-center text-xs">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{a.title}</div>
                  <div className="text-slate-500">{a.message}</div>
                </div>
                <button
                  onClick={async () => {
                    await api.patch(`/admin/announcements/${a._id}/toggle`);
                    loadTabData();
                  }}
                  className={`px-3 py-1 rounded-lg font-bold ${a.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}
                >
                  {a.isActive ? 'Active' : 'Hidden'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'sources' && sourcesData && (
        <div className="space-y-4">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api.post('/admin/sources', newSource);
              setMsg(`Added source: ${newSource.name}`);
              setNewSource({ ...newSource, name: '', endpointUrl: '' });
              loadTabData();
            }}
            className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs"
          >
            <h2 className="font-bold text-sm text-slate-900 dark:text-white">Add Official Source to Directory</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input required placeholder="Source Name" value={newSource.name} onChange={(e) => setNewSource({ ...newSource, name: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl" />
              <input required placeholder="URL (https://...)" value={newSource.endpointUrl} onChange={(e) => setNewSource({ ...newSource, endpointUrl: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl" />
              <select value={newSource.category} onChange={(e) => setNewSource({ ...newSource, category: e.target.value })} className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl">
                <option value="scholarship">Scholarship</option>
                <option value="internship">Internship</option>
                <option value="hackathon">Hackathon</option>
                <option value="fellowship">Fellowship</option>
                <option value="research">Research</option>
                <option value="training-certification">Training & Certification</option>
                <option value="competition-event">Competition / Event</option>
                <option value="startup-grant">Startup Grant</option>
                <option value="government-job">Government Job</option>
                <option value="private-job">Private Job</option>
              </select>
            </div>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-xl font-bold">Add Source</button>
          </form>

          <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
            <div className="font-bold text-sm mb-2">
              Monitored Sources ({sourcesData.summary?.total || 0}) — Active: {sourcesData.summary?.active || 0}, Unsupported: {sourcesData.summary?.unsupported || 0}, Degraded: {sourcesData.summary?.degraded || 0}
            </div>
            {[...(sourcesData.sources?.degraded || []), ...(sourcesData.sources?.unsupported || []), ...(sourcesData.sources?.active || []), ...(sourcesData.sources?.inactive || [])].map((src: any) => (
              <div key={src._id} className="py-2.5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{src.name} <span className="text-[10px] font-normal text-slate-400">({src.category} • {src.stateUT})</span></div>
                  <div className="text-[11px] text-slate-500">{src.endpointUrl}</div>
                  {src.lastError && <div className="text-[10px] text-amber-600">{src.lastError}</div>}
                </div>
                <button
                  onClick={async () => {
                    await api.patch(`/admin/sources/${src._id}/toggle`);
                    loadTabData();
                  }}
                  className={`px-3 py-1 rounded-lg font-bold ${src.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-200 text-slate-600'}`}
                >
                  {src.isActive ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'queue' && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-4 text-xs">
          <h2 className="font-bold text-sm">Verification Queue ({queueData.pendingOpportunities?.length || 0} pending listings, {queueData.unsupportedSources?.length || 0} unsupported portals)</h2>
          {queueData.pendingOpportunities?.map((opp: any) => (
            <div key={opp._id} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-between gap-2">
              <div>
                <div className="font-bold">{opp.title}</div>
                <div className="text-slate-500">{opp.organization} • {opp.verificationStatus}</div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={async () => {
                    await api.patch(`/admin/opportunities/${opp._id}/status`, { verificationStatus: 'Verified from official source', trustTier: 'Officially Verified', isVerified: true });
                    loadTabData();
                  }}
                  className="px-3 py-1 bg-emerald-600 text-white rounded-lg font-bold"
                >
                  Approve
                </button>
                <button
                  onClick={async () => {
                    await api.delete(`/admin/opportunities/${opp._id}`);
                    loadTabData();
                  }}
                  className="p-1.5 bg-red-100 text-red-700 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
          {queueData.unsupportedSources?.length > 0 && (
            <div className="pt-2 space-y-1">
              <div className="font-bold text-amber-700">Portals Requiring Manual Review (SPA / Bot-protected / Login-walled):</div>
              {queueData.unsupportedSources.map((s: any) => (
                <div key={s._id} className="text-[11px] text-slate-600 dark:text-slate-300">
                  • <strong>{s.name}</strong> ({s.endpointUrl}) — {s.unsupportedReason || s.lastError}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'duplicates' && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3 text-xs">
          <h2 className="font-bold text-sm">Duplicate Candidates ({duplicates.length})</h2>
          {duplicates.length === 0 ? (
            <div className="text-slate-400 py-4 text-center">No duplicate title+organization pairs detected.</div>
          ) : (
            duplicates.map((d: any, idx: number) => (
              <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl flex justify-between items-center">
                <div>
                  <div className="font-bold">{d.titles?.[0]}</div>
                  <div className="text-slate-500">Count: {d.count}</div>
                </div>
                <button
                  onClick={async () => {
                    if (d.ids?.[1]) {
                      await api.delete(`/admin/opportunities/${d.ids[1]}`);
                      loadTabData();
                    }
                  }}
                  className="px-3 py-1 bg-red-600 text-white rounded-lg font-bold"
                >
                  Remove Extra Copy
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'audit' && (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-2">
          <h2 className="font-bold text-sm text-slate-900 dark:text-white mb-2">Administrative Audit Log</h2>
          {auditLogs.map((log) => (
            <div key={log._id} className="py-2 border-b border-slate-100 dark:border-slate-800 text-xs flex justify-between">
              <div>
                <span className="font-bold text-indigo-600">{log.action}</span> — <span className="text-slate-700 dark:text-slate-300">{log.details}</span>
              </div>
              <span className="text-slate-400 text-[10px]">{log.adminEmail} • {new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

