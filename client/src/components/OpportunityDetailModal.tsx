import React, { useState } from 'react';
import { IOpportunity } from '@/types/shared';
import { api } from '../services/api';
import {
  X,
  Building2,
  MapPin,
  Calendar,
  Clock,
  DollarSign,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  BookmarkCheck,
  Bookmark,
  FileText,
  ShieldCheck,
  AlertTriangle,
  Layers,
  Award,
  Flag,
} from 'lucide-react';

interface ModalProps {
  opportunity: (IOpportunity & { isSaved?: boolean }) | null;
  onClose: () => void;
  onToggleSave: (id: string, isSaved: boolean) => void;
}

export const OpportunityDetailModal: React.FC<ModalProps> = ({
  opportunity,
  onClose,
  onToggleSave,
}) => {
  const [appStatus, setAppStatus] = useState<string>(opportunity?.applicationStatus || 'saved');
  const [statusSavedMsg, setStatusSavedMsg] = useState<string | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('incorrect-details');
  const [reportDetails, setReportDetails] = useState('');
  const [reportSent, setReportSent] = useState(false);

  if (!opportunity) return null;

  const handleStatusChange = async (newStatus: string) => {
    setAppStatus(newStatus);
    try {
      await api.patch(`/opportunities/${opportunity._id}/application-status`, {
        applicationStatus: newStatus,
      });
      setStatusSavedMsg(`Marked as ${newStatus}`);
      setTimeout(() => setStatusSavedMsg(null), 2500);
    } catch {
      // ignore if unauthenticated
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post(`/opportunities/${opportunity._id}/report`, {
        reason: reportReason,
        details: reportDetails,
      });
      setReportSent(true);
      setReportDetails('');
    } catch {
      // ignore
    }
  };

  const isExpired =
    opportunity.verificationStatus === 'Expired' ||
    new Date(opportunity.applicationDeadline) < new Date();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
      <div
        className="relative bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Banner */}
        <div className="bg-slate-900 text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-1.5 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
              {opportunity.category.replace('-', ' ')}
            </span>

            <span
              className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center space-x-1 ${
                isExpired
                  ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                  : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
              }`}
            >
              {isExpired ? (
                <>
                  <AlertTriangle className="w-3 h-3" />
                  <span>Application Closed</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-3 h-3" />
                  <span>{opportunity.verificationStatus}</span>
                </>
              )}
            </span>
          </div>

          <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            {opportunity.title}
          </h2>
          <div className="flex items-center space-x-2 text-slate-300 text-xs sm:text-sm mt-1">
            <Building2 className="w-4 h-4 text-blue-400" />
            <span className="font-semibold">{opportunity.organization}</span>
            <span>•</span>
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span>{opportunity.location}</span>
          </div>
        </div>

        {/* Scrollable Body Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-800">
          {/* Quick Metrics Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Compensation</div>
              <div className="font-bold text-xs text-slate-900 mt-0.5">
                {opportunity.salaryOrStipend}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Work Mode</div>
              <div className="font-bold text-xs text-slate-900 mt-0.5">
                {opportunity.workMode}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Deadline</div>
              <div className="font-bold text-xs text-red-600 mt-0.5">
                {new Date(opportunity.applicationDeadline).toLocaleDateString()}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
              <div className="text-[10px] font-bold text-slate-400 uppercase">Duration</div>
              <div className="font-bold text-xs text-slate-900 mt-0.5">
                {opportunity.duration || 'Full-time / Permanent'}
              </div>
            </div>
          </div>

          {/* Organization Overview */}
          {opportunity.organizationDescription && (
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1">
                About the Organization
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {opportunity.organizationDescription}
              </p>
            </div>
          )}

          {/* Eligibility Criteria */}
          <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-100 space-y-2">
            <div className="text-xs font-bold text-blue-900 uppercase tracking-wider flex items-center space-x-1.5">
              <ShieldCheck className="w-4 h-4 text-blue-600" />
              <span>RGUKT Eligibility Matrix</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
              <div>
                <span className="text-slate-500 font-medium">Eligible Campuses:</span>
                <div className="font-bold text-slate-800">
                  {opportunity.eligibleCampuses.join(', ')}
                </div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Eligible Branches:</span>
                <div className="font-bold text-slate-800">
                  {opportunity.eligibleBranches.join(', ')}
                </div>
              </div>
              <div>
                <span className="text-slate-500 font-medium">Eligible Years:</span>
                <div className="font-bold text-slate-800">
                  {opportunity.eligibleYears.join(', ')}
                </div>
              </div>
            </div>

            {opportunity.qualificationRequirements && opportunity.qualificationRequirements.length > 0 && (
              <div className="pt-2">
                <span className="text-slate-500 text-xs font-medium">Requirements:</span>
                <ul className="list-disc list-inside text-xs text-slate-700 mt-1 space-y-0.5">
                  {opportunity.qualificationRequirements.map((q: string, i: number) => (
                    <li key={i}>{q}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Required Skills */}
          {opportunity.requiredSkills && opportunity.requiredSkills.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                Required Technical Skills
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {opportunity.requiredSkills.map((skill: string, i: number) => (
                  <span
                    key={i}
                    className="px-2.5 py-1 bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg border border-slate-200"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Selection Procedure */}
          {opportunity.selectionProcedure && (
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1">
                Selection Procedure
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                {opportunity.selectionProcedure}
              </p>
            </div>
          )}

          {/* Required Documents */}
          {opportunity.requiredDocuments && opportunity.requiredDocuments.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-1">
                Required Documents for Verification
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-700">
                {opportunity.requiredDocuments.map((doc: string, idx: number) => (
                  <div key={idx} className="flex items-center space-x-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                    <span>{doc}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Application Tracking & Report Incorrect Listing */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800">Track Your Application</div>
              {statusSavedMsg && <span className="text-[11px] font-bold text-emerald-600">{statusSavedMsg}</span>}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {['saved', 'applied', 'interview', 'accepted', 'rejected'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => handleStatusChange(st)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold capitalize transition ${
                    appStatus === st
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Source Metadata & Verification Notice */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-slate-400">
            <div>
              <span>Source: </span>
              <strong className="text-slate-600">{opportunity.sourceName}</strong>
              {opportunity.trustTier && (
                <span className="ml-2 px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                  {opportunity.trustTier}
                </span>
              )}
              <span> • Last checked: {new Date(opportunity.lastCheckedDate).toLocaleDateString()}</span>
            </div>

            <div className="flex items-center space-x-3">
              <button
                type="button"
                onClick={() => setReportOpen(!reportOpen)}
                className="text-red-500 hover:underline flex items-center space-x-1 font-semibold"
              >
                <Flag className="w-3 h-3" />
                <span>Report Listing</span>
              </button>
              {opportunity.officialNotificationUrl && (
                <a
                  href={opportunity.officialNotificationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:underline flex items-center space-x-1"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Official Notification PDF</span>
                </a>
              )}
              <a
                href={opportunity.originalSourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-500 hover:text-slate-700 flex items-center space-x-1"
              >
                <span>Original Source</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {reportOpen && (
            <form onSubmit={handleReportSubmit} className="p-3 bg-red-50 border border-red-200 rounded-xl space-y-2 text-xs">
              {reportSent ? (
                <div className="text-emerald-700 font-bold">Thank you! Report submitted for admin review.</div>
              ) : (
                <>
                  <div className="font-bold text-red-900">Report Incorrect or Suspicious Listing</div>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-red-200 rounded-lg"
                  >
                    <option value="broken-link">Broken / Dead Official Link</option>
                    <option value="expired">Already Expired</option>
                    <option value="incorrect-details">Incorrect Eligibility / Details</option>
                    <option value="unofficial-domain">Suspicious / Unofficial Domain</option>
                    <option value="duplicate">Duplicate Listing</option>
                    <option value="other">Other</option>
                  </select>
                  <textarea
                    required
                    rows={2}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Describe the issue..."
                    className="w-full px-2.5 py-1.5 bg-white border border-red-200 rounded-lg"
                  />
                  <button type="submit" className="px-3 py-1.5 bg-red-600 text-white rounded-lg font-bold">
                    Submit Report
                  </button>
                </>
              )}
            </form>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onToggleSave(opportunity._id, !opportunity.isSaved)}
            className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center space-x-2 ${
              opportunity.isSaved
                ? 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {opportunity.isSaved ? (
              <>
                <BookmarkCheck className="w-4 h-4 text-amber-600" />
                <span>Saved to Profile</span>
              </>
            ) : (
              <>
                <Bookmark className="w-4 h-4" />
                <span>Save Opportunity</span>
              </>
            )}
          </button>

          <a
            href={opportunity.officialApplyUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-blue-600/30 transition-all flex items-center space-x-2"
          >
            <span>Proceed to Official Application</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      </div>
    </div>
  );
};
