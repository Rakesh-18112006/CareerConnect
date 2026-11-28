import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { EngineeringBranch } from '@/types/shared';
import {
  Map,
  Cpu,
  Laptop,
  Zap,
  Cog,
  Building,
  FlaskConical,
  CheckCircle2,
  ArrowRight,
  RefreshCw,
  Sparkles,
} from 'lucide-react';

export const Roadmaps: React.FC = () => {
  const { student } = useAuth();
  const navigate = useNavigate();

  const [roadmaps, setRoadmaps] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState<string>('ALL');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchRoadmaps = async () => {
      setLoading(true);
      try {
        const url = selectedBranch === 'ALL' ? '/roadmaps' : `/roadmaps?branch=${selectedBranch}`;
        const res = await api.get(url);
        if (res.data?.success) {
          setRoadmaps(res.data.roadmaps || []);
        }
      } catch (e) {
        console.error('Failed to fetch roadmaps:', e);
      } finally {
        setLoading(false);
      }
    };

    fetchRoadmaps();
  }, [selectedBranch]);

  const branches = [
    { code: 'ALL', label: 'All Branches' },
    { code: 'ECE', label: 'ECE' },
    { code: 'CSE', label: 'CSE' },
    { code: 'EEE', label: 'EEE' },
    { code: 'ME', label: 'Mechanical' },
    { code: 'CE', label: 'Civil' },
    { code: 'CHE', label: 'Chemical' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex items-center space-x-2 text-blue-600 mb-1">
          <Map className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wider">RGUKT Learning Curriculum</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Structured Engineering Learning Roadmaps
        </h1>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl">
          Comprehensive step-by-step technical roadmaps with curated free resources, tools, practical exercises, mini-projects, and capstone implementations.
        </p>

        {/* Branch Filter Tabs */}
        <div className="flex items-center space-x-2 overflow-x-auto pt-5 mt-4 border-t border-slate-100">
          {branches.map((b) => {
            const isSelected = selectedBranch === b.code;
            return (
              <button
                key={b.code}
                onClick={() => setSelectedBranch(b.code)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                {b.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Roadmaps Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
          <div className="text-sm font-semibold text-slate-600">
            Loading structured curriculum modules...
          </div>
        </div>
      ) : roadmaps.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center border border-slate-200/80 shadow-sm space-y-3">
          <Map className="w-12 h-12 text-slate-300 mx-auto" />
          <div className="font-bold text-base text-slate-800">No roadmaps found</div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {roadmaps.map((r) => {
            const pct = r.progressPercentage || 0;

            return (
              <div
                key={r.domainId}
                onClick={() => navigate(`/roadmaps/${r.domainId}`)}
                className="bg-white rounded-2xl p-6 border border-slate-200/80 hover:border-blue-400 hover:shadow-lg transition-all duration-200 cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                      {r.branch} Engineering
                    </span>

                    <span className="text-xs font-bold text-slate-700 flex items-center space-x-1">
                      <span>{pct}% Completed</span>
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full bg-slate-100 rounded-full h-2 mb-4 overflow-hidden">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>

                  <h3 className="font-extrabold text-base text-slate-900 group-hover:text-blue-600 transition-colors">
                    {r.domainName}
                  </h3>

                  <p className="text-xs text-slate-600 line-clamp-3 mt-1.5 leading-relaxed">
                    {r.introduction}
                  </p>

                  {/* Tools preview */}
                  {r.toolsAndLanguages && r.toolsAndLanguages.length > 0 && (
                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                        Key Tools & Languages
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {r.toolsAndLanguages.slice(0, 5).map((t: string, i: number) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[11px] font-medium rounded-md border border-slate-200/60"
                          >
                            {t}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 text-[11px]">
                    {r.totalTopics} Structured Learning Modules
                  </span>

                  <span className="text-blue-600 font-bold flex items-center space-x-1 group-hover:translate-x-1 transition-transform">
                    <span>Open Roadmap</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

