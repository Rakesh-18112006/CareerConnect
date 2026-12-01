import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Briefcase,
  Building2,
  Laptop,
  GraduationCap,
  Award,
  Trophy,
  Compass,
  Map,
  FileText,
  Bot,
  BookmarkCheck,
  Bell,
  User,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
  ChevronDown,
  CheckCircle2,
  Clock,
  Sparkles,
  Activity,
  ShieldAlert,
  Search,
  Sun,
  Moon,
  FlaskConical,
  BookOpen,
  CalendarDays,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { INotification } from '@/types/shared';

export const AppLayout: React.FC = () => {
  const { student, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState<INotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [globalSearch, setGlobalSearch] = useState('');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('rgukt_theme') === 'dark';
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('rgukt_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('rgukt_theme', 'light');
    }
  }, [darkMode]);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearch.trim();
    if (q) {
      navigate(`/opportunities?search=${encodeURIComponent(q)}`);
    } else {
      navigate('/opportunities');
    }
  };

  // Fetch notifications
  useEffect(() => {
    const fetchNotifications = async () => {
      if (!student) return;
      try {
        const res = await api.get('/notifications');
        if (res.data?.success) {
          setNotifications(res.data.notifications || []);
          setUnreadCount(res.data.unreadCount || 0);
        }
      } catch (e) {
        // Silently catch
      }
    };

    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // 30s poll

    // Connect to real-time SSE stream only in local stateful dev or when explicitly enabled
    const enableSse = import.meta.env.DEV || import.meta.env.VITE_ENABLE_SSE === 'true';
    const token = localStorage.getItem('rgukt_token');
    let eventSource: EventSource | null = null;
    if (enableSse && token) {
      const baseUrl = api.defaults.baseURL || '/api';
      eventSource = new EventSource(`${baseUrl}/notifications/stream?token=${encodeURIComponent(token)}`);
      eventSource.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          if (payload && payload._id) {
            setNotifications((prev) => {
              if (prev.some((n) => n._id === payload._id)) return prev;
              return [payload, ...prev];
            });
            setUnreadCount((c) => c + 1);
          }
        } catch {
          // Ignore heartbeat or non-JSON events
        }
      };
    }

    return () => {
      clearInterval(interval);
      if (eventSource) eventSource.close();
    };
  }, [student]);

  // Close menus on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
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

  const navItems = [
    { name: 'Home', path: '/dashboard', icon: LayoutDashboard },
    { name: 'Career Explorer', path: '/career-explorer', icon: Compass },
    { name: 'Career Roadmaps', path: '/roadmaps', icon: Map },
    { name: 'Scholarships', path: '/scholarships', icon: Award },
    { name: 'Internships', path: '/internships', icon: GraduationCap },
    { name: 'Hackathons', path: '/hackathons', icon: Trophy },
    { name: 'Fellowships & Research', path: '/fellowships-research', icon: FlaskConical },
    { name: 'Training & Certifications', path: '/training-certifications', icon: BookOpen },
    { name: 'Competitions & Events', path: '/competitions-events', icon: CalendarDays },
    { name: 'Government Jobs', path: '/government-jobs', icon: Building2 },
    { name: 'Private Jobs', path: '/private-jobs', icon: Laptop },
    { name: 'Resume Builder', path: '/resume-builder', icon: FileText },
    { name: 'Saved Opportunities', path: '/saved', icon: BookmarkCheck },
    { name: 'Notifications', path: '/notifications', icon: Bell, badge: unreadCount },
    { name: 'Profile', path: '/profile', icon: User },
    { name: 'All Opportunities', path: '/opportunities', icon: Briefcase },
    { name: 'AI Career Assistant', path: '/ai-assistant', icon: Bot, highlight: true },
    { name: 'Source Monitor', path: '/source-monitor', icon: Activity },
    { name: 'System & Sources', path: '/system-status', icon: Settings },
    ...(student?.role === 'admin' ? [{ name: 'Admin Console', path: '/admin', icon: ShieldAlert, adminOnly: true }] : []),
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 dark:text-slate-100 transition-colors">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-slate-900 border-b border-slate-800 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Mobile hamburger & Brand */}
            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 focus:outline-none"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>

              <div
                onClick={() => navigate('/dashboard')}
                className="flex items-center space-x-2.5 cursor-pointer group"
              >
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center font-black text-xl tracking-wider shadow-lg shadow-blue-500/30 group-hover:bg-blue-500 transition-colors">
                  RC
                </div>
                <div>
                  <div className="text-base font-bold tracking-tight text-white flex items-center space-x-1.5">
                    <span>RGUKT Career Connect</span>
                    <span className="hidden sm:inline-block text-[10px] font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30 px-1.5 py-0.5 rounded">
                      AI Powered
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 font-medium">
                    Centralized Opportunities & Career Roadmaps
                  </div>
                </div>
              </div>
            </div>

            {/* Middle: Global Search & Campus Indicator */}
            <div className="hidden md:flex items-center space-x-3 flex-1 max-w-md mx-4">
              <form onSubmit={handleGlobalSearch} className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={globalSearch}
                  onChange={(e) => setGlobalSearch(e.target.value)}
                  placeholder="Search scholarships, jobs, internships, hackathons..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-800/90 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </form>
              {student && (
                <div className="hidden xl:flex items-center space-x-1.5 bg-slate-800/80 border border-slate-700/60 px-2.5 py-1.5 rounded-full text-[11px] flex-shrink-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="font-semibold text-slate-200">{student.campus.replace('RGUKT ', '')}</span>
                  <span className="text-slate-500">•</span>
                  <span className="text-blue-400 font-medium">{student.branch}</span>
                </div>
              )}
            </div>

            {/* Right: Theme toggle, Notification bell & Profile dropdown */}
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors focus:outline-none"
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              >
                {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
              </button>
              {/* Notification Bell */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 relative focus:outline-none"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-[10px] font-bold text-white rounded-full flex items-center justify-center animate-pulse">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Popup */}
                {notificationsOpen && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-xl shadow-2xl border border-slate-200 text-slate-800 py-3 z-50">
                    <div className="px-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                      <div className="font-bold text-sm text-slate-900 flex items-center space-x-1.5">
                        <Bell className="w-4 h-4 text-blue-600" />
                        <span>Notifications</span>
                        {unreadCount > 0 && (
                          <span className="bg-blue-100 text-blue-700 text-xs px-2 py-0.5 rounded-full font-semibold">
                            {unreadCount} new
                          </span>
                        )}
                      </div>
                      {unreadCount > 0 && (
                        <button
                          onClick={markAllRead}
                          className="text-xs text-blue-600 hover:text-blue-800 font-medium"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <div className="py-8 text-center text-xs text-slate-400">
                          No notifications yet. New opportunities will appear here.
                        </div>
                      ) : (
                        notifications.slice(0, 5).map((n) => (
                          <div
                            key={n._id}
                            className={`p-3.5 hover:bg-slate-50 transition-colors ${
                              !n.isRead ? 'bg-blue-50/50' : ''
                            }`}
                          >
                            <div className="font-semibold text-xs text-slate-900 mb-0.5">
                              {n.title}
                            </div>
                            <div className="text-xs text-slate-600 line-clamp-2 mb-1.5">
                              {n.message}
                            </div>
                            <div className="flex items-center justify-between text-[10px] text-slate-400">
                              <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                              {n.linkUrl && (
                                <button
                                  onClick={() => {
                                    setNotificationsOpen(false);
                                    navigate(n.linkUrl!);
                                  }}
                                  className="text-blue-600 font-medium hover:underline flex items-center space-x-1"
                                >
                                  <span>View</span>
                                  <ExternalLink className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="px-4 pt-2 border-t border-slate-100 text-center">
                      <button
                        onClick={() => {
                          setNotificationsOpen(false);
                          navigate('/notifications');
                        }}
                        className="text-xs font-semibold text-blue-600 hover:text-blue-800"
                      >
                        View all notifications &rarr;
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Profile Avatar & Menu */}
              {student ? (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center space-x-2 p-1.5 rounded-lg hover:bg-slate-800 transition-colors focus:outline-none"
                  >
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-500 text-white font-bold text-xs flex items-center justify-center shadow-inner">
                      {student.fullName.charAt(0).toUpperCase()}
                    </div>
                    <div className="hidden lg:block text-left">
                      <div className="text-xs font-semibold text-white leading-tight">
                        {student.fullName}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {student.studentId || student.branch}
                      </div>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden lg:block" />
                  </button>

                  {/* Dropdown Menu */}
                  {profileDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl border border-slate-200 text-slate-800 py-1.5 z-50">
                      <div className="px-4 py-2 border-b border-slate-100">
                        <div className="font-semibold text-xs text-slate-900">{student.fullName}</div>
                        <div className="text-[11px] text-slate-500 truncate">{student.email}</div>
                        <div className="text-[10px] text-blue-600 font-medium mt-1">
                          {student.campus} • {student.branch}
                        </div>
                      </div>

                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          navigate('/profile');
                        }}
                        className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2"
                      >
                        <User className="w-4 h-4 text-slate-500" />
                        <span>My RGUKT Profile</span>
                      </button>

                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          navigate('/saved');
                        }}
                        className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2"
                      >
                        <BookmarkCheck className="w-4 h-4 text-slate-500" />
                        <span>Saved Opportunities</span>
                      </button>

                      <button
                        onClick={() => {
                          setProfileDropdownOpen(false);
                          navigate('/system-status');
                        }}
                        className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center space-x-2"
                      >
                        <Settings className="w-4 h-4 text-slate-500" />
                        <span>System Status & Sources</span>
                      </button>

                      <div className="border-t border-slate-100 my-1"></div>

                      {student.role === 'admin' && (
                        <button
                          onClick={() => {
                            setProfileDropdownOpen(false);
                            navigate('/admin');
                          }}
                          className="w-full px-4 py-2 text-left text-xs text-red-600 hover:bg-red-50 flex items-center space-x-2 font-semibold"
                        >
                          <ShieldAlert className="w-4 h-4 text-red-500" />
                          <span>Admin Console</span>
                        </button>
                      )}

                      <div className="border-t border-slate-100 my-1"></div>

                      <button
                        onClick={handleLogout}
                        className="w-full px-4 py-2 text-left text-xs text-red-600 hover:bg-red-50 flex items-center space-x-2 font-medium"
                      >
                        <LogOut className="w-4 h-4 text-red-500" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => navigate('/login')}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors"
                  >
                    Sign In
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Container with Sidebar */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 gap-6">
        {/* Desktop Sidebar Navigation */}
        <aside className="hidden lg:block w-64 flex-shrink-0">
          <div className="sticky top-24 bg-white border border-slate-200/80 rounded-2xl p-3 shadow-sm">
            <div className="px-3 py-2 text-[11px] font-bold tracking-wider text-slate-400 uppercase">
              Main Menu
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  item.path.includes('?')
                    ? location.pathname + location.search === item.path
                    : location.pathname === item.path;

                return (
                  <NavLink
                    key={item.name}
                    to={item.path}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                        : (item as any).adminOnly
                        ? 'text-red-600 hover:bg-red-50/80 bg-red-50/40'
                        : item.highlight
                        ? 'text-indigo-600 hover:bg-indigo-50/80 bg-indigo-50/40'
                        : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5">
                      <Icon
                        className={`w-4 h-4 ${
                          isActive
                            ? 'text-white'
                            : item.highlight
                            ? 'text-indigo-600'
                            : (item as any).adminOnly
                            ? 'text-red-500'
                            : 'text-slate-500'
                        }`}
                      />
                      <span>{item.name}</span>
                    </div>

                    {item.highlight && !isActive && (
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-spin" />
                    )}

                    {item.badge !== undefined && item.badge > 0 && (
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                          isActive
                            ? 'bg-white text-blue-600'
                            : 'bg-red-500 text-white'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </nav>

            {/* Quick helper card */}
            <div className="mt-4 p-3 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-xl text-center">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white mx-auto flex items-center justify-center mb-1.5 shadow-md shadow-blue-500/30">
                <Bot className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold text-slate-900">Need Guidance?</div>
              <p className="text-[11px] text-slate-600 mt-0.5 mb-2">
                Ask our AI career counselor about your branch opportunities.
              </p>
              <button
                onClick={() => navigate('/ai-assistant')}
                className="w-full py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs rounded-lg shadow-sm transition-colors"
              >
                Launch Chatbot
              </button>
            </div>
          </div>
        </aside>

        {/* Mobile Sidebar Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
              onClick={() => setMobileMenuOpen(false)}
            />

            {/* Drawer */}
            <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white shadow-2xl py-4 px-4 overflow-y-auto">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="font-bold text-sm text-slate-900">RGUKT Navigation</div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {student && (
                <div className="my-3 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                  <div className="text-xs font-bold text-slate-900">{student.fullName}</div>
                  <div className="text-[11px] text-slate-500">{student.campus}</div>
                  <div className="text-[10px] text-blue-600 font-semibold">{student.branch} • {student.currentYear}</div>
                </div>
              )}

              <nav className="space-y-1 mt-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.path.includes('?')
                      ? location.pathname + location.search === item.path
                      : location.pathname === item.path;

                  return (
                    <NavLink
                      key={item.name}
                      to={item.path}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold ${
                        isActive
                          ? 'bg-blue-600 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <div className="flex items-center space-x-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.name}</span>
                      </div>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full font-bold bg-red-500 text-white">
                          {item.badge}
                        </span>
                      )}
                    </NavLink>
                  );
                })}

                {student && (
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleLogout();
                    }}
                    className="w-full mt-4 flex items-center space-x-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                )}
              </nav>
            </div>
          </div>
        )}

        {/* Content Outlet */}
        <main className="flex-1 min-w-0">
          <Outlet />
        </main>
      </div>

      {/* Footer */}
      <footer className="mt-auto bg-white border-t border-slate-200 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="font-medium text-slate-700">
            &copy; {new Date().getFullYear()} RGUKT Career Connect. Exclusively for RGUKT Universities.
          </div>
          <div className="flex items-center space-x-4 text-[11px]">
            <span>Nuzvid</span>
            <span>•</span>
            <span>RK Valley</span>
            <span>•</span>
            <span>Srikakulam</span>
            <span>•</span>
            <span>Ongole</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

