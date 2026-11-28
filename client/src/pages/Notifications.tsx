import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { INotification } from '@/types/shared';
import {
  Bell,
  CheckCircle2,
  Trash2,
  ExternalLink,
  Clock,
  Sparkles,
  RefreshCw,
} from 'lucide-react';

export const Notifications: React.FC = () => {
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [showPrefs, setShowPrefs] = useState(false);
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsMsg, setPrefsMsg] = useState<string | null>(null);
  const [prefs, setPrefs] = useState({
    emailAlertsEnabled: false,
    inAppAlertsEnabled: true,
    jobTypePreference: 'All',
    workModePreference: 'All',
    preferredDomains: '',
    preferredLocations: 'All India',
  });

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const [notifRes, prefRes] = await Promise.all([
        api.get('/notifications'),
        api.get('/notifications/preferences').catch(() => ({ data: null })),
      ]);
      if (notifRes.data?.success) {
        setNotifications(notifRes.data.notifications || []);
        setUnreadCount(notifRes.data.unreadCount || 0);
      }
      if (prefRes?.data?.success && prefRes.data.preferences) {
        const p = prefRes.data.preferences;
        setPrefs({
          emailAlertsEnabled: Boolean(p.emailAlertsEnabled),
          inAppAlertsEnabled: p.inAppAlertsEnabled !== false,
          jobTypePreference: p.jobTypePreference || 'All',
          workModePreference: p.workModePreference || 'All',
          preferredDomains: (p.preferredDomains || []).join(', '),
          preferredLocations: (p.preferredLocations || ['All India']).join(', '),
        });
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrefsSaving(true);
    setPrefsMsg(null);
    try {
      await api.put('/notifications/preferences', {
        emailAlertsEnabled: prefs.emailAlertsEnabled,
        inAppAlertsEnabled: prefs.inAppAlertsEnabled,
        jobTypePreference: prefs.jobTypePreference,
        workModePreference: prefs.workModePreference,
        preferredDomains: prefs.preferredDomains.split(',').map((s) => s.trim()).filter(Boolean),
        preferredLocations: prefs.preferredLocations.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setPrefsMsg('Alert preferences saved!');
    } catch {
      setPrefsMsg('Failed to save preferences.');
    } finally {
      setPrefsSaving(false);
    }
  };

  useEffect(() => {
    fetchNotifications();
  }, []);

  const markAsRead = async (id: string) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) =>
        prev.map((n) => (n._id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (e) {
      console.error(e);
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (e) {
      console.error(e);
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      await api.delete(`/notifications/${id}`);
      setNotifications((prev) => prev.filter((n) => n._id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 mb-1">
            <Bell className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Alerts & Updates</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Notification Center
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Stay informed on application deadlines, newly scraped opportunities matching your branch, and curriculum progress.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowPrefs((v) => !v)}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition"
          >
            {showPrefs ? 'Hide Alert Preferences' : 'Alert Preferences'}
          </button>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs font-bold rounded-xl transition self-start sm:self-auto"
            >
              Mark All as Read ({unreadCount})
            </button>
          )}
        </div>
      </div>

      {showPrefs && (
        <form onSubmit={handleSavePrefs} className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4 text-xs">
          <div className="font-bold text-sm text-slate-900">Branch-Wise & Opportunity Alert Preferences</div>
          {prefsMsg && <div className="p-2.5 bg-emerald-50 text-emerald-700 rounded-xl font-semibold">{prefsMsg}</div>}
          <div className="flex flex-wrap gap-6">
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input type="checkbox" checked={prefs.inAppAlertsEnabled} onChange={(e) => setPrefs({ ...prefs, inAppAlertsEnabled: e.target.checked })} />
              <span>Enable In-App Notifications</span>
            </label>
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input type="checkbox" checked={prefs.emailAlertsEnabled} onChange={(e) => setPrefs({ ...prefs, emailAlertsEnabled: e.target.checked })} />
              <span>Send Email Alerts via Gmail</span>
            </label>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Job Type</label>
              <select value={prefs.jobTypePreference} onChange={(e) => setPrefs({ ...prefs, jobTypePreference: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                <option value="All">All (Govt & Private)</option>
                <option value="Government">Government Only</option>
                <option value="Private">Private Only</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Work Mode</label>
              <select value={prefs.workModePreference} onChange={(e) => setPrefs({ ...prefs, workModePreference: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl">
                <option value="All">All Modes</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="On-site">On-site</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Preferred Domains</label>
              <input placeholder="e.g. VLSI, Embedded, AI/ML" value={prefs.preferredDomains} onChange={(e) => setPrefs({ ...prefs, preferredDomains: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-500 mb-1">Preferred Locations</label>
              <input placeholder="e.g. All India, Hyderabad, Bengaluru" value={prefs.preferredLocations} onChange={(e) => setPrefs({ ...prefs, preferredLocations: e.target.value })} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl" />
            </div>
          </div>
          <button type="submit" disabled={prefsSaving} className="px-4 py-2 bg-blue-600 text-white font-bold rounded-xl">
            {prefsSaving ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>
      )}

      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'all', label: 'All' },
          { id: 'opportunity', label: 'New Opportunities' },
          { id: 'deadline', label: 'Deadlines' },
          { id: 'announcement', label: 'Announcements' },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setTypeFilter(f.id)}
            className={`px-3 py-1 rounded-full text-xs font-semibold border ${
              typeFilter === f.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-2" />
          <div className="text-sm font-semibold text-slate-600">Loading notifications...</div>
        </div>
      ) : notifications.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm space-y-3">
          <Bell className="w-12 h-12 text-slate-300 mx-auto" />
          <div className="font-bold text-base text-slate-800">All Caught Up!</div>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You have no notifications right now. When new recruitment posts or deadline warnings are published, you will receive alerts here.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm divide-y divide-slate-100 overflow-hidden">
          {notifications
            .filter((n) => typeFilter === 'all' || n.type === typeFilter)
            .map((n) => (
            <div
              key={n._id}
              className={`p-5 transition-colors flex items-start justify-between gap-4 ${
                !n.isRead ? 'bg-blue-50/40' : 'hover:bg-slate-50/70'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  <h3 className="font-bold text-xs sm:text-sm text-slate-900">{n.title}</h3>
                  {!n.isRead && (
                    <span className="w-2 h-2 rounded-full bg-blue-600 inline-block animate-pulse"></span>
                  )}
                </div>
                <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">{n.message}</p>
                <div className="flex items-center space-x-3 text-[11px] text-slate-400 pt-1">
                  <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                  <span>•</span>
                  <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
              </div>

              <div className="flex items-center space-x-2 flex-shrink-0">
                {n.linkUrl && (
                  <button
                    onClick={() => {
                      if (!n.isRead) markAsRead(n._id);
                      navigate(n.linkUrl!);
                    }}
                    className="p-1.5 rounded-lg bg-white border border-slate-200 text-blue-600 hover:bg-blue-50 text-xs font-semibold flex items-center space-x-1"
                  >
                    <span>View</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                )}

                {!n.isRead && (
                  <button
                    onClick={() => markAsRead(n._id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-slate-100 transition"
                    title="Mark as read"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                )}

                <button
                  onClick={() => deleteNotification(n._id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-slate-100 transition"
                  title="Dismiss notification"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

