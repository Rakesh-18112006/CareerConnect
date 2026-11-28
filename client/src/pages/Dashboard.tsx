import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { IOpportunity } from '@/types/shared';
import {
  Briefcase,
  Building2,
  Laptop,
  GraduationCap,
  Award,
  Sparkles,
  ArrowRight,
  BookmarkCheck,
  Map,
  FileText,
  Clock,
  Calendar,
  ShieldCheck,
  CheckCircle2,
  ExternalLink,
  Bot,
  UserCheck,
  TrendingUp,
  Trophy,
  IndianRupee,
} from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { student } = useAuth();
  const navigate = useNavigate();

  const [recommended, setRecommended] = useState<any[]>([]);
  const [latestGovt, setLatestGovt] = useState<IOpportunity[]>([]);
  const [latestPrivate, setLatestPrivate] = useState<IOpportunity[]>([]);
  const [latestInternships, setLatestInternships] = useState<IOpportunity[]>([]);
  const [latestScholarships, setLatestScholarships] = useState<IOpportunity[]>([]);
  const [eligibleScholarships, setEligibleScholarships] = useState<IOpportunity[]>([]);
  const [upcomingHackathons, setUpcomingHackathons] = useState<IOpportunity[]>([]);
  const [recentlyAdded, setRecentlyAdded] = useState<IOpportunity[]>([]);
  const [upcomingDeadlines, setUpcomingDeadlines] = useState<IOpportunity[]>([]);
  const [savedItems, setSavedItems] = useState<any[]>([]);
  const [savedCount, setSavedCount] = useState<number>(0);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [roadmapsProgress, setRoadmapsProgress] = useState<any[]>([]);
  const [resumeCount, setResumeCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      setLoading(true);
      try {
        const [
          recsRes,
          govtRes,
          privRes,
          internRes,
          scholRes,
          eligScholRes,
          hackRes,
          recentRes,
          deadlinesRes,
          savedRes,
          progressRes,
          resumesRes,
          annRes,
        ] = await Promise.all([
          api.get('/opportunities/recommended').catch(() => ({ data: { recommendations: [] } })),
          api.get('/opportunities?category=government-job&limit=3'),
          api.get('/opportunities?category=private-job&limit=3'),
          api.get('/opportunities?category=internship&limit=3'),
          api.get('/opportunities?category=scholarship&limit=3'),
          api.get('/opportunities/eligible-scholarships').catch(() => ({ data: { scholarships: [] } })),
          api.get('/opportunities?category=hackathon&limit=3'),
          api.get('/opportunities?sortBy=newest&order=desc&limit=4'),
          api.get('/opportunities?sortBy=deadline&order=asc&limit=4'),
          api.get('/opportunities/saved').catch(() => ({ data: { opportunities: [] } })),
          api.get('/roadmaps/progress/all').catch(() => ({ data: { progressList: [] } })),
          api.get('/resumes').catch(() => ({ data: { resumes: [] } })),
          api.get('/system/announcements').catch(() => ({ data: { announcements: [] } })),
        ]);

        setRecommended(recsRes.data?.recommendations || []);
        setLatestGovt(govtRes.data?.opportunities || []);
        setLatestPrivate(privRes.data?.opportunities || []);
        setLatestInternships(internRes.data?.opportunities || []);
        setLatestScholarships(scholRes.data?.opportunities || []);
        setEligibleScholarships(eligScholRes.data?.scholarships || []);
        setUpcomingHackathons(hackRes.data?.opportunities || []);
        setRecentlyAdded(recentRes.data?.opportunities || []);
        setUpcomingDeadlines(deadlinesRes.data?.opportunities || []);
        const sList = savedRes.data?.opportunities || [];
        setSavedItems(sList);
        setSavedCount(sList.length);
        setRoadmapsProgress(progressRes.data?.progressList || []);
        setResumeCount(resumesRes.data?.resumes?.length || 0);
        setAnnouncements(annRes.data?.announcements || []);
      } catch (e) {
        console.error('Error fetching dashboard data:', e);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const getDaysLeft = (dateStr: string) => {
    const diff = new Date(dateStr).getTime() - Date.now();
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return days > 0 ? `${days} days left` : 'Closes today';
  };

  return (
    <div className="space-y-6">
      {/* Active Platform Announcements */}
      {announcements.length > 0 && (
        <div className="space-y-2">
          {announcements.slice(0, 2).map((ann) => (
            <div
              key={ann._id}
              onClick={() => ann.linkUrl && navigate(ann.linkUrl)}
              className={`p-3.5 rounded-2xl border text-xs flex items-center justify-between cursor-pointer ${
                ann.severity === 'urgent'
                  ? 'bg-red-50 border-red-200 text-red-900'
                  : ann.severity === 'important'
                  ? 'bg-amber-50 border-amber-200 text-amber-900'
                  : 'bg-blue-50 border-blue-200 text-blue-900'
              }`}
            >
              <div>
                <strong className="uppercase tracking-wider mr-2">[{ann.severity}]</strong>
                <strong>{ann.title}:</strong> {ann.message}
              </div>
              <ArrowRight className="w-4 h-4 flex-shrink-0" />
            </div>
          ))}
        </div>
      )}

      {/* Welcome Banner */}
      <div className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-xl border border-slate-800">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 text-xs font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              <span>Official Student Portal • {student?.campus}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome, {student?.fullName || 'RGUKT Student'}!
            </h1>
            <p className="text-slate-300 text-xs sm:text-sm max-w-xl">
              Your centralized career acceleration hub: explore verified jobs, research internships, structured branch roadmaps, and instant AI guidance.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-2 text-xs text-slate-300">
              <span className="bg-slate-800 px-2.5 py-1 rounded-md border border-slate-700 font-medium">
                Branch: <strong className="text-white">{student?.branch}</strong>
              </span>
              <span className="bg-slate-800 px-2.5 py-1 rounded-md border border-slate-700 font-medium">
                Standing: <strong className="text-white">{student?.currentYear} ({student?.currentSemester})</strong>
              </span>
              {student?.cgpa && (
                <span className="bg-slate-800 px-2.5 py-1 rounded-md border border-slate-700 font-medium">
                  CGPA: <strong className="text-emerald-400">{student?.cgpa}</strong>
                </span>
              )}
            </div>
          </div>

          {/* Quick CTA Actions */}
          <div className="flex flex-col sm:flex-row md:flex-col gap-2.5 w-full md:w-auto flex-shrink-0">
            <button
              onClick={() => navigate('/ai-assistant')}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center justify-center space-x-2"
            >
              <Bot className="w-4 h-4" />
              <span>Ask AI Career Chatbot</span>
            </button>
            <button
              onClick={() => navigate('/resume-builder')}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center space-x-2"
            >
              <FileText className="w-4 h-4 text-blue-400" />
              <span>{resumeCount > 0 ? 'Edit My Resume' : 'Create Resume'}</span>
            </button>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-0 top-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => navigate('/opportunities')}
          className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:border-blue-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Live Opportunities</span>
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Briefcase className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            {latestGovt.length + latestPrivate.length + latestInternships.length}+
          </div>
          <div className="text-[11px] text-emerald-600 font-medium mt-1 flex items-center space-x-1">
            <TrendingUp className="w-3 h-3" />
            <span>Verified from Official Portals</span>
          </div>
        </div>

        <div
          onClick={() => navigate('/saved')}
          className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:border-blue-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Saved Opportunities</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <BookmarkCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            {savedCount}
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">
            Bookmarked for application
          </div>
        </div>

        <div
          onClick={() => navigate('/opportunities?category=scholarship')}
          className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm hover:border-amber-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Eligible Scholarships</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-900/30 text-amber-600 flex items-center justify-center group-hover:bg-amber-600 group-hover:text-white transition-colors">
              <Award className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mt-2">
            {eligibleScholarships.length}
          </div>
          <div className="text-[11px] text-amber-600 font-medium mt-1">
            Matched to your profile
          </div>
        </div>

        <div
          onClick={() => navigate('/resume-builder')}
          className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm hover:border-blue-300 transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Resume Status</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-colors">
              <FileText className="w-4 h-4" />
            </div>
          </div>
          <div className="text-xl sm:text-2xl font-black text-slate-900 mt-2">
            {resumeCount > 0 ? 'Ready' : 'Incomplete'}
          </div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">
            {resumeCount > 0 ? `${resumeCount} draft available` : 'Build ATS resume now'}
          </div>
        </div>
      </div>

      {/* Main Dashboard Layout: Two Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Recommended & Categorized Opportunities */}
        <div className="lg:col-span-2 space-y-6">
          {/* Recommended Opportunities */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="flex items-center space-x-2">
                  <Sparkles className="w-4 h-4 text-amber-500" />
                  <h2 className="font-bold text-base text-slate-900">
                    Personalized Recommendations
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  Algorithmically matched for {student?.branch} Engineering students at {student?.campus}
                </p>
              </div>

              <button
                onClick={() => navigate('/opportunities')}
                className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {recommended.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Loading tailored recommendations for your profile...
              </div>
            ) : (
              <div className="space-y-3">
                {recommended.slice(0, 3).map((rec: any) => (
                  <div
                    key={rec.opportunity._id}
                    onClick={() => navigate(`/opportunities/${rec.opportunity._id}`)}
                    className="p-3.5 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-bold text-xs sm:text-sm text-slate-900 group-hover:text-blue-600 transition-colors">
                          {rec.opportunity.title}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {rec.matchScore}% Match
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-600">
                        {rec.opportunity.organization} • {rec.opportunity.location}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 pt-1">
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-slate-700 font-medium">
                          {rec.opportunity.salaryOrStipend}
                        </span>
                        {rec.matchReasons?.[0] && (
                          <span className="text-emerald-700 font-medium">
                            ✓ {rec.matchReasons[0]}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 text-xs flex-shrink-0">
                      <span className="text-slate-400 flex items-center space-x-1 text-[11px]">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{getDaysLeft(rec.opportunity.applicationDeadline)}</span>
                      </span>
                      <button className="p-1.5 rounded-lg bg-blue-50 text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Opportunities Categories Hub */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Government Jobs Card */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Building2 className="w-4 h-4 text-blue-600" />
                    <h3 className="font-bold text-sm text-slate-900">Government & PSUs</h3>
                  </div>
                  <span className="text-[10px] font-bold bg-blue-50 text-blue-700 px-2 py-0.5 rounded-full">
                    Official
                  </span>
                </div>
                <div className="space-y-2.5">
                  {latestGovt.slice(0, 2).map((opp) => (
                    <div
                      key={opp._id}
                      onClick={() => navigate(`/opportunities/${opp._id}`)}
                      className="p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <div className="font-semibold text-xs text-slate-900 line-clamp-1">
                        {opp.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {opp.organization} • {opp.salaryOrStipend}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <button
                onClick={() => navigate('/opportunities?category=government-job')}
                className="mt-4 text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center justify-between pt-2 border-t border-slate-100"
              >
                <span>Browse All Govt Jobs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Private Sector Jobs Card */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Laptop className="w-4 h-4 text-indigo-600" />
                    <h3 className="font-bold text-sm text-slate-900">Private Sector Roles</h3>
                  </div>
                  <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                    Tech & Core
                  </span>
                </div>
                <div className="space-y-2.5">
                  {latestPrivate.slice(0, 2).map((opp) => (
                    <div
                      key={opp._id}
                      onClick={() => navigate(`/opportunities/${opp._id}`)}
                      className="p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <div className="font-semibold text-xs text-slate-900 line-clamp-1">
                        {opp.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {opp.organization} • {opp.salaryOrStipend}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <button
                onClick={() => navigate('/opportunities?category=private-job')}
                className="mt-4 text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center justify-between pt-2 border-t border-slate-100"
              >
                <span>Browse Private Jobs</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Internships Card */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <GraduationCap className="w-4 h-4 text-emerald-600" />
                    <h3 className="font-bold text-sm text-slate-900">Internships & Research</h3>
                  </div>
                  <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                    Stipend
                  </span>
                </div>
                <div className="space-y-2.5">
                  {latestInternships.slice(0, 2).map((opp) => (
                    <div
                      key={opp._id}
                      onClick={() => navigate(`/opportunities/${opp._id}`)}
                      className="p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <div className="font-semibold text-xs text-slate-900 line-clamp-1">
                        {opp.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {opp.organization} • {opp.salaryOrStipend}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <button
                onClick={() => navigate('/opportunities?category=internship')}
                className="mt-4 text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center justify-between pt-2 border-t border-slate-100"
              >
                <span>Browse Internships</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Scholarships & Hackathons Card */}
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center space-x-2">
                    <Award className="w-4 h-4 text-amber-600" />
                    <h3 className="font-bold text-sm text-slate-900">Scholarships & SIH</h3>
                  </div>
                  <span className="text-[10px] font-bold bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">
                    Grants
                  </span>
                </div>
                <div className="space-y-2.5">
                  {latestScholarships.slice(0, 2).map((opp) => (
                    <div
                      key={opp._id}
                      onClick={() => navigate(`/opportunities/${opp._id}`)}
                      className="p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors cursor-pointer"
                    >
                      <div className="font-semibold text-xs text-slate-900 line-clamp-1">
                        {opp.title}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {opp.organization} • {opp.salaryOrStipend}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <button
                onClick={() => navigate('/opportunities?category=scholarship')}
                className="mt-4 text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center justify-between pt-2 border-t border-slate-100"
              >
                <span>Browse Scholarships</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Deadlines, Roadmaps & Career Guidance */}
        <div className="space-y-6">
          {/* Upcoming Application Deadlines */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center space-x-2">
                <Clock className="w-4 h-4 text-red-500" />
                <h3 className="font-bold text-sm text-slate-900">Impending Deadlines</h3>
              </div>
              <span className="text-[10px] font-bold bg-red-50 text-red-600 px-2 py-0.5 rounded-full">
                Don't Miss
              </span>
            </div>

            <div className="space-y-3">
              {upcomingDeadlines.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center">
                  No immediate deadlines approaching.
                </div>
              ) : (
                upcomingDeadlines.map((opp) => (
                  <div
                    key={opp._id}
                    onClick={() => navigate(`/opportunities/${opp._id}`)}
                    className="p-3 rounded-xl border border-slate-100 hover:border-red-200 hover:bg-red-50/20 transition-all cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <div className="font-semibold text-xs text-slate-900 line-clamp-1">
                        {opp.title}
                      </div>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-red-100 text-red-700 flex-shrink-0">
                        {getDaysLeft(opp.applicationDeadline)}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                      <span>{opp.organization}</span>
                      <span>{new Date(opp.applicationDeadline).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Branch Learning Roadmaps Widget */}
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-2xl p-5 shadow-lg">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Map className="w-4 h-4 text-indigo-400" />
                <h3 className="font-bold text-sm">Learning Roadmaps</h3>
              </div>
              <span className="text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2 py-0.5 rounded-full">
                {student?.branch}
              </span>
            </div>

            <p className="text-xs text-slate-300 mb-4">
              Master core {student?.branch} concepts from beginner fundamentals to capstone silicon & software projects.
            </p>

            <button
              onClick={() => navigate('/roadmaps')}
              className="w-full py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-xl transition-colors shadow-sm flex items-center justify-center space-x-1.5"
            >
              <span>Explore Branch Roadmaps</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Career Explorer Quick Jump */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div className="font-bold text-sm text-slate-900 mb-1">
              Branch Career Explorer
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Explore in-demand domains tailored exclusively for {student?.branch} engineers at RGUKT.
            </p>
            <button
              onClick={() => navigate('/career-explorer')}
              className="w-full py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center space-x-1"
            >
              <span>Explore {student?.branch} Domains</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Eligible Scholarships Section */}
      {eligibleScholarships.length > 0 && (
        <div className="bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center space-x-2">
                <Award className="w-4 h-4 text-amber-600" />
                <h2 className="font-bold text-base text-slate-900">Scholarships You Are Eligible For</h2>
                <span className="text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-200 px-2 py-0.5 rounded-full">
                  {eligibleScholarships.length} Matched
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Dynamically matched from your profile — category, income, branch & academic year
              </p>
            </div>
            <button
              onClick={() => navigate('/opportunities?category=scholarship')}
              className="text-xs font-semibold text-amber-700 hover:text-amber-900 flex items-center space-x-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {eligibleScholarships.slice(0, 6).map((sch) => (
              <div
                key={sch._id}
                onClick={() => navigate(`/opportunities/${sch._id}`)}
                className="bg-white rounded-xl border border-amber-100 p-3.5 hover:border-amber-300 hover:shadow-sm transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="font-semibold text-xs text-slate-900 line-clamp-2 leading-snug">
                    {sch.title}
                  </div>
                  {(sch as any).scholarshipAmount && (
                    <span className="flex-shrink-0 flex items-center text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-100 px-1.5 py-0.5 rounded-full">
                      <IndianRupee className="w-2.5 h-2.5 mr-0.5" />
                      {(sch as any).scholarshipAmount}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 mb-2">{sch.organization}</div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="flex items-center space-x-1">
                    <Clock className="w-3 h-3" />
                    <span>{getDaysLeft(sch.applicationDeadline)}</span>
                  </span>
                  <span className="bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-medium">
                    Eligible ✓
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upcoming Hackathons Section */}
      {upcomingHackathons.length > 0 && (
        <div className="bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <div className="flex items-center space-x-2">
                <Trophy className="w-4 h-4 text-violet-600" />
                <h2 className="font-bold text-base text-slate-900">Upcoming Hackathons & Competitions</h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Coding challenges, Smart India Hackathon, college fests & national contests
              </p>
            </div>
            <button
              onClick={() => navigate('/opportunities?category=hackathon')}
              className="text-xs font-semibold text-violet-700 hover:text-violet-900 flex items-center space-x-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcomingHackathons.slice(0, 6).map((hack) => (
              <div
                key={hack._id}
                onClick={() => navigate(`/opportunities/${hack._id}`)}
                className="bg-white rounded-xl border border-violet-100 p-3.5 hover:border-violet-300 hover:shadow-sm transition-all cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="font-semibold text-xs text-slate-900 line-clamp-2 leading-snug">
                    {hack.title}
                  </div>
                  {hack.salaryOrStipend && hack.salaryOrStipend !== '—' && (
                    <span className="flex-shrink-0 text-[10px] font-bold text-violet-700 bg-violet-50 border border-violet-100 px-1.5 py-0.5 rounded-full">
                      {hack.salaryOrStipend}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-500 mb-2">{hack.organization}</div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span className="flex items-center space-x-1">
                    <Clock className="w-3 h-3" />
                    <span>{getDaysLeft(hack.applicationDeadline)}</span>
                  </span>
                  <span className="bg-violet-50 text-violet-700 px-1.5 py-0.5 rounded font-medium">
                    Register Now
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recently Added Opportunities & Application Tracking */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Recently Added Opportunities</h3>
            </div>
            <button
              onClick={() => navigate('/opportunities')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
            >
              <span>Browse All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {recentlyAdded.length === 0 ? (
            <div className="text-xs text-slate-400 py-4 text-center">No recent listings yet.</div>
          ) : (
            <div className="space-y-2.5">
              {recentlyAdded.slice(0, 4).map((opp) => (
                <div
                  key={opp._id}
                  onClick={() => navigate(`/opportunities/${opp._id}`)}
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-blue-200 hover:bg-blue-50/30 transition-all cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-slate-900 dark:text-white truncate">{opp.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">{opp.organization} • {opp.category.replace('-', ' ')}</div>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 flex-shrink-0">
                    {getDaysLeft(opp.applicationDeadline)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <BookmarkCheck className="w-4 h-4 text-amber-600" />
              <h3 className="font-bold text-sm text-slate-900 dark:text-white">Application Tracking</h3>
            </div>
            <button
              onClick={() => navigate('/saved')}
              className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center space-x-1"
            >
              <span>Manage All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {savedItems.length === 0 ? (
            <div className="text-xs text-slate-400 py-4 text-center">
              Save opportunities to track your Saved, Applied, Interview & Accepted status.
            </div>
          ) : (
            <div className="space-y-2.5">
              {savedItems.slice(0, 4).map((item: any) => (
                <div
                  key={item._id}
                  onClick={() => navigate('/saved')}
                  className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-amber-200 hover:bg-amber-50/20 transition-all cursor-pointer flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-semibold text-xs text-slate-900 dark:text-white truncate">{item.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">{item.organization}</div>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 flex-shrink-0">
                    {item.applicationStatus || 'saved'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

