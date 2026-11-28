import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { IOpportunity } from '@/types/shared';
import {
  ArrowLeft,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  ShieldCheck,
  MapPin,
  Clock,
  Calendar,
  FileText,
  CheckCircle2,
  Flag,
  RefreshCw,
} from 'lucide-react';

export const OpportunityDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [opp, setOpp] = useState<(IOpportunity & { isSaved?: boolean }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('');
  const [reportMsg, setReportMsg] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api
      .get(`/opportunities/${id}`)
      .then((res) => {
        if (res.data?.success) setOpp(res.data.opportunity);
        else setError('Opportunity not found');
      })
      .catch((err) => setError(err.response?.data?.message || 'Failed to load opportunity'))
      .finally(() => setLoading(false));
  }, [id]);

  const toggleSave = async () => {
    if (!opp) return;
    try {
      if (opp.isSaved) await api.delete(`/opportunities/${opp._id}/save`);
      else await api.post(`/opportunities/${opp._id}/save`);
      setOpp({ ...opp, isSaved: !opp.isSaved });
    } catch (e) {
      console.error(e);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!opp || !reportReason.trim()) return;
    try {
      await api.post(`/opportunities/${opp._id}/report`, {
        reason: reportReason.trim(),
        details: 'Reported from Opportunity Detail page',
      });
      setReportMsg('Thank you. This listing has been flagged for admin verification.');
      setShowReport(false);
      setReportReason('');
    } catch (err: any) {
      setReportMsg(err.response?.data?.message || 'Failed to submit report');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <RefreshCw className="w-6 h-6 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (error || !opp) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-3">
        <p className="text-sm font-bold text-red-600">{error || 'Opportunity not found'}</p>
        <button onClick={() => navigate(-1)} className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-xl">
          Go Back
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Listings
      </button>

      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 sm:p-8 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase bg-blue-50 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300">
                {opp.category.replace('-', ' ')}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                <CheckCircle2 className="w-3.5 h-3.5" /> {opp.verificationStatus}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">{opp.title}</h1>
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">{opp.organization}</p>
            {opp.organizationDescription && (
              <p className="text-xs text-slate-500 dark:text-slate-400">{opp.organizationDescription}</p>
            )}
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={toggleSave}
              className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {opp.isSaved ? <BookmarkCheck className="w-4 h-4 text-blue-600" /> : <Bookmark className="w-4 h-4" />}
              <span>{opp.isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <a
              href={opp.officialApplyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md"
            >
              <span>Official Apply / Register</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Key Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl">
            <div className="text-[11px] text-slate-500">Amount / Stipend / CTC</div>
            <div className="font-bold text-emerald-700 dark:text-emerald-400 mt-0.5">
              {opp.scholarshipAmount || opp.salaryOrStipend || 'Not specified'}
            </div>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl">
            <div className="text-[11px] text-slate-500 flex items-center gap-1"><MapPin className="w-3 h-3" /> Coverage / Location</div>
            <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
              {opp.stateUT || 'All India'} • {opp.location || 'Not specified'}
            </div>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl">
            <div className="text-[11px] text-slate-500 flex items-center gap-1"><Clock className="w-3 h-3" /> Mode & Duration</div>
            <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
              {opp.workMode} {opp.duration ? `• ${opp.duration}` : ''}
            </div>
          </div>
          <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-2xl">
            <div className="text-[11px] text-slate-500 flex items-center gap-1"><Calendar className="w-3 h-3" /> Application Deadline</div>
            <div className="font-bold text-slate-800 dark:text-slate-200 mt-0.5">
              {opp.unknownDeadline ? 'Not specified' : new Date(opp.applicationDeadline).toLocaleDateString('en-IN')}
            </div>
          </div>
        </div>

        {/* Eligibility & Requirements */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Eligibility Criteria</h3>
            <ul className="list-disc pl-5 space-y-1 text-slate-600 dark:text-slate-300">
              {opp.qualificationRequirements?.length ? (
                opp.qualificationRequirements.map((q, i) => <li key={i}>{q}</li>)
              ) : (
                <li>Not specified — refer to official source</li>
              )}
            </ul>
            <div className="pt-2 space-y-1 text-slate-500">
              <div><strong>Eligible Branches:</strong> {opp.eligibleBranches?.join(', ') || 'ALL'}</div>
              <div><strong>Eligible Years:</strong> {opp.eligibleYears?.join(', ') || 'ALL'}</div>
              {opp.genderEligibility && <div><strong>Gender:</strong> {opp.genderEligibility}</div>}
              {opp.incomeLimit && <div><strong>Income Limit:</strong> ₹{opp.incomeLimit.toLocaleString('en-IN')} / year</div>}
              {opp.teamSize && <div><strong>Team Size:</strong> {opp.teamSize}</div>}
              {opp.prizes && <div><strong>Prizes:</strong> {opp.prizes}</div>}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-blue-600" /> Required Documents
              </h3>
              <ul className="list-disc pl-5 mt-1 space-y-1 text-slate-600 dark:text-slate-300">
                {opp.requiredDocuments?.length ? (
                  opp.requiredDocuments.map((d, i) => <li key={i}>{d}</li>)
                ) : (
                  <li>Not specified</li>
                )}
              </ul>
            </div>

            {opp.selectionProcedure && (
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Selection / Application Process</h3>
                <p className="text-slate-600 dark:text-slate-300 mt-1">{opp.selectionProcedure}</p>
              </div>
            )}

            {opp.requiredSkills?.length > 0 && (
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Skills / Themes</h3>
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {opp.requiredSkills.map((s) => (
                    <span key={s} className="px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded-md text-slate-700 dark:text-slate-300">
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Source & Trust Footer */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-slate-500">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>
                Source: <strong>{opp.sourceName}</strong> (
                <a href={opp.originalSourceUrl} target="_blank" rel="noopener noreferrer" className="text-blue-600 underline">
                  {opp.originalSourceUrl}
                </a>
                )
              </span>
            </div>
            <div>
              Last Checked: {new Date(opp.lastCheckedDate).toLocaleString('en-IN')} • Last Updated:{' '}
              {new Date(opp.lastUpdatedDate).toLocaleString('en-IN')}
            </div>
          </div>

          <button
            onClick={() => setShowReport((v) => !v)}
            className="inline-flex items-center gap-1 text-amber-600 hover:underline font-semibold"
          >
            <Flag className="w-3.5 h-3.5" /> Report outdated/broken link
          </button>
        </div>

        {reportMsg && (
          <div className="p-3 bg-blue-50 text-blue-800 rounded-xl text-xs font-semibold">{reportMsg}</div>
        )}

        {showReport && (
          <form onSubmit={handleReport} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl space-y-2">
            <label className="block text-xs font-semibold">Reason for reporting:</label>
            <input
              type="text"
              required
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="e.g. Official link broken, deadline closed, wrong amount..."
              className="w-full px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs"
            />
            <button type="submit" className="px-4 py-1.5 bg-amber-600 text-white rounded-xl text-xs font-bold">
              Submit Report
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

