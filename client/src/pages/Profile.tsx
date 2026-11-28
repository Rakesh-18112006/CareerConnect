import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { INDIA_STATES_AND_UTS } from '@/types/shared';
import {
  User,
  Building,
  GraduationCap,
  Mail,
  Lock,
  Save,
  CheckCircle2,
  AlertCircle,
  Trash2,
  ShieldAlert,
  Phone,
  Linkedin,
  Github,
  Globe,
  Plus,
  X,
  Award,
  ShieldCheck,
} from 'lucide-react';

export const Profile: React.FC = () => {
  const { student, updateProfile, deleteAccount, logout } = useAuth();
  const navigate = useNavigate();

  // Personal Information
  const [fullName, setFullName] = useState(student?.fullName || '');
  const [profilePhoto, setProfilePhoto] = useState(student?.profilePhoto || '');
  const [phone, setPhone] = useState(student?.phone || '');
  const [gender, setGender] = useState<string>(student?.gender || '');
  const [dateOfBirth, setDateOfBirth] = useState(student?.dateOfBirth || '');
  const [state, setState] = useState(student?.state || '');
  const [district, setDistrict] = useState(student?.district || '');
  const [permanentAddress, setPermanentAddress] = useState(student?.permanentAddress || '');

  // Academic Information
  const [collegeName, setCollegeName] = useState(student?.collegeName || student?.campus || '');
  const [university, setUniversity] = useState(student?.university || 'Rajiv Gandhi University of Knowledge Technologies (RGUKT)');
  const [course, setCourse] = useState(student?.course || student?.academicLevel || 'B.Tech');
  const [currentYear, setCurrentYear] = useState(student?.currentYear || 'B.Tech-3');
  const [currentSemester, setCurrentSemester] = useState(student?.currentSemester || 'Sem-1');
  const [admissionYear, setAdmissionYear] = useState<string>(student?.admissionYear ? String(student.admissionYear) : '');
  const [cgpa, setCgpa] = useState<number | undefined>(student?.cgpa);
  const [backlogs, setBacklogs] = useState<string>(student?.backlogs !== undefined ? String(student.backlogs) : '0');
  const [academicAchievements, setAcademicAchievements] = useState<string[]>(student?.academicAchievements || []);
  const [newAchievement, setNewAchievement] = useState('');

  // Eligibility Information
  const [category, setCategory] = useState<string>(student?.category || '');
  const [subcategory, setSubcategory] = useState(student?.subcategory || '');
  const [annualFamilyIncome, setAnnualFamilyIncome] = useState<string>(
    student?.annualFamilyIncome !== undefined ? String(student.annualFamilyIncome) : ''
  );
  const [disabilityStatus, setDisabilityStatus] = useState<string>(student?.disabilityStatus || 'Prefer not to say');
  const [domicileState, setDomicileState] = useState(student?.domicileState || '');
  const [skipOptional, setSkipOptional] = useState(false);

  // Links & Career
  const [linkedinUrl, setLinkedinUrl] = useState(student?.linkedinUrl || '');
  const [githubUrl, setGithubUrl] = useState(student?.githubUrl || '');
  const [portfolioUrl, setPortfolioUrl] = useState(student?.portfolioUrl || '');
  const [careerGoal, setCareerGoal] = useState(student?.careerGoal || '');
  const [skills, setSkills] = useState<string[]>(student?.skills || []);
  const [newSkill, setNewSkill] = useState('');
  const [interests, setInterests] = useState<string[]>(student?.interests || []);
  const [newInterest, setNewInterest] = useState('');

  const [saving, setSaving] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Deletion modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [confirmPhrase, setConfirmPhrase] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const payload: any = {
        fullName,
        currentYear,
        currentSemester,
        cgpa: cgpa ? Number(cgpa) : undefined,
        phone,
        collegeName,
        university,
        course,
        admissionYear: admissionYear ? parseInt(admissionYear, 10) : undefined,
        backlogs: backlogs !== '' ? parseInt(backlogs, 10) : 0,
        academicAchievements,
        linkedinUrl,
        githubUrl,
        portfolioUrl,
        careerGoal,
        skills,
        interests,
      };

      if (!skipOptional) {
        if (profilePhoto) payload.profilePhoto = profilePhoto;
        if (gender) payload.gender = gender;
        if (dateOfBirth) payload.dateOfBirth = dateOfBirth;
        if (state) payload.state = state;
        if (district) payload.district = district;
        if (permanentAddress) payload.permanentAddress = permanentAddress;
        if (category) payload.category = category;
        if (subcategory) payload.subcategory = subcategory;
        if (annualFamilyIncome !== '') payload.annualFamilyIncome = Number(annualFamilyIncome);
        if (disabilityStatus) payload.disabilityStatus = disabilityStatus;
        if (domicileState) payload.domicileState = domicileState;
      }

      const res = await updateProfile(payload);

      if (res.success) {
        setSuccessMsg('Profile updated successfully!');
        setTimeout(() => setSuccessMsg(null), 3500);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills([...skills, newSkill.trim()]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (s: string) => {
    setSkills(skills.filter((item) => item !== s));
  };

  const handleAddInterest = () => {
    if (newInterest.trim() && !interests.includes(newInterest.trim())) {
      setInterests([...interests, newInterest.trim()]);
      setNewInterest('');
    }
  };

  const handleRemoveInterest = (item: string) => {
    setInterests(interests.filter((i) => i !== item));
  };

  const handleDeleteAccountSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDeleteError(null);
    setDeleting(true);

    try {
      const res = await deleteAccount(deletePassword, confirmPhrase);
      if (res.success) {
        alert('Your RGUKT student account has been deactivated.');
        window.location.href = '/login';
      }
    } catch (err: any) {
      setDeleteError(err.response?.data?.message || 'Account deletion failed.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 text-blue-600 mb-1">
            <User className="w-5 h-5" />
            <span className="text-xs font-bold uppercase tracking-wider">Student Profile</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight">
            Account, Academic & Eligibility Profile
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Maintain your RGUKT credentials, academic history, and optional eligibility info for dynamic scholarship matching.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center space-x-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={skipOptional}
              onChange={(e) => setSkipOptional(e.target.checked)}
              className="rounded text-blue-600"
            />
            <span>Skip Optional Personal Info</span>
          </label>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center space-x-2 text-emerald-800 text-xs font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl flex items-center space-x-2 text-red-800 text-xs font-medium">
          <AlertCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Academic Affiliation (Read-Only Verified Info) */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider">
            Institutional Affiliation
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Campus</span>
              <div className="font-bold text-xs text-slate-900 mt-1 flex items-center space-x-1.5">
                <Building className="w-3.5 h-3.5 text-blue-600" />
                <span>{student?.campus}</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Branch</span>
              <div className="font-bold text-xs text-slate-900 mt-1 flex items-center space-x-1.5">
                <GraduationCap className="w-3.5 h-3.5 text-blue-600" />
                <span>{student?.branch} Engineering</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <span className="text-[10px] font-bold text-slate-400 uppercase">Student Email</span>
              <div className="font-bold text-xs text-slate-900 mt-1 flex items-center space-x-1.5 truncate">
                <Mail className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                <span className="truncate">{student?.email}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Basic Information */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider">
            Personal Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 9876543210"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Academic Year Standing
              </label>
              <select
                value={currentYear}
                onChange={(e) => setCurrentYear(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                <option value="PUC-1">PUC-1</option>
                <option value="PUC-2">PUC-2</option>
                <option value="B.Tech-1">B.Tech-1</option>
                <option value="B.Tech-2">B.Tech-2</option>
                <option value="B.Tech-3">B.Tech-3</option>
                <option value="B.Tech-4">B.Tech-4</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Current Semester
              </label>
              <select
                value={currentSemester}
                onChange={(e) => setCurrentSemester(e.target.value as any)}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold"
              >
                <option value="Sem-1">Semester 1</option>
                <option value="Sem-2">Semester 2</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Cumulative CGPA (out of 10.0)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="10"
                value={cgpa || ''}
                onChange={(e) => setCgpa(e.target.value ? parseFloat(e.target.value) : undefined)}
                placeholder="e.g. 8.75"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">College Name</label>
              <input type="text" value={collegeName} onChange={(e) => setCollegeName(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">University</label>
              <input type="text" value={university} onChange={(e) => setUniversity(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Course</label>
              <input type="text" value={course} onChange={(e) => setCourse(e.target.value)} placeholder="B.Tech / PUC" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Admission Year</label>
              <input type="number" value={admissionYear} onChange={(e) => setAdmissionYear(e.target.value)} placeholder="e.g. 2022" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Active Backlogs</label>
              <input type="number" min="0" value={backlogs} onChange={(e) => setBacklogs(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Profile Photo URL (Optional)</label>
              <input type="text" value={profilePhoto} onChange={(e) => setProfilePhoto(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
            </div>
          </div>

          {/* Academic Achievements */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Academic Achievements</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {academicAchievements.map((ach, i) => (
                <span key={i} className="px-2.5 py-1 bg-amber-50 text-amber-800 text-xs font-semibold rounded-lg border border-amber-200 flex items-center space-x-1">
                  <Award className="w-3 h-3" />
                  <span>{ach}</span>
                  <button type="button" onClick={() => setAcademicAchievements(academicAchievements.filter((_, idx) => idx !== i))}>
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex space-x-2">
              <input
                type="text"
                value={newAchievement}
                onChange={(e) => setNewAchievement(e.target.value)}
                placeholder="e.g. Dean's Merit List 2025, SIH Finalist"
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (newAchievement.trim()) {
                    setAcademicAchievements([...academicAchievements, newAchievement.trim()]);
                    setNewAchievement('');
                  }
                }}
                className="px-3 py-2 bg-slate-800 text-white rounded-xl text-xs font-bold"
              >
                Add
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Primary Career Goal / Target Industry
            </label>
            <input
              type="text"
              value={careerGoal}
              onChange={(e) => setCareerGoal(e.target.value)}
              placeholder="e.g. ASIC Front-End RTL Designer at Qualcomm / ISRO Scientist"
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* Optional Personal & Eligibility Information */}
        {!skipOptional && (
          <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider flex items-center space-x-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Eligibility & Optional Personal Information</span>
              </h2>
              <span className="text-[11px] text-slate-500">Used dynamically for scholarships; never auto-rejects if omitted</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gender</label>
                <select value={gender} onChange={(e) => setGender(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                  <option value="">Select (Optional)</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Date of Birth</label>
                <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                  <option value="">Select (Optional)</option>
                  <option value="General">General</option>
                  <option value="OBC">OBC</option>
                  <option value="SC">SC</option>
                  <option value="ST">ST</option>
                  <option value="EWS">EWS</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Subcategory (if applicable)</label>
                <input type="text" value={subcategory} onChange={(e) => setSubcategory(e.target.value)} placeholder="e.g. BC-A / OC" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Annual Family Income (₹)</label>
                <input type="number" min="0" value={annualFamilyIncome} onChange={(e) => setAnnualFamilyIncome(e.target.value)} placeholder="e.g. 250000" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Disability Status (Voluntary)</label>
                <select value={disabilityStatus} onChange={(e) => setDisabilityStatus(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                  <option value="Prefer not to say">Prefer not to say</option>
                  <option value="None">None</option>
                  <option value="PwD">PwD</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                <select value={state} onChange={(e) => setState(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                  <option value="">Select State</option>
                  {INDIA_STATES_AND_UTS.filter((s) => s !== 'All India').map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Domicile State</label>
                <select value={domicileState} onChange={(e) => setDomicileState(e.target.value)} className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs">
                  <option value="">Select Domicile State</option>
                  {INDIA_STATES_AND_UTS.filter((s) => s !== 'All India').map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">District</label>
                <input type="text" value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="e.g. Eluru" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Permanent Address</label>
              <input type="text" value={permanentAddress} onChange={(e) => setPermanentAddress(e.target.value)} placeholder="Door No, Street, Village/Town, Pin Code" className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs" />
            </div>
          </div>
        )}

        {/* Skills & Interests Tags */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider">
            Skills & Career Interests
          </h2>

          {/* Skills */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Technical Skills (used in opportunity match algorithm)
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {skills.map((s, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-lg border border-blue-200 flex items-center space-x-1"
                >
                  <span>{s}</span>
                  <button type="button" onClick={() => handleRemoveSkill(s)} className="hover:text-red-600">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex space-x-2">
              <input
                type="text"
                value={newSkill}
                onChange={(e) => setNewSkill(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSkill();
                  }
                }}
                placeholder="Add skill (e.g. Verilog, Python, React, AutoCAD)..."
                className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
              <button
                type="button"
                onClick={handleAddSkill}
                className="px-3 py-1.5 bg-slate-900 text-white font-bold text-xs rounded-xl"
              >
                Add
              </button>
            </div>
          </div>

          {/* Interests */}
          <div className="pt-2 border-t border-slate-100">
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Career Interests & Specializations
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {interests.map((item, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 bg-slate-100 text-slate-700 text-xs font-semibold rounded-lg border border-slate-200 flex items-center space-x-1"
                >
                  <span>{item}</span>
                  <button type="button" onClick={() => handleRemoveInterest(item)} className="hover:text-red-600">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex space-x-2">
              <input
                type="text"
                value={newInterest}
                onChange={(e) => setNewInterest(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddInterest();
                  }
                }}
                placeholder="Add interest (e.g. VLSI, Robotics, Cloud, Government Jobs)..."
                className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs"
              />
              <button
                type="button"
                onClick={handleAddInterest}
                className="px-3 py-1.5 bg-slate-900 text-white font-bold text-xs rounded-xl"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        {/* Professional Profiles */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm space-y-4">
          <h2 className="font-bold text-sm text-slate-900 uppercase tracking-wider">
            Online Presence & Portfolio
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                LinkedIn URL
              </label>
              <div className="relative">
                <Linkedin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                GitHub URL
              </label>
              <div className="relative">
                <Github className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Portfolio / Personal Website
              </label>
              <div className="relative">
                <Globe className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={portfolioUrl}
                  onChange={(e) => setPortfolioUrl(e.target.value)}
                  placeholder="https://myportfolio.dev"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-md shadow-blue-500/20 transition flex items-center space-x-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Updating Profile...' : 'Save Profile Changes'}</span>
          </button>
        </div>
      </form>

      {/* Danger Zone: Account Deletion */}
      <div className="bg-red-50/50 rounded-3xl p-6 border border-red-200 shadow-sm space-y-3">
        <div className="flex items-center space-x-2 text-red-700">
          <ShieldAlert className="w-5 h-5" />
          <h3 className="font-bold text-sm">Student Account Management</h3>
        </div>
        <p className="text-xs text-red-600 leading-relaxed">
          Sign out safely when leaving public lab computers. If you wish to permanently erase your RGUKT Career Connect profile, resume drafts, and progress, you can request account deletion below.
        </p>

        <div className="flex items-center space-x-3 pt-2">
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-xs font-bold rounded-xl transition"
          >
            Sign Out
          </button>
          <button
            type="button"
            onClick={() => setDeleteModalOpen(true)}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition"
          >
            Delete Account Permanently
          </button>
        </div>
      </div>

      {/* Account Deletion Modal */}
      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-red-200 space-y-4">
            <div className="flex items-center space-x-2 text-red-600">
              <ShieldAlert className="w-6 h-6" />
              <h3 className="font-extrabold text-base">Permanent Account Deletion</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              This action cannot be undone. All your saved opportunities, resume drafts, and learning progress records will be permanently deactivated.
            </p>

            {deleteError && (
              <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl border border-red-200">
                {deleteError}
              </div>
            )}

            <form onSubmit={handleDeleteAccountSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Type <span className="text-red-600">DELETE MY RGUKT ACCOUNT</span> to confirm:
                </label>
                <input
                  type="text"
                  required
                  value={confirmPhrase}
                  onChange={(e) => setConfirmPhrase(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">
                  Enter Password:
                </label>
                <input
                  type="password"
                  required
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDeleteModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting || confirmPhrase !== 'DELETE MY RGUKT ACCOUNT'}
                  className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl disabled:opacity-50"
                >
                  {deleting ? 'Deactivating...' : 'Confirm Deletion'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

