import React, { useState, useEffect } from 'react';
import { useSearchParams, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { IOpportunity, OpportunityCategory, INDIA_STATES_AND_UTS } from '@/types/shared';
import { OpportunityDetailModal } from '../components/OpportunityDetailModal';
import {
  Search,
  Filter,
  Briefcase,
  Building2,
  Laptop,
  GraduationCap,
  Award,
  Trophy,
  MapPin,
  Clock,
  ShieldCheck,
  BookmarkCheck,
  Bookmark,
  CheckCircle2,
  ArrowRight,
  ExternalLink,
  RefreshCw,
  SlidersHorizontal,
  FlaskConical,
  Wrench,
} from 'lucide-react';

export const Opportunities: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { id: routeOppId } = useParams<{ id?: string }>();
  const { student } = useAuth();

  const [opportunities, setOpportunities] = useState<(IOpportunity & { isSaved?: boolean })[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters
  const categoryParam = searchParams.get('category') || 'all';
  const searchParam = searchParams.get('search') || '';
  const [category, setCategory] = useState<string>(categoryParam);
  const [search, setSearch] = useState(searchParam);
  const [campus, setCampus] = useState('ALL');
  const [branch, setBranch] = useState('ALL');
  const [workMode, setWorkMode] = useState('all');
  const [isPaid, setIsPaid] = useState('all');
  const [onlyEligible, setOnlyEligible] = useState(false);
  const [sortBy, setSortBy] = useState('deadline');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [stateUT, setStateUT] = useState('All India');
  const [govType, setGovType] = useState('all');
  const [subCategory, setSubCategory] = useState('all');
  const [genderEligibility, setGenderEligibility] = useState('all');
  const [categoryEligibility, setCategoryEligibility] = useState('all');
  const [incomeLimit, setIncomeLimit] = useState('');
  const [deadlineDays, setDeadlineDays] = useState('all');

  // Modal State
  const [selectedOpportunity, setSelectedOpportunity] = useState<(IOpportunity & { isSaved?: boolean }) | null>(null);

  // Sync category & search params
  useEffect(() => {
    const param = searchParams.get('category');
    if (param) {
      setCategory(param);
    } else {
      setCategory('all');
    }
    const q = searchParams.get('search');
    if (q !== null) {
      setSearch(q);
    }
  }, [searchParams]);

  // Fetch opportunities
  const fetchOpportunities = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (category !== 'all') params.append('category', category);
      if (search.trim()) params.append('search', search.trim());
      if (campus !== 'ALL') params.append('campus', campus);
      if (branch !== 'ALL') params.append('branch', branch);
      if (workMode !== 'all') params.append('workMode', workMode);
      if (isPaid !== 'all') params.append('isPaid', isPaid);
      if (onlyEligible) params.append('onlyEligible', 'true');
      if (stateUT !== 'All India') params.append('stateUT', stateUT);
      if (govType !== 'all') params.append('govType', govType);
      if (subCategory !== 'all') params.append('subCategory', subCategory);
      if (genderEligibility !== 'all') params.append('genderEligibility', genderEligibility);
      if (categoryEligibility !== 'all') params.append('categoryEligibility', categoryEligibility);
      if (incomeLimit.trim() !== '') params.append('incomeLimit', incomeLimit.trim());
      if (deadlineDays !== 'all') params.append('deadlineDays', deadlineDays);
      params.append('sortBy', sortBy);
      params.append('page', page.toString());
      params.append('limit', '12');

      const res = await api.get(`/opportunities?${params.toString()}`);
      if (res.data?.success) {
        setOpportunities(res.data.opportunities || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch (e) {
      console.error('Failed to fetch opportunities:', e);
    } finally {
      setLoading(false);
    }
  };

  // Open modal automatically if navigated to /opportunities/:id
  useEffect(() => {
    if (!routeOppId) return;
    const match = opportunities.find((o) => o._id === routeOppId);
    if (match) {
      setSelectedOpportunity(match);
    } else {
      api.get(`/opportunities/${routeOppId}`).then((res) => {
        if (res.data?.success && res.data.opportunity) {
          setSelectedOpportunity(res.data.opportunity);
        }
      }).catch(() => {});
    }
  }, [routeOppId, opportunities]);

  useEffect(() => {
    fetchOpportunities();
  }, [category, searchParam, campus, branch, workMode, isPaid, onlyEligible, sortBy, page, stateUT, govType, subCategory, genderEligibility, categoryEligibility, incomeLimit, deadlineDays]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchOpportunities();
  };

  const handleCategoryChange = (newCat: string) => {
    setCategory(newCat);
    setPage(1);
    if (newCat === 'all') {
      searchParams.delete('category');
    } else {
      searchParams.set('category', newCat);
    }
    setSearchParams(searchParams);
  };

  const handleToggleSave = async (id: string, shouldSave: boolean) => {
    if (!student) return;
    try {
      if (shouldSave) {
        await api.post(`/opportunities/${id}/save`);
      } else {
        await api.delete(`/opportunities/${id}/save`);
      }

      setOpportunities((prev) =>
        prev.map((opp) => (opp._id === id ? { ...opp, isSaved: shouldSave } : opp))
      );

      if (selectedOpportunity && selectedOpportunity._id === id) {
        setSelectedOpportunity({ ...selectedOpportunity, isSaved: shouldSave });
      }
    } catch (e) {
      console.error('Save error:', e);
    }
  };

  const categories = [
    { id: 'all', label: 'All Opportunities', icon: Briefcase },
    { id: 'government-job', label: 'Government & PSUs', icon: Building2 },
    { id: 'private-job', label: 'Private Sector', icon: Laptop },
    { id: 'internship', label: 'Internships', icon: GraduationCap },
    { id: 'scholarship', label: 'Scholarships', icon: Award },
    { id: 'hackathon', label: 'Hackathons', icon: Trophy },
    { id: 'fellowship', label: 'Fellowships', icon: FlaskConical },
    { id: 'apprenticeship', label: 'Apprenticeships', icon: Wrench },
  ];

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
              <span>Opportunities Discovery</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                {total} Available
              </span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Aggregated from verified central & state government portals, PSUs, scholarships, fellowships, apprenticeships, hackathons, and top private employers across India.
            </p>
          </div>

          {/* Quick Search */}
          <form onSubmit={handleSearchSubmit} className="flex items-center space-x-2 max-w-md w-full">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by role, company, skills, or location..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-sm transition"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => setFiltersOpen(!filtersOpen)}
              className={`p-2 border rounded-xl text-xs transition flex items-center ${
                filtersOpen
                  ? 'bg-blue-50 border-blue-300 text-blue-600'
                  : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center space-x-2 overflow-x-auto pt-5 pb-1 border-t border-slate-100 mt-5">
          {categories.map((cat) => {
            const Icon = cat.icon;
            const isSelected = category === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`flex items-center space-x-2 px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{cat.label}</span>
              </button>
            );
          })}
        </div>

        {/* Collapsible Advanced Filters Tray */}
        {filtersOpen && (
          <div className="pt-4 mt-4 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3 animate-in fade-in duration-150">
            {/* State / UT Filter */}
            <div className="col-span-2 sm:col-span-1 lg:col-span-2">
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                State / UT
              </label>
              <select
                value={stateUT}
                onChange={(e) => { setStateUT(e.target.value); setPage(1); }}
                className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              >
                {INDIA_STATES_AND_UTS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            {/* Gov Type Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Gov Type
              </label>
              <select
                value={govType}
                onChange={(e) => { setGovType(e.target.value); setPage(1); }}
                className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              >
                <option value="all">All Types</option>
                <option value="Central">Central Govt</option>
                <option value="State">State Govt</option>
                <option value="UT">Union Territory</option>
                <option value="Private">Private</option>
                <option value="Research">Research / PSU</option>
              </select>
            </div>

            {/* Campus Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Campus
              </label>
              <select
                value={campus}
                onChange={(e) => setCampus(e.target.value)}
                className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              >
                <option value="ALL">All Campuses</option>
                <option value="RGUKT Nuzvid">RGUKT Nuzvid</option>
                <option value="RGUKT RK Valley">RGUKT RK Valley</option>
                <option value="RGUKT Srikakulam">RGUKT Srikakulam</option>
                <option value="RGUKT Ongole">RGUKT Ongole</option>
              </select>
            </div>

            {/* Branch Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Branch
              </label>
              <select
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
              >
                <option value="ALL">All Branches</option>
                <option value="ECE">ECE</option>
                <option value="CSE">CSE</option>
                <option value="EEE">EEE</option>
                <option value="ME">Mechanical</option>
                <option value="CE">Civil</option>
                <option value="CHE">Chemical</option>
                <option value="MME">MME</option>
              </select>
            </div>

            {/* Work Mode */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Work Mode
              </label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              >
                <option value="all">All Modes</option>
                <option value="On-site">On-site</option>
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
              </select>
            </div>

            {/* Sort By */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              >
                <option value="deadline">Closest Deadline</option>
                <option value="newest">Recently Discovered</option>
                <option value="title">Alphabetical (A-Z)</option>
              </select>
            </div>

            {/* Only Eligible Toggle */}
            <div className="col-span-2 sm:col-span-1 flex flex-col justify-end">
              <label className="inline-flex items-center space-x-2 text-xs font-bold text-slate-700 cursor-pointer p-1.5 bg-slate-50 rounded-lg border border-slate-200">
                <input
                  type="checkbox"
                  checked={onlyEligible}
                  onChange={(e) => setOnlyEligible(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500 w-4 h-4"
                />
                <span>Only My Eligibility</span>
              </label>
            </div>

            {/* Subcategory Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Subcategory
              </label>
              <select
                value={subCategory}
                onChange={(e) => { setSubCategory(e.target.value); setPage(1); }}
                className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              >
                <option value="all">All Subcategories</option>
                <option value="Central Government">Central Government</option>
                <option value="State Government">State Government</option>
                <option value="NSP">NSP Scholarships</option>
                <option value="Girls & Women">Girls & Women</option>
                <option value="Merit-Based">Merit-Based</option>
                <option value="Need-Based">Need-Based</option>
                <option value="SC/ST/OBC/EWS">SC/ST/OBC/EWS</option>
                <option value="Corporate">Corporate</option>
                <option value="Research">Research</option>
              </select>
            </div>

            {/* Gender Eligibility Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Gender
              </label>
              <select
                value={genderEligibility}
                onChange={(e) => { setGenderEligibility(e.target.value); setPage(1); }}
                className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              >
                <option value="all">Any Gender</option>
                <option value="Female">Female Only / Women</option>
                <option value="Male">Male</option>
              </select>
            </div>

            {/* Category Eligibility Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Social Category
              </label>
              <select
                value={categoryEligibility}
                onChange={(e) => { setCategoryEligibility(e.target.value); setPage(1); }}
                className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              >
                <option value="all">All Categories</option>
                <option value="General">General</option>
                <option value="OBC">OBC</option>
                <option value="SC">SC</option>
                <option value="ST">ST</option>
                <option value="EWS">EWS</option>
              </select>
            </div>

            {/* Max Family Income Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Income (INR/yr)
              </label>
              <input
                type="number"
                value={incomeLimit}
                onChange={(e) => { setIncomeLimit(e.target.value); setPage(1); }}
                placeholder="e.g. 250000"
                className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              />
            </div>

            {/* Deadline Window Filter */}
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">
                Deadline Window
              </label>
              <select
                value={deadlineDays}
                onChange={(e) => { setDeadlineDays(e.target.value); setPage(1); }}
                className="w-full py-1.5 px-2 bg-slate-50 border border-slate-200 rounded-lg text-xs"
              >
                <option value="all">Any Deadline</option>
                <option value="7">Within 7 Days</option>
                <option value="15">Within 15 Days</option>
                <option value="30">Within 30 Days</option>
                <option value="60">Within 60 Days</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Opportunities Card Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
          <div className="text-sm font-semibold text-slate-600">
            Querying official opportunity portals...
          </div>
        </div>
      ) : opportunities.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm space-y-3">
          <Briefcase className="w-12 h-12 text-slate-300 mx-auto" />
          <div className="font-bold text-base text-slate-800">
            No opportunities matched your current filter criteria
          </div>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Try adjusting your search keywords, branch selection, or switching to "All Opportunities".
          </p>
          <button
            onClick={() => {
              setSearch('');
              setCategory('all');
              setCampus('ALL');
              setBranch('ALL');
              setWorkMode('all');
              setOnlyEligible(false);
              setStateUT('All India');
              setGovType('all');
              setSubCategory('all');
              setGenderEligibility('all');
              setCategoryEligibility('all');
              setIncomeLimit('');
              setDeadlineDays('all');
              setPage(1);
            }}
            className="px-4 py-2 bg-slate-900 text-white font-semibold text-xs rounded-xl"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {opportunities.map((opp) => {
            const isClosingSoon =
              new Date(opp.applicationDeadline).getTime() - Date.now() <
              7 * 24 * 60 * 60 * 1000;

            return (
              <div
                key={opp._id}
                onClick={() => setSelectedOpportunity(opp)}
                className="bg-white rounded-2xl p-5 border border-slate-200/80 hover:border-blue-400 hover:shadow-lg transition-all duration-200 cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  {/* Card Header Pills */}
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                        {opp.category.replace('-', ' ')}
                      </span>
                      {opp.trustTier === 'Officially Verified' ? (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <ShieldCheck className="w-3 h-3" />
                          Verified
                        </span>
                      ) : opp.trustTier === 'Recognized Third-Party Source' ? (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                          Third-Party
                        </span>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleToggleSave(opp._id, !opp.isSaved);
                      }}
                      className="p-1 rounded-lg text-slate-400 hover:text-amber-500 transition-colors"
                      title={opp.isSaved ? 'Remove from saved' : 'Save opportunity'}
                    >
                      {opp.isSaved ? (
                        <BookmarkCheck className="w-4 h-4 text-amber-500" />
                      ) : (
                        <Bookmark className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* Title & Organization */}
                  <h3 className="font-bold text-sm text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-2">
                    {opp.title}
                  </h3>
                  <div className="text-xs font-semibold text-slate-600 mt-1 flex items-center space-x-1">
                    <Building2 className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                    <span className="truncate">{opp.organization}</span>
                  </div>

                  {/* Compensation & Mode */}
                  <div className="mt-3.5 p-2.5 rounded-xl bg-slate-50 border border-slate-100/80 space-y-1">
                    <div className="text-xs font-bold text-slate-900 flex items-center justify-between">
                      <span>{opp.salaryOrStipend}</span>
                      <span className="text-[10px] font-semibold text-slate-500 px-1.5 py-0.2 rounded bg-white border border-slate-200">
                        {opp.workMode}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 flex items-center space-x-1">
                      <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                      <span className="truncate">{opp.location}</span>
                    </div>
                  </div>

                  {/* Skills tags */}
                  {opp.requiredSkills && opp.requiredSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-3">
                      {opp.requiredSkills.slice(0, 3).map((s, idx) => (
                        <span
                          key={idx}
                          className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600"
                        >
                          {s}
                        </span>
                      ))}
                      {opp.requiredSkills.length > 3 && (
                        <span className="text-[10px] text-slate-400 self-center">
                          +{opp.requiredSkills.length - 3} more
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Card Footer */}
                <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div
                    className={`flex items-center space-x-1 text-[11px] font-medium ${
                      isClosingSoon ? 'text-red-600 font-bold' : 'text-slate-500'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {new Date(opp.applicationDeadline).toLocaleDateString()}
                    </span>
                  </div>

                  <span className="text-blue-600 font-bold text-xs flex items-center space-x-1 group-hover:translate-x-1 transition-transform">
                    <span>Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center space-x-2 pt-4">
          <button
            disabled={page === 1}
            onClick={() => setPage(page - 1)}
            className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-xs text-slate-500 px-2 font-medium">
            Page {page} of {totalPages}
          </span>
          <button
            disabled={page === totalPages}
            onClick={() => setPage(page + 1)}
            className="px-3 py-1.5 bg-white border border-slate-200 text-slate-700 text-xs font-semibold rounded-lg disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}

      {/* Opportunity Detail Modal */}
      <OpportunityDetailModal
        opportunity={selectedOpportunity}
        onClose={() => setSelectedOpportunity(null)}
        onToggleSave={handleToggleSave}
      />
    </div>
  );
};

