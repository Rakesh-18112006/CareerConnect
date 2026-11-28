import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { IResumeData, ResumeTemplateId, ICertificate } from '@/types/shared';
import {
  FileText,
  Save,
  Download,
  Plus,
  Trash2,
  Eye,
  CheckCircle2,
  Sparkles,
  Printer,
  ChevronRight,
  ExternalLink,
  Layers,
  Upload,
} from 'lucide-react';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export const ResumeBuilder: React.FC = () => {
  const { student } = useAuth();

  const [resumes, setResumes] = useState<IResumeData[]>([]);
  const [activeResumeId, setActiveResumeId] = useState<string | null>(null);
  const [template, setTemplate] = useState<ResumeTemplateId>('modern-professional');
  const [fontFamily, setFontFamily] = useState<string>('Inter');
  const [accentColor, setAccentColor] = useState<string>('#1d4ed8');
  const [visibleSections, setVisibleSections] = useState<string[]>([
    'summary',
    'education',
    'skills',
    'projects',
    'internships',
    'certifications',
    'achievements',
    'workshopsHackathons',
  ]);
  const [activeTab, setActiveTab] = useState<
    'personal' | 'education' | 'skills' | 'projects' | 'internships' | 'certifications' | 'achievements' | 'workshops'
  >('personal');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [exportingPDF, setExportingPDF] = useState(false);
  const [uploadedCerts, setUploadedCerts] = useState<ICertificate[]>([]);
  const [selectedCertificateIds, setSelectedCertificateIds] = useState<string[]>([]);
  const [certUploading, setCertUploading] = useState(false);
  const [certError, setCertError] = useState<string | null>(null);
  const [certForm, setCertForm] = useState({
    title: '',
    issuingOrganization: '',
    issueDate: '',
    credentialId: '',
    credentialUrl: '',
    description: '',
    skills: '',
  });
  const [certFile, setCertFile] = useState<File | null>(null);

  // Resume Form State
  const [title, setTitle] = useState('My RGUKT Engineering Resume');
  const [personalInfo, setPersonalInfo] = useState({
    fullName: student?.fullName || '',
    email: student?.email || '',
    phone: student?.phone || '+91 ',
    location: student?.campus ? `${student.campus}, Andhra Pradesh` : 'Andhra Pradesh, India',
    portfolioUrl: student?.portfolioUrl || '',
    githubUrl: student?.githubUrl || '',
    linkedinUrl: student?.linkedinUrl || '',
    summary: student?.careerGoal
      ? `Dedicated ${student.branch} Engineering student at ${student.campus}. Passionate about ${student.careerGoal}. Strong analytical foundation and technical project experience.`
      : `Motivated and proactive engineering student at Rajiv Gandhi University of Knowledge Technologies. Strong foundation in core engineering principles, mathematical problem solving, and hands-on laboratory implementation.`,
  });

  const [education, setEducation] = useState<any[]>([
    {
      institution: `Rajiv Gandhi University of Knowledge Technologies (${student?.campus || 'Nuzvid'})`,
      campus: student?.campus || 'RGUKT',
      degree: student?.academicLevel === 'PUC' ? 'Pre-University Course (M.P.C)' : `B.Tech in ${student?.branch || 'ECE'} Engineering`,
      branch: student?.branch || 'ECE',
      score: student?.cgpa ? `CGPA: ${student.cgpa} / 10.0` : 'Enrolled Student',
      startYear: '2022',
      endYear: '2026',
    },
  ]);

  const [skills, setSkills] = useState<any[]>([
    {
      category: 'Core Engineering',
      items: student?.skills?.length ? student.skills : ['Digital Electronics', 'Circuit Analysis', 'Microcontrollers'],
    },
    {
      category: 'Programming & Scripting',
      items: ['C', 'C++', 'Python', 'Verilog HDL'],
    },
    {
      category: 'Tools & Platforms',
      items: ['Git & GitHub', 'MATLAB', 'LTspice', 'VS Code', 'Linux'],
    },
  ]);

  const [projects, setProjects] = useState<any[]>([
    {
      title: 'Real-Time Telemetry & Sensor Interfacing System',
      technologies: ['C++', 'Microcontroller', 'UART', 'Sensors'],
      description: [
        'Architected an embedded sensor acquisition module sampling analog and digital metrics at 100 Hz.',
        'Implemented circular buffer queuing and parity verification ensuring 99.8% transmission integrity.',
      ],
      link: 'https://github.com/rgukt-student/telemetry-system',
    },
  ]);

  const [internships, setInternships] = useState<any[]>([
    {
      role: 'Research & Technical Intern',
      company: 'Smart City Infrastructure Project (AICTE)',
      location: 'Andhra Pradesh',
      startDate: 'May 2025',
      endDate: 'July 2025',
      highlights: [
        'Developed IoT telemetry firmware for municipal environmental monitoring stations.',
        'Validated sensor calibration curves reducing measurement variance by 14%.',
      ],
    },
  ]);

  const [certifications, setCertifications] = useState<any[]>([
    {
      name: 'NPTEL Elite Certificate: CMOS Digital VLSI Design',
      issuer: 'IIT Madras / NPTEL',
      year: '2025',
    },
  ]);

  const [achievements, setAchievements] = useState<string[]>([
    'Top 5% Academic Performer in RGUKT Engineering Batch',
  ]);

  const [workshopsHackathons, setWorkshopsHackathons] = useState<any[]>([
    {
      name: 'Smart India Hackathon (SIH)',
      organizer: 'Ministry of Education, Govt of India',
      date: '2025',
      roleOrOutcome: 'Team Lead - Hardware/IoT Track',
    },
  ]);

  const resumePrintRef = useRef<HTMLDivElement>(null);

  const loadResumeIntoEditor = (r: IResumeData) => {
    setActiveResumeId(r._id || null);
    setTitle(r.title);
    setTemplate(r.template || 'modern-professional');
    setFontFamily(r.fontFamily || 'Inter');
    setAccentColor(r.accentColor || '#1d4ed8');
    setVisibleSections(
      r.visibleSections?.length
        ? r.visibleSections
        : ['summary', 'education', 'skills', 'projects', 'internships', 'certifications', 'achievements', 'workshopsHackathons']
    );
    setPersonalInfo({
      ...r.personalInfo,
      portfolioUrl: r.personalInfo.portfolioUrl || '',
      githubUrl: r.personalInfo.githubUrl || '',
      linkedinUrl: r.personalInfo.linkedinUrl || '',
    });
    setEducation(r.education || []);
    setSkills(r.skills || []);
    setProjects(r.projects || []);
    setInternships(r.internships || []);
    setCertifications(r.certifications || []);
    setAchievements(r.achievements || []);
    setWorkshopsHackathons(r.workshopsHackathons || []);
    setSelectedCertificateIds(r.selectedCertificateIds || []);
  };

  const fetchCertificates = async () => {
    try {
      const res = await api.get('/certificates');
      if (res.data?.success) setUploadedCerts(res.data.certificates || []);
    } catch (e) {
      console.error('Error fetching certificates:', e);
    }
  };

  // Fetch student resumes & uploaded certificates
  useEffect(() => {
    const fetchResumes = async () => {
      try {
        const res = await api.get('/resumes');
        if (res.data?.success && res.data.resumes.length > 0) {
          setResumes(res.data.resumes);
          loadResumeIntoEditor(res.data.resumes[0]);
        }
      } catch (e) {
        console.error('Error fetching resumes:', e);
      }
    };

    fetchResumes();
    fetchCertificates();
  }, []);

  const handleUploadCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!certFile) {
      setCertError('Please choose a PDF or image certificate file.');
      return;
    }
    setCertError(null);
    setCertUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', certFile);
      fd.append('title', certForm.title);
      fd.append('issuingOrganization', certForm.issuingOrganization);
      fd.append('issueDate', certForm.issueDate);
      if (certForm.credentialId) fd.append('credentialId', certForm.credentialId);
      if (certForm.credentialUrl) fd.append('credentialUrl', certForm.credentialUrl);
      if (certForm.description) fd.append('description', certForm.description);
      if (certForm.skills) fd.append('skills', certForm.skills);

      const res = await api.post('/certificates', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      if (res.data?.success && res.data.certificate) {
        const newCert: ICertificate = res.data.certificate;
        setUploadedCerts((prev) => [newCert, ...prev]);
        setSelectedCertificateIds((prev) => [...prev, newCert._id]);
        setCertForm({ title: '', issuingOrganization: '', issueDate: '', credentialId: '', credentialUrl: '', description: '', skills: '' });
        setCertFile(null);
      }
    } catch (err: any) {
      setCertError(err.response?.data?.message || 'Certificate upload failed');
    } finally {
      setCertUploading(false);
    }
  };

  const handleDeleteUploadedCert = async (id: string) => {
    try {
      await api.delete(`/certificates/${id}`);
      setUploadedCerts((prev) => prev.filter((c) => c._id !== id));
      setSelectedCertificateIds((prev) => prev.filter((cid) => cid !== id));
    } catch (err) {
      console.error('Failed to delete certificate:', err);
    }
  };

  const toggleCertificateInResume = (id: string) => {
    setSelectedCertificateIds((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]
    );
  };

  const handleSaveResume = async () => {
    setSaving(true);
    setSavedSuccess(false);
    try {
      const payload = {
        title,
        template,
        fontFamily,
        accentColor,
        visibleSections,
        personalInfo,
        education,
        skills,
        projects,
        internships,
        certifications,
        selectedCertificateIds,
        achievements,
        workshopsHackathons,
      };

      if (activeResumeId) {
        const res = await api.put(`/resumes/${activeResumeId}`, payload);
        if (res.data?.resume) {
          setResumes((prev) => prev.map((r) => (r._id === activeResumeId ? res.data.resume : r)));
        }
      } else {
        const res = await api.post('/resumes', payload);
        if (res.data?.success && res.data.resume) {
          setActiveResumeId(res.data.resume._id);
          setResumes((prev) => [res.data.resume, ...prev]);
        }
      }
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 3000);
    } catch (e) {
      console.error('Failed to save resume:', e);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateNewVersion = () => {
    setActiveResumeId(null);
    setTitle(`Resume Version ${resumes.length + 1}`);
  };

  const handleExportPDF = async () => {
    if (!resumePrintRef.current) return;
    setExportingPDF(true);

    try {
      const canvas = await html2canvas(resumePrintRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`${personalInfo.fullName.replace(/\s+/g, '_')}_RGUKT_Resume.pdf`);
    } catch (err) {
      console.error('PDF export error, falling back to window.print():', err);
      window.print();
    } finally {
      setExportingPDF(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header Actions */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 mb-1">
            <FileText className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">RGUKT ATS Resume Suite</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Professional Resume Builder
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Craft targeted ATS-compliant resumes for core engineering campus placements, PSUs, and software roles.
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {savedSuccess && (
            <span className="text-xs font-bold text-emerald-600 flex items-center space-x-1 animate-fade-in">
              <CheckCircle2 className="w-4 h-4" />
              <span>Saved!</span>
            </span>
          )}

          <button
            onClick={handleSaveResume}
            disabled={saving}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center space-x-1.5 disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save Draft'}</span>
          </button>

          <button
            onClick={handleExportPDF}
            disabled={exportingPDF}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 transition-all flex items-center space-x-1.5 disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exportingPDF ? 'Generating PDF...' : 'Download PDF'}</span>
          </button>

          <button
            onClick={() => window.print()}
            className="p-2 border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-xl text-xs transition"
            title="Print"
          >
            <Printer className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Editor & Live Preview Split Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Form Editor (5 Cols) */}
        <div className="lg:col-span-5 space-y-4">
          {/* Saved Versions + 10 ATS Template Selector + Font/Color */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Saved Resume Versions ({resumes.length})
                </label>
                <div className="flex items-center space-x-2">
                  <select
                    value={activeResumeId || 'new'}
                    onChange={(e) => {
                      const found = resumes.find((r) => r._id === e.target.value);
                      if (found) loadResumeIntoEditor(found);
                    }}
                    className="flex-1 px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
                  >
                    {!activeResumeId && <option value="new">New Unsaved Draft: {title}</option>}
                    {resumes.map((r) => (
                      <option key={r._id} value={r._id}>{r.title}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={handleCreateNewVersion}
                    className="px-2.5 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-bold flex items-center space-x-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>New</span>
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                Resume Version Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
              />
            </div>

            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                10 ATS-Friendly Templates
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {[
                  { id: 'modern-professional', label: 'Modern Professional' },
                  { id: 'classic', label: 'Classic Resume' },
                  { id: 'premium-corporate', label: 'Premium Corporate' },
                  { id: 'engineering-student', label: 'Engineering Student' },
                  { id: 'fresher', label: 'Fresher Resume' },
                  { id: 'software-developer', label: 'Software Developer' },
                  { id: 'ece-resume', label: 'ECE Engineering' },
                  { id: 'vlsi-semiconductor', label: 'VLSI / Semiconductor' },
                  { id: 'internship', label: 'Internship Resume' },
                  { id: 'ats-friendly', label: 'ATS-Friendly Plain' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplate(t.id as ResumeTemplateId)}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold transition text-left truncate ${
                      template === t.id
                        ? 'bg-blue-600 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Font Style</label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                  className="w-full px-2 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold"
                >
                  <option value="Inter">Inter (Modern Sans)</option>
                  <option value="Georgia">Georgia (Classic Serif)</option>
                  <option value="Roboto">Roboto (Clean Tech)</option>
                  <option value="Merriweather">Merriweather (Editorial)</option>
                  <option value="JetBrains Mono">Monospace (Developer)</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Accent Color</label>
                <div className="flex items-center space-x-1.5 pt-1">
                  {['#1d4ed8', '#0f172a', '#047857', '#4338ca', '#991b1b'].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAccentColor(c)}
                      style={{ backgroundColor: c }}
                      className={`w-6 h-6 rounded-full border-2 ${
                        accentColor === c ? 'border-slate-900 scale-110' : 'border-white'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Toggle Sections */}
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Active Sections</span>
              <div className="flex flex-wrap gap-1">
                {[
                  { id: 'summary', label: 'Objective' },
                  { id: 'education', label: 'Education' },
                  { id: 'skills', label: 'Skills' },
                  { id: 'projects', label: 'Projects' },
                  { id: 'internships', label: 'Internships' },
                  { id: 'certifications', label: 'Certifications' },
                  { id: 'achievements', label: 'Achievements' },
                  { id: 'workshopsHackathons', label: 'Hackathons' },
                ].map((sec) => {
                  const active = visibleSections.includes(sec.id);
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() =>
                        setVisibleSections(
                          active
                            ? visibleSections.filter((s) => s !== sec.id)
                            : [...visibleSections, sec.id]
                        )
                      }
                      className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                        active
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-slate-50 text-slate-400 border-slate-200 line-through'
                      }`}
                    >
                      {sec.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Section Navigation Tabs */}
          <div className="bg-white p-2 rounded-2xl border border-slate-200/80 shadow-sm flex items-center space-x-1 overflow-x-auto text-xs">
            {[
              { id: 'personal', label: 'Personal' },
              { id: 'education', label: 'Education' },
              { id: 'skills', label: 'Skills' },
              { id: 'projects', label: 'Projects' },
              { id: 'internships', label: 'Internships' },
              { id: 'certifications', label: 'Certs' },
              { id: 'achievements', label: 'Achievements' },
              { id: 'workshops', label: 'Hackathons' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg font-bold whitespace-nowrap transition ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Section Fields Card */}
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4 max-h-[700px] overflow-y-auto">
            {/* Personal Info Tab */}
            {activeTab === 'personal' && (
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    value={personalInfo.fullName}
                    onChange={(e) =>
                      setPersonalInfo({ ...personalInfo, fullName: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={personalInfo.email}
                      onChange={(e) =>
                        setPersonalInfo({ ...personalInfo, email: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="text"
                      value={personalInfo.phone}
                      onChange={(e) =>
                        setPersonalInfo({ ...personalInfo, phone: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Location / Campus
                  </label>
                  <input
                    type="text"
                    value={personalInfo.location}
                    onChange={(e) =>
                      setPersonalInfo({ ...personalInfo, location: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      GitHub Profile URL
                    </label>
                    <input
                      type="text"
                      value={personalInfo.githubUrl}
                      onChange={(e) =>
                        setPersonalInfo({ ...personalInfo, githubUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      LinkedIn Profile URL
                    </label>
                    <input
                      type="text"
                      value={personalInfo.linkedinUrl}
                      onChange={(e) =>
                        setPersonalInfo({ ...personalInfo, linkedinUrl: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    Professional Summary
                  </label>
                  <textarea
                    rows={4}
                    value={personalInfo.summary}
                    onChange={(e) =>
                      setPersonalInfo({ ...personalInfo, summary: e.target.value })
                    }
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs leading-relaxed"
                  />
                </div>
              </div>
            )}

            {/* Education Tab */}
            {activeTab === 'education' && (
              <div className="space-y-4">
                {education.map((edu, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="font-bold text-xs text-slate-800 flex justify-between">
                      <span>Degree #{idx + 1}</span>
                      {education.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setEducation(education.filter((_, i) => i !== idx))}
                          className="text-red-500 hover:text-red-700 text-xs"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={edu.institution}
                      onChange={(e) => {
                        const copy = [...education];
                        copy[idx].institution = e.target.value;
                        setEducation(copy);
                      }}
                      placeholder="University / College"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      value={edu.degree}
                      onChange={(e) => {
                        const copy = [...education];
                        copy[idx].degree = e.target.value;
                        setEducation(copy);
                      }}
                      placeholder="Degree & Major (e.g. B.Tech in ECE)"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={edu.score}
                        onChange={(e) => {
                          const copy = [...education];
                          copy[idx].score = e.target.value;
                          setEducation(copy);
                        }}
                        placeholder="CGPA / Percentage"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                      />
                      <input
                        type="text"
                        value={edu.endYear}
                        onChange={(e) => {
                          const copy = [...education];
                          copy[idx].endYear = e.target.value;
                          setEducation(copy);
                        }}
                        placeholder="Graduation Year (e.g. 2026)"
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setEducation([
                      ...education,
                      {
                        institution: 'RGUKT',
                        degree: 'Pre-University Course (PUC)',
                        score: 'CGPA: 8.5',
                        startYear: '2020',
                        endYear: '2022',
                      },
                    ])
                  }
                  className="w-full py-2 border-2 border-dashed border-slate-200 text-slate-600 hover:border-blue-400 hover:text-blue-600 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Education Milestone</span>
                </button>
              </div>
            )}

            {/* Skills Tab */}
            {activeTab === 'skills' && (
              <div className="space-y-4">
                {skills.map((cat, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <input
                        type="text"
                        value={cat.category}
                        onChange={(e) => {
                          const copy = [...skills];
                          copy[idx].category = e.target.value;
                          setSkills(copy);
                        }}
                        className="font-bold text-xs text-slate-800 bg-transparent border-b border-slate-300 pb-0.5 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setSkills(skills.filter((_, i) => i !== idx))}
                        className="text-red-500 hover:text-red-700 text-xs"
                      >
                        Remove
                      </button>
                    </div>

                    <textarea
                      rows={2}
                      value={cat.items.join(', ')}
                      onChange={(e) => {
                        const copy = [...skills];
                        copy[idx].items = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                        setSkills(copy);
                      }}
                      placeholder="Comma separated skills (e.g. Verilog, SystemVerilog, FPGA)"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setSkills([...skills, { category: 'Tools & Technologies', items: ['Git', 'Linux'] }])
                  }
                  className="w-full py-2 border-2 border-dashed border-slate-200 text-slate-600 hover:border-blue-400 hover:text-blue-600 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Skill Category</span>
                </button>
              </div>
            )}

            {/* Projects Tab */}
            {activeTab === 'projects' && (
              <div className="space-y-4">
                {projects.map((proj, idx) => (
                  <div key={idx} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-slate-800">Project #{idx + 1}</span>
                      <button
                        type="button"
                        onClick={() => setProjects(projects.filter((_, i) => i !== idx))}
                        className="text-red-500 hover:text-red-700 text-xs"
                      >
                        Remove
                      </button>
                    </div>

                    <input
                      type="text"
                      value={proj.title}
                      onChange={(e) => {
                        const copy = [...projects];
                        copy[idx].title = e.target.value;
                        setProjects(copy);
                      }}
                      placeholder="Project Title"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold"
                    />

                    <input
                      type="text"
                      value={proj.technologies.join(', ')}
                      onChange={(e) => {
                        const copy = [...projects];
                        copy[idx].technologies = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
                        setProjects(copy);
                      }}
                      placeholder="Technologies (e.g. Verilog, Vivado, Artix-7)"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />

                    <textarea
                      rows={3}
                      value={proj.description.join('\n')}
                      onChange={(e) => {
                        const copy = [...projects];
                        copy[idx].description = e.target.value.split('\n');
                        setProjects(copy);
                      }}
                      placeholder="Bullet points (one per line)"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() =>
                    setProjects([
                      ...projects,
                      {
                        title: 'New Technical Project',
                        technologies: ['C++', 'Python'],
                        description: ['Designed and implemented project functionality.'],
                      },
                    ])
                  }
                  className="w-full py-2 border-2 border-dashed border-slate-200 text-slate-600 hover:border-blue-400 hover:text-blue-600 rounded-xl text-xs font-bold transition flex items-center justify-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Project</span>
                </button>
              </div>
            )}

            {/* Internships */}
            {activeTab === 'internships' && (
              <div className="space-y-3">
                {internships.map((intn, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-bold text-slate-700">Internship #{idx + 1}</span>
                      <button type="button" onClick={() => setInternships(internships.filter((_, i) => i !== idx))} className="text-red-500">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      value={intn.role}
                      onChange={(e) => { const c = [...internships]; c[idx].role = e.target.value; setInternships(c); }}
                      placeholder="Role"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                    <input
                      value={intn.company}
                      onChange={(e) => { const c = [...internships]; c[idx].company = e.target.value; setInternships(c); }}
                      placeholder="Company / Organization"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input value={intn.startDate} onChange={(e) => { const c = [...internships]; c[idx].startDate = e.target.value; setInternships(c); }} placeholder="Start Date" className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                      <input value={intn.endDate} onChange={(e) => { const c = [...internships]; c[idx].endDate = e.target.value; setInternships(c); }} placeholder="End Date" className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                    </div>
                    <textarea
                      rows={2}
                      value={(intn.highlights || []).join('\n')}
                      onChange={(e) => { const c = [...internships]; c[idx].highlights = e.target.value.split('\n'); setInternships(c); }}
                      placeholder="Key contributions (one per line)"
                      className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                    />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setInternships([...internships, { role: 'Engineering Intern', company: 'Tech Corp', location: 'India', startDate: 'May 2025', endDate: 'Jul 2025', highlights: ['Built and tested module.'] }])}
                  className="w-full py-2 border-2 border-dashed border-slate-200 text-slate-600 rounded-xl text-xs font-bold flex items-center justify-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Internship</span>
                </button>
              </div>
            )}

            {/* Certifications & Uploaded Certificates */}
            {activeTab === 'certifications' && (
              <div className="space-y-4">
                <form onSubmit={handleUploadCertificate} className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2.5 text-xs">
                  <div className="font-bold text-blue-900 flex items-center gap-1.5">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Certificate (PDF / PNG / JPG / WEBP, max 5MB)</span>
                  </div>
                  {certError && <div className="text-[11px] text-red-600 font-semibold">{certError}</div>}
                  <input required placeholder="Certificate Title *" value={certForm.title} onChange={(e) => setCertForm({ ...certForm, title: e.target.value })} className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg" />
                  <div className="grid grid-cols-2 gap-2">
                    <input required placeholder="Issuing Organization *" value={certForm.issuingOrganization} onChange={(e) => setCertForm({ ...certForm, issuingOrganization: e.target.value })} className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg" />
                    <input required placeholder="Issue Date (e.g. May 2026) *" value={certForm.issueDate} onChange={(e) => setCertForm({ ...certForm, issueDate: e.target.value })} className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg" />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <input placeholder="Credential ID (optional)" value={certForm.credentialId} onChange={(e) => setCertForm({ ...certForm, credentialId: e.target.value })} className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg" />
                    <input placeholder="Verification URL (optional)" value={certForm.credentialUrl} onChange={(e) => setCertForm({ ...certForm, credentialUrl: e.target.value })} className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg" />
                  </div>
                  <input placeholder="Skills (comma-separated)" value={certForm.skills} onChange={(e) => setCertForm({ ...certForm, skills: e.target.value })} className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg" />
                  <input type="file" accept=".pdf,image/png,image/jpeg,image/webp" onChange={(e) => setCertFile(e.target.files?.[0] || null)} className="w-full text-[11px]" />
                  <button type="submit" disabled={certUploading} className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg disabled:opacity-50">
                    {certUploading ? 'Uploading...' : 'Upload & Attach Certificate'}
                  </button>
                </form>

                {uploadedCerts.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-slate-700 uppercase">Your Uploaded Certificates (check to include in resume)</div>
                    {uploadedCerts.map((uc) => {
                      const included = selectedCertificateIds.includes(uc._id);
                      return (
                        <div key={uc._id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2 text-xs">
                          <label className="flex items-start gap-2 cursor-pointer flex-1">
                            <input
                              type="checkbox"
                              checked={included}
                              onChange={() => toggleCertificateInResume(uc._id)}
                              className="mt-1"
                            />
                            <div>
                              <div className="font-bold text-slate-900">{uc.title}</div>
                              <div className="text-[11px] text-slate-500">{uc.issuingOrganization} • {uc.issueDate} ({uc.originalName})</div>
                            </div>
                          </label>
                          <button type="button" onClick={() => handleDeleteUploadedCert(uc._id)} className="text-red-500 p-1">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {certifications.map((cert, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-bold text-slate-700">Certification #{idx + 1}</span>
                      <button type="button" onClick={() => setCertifications(certifications.filter((_, i) => i !== idx))} className="text-red-500">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input value={cert.name} onChange={(e) => { const c = [...certifications]; c[idx].name = e.target.value; setCertifications(c); }} placeholder="Certificate Name" className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                    <div className="grid grid-cols-2 gap-2">
                      <input value={cert.issuer} onChange={(e) => { const c = [...certifications]; c[idx].issuer = e.target.value; setCertifications(c); }} placeholder="Issuer" className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                      <input value={cert.year} onChange={(e) => { const c = [...certifications]; c[idx].year = e.target.value; setCertifications(c); }} placeholder="Year" className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                    </div>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setCertifications([...certifications, { name: 'New Certification', issuer: 'NPTEL / Coursera', year: '2026' }])}
                  className="w-full py-2 border-2 border-dashed border-slate-200 text-slate-600 rounded-xl text-xs font-bold flex items-center justify-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Certification</span>
                </button>
              </div>
            )}

            {/* Achievements */}
            {activeTab === 'achievements' && (
              <div className="space-y-2">
                <label className="block text-[11px] font-bold text-slate-700">Achievements (one per line)</label>
                <textarea
                  rows={5}
                  value={achievements.join('\n')}
                  onChange={(e) => setAchievements(e.target.value.split('\n'))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            )}

            {/* Workshops & Hackathons */}
            {activeTab === 'workshops' && (
              <div className="space-y-3">
                {workshopsHackathons.map((wh, idx) => (
                  <div key={idx} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-[11px] font-bold text-slate-700">Event #{idx + 1}</span>
                      <button type="button" onClick={() => setWorkshopsHackathons(workshopsHackathons.filter((_, i) => i !== idx))} className="text-red-500">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input value={wh.name} onChange={(e) => { const c = [...workshopsHackathons]; c[idx].name = e.target.value; setWorkshopsHackathons(c); }} placeholder="Hackathon / Workshop Name" className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                    <div className="grid grid-cols-2 gap-2">
                      <input value={wh.organizer} onChange={(e) => { const c = [...workshopsHackathons]; c[idx].organizer = e.target.value; setWorkshopsHackathons(c); }} placeholder="Organizer" className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                      <input value={wh.date} onChange={(e) => { const c = [...workshopsHackathons]; c[idx].date = e.target.value; setWorkshopsHackathons(c); }} placeholder="Date / Year" className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                    </div>
                    <input value={wh.roleOrOutcome} onChange={(e) => { const c = [...workshopsHackathons]; c[idx].roleOrOutcome = e.target.value; setWorkshopsHackathons(c); }} placeholder="Role / Outcome (e.g. Finalist)" className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs" />
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() => setWorkshopsHackathons([...workshopsHackathons, { name: 'National Hackathon', organizer: 'IIT / Govt', date: '2026', roleOrOutcome: 'Participant' }])}
                  className="w-full py-2 border-2 border-dashed border-slate-200 text-slate-600 rounded-xl text-xs font-bold flex items-center justify-center space-x-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Workshop / Hackathon</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Live ATS Resume Preview (7 Cols) */}
        <div className="lg:col-span-7">
          <div className="bg-slate-200 p-4 sm:p-6 rounded-3xl shadow-inner min-h-[600px] flex justify-center">
            {/* Printable A4 Resume Paper Card */}
            <div
              id="resume-printable-area"
              ref={resumePrintRef}
              style={{
                fontFamily: fontFamily === 'JetBrains Mono' ? 'monospace' : fontFamily === 'Georgia' || fontFamily === 'Merriweather' ? 'Georgia, serif' : 'Inter, sans-serif',
                borderTopColor: template === 'ats-friendly' ? 'transparent' : accentColor,
              }}
              className={`w-full max-w-[210mm] min-h-[297mm] bg-white text-slate-900 shadow-2xl p-8 sm:p-10 leading-relaxed select-text ${
                template === 'ats-friendly' ? '' : 'border-t-8'
              }`}
            >
              {/* Header */}
              <div className="text-center pb-4 border-b border-slate-200 space-y-1">
                <h1 className="text-2xl font-black tracking-tight text-slate-900 uppercase">
                  {personalInfo.fullName || 'Student Name'}
                </h1>
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-slate-600 pt-1">
                  <span>{personalInfo.email}</span>
                  <span>•</span>
                  <span>{personalInfo.phone}</span>
                  <span>•</span>
                  <span>{personalInfo.location}</span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-blue-600 pt-0.5">
                  {personalInfo.linkedinUrl && <span>{personalInfo.linkedinUrl}</span>}
                  {personalInfo.githubUrl && <span>{personalInfo.githubUrl}</span>}
                </div>
              </div>

              {/* Summary / Career Objective */}
              {visibleSections.includes('summary') && personalInfo.summary && (
                <div className="pt-3">
                  <h2 style={{ color: template === 'ats-friendly' ? '#0f172a' : accentColor }} className="text-xs font-bold uppercase tracking-wider border-b border-slate-200 pb-0.5 mb-1.5">
                    Career Objective & Summary
                  </h2>
                  <p className="text-xs text-slate-700 leading-relaxed">
                    {personalInfo.summary}
                  </p>
                </div>
              )}

              {/* Education */}
              {education.length > 0 && (
                <div className="pt-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-blue-800 border-b border-slate-200 pb-0.5 mb-2">
                    Education
                  </h2>
                  <div className="space-y-2">
                    {education.map((edu, i) => (
                      <div key={i} className="flex justify-between items-start text-xs">
                        <div>
                          <div className="font-bold text-slate-900">{edu.institution}</div>
                          <div className="text-slate-700">{edu.degree}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-slate-800">{edu.score}</div>
                          <div className="text-slate-500 text-[11px]">{edu.endYear}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Skills */}
              {skills.length > 0 && (
                <div className="pt-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-blue-800 border-b border-slate-200 pb-0.5 mb-1.5">
                    Technical Skills
                  </h2>
                  <div className="space-y-1 text-xs">
                    {skills.map((cat, i) => (
                      <div key={i}>
                        <strong className="text-slate-900">{cat.category}: </strong>
                        <span className="text-slate-700">{cat.items.join(', ')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Projects */}
              {projects.length > 0 && (
                <div className="pt-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-blue-800 border-b border-slate-200 pb-0.5 mb-2">
                    Key Technical Projects
                  </h2>
                  <div className="space-y-2.5">
                    {projects.map((proj, i) => (
                      <div key={i} className="text-xs">
                        <div className="flex justify-between items-baseline">
                          <span className="font-bold text-slate-900">{proj.title}</span>
                          <span className="text-[10px] text-slate-500 italic">
                            [{proj.technologies.join(', ')}]
                          </span>
                        </div>
                        <ul className="list-disc list-inside text-slate-700 text-[11px] mt-0.5 space-y-0.5">
                          {proj.description.map((line: string, lidx: number) => (
                            <li key={lidx}>{line}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Work Experience / Internships */}
              {internships.length > 0 && (
                <div className="pt-3">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-blue-800 border-b border-slate-200 pb-0.5 mb-2">
                    Internships & Experience
                  </h2>
                  <div className="space-y-2">
                    {internships.map((intn, i) => (
                      <div key={i} className="text-xs">
                        <div className="flex justify-between items-baseline font-bold">
                          <span>{intn.role} - {intn.company}</span>
                          <span className="text-[10px] text-slate-500 font-normal">
                            {intn.startDate} - {intn.endDate}
                          </span>
                        </div>
                        <ul className="list-disc list-inside text-slate-700 text-[11px] mt-0.5 space-y-0.5">
                          {intn.highlights.map((h: string, hidx: number) => (
                            <li key={hidx}>{h}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Certifications */}
              {visibleSections.includes('certifications') &&
                (certifications.length > 0 || uploadedCerts.some((c) => selectedCertificateIds.includes(c._id))) && (
                <div className="pt-3">
                  <h2 style={{ color: template === 'ats-friendly' ? '#0f172a' : accentColor }} className="text-xs font-bold uppercase tracking-wider border-b border-slate-200 pb-0.5 mb-1.5">
                    Certifications
                  </h2>
                  <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5">
                    {certifications.map((cert, i) => (
                      <li key={i}>
                        <strong>{cert.name}</strong> - {cert.issuer} ({cert.year})
                      </li>
                    ))}
                    {uploadedCerts
                      .filter((uc) => selectedCertificateIds.includes(uc._id))
                      .map((uc) => (
                        <li key={uc._id}>
                          <strong>{uc.title}</strong> - {uc.issuingOrganization} ({uc.issueDate})
                          {uc.credentialId ? ` [ID: ${uc.credentialId}]` : ''}
                        </li>
                      ))}
                  </ul>
                </div>
              )}

              {/* Achievements */}
              {visibleSections.includes('achievements') && achievements.filter(Boolean).length > 0 && (
                <div className="pt-3">
                  <h2 style={{ color: template === 'ats-friendly' ? '#0f172a' : accentColor }} className="text-xs font-bold uppercase tracking-wider border-b border-slate-200 pb-0.5 mb-1.5">
                    Achievements
                  </h2>
                  <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5">
                    {achievements.filter(Boolean).map((ach, i) => (
                      <li key={i}>{ach}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Workshops & Hackathons */}
              {visibleSections.includes('workshopsHackathons') && workshopsHackathons.length > 0 && (
                <div className="pt-3">
                  <h2 style={{ color: template === 'ats-friendly' ? '#0f172a' : accentColor }} className="text-xs font-bold uppercase tracking-wider border-b border-slate-200 pb-0.5 mb-1.5">
                    Workshops & Hackathons
                  </h2>
                  <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5">
                    {workshopsHackathons.map((wh, i) => (
                      <li key={i}>
                        <strong>{wh.name}</strong> ({wh.organizer}, {wh.date}) {wh.roleOrOutcome ? `— ${wh.roleOrOutcome}` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

