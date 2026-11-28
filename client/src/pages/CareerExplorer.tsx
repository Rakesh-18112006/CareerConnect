import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { EngineeringBranch } from '@/types/shared';
import {
  Compass,
  Cpu,
  Laptop,
  Zap,
  Cog,
  Building,
  FlaskConical,
  ArrowRight,
  TrendingUp,
  Briefcase,
  Layers,
  Sparkles,
} from 'lucide-react';

interface DomainCard {
  id: string;
  name: string;
  branch: EngineeringBranch;
  description: string;
  marketDemand: string;
  salaryRange: string;
  keySkills: string[];
  topRecruiters: string[];
  roadmapDomainId?: string;
}

const BRANCH_DOMAINS: Record<EngineeringBranch, DomainCard[]> = {
  ECE: [
    {
      id: 'vlsi',
      name: 'VLSI Design & Semiconductor Technology',
      branch: 'ECE',
      description: 'Front-end RTL design, logic synthesis, SystemVerilog verification, and ASIC physical layout on silicon.',
      marketDemand: 'Very High (National Semiconductor Mission & Global R&D Hubs)',
      salaryRange: '₹10 LPA - ₹25 LPA',
      keySkills: ['Verilog HDL', 'SystemVerilog', 'STA', 'Digital Design', 'UVM', 'FPGA'],
      topRecruiters: ['Qualcomm', 'Intel', 'Texas Instruments', 'BEL', 'Synopsys', 'Cadence', 'ISRO'],
      roadmapDomainId: 'ece-vlsi-design',
    },
    {
      id: 'embedded',
      name: 'Embedded Systems & IoT',
      branch: 'ECE',
      description: 'Firmware development, ARM Cortex microcontrollers, FreeRTOS, sensor protocols, and connected edge devices.',
      marketDemand: 'High (Automotive EV, Industrial Automation & Smart Devices)',
      salaryRange: '₹6 LPA - ₹15 LPA',
      keySkills: ['Embedded C/C++', 'FreeRTOS', 'CAN Bus', 'ESP32', 'STM32', 'TinyML'],
      topRecruiters: ['Bosch', 'Continental', 'BEL', 'ECIL', 'Ather Energy', 'Aptiv'],
      roadmapDomainId: 'ece-embedded-iot',
    },
    {
      id: 'dsp-comms',
      name: 'Signal Processing & Wireless Communications (5G/6G)',
      branch: 'ECE',
      description: 'Digital filter design, radar systems, software-defined radios (SDR), satellite comms, and baseband algorithms.',
      marketDemand: 'Steady (Defense Radars, Telecom & Space Agency)',
      salaryRange: '₹8 LPA - ₹18 LPA',
      keySkills: ['MATLAB/Simulink', 'DSP Processors', 'RF Systems', 'Antennas', '5G PHY'],
      topRecruiters: ['ISRO', 'DRDO', 'BEL', 'Qualcomm', 'Ericsson', 'Nokia Bell Labs'],
    },
    {
      id: 'pcb-hardware',
      name: 'Hardware Board Design & High-Speed PCB Layout',
      branch: 'ECE',
      description: 'Schematic capture, multi-layer PCB routing, impedance matching, power integrity, and signal integrity simulations.',
      marketDemand: 'High (Hardware Startups & Electronic Manufacturing)',
      salaryRange: '₹5 LPA - ₹12 LPA',
      keySkills: ['KiCad', 'Altium Designer', 'SI/PI Analysis', 'EMI/EMC Compliance'],
      topRecruiters: ['BEL', 'VVDN Technologies', 'Schneider Electric', 'Havells'],
    },
    {
      id: 'fpga-accelerators',
      name: 'FPGA Prototyping & Hardware Accelerators',
      branch: 'ECE',
      description: 'Hardware emulation of compute architectures, AI inference acceleration on Xilinx/Intel FPGAs, and high-frequency trading hardware.',
      marketDemand: 'High Specialized Demand',
      salaryRange: '₹12 LPA - ₹28 LPA',
      keySkills: ['Vivado', 'HLS (High-Level Synthesis)', 'AXI4', 'PCIe', 'Verilog'],
      topRecruiters: ['Xilinx/AMD', 'Intel PSG', 'DRDO', 'Goldman Sachs Tech'],
    },
  ],
  CSE: [
    {
      id: 'fullstack',
      name: 'Full-Stack Web Development & Cloud Systems',
      branch: 'CSE',
      description: 'End-to-end web applications with React, Node.js, distributed databases, containerization, and AWS deployment.',
      marketDemand: 'Massive Global Demand across Product & Startup Ecosystems',
      salaryRange: '₹7 LPA - ₹24 LPA',
      keySkills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Docker', 'AWS'],
      topRecruiters: ['Google', 'Microsoft', 'Amazon', 'TCS Digital', 'Zomato', 'Swiggy'],
      roadmapDomainId: 'cse-full-stack-web',
    },
    {
      id: 'ai-ml',
      name: 'Artificial Intelligence & Machine Learning',
      branch: 'CSE',
      description: 'Deep neural networks, computer vision, large language models (LLMs), natural language processing, and MLOps pipelines.',
      marketDemand: 'Explosive Industry Adoption across All Sectors',
      salaryRange: '₹10 LPA - ₹30 LPA',
      keySkills: ['Python', 'PyTorch', 'TensorFlow', 'Transformers', 'FastAPI', 'MLOps'],
      topRecruiters: ['Google Research', 'Microsoft', 'Nvidia', 'Adobe', 'Flipkart'],
    },
    {
      id: 'cloud-devops',
      name: 'Cloud Computing, DevOps & Site Reliability',
      branch: 'CSE',
      description: 'Automated CI/CD infrastructure, Kubernetes orchestration, infrastructure-as-code (Terraform), and cloud security.',
      marketDemand: 'Very High across Enterprise & SaaS Platforms',
      salaryRange: '₹8 LPA - ₹22 LPA',
      keySkills: ['Kubernetes', 'Docker', 'Terraform', 'Linux', 'AWS / Azure', 'Prometheus'],
      topRecruiters: ['Amazon Web Services', 'Red Hat', 'Salesforce', 'Cognizant'],
    },
    {
      id: 'cybersecurity',
      name: 'Cybersecurity & Ethical Hacking',
      branch: 'CSE',
      description: 'Vulnerability assessment, penetration testing, network defense, reverse engineering, and cryptography.',
      marketDemand: 'High National & Enterprise Security Focus',
      salaryRange: '₹7 LPA - ₹20 LPA',
      keySkills: ['Network Security', 'OWASP', 'Burp Suite', 'Linux Hardening', 'Cryptography'],
      topRecruiters: ['Palo Alto Networks', 'CERT-In', 'DRDO', 'Deloitte Cyber', 'Wipro'],
    },
  ],
  EEE: [
    {
      id: 'ev-powertrain',
      name: 'Electric Vehicles (EV) & Power Electronics',
      branch: 'EEE',
      description: 'Battery Management Systems (BMS), DC-DC converters, motor inverters (SVPWM), and Field-Oriented Motor Control (FOC).',
      marketDemand: 'Explosive Growth with Global Automotive Electrification',
      salaryRange: '₹6 LPA - ₹16 LPA',
      keySkills: ['MATLAB/Simulink', 'BMS Design', 'FOC Motor Control', 'Power MOSFETs'],
      topRecruiters: ['Ather Energy', 'Tata Motors EV', 'Ola Electric', 'Mahindra Electric'],
      roadmapDomainId: 'eee-power-ev',
    },
    {
      id: 'power-systems',
      name: 'Power Transmission & Smart Grid Systems',
      branch: 'EEE',
      description: 'Generation, high-voltage transmission, SCADA telemetry, substation design, and renewable grid synchronization.',
      marketDemand: 'Steady Recruitment via State & Central PSUs',
      salaryRange: '₹6 LPA - ₹14 LPA',
      keySkills: ['Power System Analysis', 'SCADA', 'Relays & Protection', 'ETAP'],
      topRecruiters: ['PowerGrid', 'AP Transco/Genco', 'NTPC', 'BHEL', 'ABB'],
    },
  ],
  ME: [
    {
      id: 'cad-cam',
      name: 'Mechanical CAD/CAM, Robotics & Product Design',
      branch: 'ME',
      description: '3D parametric solid modeling, finite element analysis (FEA), robot kinematics, and CNC manufacturing.',
      marketDemand: 'Consistent Core Engineering Demand',
      salaryRange: '₹5 LPA - ₹14 LPA',
      keySkills: ['SolidWorks', 'ANSYS Mechanical', 'GD&T', 'FEA', 'Robotics DH Parameters'],
      topRecruiters: ['Tata Motors', 'ISRO', 'DRDO', 'L&T Heavy Engineering', 'Boeing India'],
      roadmapDomainId: 'mech-cad-robotics',
    },
  ],
  CE: [
    {
      id: 'structural-bim',
      name: 'Structural Engineering & Building Information Modelling (BIM)',
      branch: 'CE',
      description: 'Seismic and wind analysis of reinforced concrete buildings, steel frame design, and 4D Revit BIM modeling.',
      marketDemand: 'High Infrastructure Expansion in India',
      salaryRange: '₹5 LPA - ₹13 LPA',
      keySkills: ['AutoCAD', 'STAAD.Pro', 'ETABS', 'Autodesk Revit BIM', 'IS 456 / IS 1893'],
      topRecruiters: ['L&T Construction', 'Tata Projects', 'Afcons', 'APPSC AEE', 'Arup'],
      roadmapDomainId: 'civil-structural-bim',
    },
  ],
  CHE: [
    {
      id: 'process-engineering',
      name: 'Chemical Process Engineering & Environmental Tech',
      branch: 'CHE',
      description: 'Material and energy balance modeling, distillation column design, chemical reactor engineering, and plant safety.',
      marketDemand: 'Steady Intake across Refineries & Active Pharma Ingredients (APIs)',
      salaryRange: '₹6 LPA - ₹15 LPA',
      keySkills: ['Aspen Plus', 'DWSIM', 'Process Control', 'HAZOP Safety', 'Heat Exchangers'],
      topRecruiters: ['Reliance Industries', 'IOCL', 'HPCL', 'Dr. Reddy\'s', 'Aurobindo Pharma'],
      roadmapDomainId: 'chem-process-design',
    },
  ],
  MME: [
    {
      id: 'materials-engineering',
      name: 'Metallurgical & Materials Engineering',
      branch: 'MME',
      description: 'Alloy development, heat treatment, phase transformations, corrosion prevention, and semiconductor crystal growth.',
      marketDemand: 'Core Steel, Aerospace Alloys & Semiconductor Materials',
      salaryRange: '₹5 LPA - ₹13 LPA',
      keySkills: ['Metallography', 'X-Ray Diffraction (XRD)', 'Heat Treatment', 'Failure Analysis'],
      topRecruiters: ['Tata Steel', 'Jindal Steel (JSW)', 'DRDO DMRL', 'ISRO', 'Vedanta'],
    },
  ],
};

