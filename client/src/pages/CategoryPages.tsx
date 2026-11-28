import React from 'react';
import { CategoryOpportunitiesPage } from '../components/CategoryOpportunitiesPage';

export const ScholarshipsPage: React.FC = () => (
  <CategoryOpportunitiesPage
    config={{
      title: 'India-Wide Scholarships',
      subtitle:
        'Central Government, NSP, All 28 States & 8 UTs, Corporate CSR, Merit-Based, Need-Based, Girls/Women & SC/ST/OBC/EWS/Minority Scholarships.',
      categoryQuery: 'scholarship',
      showScholarshipEligibilityBanner: true,
      showGovType: true,
      showIncomeAndGender: true,
      accentGradient: 'from-emerald-900 via-teal-800 to-slate-900',
      subCategoryOptions: [
        { label: 'Central Govt / NSP', value: 'Central' },
        { label: 'State Govt', value: 'State' },
        { label: 'Merit-Based', value: 'Merit' },
        { label: 'Need-Based', value: 'Need' },
        { label: 'Girls & Women', value: 'Women' },
        { label: 'Corporate & Foundation', value: 'Corporate' },
        { label: 'SC/ST/OBC/EWS/Minority', value: 'Category' },
      ],
    }}
  />
);

export const InternshipsPage: React.FC = () => (
  <CategoryOpportunitiesPage
    config={{
      title: 'India-Wide Internships',
      subtitle:
        'Verified internships across MNCs, Startups, PSUs, ISRO, DRDO, BARC, CSIR, IITs/NITs/IIITs & AICTE Enterprise Portal.',
      categoryQuery: 'internship',
      showWorkModeAndPaid: true,
      showGovType: true,
      accentGradient: 'from-blue-900 via-indigo-900 to-slate-900',
      domainOptions: [
        'CSE / Software',
        'ECE / VLSI / Semiconductor',
        'Embedded Systems & IoT',
        'AI / ML / Data Science',
        'Cybersecurity & Cloud',
        'Electrical & Electronics',
        'Mechanical & Civil',
        'Biotechnology & Sciences',
        'Research Internship',
      ],
      subCategoryOptions: [
        { label: 'Summer Internship', value: 'Summer' },
        { label: 'Winter Internship', value: 'Winter' },
        { label: 'Research Lab', value: 'Research' },
        { label: 'PSU / Govt', value: 'Government' },
        { label: 'Startup / Corporate', value: 'Corporate' },
      ],
    }}
  />
);

export const HackathonsPage: React.FC = () => (
  <CategoryOpportunitiesPage
    config={{
      title: 'Hackathons & Innovation Challenges',
      subtitle:
        'Smart India Hackathon, National & State Govt Hackathons, IIT/NIT/IIIT Challenges, Corporate, Hardware/IoT, AI/ML & Cybersecurity Hackathons.',
      categoryQuery: 'hackathon',
      showWorkModeAndPaid: true,
      showHackathonFields: true,
      accentGradient: 'from-purple-900 via-indigo-900 to-slate-900',
      domainOptions: [
        'Software & Coding',
        'Hardware & Electronics',
        'AI / ML / Data Science',
        'IoT & Robotics',
        'Cybersecurity & Cloud',
        'Quantum Computing',
      ],
      subCategoryOptions: [
        { label: 'National / SIH', value: 'National' },
        { label: 'University / IIT-NIT', value: 'University' },
        { label: 'Corporate', value: 'Corporate' },
        { label: 'Ideathon / Project Expo', value: 'Ideathon' },
      ],
    }}
  />
);

export const FellowshipsResearchPage: React.FC = () => (
  <CategoryOpportunitiesPage
    config={{
      title: 'Fellowships, Research & Innovation Grants',
      subtitle:
        'IAS SRFP, DST INSPIRE, ISTI Fellowships, Research Assistantships, Laboratory Programmes, Startup Grants & Entrepreneurship Schemes.',
      categoryQuery: 'fellowship,research,startup-grant',
      showWorkModeAndPaid: true,
      showGovType: true,
      accentGradient: 'from-cyan-900 via-blue-900 to-slate-900',
      subCategoryOptions: [
        { label: 'Fellowship', value: 'Fellowship' },
        { label: 'Research Assistant', value: 'Research' },
        { label: 'Innovation Grant', value: 'Grant' },
        { label: 'Startup / Incubation', value: 'Startup' },
      ],
    }}
  />
);

export const TrainingCertificationsPage: React.FC = () => (
  <CategoryOpportunitiesPage
    config={{
      title: 'Training, Workshops & Free Certifications',
      subtitle:
        'SWAYAM / NPTEL Free Certifications, Skill India Digital, MeitY Programmes, Government Skill Development, Workshops & Technical Bootcamps.',
      categoryQuery: 'training-certification',
      showWorkModeAndPaid: true,
      showGovType: true,
      accentGradient: 'from-amber-900 via-orange-900 to-slate-900',
      subCategoryOptions: [
        { label: 'Free Certification', value: 'Certification' },
        { label: 'Workshop / Bootcamp', value: 'Workshop' },
        { label: 'Govt Skill Scheme', value: 'Skill' },
        { label: 'Online Course', value: 'Course' },
      ],
    }}
  />
);

export const CompetitionsEventsPage: React.FC = () => (
  <CategoryOpportunitiesPage
    config={{
      title: 'Competitions, Events & Mentorship',
      subtitle:
        'Technical Competitions, Conferences, Webinars, Career Fairs, Mentorship Programmes, Campus Ambassador & Student Exchange Programmes.',
      categoryQuery: 'competition-event,mentorship-exchange',
      showWorkModeAndPaid: true,
      showHackathonFields: true,
      accentGradient: 'from-rose-900 via-pink-900 to-slate-900',
      subCategoryOptions: [
        { label: 'Competition', value: 'Competition' },
        { label: 'Conference / Seminar', value: 'Conference' },
        { label: 'Career Fair', value: 'Fair' },
        { label: 'Mentorship / Ambassador', value: 'Mentorship' },
        { label: 'Student Exchange', value: 'Exchange' },
      ],
    }}
  />
);

export const GovernmentJobsPage: React.FC = () => (
  <CategoryOpportunitiesPage
    config={{
      title: 'Government Jobs, PSUs & Apprenticeships',
      subtitle:
        'Central Ministries, ISRO, DRDO, BEL, BARC, State PSCs across 28 States & 8 UTs, Railways, SSC, UPSC, NATS & NAPS Apprenticeships.',
      categoryQuery: 'government-job,apprenticeship',
      showGovType: true,
      accentGradient: 'from-slate-900 via-emerald-900 to-slate-900',
      subCategoryOptions: [
        { label: 'Central Govt / PSU', value: 'Central' },
        { label: 'State PSC / Dept', value: 'State' },
        { label: 'Apprenticeship (NATS/NAPS)', value: 'Apprenticeship' },
      ],
    }}
  />
);

export const PrivateJobsPage: React.FC = () => (
  <CategoryOpportunitiesPage
    config={{
      title: 'Private Sector & Graduate Trainee Jobs',
      subtitle:
        'Software Engineering, VLSI & Semiconductor, Core Engineering, Graduate Engineer Trainee & Entry-Level roles across India.',
      categoryQuery: 'private-job',
      showWorkModeAndPaid: true,
      accentGradient: 'from-indigo-900 via-slate-900 to-blue-950',
      domainOptions: [
        'Software / Full-Stack',
        'VLSI / Semiconductor',
        'Embedded / Firmware',
        'Data Science / AI',
        'Core Mechanical / Civil / Chemical',
      ],
    }}
  />
);

