import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { IOpportunity, INDIA_STATES_AND_UTS } from '@/types/shared';
import {
  Search,
  MapPin,
  Clock,
  ShieldCheck,
  BookmarkCheck,
  Bookmark,
  ExternalLink,
  RefreshCw,
  SlidersHorizontal,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Users,
  Trophy,
  FileText,
  ArrowRight,
} from 'lucide-react';

export interface CategoryPageConfig {
  title: string;
  subtitle: string;
  categoryQuery: string; // single or comma-separated
  subCategoryOptions?: { label: string; value: string }[];
  domainOptions?: string[];
  showScholarshipEligibilityBanner?: boolean;
  showHackathonFields?: boolean;
  showWorkModeAndPaid?: boolean;
  showGovType?: boolean;
  showIncomeAndGender?: boolean;
  accentGradient?: string;
}

export const CategoryOpportunitiesPage: React.FC<{ config: CategoryPageConfig }> = ({ config }) => {
  const { student } = useAuth();
  const [opportunities, setOpportunities] = useState<(IOpportunity & { isSaved?: boolean })[]>([]);
  const [eligibleScholarships, setEligibleScholarships] = useState<IOpportunity[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [subCategory, setSubCategory] = useState('all');
  const [domain, setDomain] = useState('all');
  const [stateUT, setStateUT] = useState('All India');
  const [govType, setGovType] = useState('all');
  const [branch, setBranch] = useState('ALL');
  const [workMode, setWorkMode] = useState('all');
  const [isPaid, setIsPaid] = useState('all');
  const [genderEligibility, setGenderEligibility] = useState('all');
  const [categoryEligibility, setCategoryEligibility] = useState('all');
  const [incomeLimit, setIncomeLimit] = useState('');
  const [deadlineDays, setDeadlineDays] = useState('all');
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [statusTab, setStatusTab] = useState<'active' | 'upcoming' | 'closed' | 'archived'>('active');
  const [sortBy, setSortBy] = useState('deadline');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const fetchList = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (config.categoryQuery && config.categoryQuery !== 'all') {
        params.append('category', config.categoryQuery);
      }
      if (search.trim()) params.append('search', search.trim());
      if (subCategory !== 'all') params.append('subCategory', subCategory);
      if (domain !== 'all') params.append('domain', domain);
      if (stateUT !== 'All India') params.append('stateUT', stateUT);
      if (govType !== 'all') params.append('govType', govType);
      if (branch !== 'ALL') params.append('branch', branch);
      if (workMode !== 'all') params.append('workMode', workMode);
      if (isPaid !== 'all') params.append('isPaid', isPaid);
      if (genderEligibility !== 'all') params.append('genderEligibility', genderEligibility);
      if (categoryEligibility !== 'all') params.append('categoryEligibility', categoryEligibility);
      if (incomeLimit.trim()) params.append('incomeLimit', incomeLimit.trim());
      if (deadlineDays !== 'all') params.append('deadlineDays', deadlineDays);
      if (onlyEligible) params.append('onlyEligible', 'true');
      params.append('statusTab', statusTab);
      params.append('sortBy', sortBy);
      params.append('page', String(page));
      params.append('limit', '12');

      const res = await api.get(`/opportunities?${params.toString()}`);
      if (res.data?.success) {
        setOpportunities(res.data.opportunities || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch (err) {
      console.error('Failed to load category opportunities:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchList();
  }, [
    config.categoryQuery,
    subCategory,
    domain,
    stateUT,
    govType,
    branch,
    workMode,
    isPaid,
    genderEligibility,
    categoryEligibility,
    incomeLimit,
    deadlineDays,
    onlyEligible,
    statusTab,
    sortBy,
    page,
  ]);

  useEffect(() => {
    if (config.showScholarshipEligibilityBanner && student) {
      api
        .get('/opportunities/eligible-scholarships')
        .then((res) => {
          if (res.data?.success) setEligibleScholarships(res.data.scholarships || []);
        })
        .catch(() => {});
    }
  }, [config.showScholarshipEligibilityBanner, student]);

  const handleToggleSave = async (id: string, shouldSave: boolean) => {
    if (!student) return;
    try {
      if (shouldSave) await api.post(`/opportunities/${id}/save`);
      else await api.delete(`/opportunities/${id}/save`);
      setOpportunities((prev) =>
        prev.map((o) => (o._id === id ? { ...o, isSaved: shouldSave } : o))
      );
    } catch (err) {
      console.error('Save toggle failed:', err);
    }
  };

  const resetFilters = () => {
    setSearch('');
    setSubCategory('all');
    setDomain('all');
    setStateUT('All India');
    setGovType('all');
    setBranch('ALL');
    setWorkMode('all');
    setIsPaid('all');
    setGenderEligibility('all');
    setCategoryEligibility('all');
    setIncomeLimit('');
    setDeadlineDays('all');
    setOnlyEligible(false);
    setPage(1);
  };

  const renderDeadlineBadge = (opp: IOpportunity) => {
    if (opp.verificationStatus === 'Expired') {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">Expired</span>;
    }
    if (opp.unknownDeadline) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">Deadline: Not specified</span>;
    }
    const days = Math.ceil((new Date(opp.applicationDeadline).getTime() - Date.now()) / 86400000);
    if (days <= 0) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-100 text-red-700">Closes Today</span>;
    }
    if (days <= 7) {
      return <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">{days}d left</span>;
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
        Due {new Date(opp.applicationDeadline).toLocaleDateString('en-IN')}
      </span>
    );
  };

  const renderVerificationBadge = (opp: IOpportunity) => {
    const status = opp.verificationStatus;
    if (status === 'Verified from official source' || status === 'Updated') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800">
          <CheckCircle2 className="w-3 h-3" /> {status}
        </span>
      );
    }
    if (status === 'Awaiting verification' || status === 'Source unavailable') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-900/30 dark:text-amber-300">
          <AlertTriangle className="w-3 h-3" /> {status}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
        <ShieldCheck className="w-3 h-3" /> {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className={`rounded-3xl p-6 text-white shadow-lg bg-gradient-to-r ${config.accentGradient || 'from-slate-900 via-blue-900 to-slate-900'}`}>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">{config.title}</h1>
            <p className="text-xs sm:text-sm text-slate-200 mt-1 max-w-2xl">{config.subtitle}</p>
          </div>
          <div className="flex items-center gap-2 text-xs bg-white/10 backdrop-blur px-3.5 py-2 rounded-xl border border-white/15">
            <ShieldCheck className="w-4 h-4 text-emerald-300" />
            <span>Showing <strong>{total}</strong> verified India-wide listings</span>
          </div>
        </div>
      </div>

      {/* Scholarships You Are Eligible For Section */}
      {config.showScholarshipEligibilityBanner && eligibleScholarships.length > 0 && (
        <div className="bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-900 dark:text-emerald-200 font-bold text-sm">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>Scholarships You Are Eligible For ({eligibleScholarships.length})</span>
            </div>
            <span className="text-[11px] text-emerald-700 dark:text-emerald-300">
              Matched from your profile (missing optional fields never auto-reject)
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {eligibleScholarships.slice(0, 3).map((sch) => (
              <Link
                key={sch._id}
                to={`/opportunities/${sch._id}`}
                className="bg-white dark:bg-slate-900 rounded-xl p-3 border border-emerald-200 dark:border-emerald-800 hover:shadow-md transition flex flex-col justify-between"
              >
                <div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white line-clamp-1">{sch.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{sch.organization}</div>
                </div>
                <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-[11px]">
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    {sch.scholarshipAmount || sch.salaryOrStipend || 'Not specified'}
                  </span>
                  <span className="text-blue-600 font-semibold flex items-center gap-0.5">
                    View <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Active / Upcoming / Closed / Archived Lifecycle Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
          {([
            { id: 'active', label: 'Active' },
            { id: 'upcoming', label: 'Upcoming' },
            { id: 'closed', label: 'Closed' },
            { id: 'archived', label: 'Archived' },
          ] as const).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => { setStatusTab(t.id); setPage(1); }}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                statusTab === t.id
                  ? 'bg-slate-900 text-white dark:bg-blue-600'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="text-[11px] text-slate-500">
          Showing <strong>{total}</strong> {statusTab} record{total === 1 ? '' : 's'}
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-4 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setPage(1);
              fetchList();
            }}
            className="relative flex-1"
          >
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${config.title.toLowerCase()} by title, provider, skills, state...`}
              className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={stateUT}
              onChange={(e) => { setStateUT(e.target.value); setPage(1); }}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
            >
              {INDIA_STATES_AND_UTS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyEligible((v) => !v)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold border transition ${
                onlyEligible
                  ? 'bg-blue-600 text-white border-blue-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
              }`}
            >
              Eligible for Me
            </button>

            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className="px-3 py-2 rounded-xl text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Filters</span>
            </button>

            <button
              type="button"
              onClick={() => { setPage(1); fetchList(); }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white"
            >
              Search
            </button>
          </div>
        </div>

        {/* Subcategory Quick Chips */}
        {config.subCategoryOptions && config.subCategoryOptions.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            <button
              onClick={() => { setSubCategory('all'); setPage(1); }}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                subCategory === 'all'
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
              }`}
            >
              All Types
            </button>
            {config.subCategoryOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => { setSubCategory(opt.value); setPage(1); }}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                  subCategory === opt.value
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-blue-600 dark:border-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* Expanded Filters Panel */}
        {filtersOpen && (
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Branch</label>
              <select
                value={branch}
                onChange={(e) => { setBranch(e.target.value); setPage(1); }}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                <option value="ALL">All Branches</option>
                {['CSE', 'ECE', 'EEE', 'ME', 'CE', 'CHE', 'MME'].map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            {config.domainOptions && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Domain / Focus</label>
                <select
                  value={domain}
                  onChange={(e) => { setDomain(e.target.value); setPage(1); }}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                >
                  <option value="all">All Domains</option>
                  {config.domainOptions.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
            )}

            {config.showWorkModeAndPaid && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Mode</label>
                  <select
                    value={workMode}
                    onChange={(e) => { setWorkMode(e.target.value); setPage(1); }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  >
                    <option value="all">All Modes</option>
                    <option value="Remote">Remote / Online</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="On-site">On-site / Offline</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Compensation</label>
                  <select
                    value={isPaid}
                    onChange={(e) => { setIsPaid(e.target.value); setPage(1); }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  >
                    <option value="all">All (Paid & Unpaid)</option>
                    <option value="true">Paid / Stipend / Funded</option>
                    <option value="false">Unpaid / Free Learning</option>
                  </select>
                </div>
              </>
            )}

            {config.showGovType && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Authority Type</label>
                <select
                  value={govType}
                  onChange={(e) => { setGovType(e.target.value); setPage(1); }}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                >
                  <option value="all">All Authorities</option>
                  <option value="Central">Central Government</option>
                  <option value="State">State Government</option>
                  <option value="UT">Union Territory</option>
                  <option value="Research">Research Institute</option>
                  <option value="Private">Private / Corporate</option>
                </select>
              </div>
            )}

            {config.showIncomeAndGender && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Gender Eligibility</label>
                  <select
                    value={genderEligibility}
                    onChange={(e) => { setGenderEligibility(e.target.value); setPage(1); }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  >
                    <option value="all">All</option>
                    <option value="Female">Girls / Women</option>
                    <option value="Male">Male</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Social Category</label>
                  <select
                    value={categoryEligibility}
                    onChange={(e) => { setCategoryEligibility(e.target.value); setPage(1); }}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  >
                    <option value="all">All Categories</option>
                    <option value="General">General</option>
                    <option value="OBC">OBC</option>
                    <option value="SC">SC</option>
                    <option value="ST">ST</option>
                    <option value="EWS">EWS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 mb-1">Your Family Income (INR/yr)</label>
                  <input
                    type="number"
                    value={incomeLimit}
                    onChange={(e) => { setIncomeLimit(e.target.value); setPage(1); }}
                    placeholder="e.g. 250000"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Deadline Window</label>
              <select
                value={deadlineDays}
                onChange={(e) => { setDeadlineDays(e.target.value); setPage(1); }}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                <option value="all">Any Deadline</option>
                <option value="7">Closing within 7 days</option>
                <option value="15">Closing within 15 days</option>
                <option value="30">Closing within 30 days</option>
                <option value="60">Closing within 60 days</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Sort By</label>
              <select
                value={sortBy}
                onChange={(e) => { setSortBy(e.target.value); setPage(1); }}
                className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl"
              >
                <option value="deadline">Nearest Deadline</option>
                <option value="newest">Recently Added</option>
                <option value="title">Title (A-Z)</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                className="px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-xl"
              >
                Reset All Filters
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
        </div>
      ) : opportunities.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl p-10 border border-slate-200 dark:border-slate-800 text-center space-y-2">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No matching listings found</p>
          <p className="text-xs text-slate-500">Try clearing some filters or searching with broader keywords.</p>
          <button onClick={resetFilters} className="mt-2 px-4 py-2 bg-blue-600 text-white text-xs font-semibold rounded-xl">
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {opportunities.map((opp) => (
            <div
              key={opp._id}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  {renderVerificationBadge(opp)}
                  <button
                    onClick={() => handleToggleSave(opp._id, !opp.isSaved)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
                    title={opp.isSaved ? 'Remove from Saved' : 'Save Opportunity'}
                  >
                    {opp.isSaved ? (
                      <BookmarkCheck className="w-4 h-4 text-blue-600" />
                    ) : (
                      <Bookmark className="w-4 h-4" />
                    )}
                  </button>
                </div>

                <div>
                  <Link
                    to={`/opportunities/${opp._id}`}
                    className="text-sm font-bold text-slate-900 dark:text-white hover:text-blue-600 line-clamp-2"
                  >
                    {opp.title}
                  </Link>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{opp.organization}</p>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[11px]">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md text-slate-700 dark:text-slate-300">
                    <MapPin className="w-3 h-3" /> {opp.stateUT || opp.location || 'Not specified'}
                  </span>
                  <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 rounded-md font-medium">
                    {opp.workMode}
                  </span>
                  {opp.duration && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md text-slate-600 dark:text-slate-300">
                      <Clock className="w-3 h-3" /> {opp.duration}
                    </span>
                  )}
                </div>

                {/* Category-specific highlights */}
                {config.showHackathonFields && (opp.teamSize || opp.prizes) && (
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 space-y-1 bg-slate-50 dark:bg-slate-800/60 p-2 rounded-xl">
                    {opp.teamSize && (
                      <div className="flex items-center gap-1.5">
                        <Users className="w-3 h-3 text-indigo-500" /> Team: {opp.teamSize}
                      </div>
                    )}
                    {opp.prizes && (
                      <div className="flex items-center gap-1.5">
                        <Trophy className="w-3 h-3 text-amber-500" /> Prizes: {opp.prizes}
                      </div>
                    )}
                  </div>
                )}

                {opp.requiredDocuments && opp.requiredDocuments.length > 0 && config.showScholarshipEligibilityBanner && (
                  <div className="text-[11px] text-slate-500 flex items-start gap-1">
                    <FileText className="w-3 h-3 mt-0.5 flex-shrink-0" />
                    <span className="line-clamp-1">Docs: {opp.requiredDocuments.join(', ')}</span>
                  </div>
                )}

                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  {opp.scholarshipAmount || opp.salaryOrStipend || 'Not specified'}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>Source: {opp.sourceName}</span>
                  {renderDeadlineBadge(opp)}
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to={`/opportunities/${opp._id}`}
                    className="flex-1 text-center py-2 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                  >
                    Details
                  </Link>
                  <a
                    href={opp.officialApplyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 text-center py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <span>Official Apply</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-slate-500">
            Page <strong>{page}</strong> of <strong>{totalPages}</strong>
          </span>
          <button
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