export const CareerExplorer: React.FC = () => {
  const { student } = useAuth();
  const navigate = useNavigate();

  const [selectedBranch, setSelectedBranch] = useState<EngineeringBranch>(
    student?.branch || 'ECE'
  );

  const branchList: { code: EngineeringBranch; label: string; icon: any }[] = [
    { code: 'ECE', label: 'Electronics & Comm (ECE)', icon: Cpu },
    { code: 'CSE', label: 'Computer Science (CSE)', icon: Laptop },
    { code: 'EEE', label: 'Electrical & Electronics (EEE)', icon: Zap },
    { code: 'ME', label: 'Mechanical Eng (ME)', icon: Cog },
    { code: 'CE', label: 'Civil Eng (CE)', icon: Building },
    { code: 'CHE', label: 'Chemical Eng (CHE)', icon: FlaskConical },
  ];

  const domains = BRANCH_DOMAINS[selectedBranch] || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-sm">
        <div className="flex items-center space-x-2 text-blue-600 mb-1">
          <Compass className="w-5 h-5" />
          <span className="text-xs font-bold uppercase tracking-wider">RGUKT Career Explorer</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
          Branch-Wise Engineering Career Pathways
        </h1>
        <p className="text-xs text-slate-500 mt-1 max-w-2xl">
          Discover high-demand technical domains, market compensation, prerequisite skillsets, and top government and private recruiters tailored for your major.
        </p>

        {/* Branch Selection Bar */}
        <div className="flex items-center space-x-2 overflow-x-auto pt-5 mt-4 border-t border-slate-100">
          {branchList.map((b) => {
            const Icon = b.icon;
            const isSelected = selectedBranch === b.code;
            const isStudentMajor = student?.branch === b.code;

            return (
              <button
                key={b.code}
                onClick={() => setSelectedBranch(b.code)}
                className={`flex items-center space-x-2 px-3.5 py-2.5 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/30'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{b.label}</span>
                {isStudentMajor && (
                  <span
                    className={`text-[9px] px-1.5 py-0.2 rounded-full font-bold ${
                      isSelected ? 'bg-white text-blue-600' : 'bg-blue-600 text-white'
                    }`}
                  >
                    Your Branch
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Domains Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {domains.map((domain) => (
          <div
            key={domain.id}
            className="bg-white rounded-2xl p-6 border border-slate-200/80 hover:border-blue-400 hover:shadow-lg transition-all duration-200 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-extrabold text-base text-slate-900">
                  {domain.name}
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 flex-shrink-0">
                  {domain.branch} Core
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                {domain.description}
              </p>

              {/* Market Metrics */}
              <div className="grid grid-cols-2 gap-2 mb-4 p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    Average Salary
                  </span>
                  <span className="font-extrabold text-slate-900 mt-0.5 block">
                    {domain.salaryRange}
                  </span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 font-bold uppercase block">
                    Market Demand
                  </span>
                  <span className="font-semibold text-emerald-700 mt-0.5 block">
                    {domain.marketDemand}
                  </span>
                </div>
              </div>

              {/* Required Skills */}
              <div className="mb-4">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
                  Core Technical Skills
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {domain.keySkills.map((skill, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 bg-slate-100 text-slate-800 text-[11px] font-semibold rounded-md border border-slate-200"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Top Employers */}
              <div className="mb-4">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Top PSUs & Private Employers
                </div>
                <div className="text-xs text-slate-600 font-medium">
                  {domain.topRecruiters.join(', ')}
                </div>
              </div>
            </div>

            {/* Action Button */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              {domain.roadmapDomainId ? (
                <button
                  onClick={() => navigate(`/roadmaps/${domain.roadmapDomainId}`)}
                  className="w-full py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs rounded-xl shadow-sm transition-all flex items-center justify-center space-x-1.5"
                >
                  <span>Launch Structured Learning Roadmap</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              ) : (
                <button
                  onClick={() => navigate(`/ai-assistant`)}
                  className="w-full py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs rounded-xl transition-colors flex items-center justify-center space-x-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Ask AI Assistant About This Domain</span>
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

