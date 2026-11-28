import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { IRoadmap, IRoadmapLevel, IRoadmapTopic } from '@/types/shared';
import {
  Map,
  CheckCircle2,
  Circle,
  BookOpen,
  Video,
  FileText,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Cpu,
  Layers,
  Wrench,
  Award,
  HelpCircle,
  Building2,
  Laptop,
  ArrowLeft,
  StickyNote,
  Save,
  Clock,
  Sparkles,
} from 'lucide-react';

export const RoadmapDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { student } = useAuth();

  const [roadmap, setRoadmap] = useState<IRoadmap | null>(null);
  const [completedTopics, setCompletedTopics] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [projectStatus, setProjectStatus] = useState<Record<string, string>>({});
  const [progressPct, setProgressPct] = useState<number>(0);
  const [activeLevel, setActiveLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [activeNoteTopic, setActiveNoteTopic] = useState<string | null>(null);
  const [currentNoteText, setCurrentNoteText] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRoadmap = async () => {
      setLoading(true);
      try {
        const res = await api.get(`/roadmaps/${id}`);
        if (res.data?.success) {
          setRoadmap(res.data.roadmap);
          if (res.data.studentProgress) {
            setCompletedTopics(new Set(res.data.studentProgress.completedTopics || []));
            setNotes(res.data.studentProgress.notes || {});
            setProjectStatus(res.data.studentProgress.projectStatus || {});
            setProgressPct(res.data.studentProgress.overallProgressPercentage || 0);
          }
        }
      } catch (e) {
        console.error('Failed to fetch roadmap detail:', e);
      } finally {
        setLoading(false);
      }
    };

    fetchRoadmap();
  }, [id]);

  const handleToggleTopic = async (topicId: string, currentCompleted: boolean) => {
    if (!student || !roadmap) return;
    const newCompleted = !currentCompleted;

    const nextSet = new Set(completedTopics);
    if (newCompleted) {
      nextSet.add(topicId);
    } else {
      nextSet.delete(topicId);
    }
    setCompletedTopics(nextSet);

    try {
      const res = await api.post('/roadmaps/progress', {
        domainId: roadmap.domainId,
        topicId,
        completed: newCompleted,
      });

      if (res.data?.success) {
        setProgressPct(res.data.progress.overallProgressPercentage);
      }
    } catch (e) {
      console.error('Failed to update topic status:', e);
    }
  };

  const handleOpenNotes = (topicId: string) => {
    setActiveNoteTopic(topicId);
    setCurrentNoteText(notes[topicId] || '');
  };

  const handleSaveNote = async () => {
    if (!activeNoteTopic || !roadmap) return;

    try {
      await api.post('/roadmaps/progress', {
        domainId: roadmap.domainId,
        topicId: activeNoteTopic,
        note: currentNoteText,
      });

      setNotes((prev) => ({ ...prev, [activeNoteTopic]: currentNoteText }));
      setActiveNoteTopic(null);
    } catch (e) {
      console.error('Failed to save note:', e);
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <div className="text-sm font-semibold text-slate-600">Loading comprehensive roadmap...</div>
      </div>
    );
  }

  if (!roadmap) {
    return (
      <div className="bg-white p-12 text-center rounded-3xl border border-slate-200">
        <h2 className="text-lg font-bold text-slate-800">Roadmap Not Found</h2>
        <button
          onClick={() => navigate('/roadmaps')}
          className="mt-4 px-4 py-2 bg-blue-600 text-white font-semibold text-xs rounded-xl"
        >
          Return to Roadmaps
        </button>
      </div>
    );
  }

  const currentLevelData = roadmap.levels.find((l) => l.level === activeLevel);

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb & Header */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-sm space-y-4">
        <button
          onClick={() => navigate('/roadmaps')}
          className="text-xs font-semibold text-slate-500 hover:text-blue-600 flex items-center space-x-1.5 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Roadmaps</span>
        </button>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2 mb-1.5">
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                {roadmap.branch} Engineering
              </span>
              <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                {progressPct}% Completed
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              {roadmap.domainName}
            </h1>
          </div>

          <div className="w-full md:w-64 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span className="text-slate-600">Learning Progress</span>
              <span className="text-blue-600">{progressPct}%</span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed max-w-3xl">
          {roadmap.introduction}
        </p>

        {/* Prerequisites */}
        {roadmap.prerequisites && roadmap.prerequisites.length > 0 && (
          <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-100 text-xs">
            <span className="font-bold text-slate-800 uppercase text-[10px] tracking-wider block mb-1">
              Prerequisites & Fundamentals:
            </span>
            <div className="flex flex-wrap gap-2 text-slate-600">
              {roadmap.prerequisites.map((p, i) => (
                <span key={i} className="inline-flex items-center space-x-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                  <span>{p}</span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Level Selection Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200 pb-2">
        {(['Beginner', 'Intermediate', 'Advanced'] as const).map((lvl) => {
          const isSelected = activeLevel === lvl;
          return (
            <button
              key={lvl}
              onClick={() => setActiveLevel(lvl)}
              className={`px-5 py-2.5 rounded-xl text-xs font-extrabold transition-all ${
                isSelected
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
              }`}
            >
              {lvl} Level
            </button>
          );
        })}
      </div>

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Columns: Topics & Learning Modules */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div className="font-extrabold text-base text-slate-900 mb-1">
              {activeLevel} Stage Learning Modules
            </div>
            <p className="text-xs text-slate-500 mb-5">
              {currentLevelData?.description}
            </p>

            {/* Topics List */}
            <div className="space-y-4">
              {currentLevelData?.topics.map((topic) => {
                const isCompleted = completedTopics.has(topic.id);
                const hasNote = Boolean(notes[topic.id]);

                return (
                  <div
                    key={topic.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isCompleted
                        ? 'bg-emerald-50/30 border-emerald-200'
                        : 'bg-white border-slate-200/80 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start space-x-3">
                        <button
                          type="button"
                          onClick={() => handleToggleTopic(topic.id, isCompleted)}
                          className={`mt-0.5 p-1 rounded-full transition-colors ${
                            isCompleted
                              ? 'text-emerald-600 hover:text-emerald-700'
                              : 'text-slate-300 hover:text-blue-600'
                          }`}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-5 h-5" />
                          ) : (
                            <Circle className="w-5 h-5" />
                          )}
                        </button>

                        <div className="space-y-1">
                          <h4
                            className={`font-bold text-sm ${
                              isCompleted
                                ? 'text-emerald-950 line-through opacity-80'
                                : 'text-slate-900'
                            }`}
                          >
                            {topic.title}
                          </h4>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            {topic.description}
                          </p>

                          {/* Concepts */}
                          {topic.concepts && topic.concepts.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1.5">
                              {topic.concepts.map((c, idx) => (
                                <span
                                  key={idx}
                                  className="text-[10px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200/60"
                                >
                                  {c}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Topic Actions */}
                      <div className="flex items-center space-x-1 flex-shrink-0">
                        {topic.estimatedHours && (
                          <span className="text-[10px] font-semibold text-slate-400 bg-slate-50 px-2 py-1 rounded-md border border-slate-100 flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>{topic.estimatedHours}h</span>
                          </span>
                        )}

                        <button
                          onClick={() => handleOpenNotes(topic.id)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            hasNote
                              ? 'text-amber-600 bg-amber-50 hover:bg-amber-100'
                              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                          }`}
                          title="Personal Study Notes"
                        >
                          <StickyNote className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Curated Resources */}
                    {topic.resources && topic.resources.length > 0 && (
                      <div className="mt-3.5 pt-3 border-t border-slate-100/80 space-y-1.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                          Curated Learning Resources:
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {topic.resources.map((res, idx) => (
                            <a
                              key={idx}
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-2 rounded-lg bg-slate-50 hover:bg-blue-50/80 border border-slate-100 text-xs flex items-center justify-between text-slate-700 hover:text-blue-600 transition"
                            >
                              <div className="flex items-center space-x-2 truncate">
                                {res.type === 'video' ? (
                                  <Video className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                                ) : (
                                  <BookOpen className="w-3.5 h-3.5 text-blue-500 flex-shrink-0" />
                                )}
                                <span className="truncate font-medium text-[11px]">{res.title}</span>
                              </div>
                              <ExternalLink className="w-3 h-3 text-slate-400 flex-shrink-0 ml-1" />
                            </a>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Practical Exercises & Mini Projects for this Level */}
          {currentLevelData && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
              {currentLevelData.exercises && currentLevelData.exercises.length > 0 && (
                <div>
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 mb-2">
                    Level Practical Exercises
                  </h3>
                  <div className="space-y-1.5">
                    {currentLevelData.exercises.map((ex, i) => (
                      <div
                        key={i}
                        className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-xs text-slate-700 flex items-start space-x-2"
                      >
                        <span className="font-bold text-blue-600">{i + 1}.</span>
                        <span>{ex}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {currentLevelData.miniProjects && currentLevelData.miniProjects.length > 0 && (
                <div>
                  <h3 className="font-bold text-xs uppercase tracking-wider text-slate-900 mb-2">
                    Recommended Mini Projects
                  </h3>
                  <div className="space-y-1.5">
                    {currentLevelData.miniProjects.map((mp, i) => (
                      <div
                        key={i}
                        className="p-2.5 bg-blue-50/40 border border-blue-100 rounded-xl text-xs text-slate-800 flex items-start space-x-2"
                      >
                        <Wrench className="w-3.5 h-3.5 text-blue-600 flex-shrink-0 mt-0.5" />
                        <span>{mp}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right Column: Tools, Capstones, Books & Interview Questions */}
        <div className="space-y-6">
          {/* Major Capstone Projects */}
          {roadmap.majorProjects && roadmap.majorProjects.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
              <div className="flex items-center space-x-2 font-bold text-sm text-slate-900 mb-3">
                <Award className="w-4 h-4 text-blue-600" />
                <span>Major Capstone Projects</span>
              </div>
              <div className="space-y-3">
                {roadmap.majorProjects.map((proj, i) => (
                  <div
                    key={i}
                    className="p-3.5 rounded-xl border border-slate-100 bg-slate-50 space-y-2"
                  >
                    <div className="font-bold text-xs text-slate-900">{proj.title}</div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {proj.description}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {proj.techStack.map((tech, tidx) => (
                        <span
                          key={tidx}
                          className="text-[9px] font-bold px-1.5 py-0.5 bg-blue-100 text-blue-800 rounded"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tools & Languages Required */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm">
            <div className="font-bold text-sm text-slate-900 mb-2">
              Industry Standard Toolchain
            </div>
            <div className="flex flex-wrap gap-1.5">
              {roadmap.toolsAndLanguages.map((tool, i) => (
                <span
                  key={i}
                  className="px-2.5 py-1 bg-slate-100 text-slate-800 text-xs font-semibold rounded-lg border border-slate-200"
                >
                  {tool}
                </span>
              ))}
            </div>

            {roadmap.hardwareTools && roadmap.hardwareTools.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Hardware & Lab Equipment:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {roadmap.hardwareTools.map((hw, i) => (
                    <span
                      key={i}
                      className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-[11px] font-medium rounded-md border border-indigo-100"
                    >
                      {hw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Recommended Books & Certifications */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-3">
            <div className="font-bold text-sm text-slate-900">Recommended Books & Certifications</div>
            {roadmap.recommendedBooks && roadmap.recommendedBooks.length > 0 && (
              <div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Essential Textbooks:
                </span>
                <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                  {roadmap.recommendedBooks.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            {roadmap.recommendedCertifications && roadmap.recommendedCertifications.length > 0 && (
              <div className="pt-2 border-t border-slate-100">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Recognized Certifications:
                </span>
                <ul className="text-xs text-slate-600 space-y-1 list-disc list-inside">
                  {roadmap.recommendedCertifications.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Career Opportunities (Govt & Private) */}
          <div className="bg-gradient-to-br from-slate-900 to-blue-950 text-white rounded-2xl p-5 space-y-3 shadow-md">
            <div className="font-bold text-sm">Target Recruiters for this Domain</div>
            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                <div className="font-bold text-blue-300 text-[11px] uppercase mb-1">
                  Government & PSUs:
                </div>
                <div className="text-slate-300">
                  {roadmap.govOpportunities?.join(', ') || 'ISRO, DRDO, BEL, ECIL'}
                </div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700">
                <div className="font-bold text-emerald-300 text-[11px] uppercase mb-1">
                  Private Sector Leaders:
                </div>
                <div className="text-slate-300">
                  {roadmap.privateOpportunities?.join(', ') || 'Global MNCs and R&D Centers'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Personal Notes Modal */}
      {activeNoteTopic && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between">
              <div className="font-bold text-sm text-slate-900 flex items-center space-x-2">
                <StickyNote className="w-4 h-4 text-amber-500" />
                <span>Personal Study Notes</span>
              </div>
              <button
                onClick={() => setActiveNoteTopic(null)}
                className="text-slate-400 hover:text-slate-600 text-xs"
              >
                Close
              </button>
            </div>

            <textarea
              rows={6}
              value={currentNoteText}
              onChange={(e) => setCurrentNoteText(e.target.value)}
              placeholder="Record key formulas, simulation commands, debug notes, or interview questions for this topic..."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
            />

            <div className="flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setActiveNoteTopic(null)}
                className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveNote}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-xl flex items-center space-x-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Notes</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

