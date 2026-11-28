import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { IOpportunity } from '@/types/shared';
import { OpportunityDetailModal } from '../components/OpportunityDetailModal';
import {
  BookmarkCheck,
  Building2,
  MapPin,
  Clock,
  Trash2,
  ArrowRight,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';

export const SavedOpportunities: React.FC = () => {
  const navigate = useNavigate();

  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOpportunity, setSelectedOpportunity] = useState<any | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const fetchSaved = async () => {
    setLoading(true);
    try {
      const res = await api.get('/opportunities/saved');
      if (res.data?.success) {
        setOpportunities(res.data.opportunities || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSaved();
  }, []);

  const handleRemove = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await api.delete(`/opportunities/${id}/save`);
      setOpportunities((prev) => prev.filter((o) => o._id !== id));
      if (selectedOpportunity && selectedOpportunity._id === id) {
        setSelectedOpportunity(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleStatusChange = async (id: string, status: string, e: React.ChangeEvent<HTMLSelectElement>) => {
    e.stopPropagation();
    try {
      const res = await api.patch(`/opportunities/${id}/application-status`, { applicationStatus: status });
      if (res.data?.success) {
        setOpportunities((prev) =>
          prev.map((o) => (o._id === id ? { ...o, applicationStatus: status } : o))
        );
      }
    } catch (err) {
      console.error('Failed to update application status:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex items-center justify-between">
        <div>
          <div className="flex items-center space-x-2 text-amber-600 mb-1">
            <BookmarkCheck className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Bookmarked Opportunities</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Saved Opportunities ({opportunities.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Keep track of upcoming deadlines, prepare documentation, and review eligibility for saved posts.
          </p>
        </div>
      </div>

      {!loading && opportunities.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All Saved' },
            { id: 'scholarship', label: 'Scholarships' },
            { id: 'internship', label: 'Internships' },
            { id: 'hackathon', label: 'Hackathons' },
            { id: 'fellowship', label: 'Fellowships' },
            { id: 'training-certification', label: 'Training' },
            { id: 'government-job', label: 'Govt Jobs' },
            { id: 'private-job', label: 'Private Jobs' },
          ].map((c) => (
            <button
              key={c.id}
              onClick={() => setCategoryFilter(c.id)}
              className={`px-3 py-1 rounded-full text-xs font-semibold border ${
                categoryFilter === c.id ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-600 border-slate-200'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="py-20 text-center">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto mb-2" />
          <div className="text-sm font-semibold text-slate-600">Retrieving saved records...</div>
        </div>
      ) : opportunities.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm space-y-3">
          <BookmarkCheck className="w-12 h-12 text-slate-300 mx-auto" />
          <div className="font-bold text-base text-slate-800">No Saved Opportunities Yet</div>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Browse the opportunities catalog and click the bookmark icon on any job or internship card to save it here.
          </p>
          <button
            onClick={() => navigate('/opportunities')}
            className="px-4 py-2 bg-blue-600 text-white font-semibold text-xs rounded-xl"
          >
            Explore Opportunities
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {opportunities
            .filter((opp) => categoryFilter === 'all' || opp.category === categoryFilter)
            .map((opp) => {
              const isExpired =
                opp.verificationStatus === 'Expired' ||
                (!opp.unknownDeadline && new Date(opp.applicationDeadline) < new Date());
              return (
            <div
              key={opp._id}
              onClick={() => setSelectedOpportunity(opp)}
              className="bg-white rounded-2xl p-5 border border-slate-200/80 hover:border-blue-400 hover:shadow-lg transition-all cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                      {opp.category?.replace('-', ' ')}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isExpired ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'}`}>
                      {isExpired ? 'Expired' : 'Open'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleRemove(opp._id, e)}
                    className="p-1 text-slate-400 hover:text-red-500 transition"
                    title="Remove from saved"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <h3 className="font-bold text-sm text-slate-900 line-clamp-2">{opp.title}</h3>
                <div className="text-xs font-semibold text-slate-600 mt-1 flex items-center space-x-1">
                  <Building2 className="w-3.5 h-3.5 text-blue-500" />
                  <span>{opp.organization}</span>
                </div>

                <div className="mt-3 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                  <div className="font-bold text-slate-900">{opp.salaryOrStipend}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5 flex items-center space-x-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    <span>{opp.location}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center space-x-2">
                  <select
                    value={opp.applicationStatus || 'saved'}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => handleStatusChange(opp._id, e.target.value, e)}
                    className={`text-[10px] font-bold px-2 py-1 rounded-lg border cursor-pointer focus:outline-none ${
                      opp.applicationStatus === 'accepted'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : opp.applicationStatus === 'interview'
                        ? 'bg-purple-50 text-purple-700 border-purple-200'
                        : opp.applicationStatus === 'applied'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : opp.applicationStatus === 'rejected'
                        ? 'bg-red-50 text-red-700 border-red-200'
                        : 'bg-slate-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    <option value="saved">Saved</option>
                    <option value="applied">Applied</option>
                    <option value="interview">Interview</option>
                    <option value="accepted">Accepted</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  <span className="text-[11px] text-slate-500 flex items-center space-x-1">
                    <Clock className="w-3 h-3" />
                    <span>{new Date(opp.applicationDeadline).toLocaleDateString()}</span>
                  </span>
                </div>
                <span className="text-blue-600 font-bold flex items-center space-x-1 flex-shrink-0">
                  <span>View</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
              );
            })}
        </div>
      )}

      {/* Detail Modal */}
      <OpportunityDetailModal
        opportunity={selectedOpportunity}
        onClose={() => setSelectedOpportunity(null)}
        onToggleSave={async (id) => {
          await api.delete(`/opportunities/${id}/save`);
          setOpportunities((prev) => prev.filter((o) => o._id !== id));
          setSelectedOpportunity(null);
        }}
      />
    </div>
  );
};

