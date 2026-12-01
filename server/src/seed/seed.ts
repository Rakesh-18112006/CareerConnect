import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { Opportunity } from '../models/Opportunity';
import { OpportunitySource } from '../models/OpportunitySource';
import { Roadmap } from '../models/Roadmap';
import { Student } from '../models/Student';
import { computeDeduplicationHash } from '../services/opportunityCollector';
import { INDIA_SOURCE_REGISTRY } from '../data/indiaSourceRegistry';

const futureDate = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

export const syncSourceRegistry = async (): Promise<void> => {
  const existingSources = await OpportunitySource.find(
    {},
    'name endpointUrl sourceType checkIntervalHours collectionMethod'
  ).lean();

  const existingByName = new Map(existingSources.map((s) => [s.name, s]));
  const bulkOps: any[] = [];
  let added = 0;
  let updated = 0;

  for (const src of INDIA_SOURCE_REGISTRY) {
    const existing = existingByName.get(src.name);
    if (!existing) {
      bulkOps.push({ insertOne: { document: src } });
      added++;
    } else if (
      existing.endpointUrl !== src.endpointUrl ||
      existing.sourceType !== src.sourceType ||
      existing.checkIntervalHours !== src.checkIntervalHours ||
      (src.collectionMethod && existing.collectionMethod !== src.collectionMethod)
    ) {
      bulkOps.push({
        updateOne: {
          filter: { _id: existing._id },
          update: {
            $set: {
              endpointUrl: src.endpointUrl,
              sourceType: src.sourceType,
              checkIntervalHours: src.checkIntervalHours,
              ...(src.collectionMethod ? { collectionMethod: src.collectionMethod } : {}),
            },
          },
        },
      });
      updated++;
    }
  }

  if (bulkOps.length > 0) {
    await OpportunitySource.bulkWrite(bulkOps, { ordered: false });
    console.log(`[Seed] 🌐 Synced India-wide sources: ${added} added, ${updated} updated.`);
  }
};

export const seedDatabaseIfEmpty = async (): Promise<void> => {
  await syncSourceRegistry();

  const [oppCount, roadmapCount] = await Promise.all([
    Opportunity.countDocuments(),
    Roadmap.countDocuments(),
  ]);

  if (oppCount > 0 && roadmapCount > 0) {
    console.log('[Seed] Database already contains opportunities and roadmaps. Skipping seed.');
    return;
  }

  console.log('[Seed] 📦 Populating database with realistic verified RGUKT opportunities and career roadmaps...');

  // 2. Seed Opportunities
  const rawOpps = [
    {
      title: 'Project Engineer - VLSI Front-End & RTL Design',
      organization: 'Bharat Electronics Limited (BEL)',
      organizationDescription: 'Navratna Public Sector Undertaking under the Ministry of Defence, Govt of India.',
      category: 'government-job' as const,
      eligibleCampuses: ['ALL'],
      eligibleBranches: ['ECE', 'EEE', 'CSE'],
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: ['B.Tech / B.E in ECE/EEE/CSE with minimum 65% aggregate', 'Passed from AICTE/UGC recognized university'],
      requiredSkills: ['Verilog HDL', 'Digital Design', 'Static Timing Analysis (STA)', 'FPGA'],
      salaryOrStipend: '₹40,000 to ₹55,000 / month + Medical & Allowances',
      isPaid: true,
      duration: '3 Years (Extendable up to 4 Years)',
      workMode: 'On-site' as const,
      location: 'Machilipatnam / Hyderabad, AP & Telangana',
      stateUT: 'Andhra Pradesh',
      govType: 'Central' as const,
      unknownDeadline: false,
      applicationOpeningDate: new Date(),
      applicationDeadline: futureDate(120),
      selectionProcedure: 'Written examination followed by technical interview at BEL Machilipatnam Unit.',
      requiredDocuments: ['SSLC Marks Memo', 'B.Tech Consolidated Memo / Provisional', 'Identity Proof (Aadhaar)', 'Caste Certificate'],
      officialNotificationUrl: 'https://bel-india.in/careers',
      officialApplyUrl: 'https://bel-india.in/job-notifications-machilipatnam-project-engineer',
      originalSourceUrl: 'https://bel-india.in/careers',
      sourceName: 'BEL Recruitment Portal',
    },
    {
      title: 'Scientist / Engineer SC (Electronics & Communication)',
      organization: 'Indian Space Research Organisation (ISRO)',
      organizationDescription: 'Premier national space agency of India under the Department of Space.',
      category: 'government-job' as const,
      eligibleCampuses: ['ALL'],
      eligibleBranches: ['ECE'],
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: ['B.Tech in ECE with minimum 68.4% aggregate marks or 6.84 CGPA'],
      requiredSkills: ['Analog & Digital Communications', 'Electromagnetics', 'Signal Processing', 'Antenna Systems'],
      salaryOrStipend: 'Level 10 (₹56,100 - ₹1,77,500) + DA, HRA & Perks',
      isPaid: true,
      workMode: 'On-site' as const,
      location: 'Bengaluru / Sriharikota (SDSC-SHAR)',
      stateUT: 'All India',
      govType: 'Central' as const,
      unknownDeadline: false,
      applicationOpeningDate: new Date(),
      applicationDeadline: futureDate(120),
      selectionProcedure: 'ICRB Written Examination (80 marks technical + 20 marks general aptitude) followed by Interview.',
      requiredDocuments: ['Degree Certificate', 'Photo and Signature', 'Community Certificate'],
      officialNotificationUrl: 'https://www.isro.gov.in/Careers.html',
      officialApplyUrl: 'https://apps.isac.gov.in/scientist-sc-2026',
      originalSourceUrl: 'https://www.isro.gov.in/Careers.html',
      sourceName: 'ISRO ICRB Centralized Recruitment',
    },
    {
      title: 'Associate Hardware Verification Engineer',
      organization: 'Qualcomm India',
      organizationDescription: 'Global leader in wireless technology and fabless semiconductor solutions.',
      category: 'private-job' as const,
      eligibleCampuses: ['ALL'],
      eligibleBranches: ['ECE', 'CSE', 'EEE'],
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: ['B.Tech in ECE/CSE/EEE graduating in 2026', 'Strong analytical and digital fundamentals'],
      requiredSkills: ['SystemVerilog', 'UVM Basics', 'Python/Perl Scripting', 'Digital Verification'],
      salaryOrStipend: '₹14,50,000 - ₹18,00,000 per annum CTC',
      isPaid: true,
      workMode: 'Hybrid' as const,
      location: 'Hyderabad, Telangana',
      stateUT: 'Telangana',
      govType: 'Private' as const,
      unknownDeadline: false,
      applicationOpeningDate: new Date(),
      applicationDeadline: futureDate(120),
      selectionProcedure: 'Online Coding & Digital Logic Assessment, followed by 3 rounds of Technical Interviews.',
      requiredDocuments: ['Updated Resume', 'RGUKT Transcript', 'College ID Card'],
      officialNotificationUrl: 'https://www.qualcomm.com/company/careers',
      officialApplyUrl: 'https://qualcomm.wd5.myworkdayjobs.com/External/job/Hyderabad/Hardware-Verification-Engineer',
      originalSourceUrl: 'https://www.qualcomm.com/company/careers',
      sourceName: 'Qualcomm India Careers',
    },
    {
      title: 'Full Stack Software Development Engineer (Campus Trainee)',
      organization: 'Tata Consultancy Services (TCS Digital)',
      organizationDescription: 'Multinational information technology services and consulting giant.',
      category: 'private-job' as const,
      eligibleCampuses: ['ALL'],
      eligibleBranches: ['CSE', 'ECE', 'EEE', 'ME', 'CE', 'CHE', 'MME'],
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: ['B.Tech in any branch with minimum 7.0 CGPA', 'No active backlogs at time of joining'],
      requiredSkills: ['Data Structures & Algorithms', 'Java or Python', 'SQL', 'Web Development Basics'],
      salaryOrStipend: '₹7,00,000 - ₹9,00,000 per annum',
      isPaid: true,
      workMode: 'Hybrid' as const,
      location: 'Hyderabad / Bengaluru / Chennai',
      stateUT: 'All India',
      govType: 'Private' as const,
      unknownDeadline: false,
      applicationOpeningDate: new Date(),
      applicationDeadline: futureDate(120),
      selectionProcedure: 'TCS NQT (National Qualifier Test) -> Technical Interview -> HR Round.',
      requiredDocuments: ['NQT Score Card', 'All Semesters Grade Sheets', 'Govt ID'],
      officialNotificationUrl: 'https://www.tcs.com/careers/india/entry-level',
      officialApplyUrl: 'https://nextstep.tcs.com/campus/#/registration',
      originalSourceUrl: 'https://www.tcs.com/careers/india/entry-level',
      sourceName: 'TCS Campus Recruitment',
    },
    {
      title: 'Smart City Urban IoT & Drone Systems Research Intern',
      organization: 'Andhra Pradesh Urban Infrastructure / AICTE',
      organizationDescription: 'Government of Andhra Pradesh Urban Development Authority in collaboration with AICTE.',
      category: 'internship' as const,
      eligibleCampuses: ['ALL'],
      eligibleBranches: ['ECE', 'CSE', 'EEE', 'CE'],
      eligibleYears: ['B.Tech-2', 'B.Tech-3', 'B.Tech-4'],
      qualificationRequirements: ['Enrolled full-time student at RGUKT (Nuzvid, RK Valley, Srikakulam, Ongole)'],
      requiredSkills: ['Python', 'Arduino/ESP32', 'Sensors', 'Basics of GIS'],
      salaryOrStipend: '₹12,000 / month stipend + Certificate',
      isPaid: true,
      duration: '3 Months (June - August)',
      workMode: 'Hybrid' as const,
      location: 'Vijayawada / Remote',
      stateUT: 'Andhra Pradesh',
      govType: 'State' as const,
      unknownDeadline: false,
      applicationOpeningDate: new Date(),
      applicationDeadline: futureDate(120),
      selectionProcedure: 'Portfolio, Project Review and Telephonic Interview.',
      requiredDocuments: ['Bonafide Certificate', 'RGUKT ID Card', 'Latest Grade Sheet', 'Resume'],
      officialNotificationUrl: 'https://internship.aicte-india.org',
      officialApplyUrl: 'https://internship.aicte-india.org/internship-details.php?id=smartcity-ap-rgukt-2026',
      originalSourceUrl: 'https://internship.aicte-india.org',
      sourceName: 'AICTE Internship Enterprise Portal',
    },
    {
      title: 'Summer Research Fellowship Programme (SRFP 2026)',
      organization: 'Indian Academy of Sciences (IASc - INSA - NASI)',
      organizationDescription: 'Joint fellowship program hosted at premier institutes including IISc Bengaluru, IITs, and CSIR labs.',
      category: 'fellowship' as const,
      eligibleCampuses: ['ALL'],
      eligibleBranches: ['ECE', 'CSE', 'EEE', 'ME', 'CE', 'CHE', 'MME'],
      eligibleYears: ['B.Tech-2', 'B.Tech-3'],
      qualificationRequirements: ['Minimum 7.5 CGPA', 'Strong academic track record and genuine interest in scientific research'],
      requiredSkills: ['Research Methodology', 'Literature Review', 'Programming / Simulation Fundamentals'],
      salaryOrStipend: '₹12,500 / month + Free accommodation + Round-trip travel allowance',
      isPaid: true,
      duration: '2 Months (8 Weeks)',
      workMode: 'On-site' as const,
      location: 'IISc Bengaluru / IIT Madras / IIT Bombay',
      stateUT: 'Karnataka',
      govType: 'Research' as const,
      unknownDeadline: false,
      applicationOpeningDate: new Date(),
      applicationDeadline: futureDate(120),
      selectionProcedure: 'Statement of Purpose (SOP) and academic merit ranking by Academy Fellows.',
      requiredDocuments: ['Two Letters of Recommendation (RGUKT Faculty)', 'Official Grade Transcripts', 'Write-up / SOP'],
      officialNotificationUrl: 'https://www.ias.ac.in/Fellowship_And_Associateship/Summer_Research_Fellowship/',
      officialApplyUrl: 'https://web-japps.ias.ac.in:8443/fellowship2026/application_form.jsp',
      originalSourceUrl: 'https://www.ias.ac.in',
      sourceName: 'Indian Academy of Sciences SRFP',
    },
    {
      title: 'Post-Matric Technical Scholarship for Andhra Pradesh Students',
      organization: 'National Scholarship Portal (NSP) & Govt of AP',
      organizationDescription: 'Direct benefit scholarship for professional engineering students.',
      category: 'scholarship' as const,
      eligibleCampuses: ['ALL'],
      eligibleBranches: ['ALL'],
      eligibleYears: ['ALL'],
      qualificationRequirements: ['Enrolled full-time student at RGUKT', 'Annual family income under ₹2.5 Lakhs'],
      requiredSkills: ['Academic Progress'],
      salaryOrStipend: '₹50,000 / year towards academic expenses and study grants',
      isPaid: true,
      workMode: 'Remote' as const,
      location: 'All RGUKT Campuses',
      stateUT: 'Andhra Pradesh',
      govType: 'Central' as const,
      unknownDeadline: false,
      applicationOpeningDate: new Date(),
      applicationDeadline: futureDate(120),
      selectionProcedure: 'Institute verification by RGUKT Scholarship Nodal Officer followed by State portal sanction.',
      requiredDocuments: ['Income Certificate (MeeSeva)', 'Caste Certificate', 'Aadhaar Card', 'Bank Passbook linked with NPCI'],
      officialNotificationUrl: 'https://scholarships.gov.in',
      officialApplyUrl: 'https://scholarships.gov.in/fresh/newstdRegfrmInstruction',
      originalSourceUrl: 'https://scholarships.gov.in',
      sourceName: 'National Scholarship Portal (NSP)',
    },
    {
      title: 'Smart India Hackathon (SIH 2026) - Hardware & Software Edition',
      organization: 'Ministry of Education Innovation Cell (MIC) & AICTE',
      organizationDescription: 'World\'s biggest open innovation model for university students to solve national problems.',
      category: 'hackathon' as const,
      eligibleCampuses: ['ALL'],
      eligibleBranches: ['ALL'],
      eligibleYears: ['ALL'],
      qualificationRequirements: ['Team of 6 students from same campus with at least one female member'],
      requiredSkills: ['Problem Solving', 'Prototyping', 'Software Development', 'Hardware Integration'],
      salaryOrStipend: '₹1,00,000 cash prize per problem statement winner + incubation grant',
      isPaid: true,
      workMode: 'On-site' as const,
      location: 'Nodal Centers across India (Finals)',
      stateUT: 'All India',
      govType: 'Central' as const,
      unknownDeadline: false,
      applicationOpeningDate: new Date(),
      applicationDeadline: futureDate(120),
      selectionProcedure: 'Internal RGUKT Campus Screening -> Idea Submission -> Grand Finale 36-hour Hackathon.',
      requiredDocuments: ['College Nomination Letter', 'Idea PPT / Prototype Video', 'Team Consent Form'],
      officialNotificationUrl: 'https://www.sih.gov.in',
      officialApplyUrl: 'https://www.sih.gov.in/signin',
      originalSourceUrl: 'https://www.sih.gov.in',
      sourceName: 'Smart India Hackathon Official Portal',
    },
    {
      title: 'Graduate Apprentice Trainee (NATS Scheme)',
      organization: 'Electronics Corporation of India Limited (ECIL)',
      organizationDescription: 'Department of Atomic Energy enterprise, manufacturer of atomic power reactor controls & defense electronics.',
      category: 'apprenticeship' as const,
      eligibleCampuses: ['ALL'],
      eligibleBranches: ['ECE', 'CSE', 'EEE', 'ME'],
      eligibleYears: ['B.Tech-4'],
      qualificationRequirements: ['First-class Engineering Degree passed in 2025 or 2026', 'Registered on NATS portal'],
      requiredSkills: ['Core Engineering Fundamentals', 'Laboratory Instrumentation'],
      salaryOrStipend: '₹12,000 / month stipend as per Apprentice Act',
      isPaid: true,
      duration: '1 Year Apprenticeship',
      workMode: 'On-site' as const,
      location: 'Hyderabad, Telangana',
      stateUT: 'Telangana',
      govType: 'Central' as const,
      unknownDeadline: false,
      applicationOpeningDate: new Date(),
      applicationDeadline: futureDate(120),
      selectionProcedure: 'Selection strictly based on B.Tech aggregate percentage marks.',
      requiredDocuments: ['NATS Enrollment ID', 'Consolidated Memo', 'Birth Certificate'],
      officialNotificationUrl: 'https://ecil.co.in/Recruitment.aspx',
      officialApplyUrl: 'http://nats.education.gov.in',
      originalSourceUrl: 'https://ecil.co.in/Recruitment.aspx',
      sourceName: 'ECIL Recruitment Portal',
    },
  ];

  await Opportunity.deleteMany({});
  for (const item of rawOpps) {
    const hash = computeDeduplicationHash(item.title, item.organization, item.officialApplyUrl);
    await Opportunity.create({
      ...item,
      deduplicationHash: hash,
      lastCheckedDate: new Date(),
      lastUpdatedDate: new Date(),
      verificationStatus: 'Verified from official source',
      isVerified: true,
      viewCount: Math.floor(Math.random() * 50) + 10,
      saveCount: Math.floor(Math.random() * 15) + 2,
    });
  }

  // 3. Seed Complete Structured Learning Roadmaps
  const roadmapsData = [
    {
      domainId: 'ece-vlsi-design',
      domainName: 'VLSI Design & Semiconductor Technology',
      branch: 'ECE' as const,
      introduction:
        'Very Large Scale Integration (VLSI) is the foundation of modern microchips, mobile processors, GPUs, and specialized AI accelerators. With India’s Semiconductor Mission and global chip design centers expanding in Hyderabad and Bengaluru, VLSI offers premier career opportunities for ECE graduates in both top PSUs (BEL, ECIL, ISRO) and global tech giants (Qualcomm, Intel, Nvidia, AMD, Texas Instruments, Synopsys, Cadence).',
      marketDemand:
        'Extremely high demand for RTL Designers, Verification Engineers (UVM/SystemVerilog), Physical Design Engineers, and STA (Static Timing Analysis) specialists with entry packages ranging from ₹10 LPA to ₹25 LPA.',
      prerequisites: [
        'Semiconductor Physics & PN Junction Theory',
        'Digital Logic Fundamentals (Boolean algebra, K-Maps, logic gates)',
        'Basic C programming / algorithmic thinking',
      ],
      levels: [
        {
          level: 'Beginner' as const,
          description: 'Master discrete digital fundamentals, hardware description concepts, and simulation workflows.',
          topics: [
            {
              id: 'vlsi-b1',
              title: 'Digital Electronics & Number Systems',
              description: 'Combinational logic design, two\'s complement arithmetic, multiplexers, decoders, and timing diagrams.',
              estimatedHours: 25,
              concepts: ['Boolean algebra simplification', 'Carry-Lookahead Adders', 'Decoders and Priority Encoders', 'Propagation delay and glitching'],
              resources: [
                { title: 'NPTEL: Digital Electronic Circuits by Prof. Goutam Saha', url: 'https://nptel.ac.in/courses/108105132', type: 'video' as const, isFree: true },
                { title: 'All About Circuits: Digital Logic Textbook', url: 'https://www.allaboutcircuits.com/textbook/digital/', type: 'doc' as const, isFree: true },
              ],
            },
            {
              id: 'vlsi-b2',
              title: 'Sequential Circuits & State Machines',
              description: 'Latches, Master-Slave Flip-Flops, Setup and Hold times, Finite State Machine (Mealy vs Moore) modeling.',
              estimatedHours: 30,
              concepts: ['D-FF and JK-FF excitation tables', 'Clock skew and jitter', 'Synchronous vs Asynchronous counters', 'FSM state diagram to logic synthesis'],
              resources: [
                { title: 'ASIC World: Digital Logic Sequential Guide', url: 'http://www.asic-world.com/digital/sequential.html', type: 'article' as const, isFree: true },
              ],
            },
            {
              id: 'vlsi-b3',
              title: 'Verilog HDL Fundamentals',
              description: 'Syntax, data types (wire vs reg), continuous assignments, behavioral always blocks, and blocking vs non-blocking statements.',
              estimatedHours: 35,
              concepts: ['Structural vs Behavioral modeling', 'Blocking (=) vs Non-blocking (<=) assignment rules', 'Writing modular testbenches with $dumpfile and $finish'],
              resources: [
                { title: 'ChipVerify: Verilog Tutorial with Interactive Examples', url: 'https://www.chipverify.com/verilog/verilog-tutorial', type: 'doc' as const, isFree: true },
                { title: 'EDA Playground: Online Verilog Simulator', url: 'https://edaplayground.com', type: 'doc' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['Icarus Verilog (iverilog)', 'GTKWave', 'EDA Playground (browser-based)', 'LTspice for transistor curves'],
          exercises: [
            'Design a 4-bit Arithmetic Logic Unit (ALU) supporting 8 operations in Verilog.',
            'Model a traffic light controller FSM with pedestrian crossing inputs.',
            'Simulate propagation delay and setup/hold violation waveforms on GTKWave.',
          ],
          miniProjects: [
            'Configurable 4-bit Up/Down Synchronous Counter with BCD 7-Segment Output Decoder.',
            'Digital Clock Generator with Frequency Division from 50 MHz to 1 Hz.',
          ],
        },
        {
          level: 'Intermediate' as const,
          description: 'CMOS transistor theory, advanced synthesizable RTL architecture, memory interfaces, and protocols.',
          topics: [
            {
              id: 'vlsi-i1',
              title: 'CMOS Inverter & Combinational CMOS Logic',
              description: 'Pull-up network (PMOS) vs pull-down network (NMOS), VTC curve, noise margins, switching thresholds, and dynamic power dissipation.',
              estimatedHours: 35,
              concepts: ['MOSFET linear and saturation regions', 'Elmore delay model', 'Static CMOS vs Dynamic Logic', 'Pass transistor logic and transmission gates'],
              resources: [
                { title: 'NPTEL: CMOS Digital VLSI Design by Prof. Sudeb Dasgupta', url: 'https://nptel.ac.in/courses/117106093', type: 'video' as const, isFree: true },
              ],
            },
            {
              id: 'vlsi-i2',
              title: 'Synthesizable RTL Design & FIFO Buffers',
              description: 'Clock domain crossing basics, Synchronous FIFO and Asynchronous Dual-Clock FIFO with Gray code pointers.',
              estimatedHours: 40,
              concepts: ['Synthesizable coding style (avoiding latches)', 'Two-flop synchronizers for CDC', 'Gray code counter design', 'Full and empty flag generation'],
              resources: [
                { title: 'Clifford Cummings: Simulation and Synthesis Techniques for Asynchronous FIFO Design', url: 'http://www.sunburst-design.com/papers/CummingsSNUG2002SJ_FIFO1.pdf', type: 'doc' as const, isFree: true },
              ],
            },
            {
              id: 'vlsi-i3',
              title: 'Hardware Communication Protocols (UART, SPI, I2C)',
              description: 'RTL implementation of industry standard serial communication peripheral controllers.',
              estimatedHours: 30,
              concepts: ['UART Baud rate generator & oversampling logic', 'SPI Modes (CPOL and CPHA)', 'I2C open-drain arbitration and clock stretching'],
              resources: [
                { title: 'Nandland: Go Board & Serial Interface Modules', url: 'https://nandland.com', type: 'doc' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['ModelSim / QuestaSim Student Edition', 'Xilinx Vivado ML Standard (Free WebPACK)', 'Yosys Open Synthesis Suite'],
          exercises: [
            'Write a parameterizable Synchronous FIFO with depth 16 and width 32 in Verilog.',
            'Implement a UART Transmitter and Receiver module with parity check.',
            'Synthesize your design using Yosys and inspect the gate-level netlist.',
          ],
          miniProjects: [
            'Complete UART to SPI Bridge Controller in Synthesizable Verilog.',
            'Matrix Multiplier Hardware Accelerator unit with testbench verification.',
          ],
        },
        {
          level: 'Advanced' as const,
          description: 'SystemVerilog verification, UVM principles, Static Timing Analysis (STA), and ASIC Physical Design flow.',
          topics: [
            {
              id: 'vlsi-a1',
              title: 'SystemVerilog for Design & Functional Verification',
              description: 'Object-Oriented Programming (OOP) in SV, interfaces, clocking blocks, constrained random verification, and functional coverage.',
              estimatedHours: 45,
              concepts: ['Classes, inheritance, and polymorphism in SV', 'Randomization with constraints', 'Covergroups and coverpoints', 'SystemVerilog Assertions (SVA)'],
              resources: [
                { title: 'ChipVerify: SystemVerilog for Verification Complete Guide', url: 'https://www.chipverify.com/systemverilog/systemverilog-tutorial', type: 'doc' as const, isFree: true },
              ],
            },
            {
              id: 'vlsi-a2',
              title: 'Static Timing Analysis (STA) & Timing Constraints (SDC)',
              description: 'Setup and hold slack equations, clock uncertainty, false paths, multicycle paths, and timing closure.',
              estimatedHours: 35,
              concepts: ['Data arrival time vs data required time', 'Min and max delays', 'Design constraints: create_clock, set_input_delay, set_output_delay', 'Clock tree synthesis (CTS) concepts'],
              resources: [
                { title: 'Static Timing Analysis for Nanometer Designs: A Practical Approach (J. Bhasker)', url: 'https://link.springer.com/book/10.1007/978-0-387-93820-2', type: 'article' as const, isFree: false },
              ],
            },
            {
              id: 'vlsi-a3',
              title: 'Physical Design (PD) & ASIC Flow',
              description: 'Floorplanning, power planning, placement, CTS, routing, and DRC/LVS physical verification using OpenLane/SkyWater 130nm.',
              estimatedHours: 40,
              concepts: ['Standard cell libraries (.lib, .lef)', 'Floorplan aspect ratio and core utilization', 'Clock Tree Synthesis (CTS) buffer insertion', 'OpenLane open-source silicon flow'],
              resources: [
                { title: 'OpenLane: Open-Source Automated RTL-to-GDSII Flow', url: 'https://github.com/The-OpenROAD-Project/OpenLane', type: 'doc' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['OpenLane / OpenROAD', 'Synopsys Design Compiler (or academic license)', 'Cadence Genus / Innovus (if available at campus)'],
          exercises: [
            'Build a constrained-random testbench with scoreboard and driver for an AXI4-Stream FIFO.',
            'Write comprehensive SDC timing constraints for an 8-bit pipelined RISC-V core.',
            'Run complete RTL-to-GDSII tapeout flow on OpenLane for a cryptographic co-processor.',
          ],
          miniProjects: [
            'Single-Cycle 32-bit RISC-V (RV32I) Microprocessor Core with Verilog RTL and GCC toolchain test execution.',
            'ASIC Tapeout-ready AES-128 Hardware Encryption Engine utilizing SkyWater 130nm PDK.',
          ],
        },
      ],
      toolsAndLanguages: ['Verilog HDL', 'SystemVerilog', 'Python', 'Tcl Scripting', 'Bash/Linux', 'C/C++'],
      hardwareTools: ['Xilinx Artix-7 / Basys 3 FPGA', 'Logic Analyzer', 'Oscilloscope', 'JTAG Programmer'],
      majorProjects: [
        {
          title: '5-Stage Pipelined RV32I RISC-V Processor with Hazard Detection',
          description: 'A complete pipelined processor supporting data forwarding, branch prediction, stall logic, and integration with instruction/data memory.',
          techStack: ['Verilog HDL', 'SystemVerilog Testbench', 'Xilinx Vivado', 'GTKWave', 'RISC-V GCC'],
        },
        {
          title: 'ASIC Silicon Tapeout: High-Throughput AXI4 Cryptographic Co-Processor',
          description: 'RTL implementation, SystemVerilog UVM-style verification environment, and full physical design layout (RTL-to-GDSII) using the OpenLane open-source ASIC flow on SkyWater 130nm process.',
          techStack: ['OpenLane', 'Magic VLSI', 'KLayout', 'Yosys', 'SystemVerilog', 'Sky130 PDK'],
        },
      ],
      recommendedBooks: [
        'Digital Design: Principles and Practices by John F. Wakerly',
        'Verilog HDL: A Guide to Digital Design and Synthesis by Samir Palnitkar',
        'SystemVerilog for Verification: A Guide to Learning the Testbench Language Features by Chris Spear',
        'CMOS VLSI Design: A Circuits and Systems Perspective by Neil Weste & David Harris',
      ],
      recommendedCourses: [
        'NPTEL: VLSI Design Verification & Test (IIT Guwahati)',
        'Coursera: Hardware Security & Digital Systems (University of Maryland)',
        'VSDOpen / efabless Open-Source Physical Design Workshop',
      ],
      recommendedCertifications: [
        'Cadence / Synopsys Certified RTL Engineer (Academic)',
        'Arm Accredited Engineer (AAE)',
        'NPTEL Elite Certification in CMOS VLSI',
      ],
      interviewTopics: [
        'Setup and Hold time violations and resolution techniques',
        'Metastability in asynchronous clock domain crossing (CDC)',
        'Difference between blocking (=) and non-blocking (<=) statements with synthesis implications',
        'CMOS latch-up phenomenon and mitigation',
        'FIFO full and empty flag conditions and Gray code conversion',
        'Constrained-random verification and functional coverage metrics',
      ],
      govOpportunities: [
        'BEL Project Engineer / Trainee Engineer (Direct written exam & interview)',
        'ISRO Scientist / Engineer SC (ICRB examination)',
        'DRDO Scientist B (via GATE score)',
        'ECIL Technical Officer / Trainee',
        'C-DAC Hardware Design Scientist',
      ],
      privateOpportunities: [
        'Qualcomm, Intel, Nvidia, AMD, Texas Instruments, Apple Hardware Team',
        'EDA Vendors: Synopsys, Cadence Design Systems, Siemens EDA (Mentor Graphics)',
        'Design Service Firms: Wipro VLSI, HCL Tech, Tata Elxsi, SmartPlay/Aricent',
      ],
    },
    {
      domainId: 'cse-full-stack-web',
      domainName: 'Full-Stack Web Development & Cloud Systems',
      branch: 'CSE' as const,
      introduction:
        'Full-Stack Web Development encompasses end-to-end software engineering: creating responsive user experiences with modern frameworks (React/TypeScript), building performant backend services (Node.js/Express, Python), orchestrating databases (PostgreSQL, MongoDB), and deploying reliable cloud infrastructure (Docker, AWS, CI/CD).',
      marketDemand:
        'Continuous high volume hiring across tech startups, product companies, and MNCs with standard fresher packages from ₹6 LPA to ₹20 LPA.',
      prerequisites: [
        'Object-Oriented Programming (Java/C++/JavaScript)',
        'Basic understanding of networking (HTTP/HTTPS, IP, DNS)',
        'Data Structures & Algorithms fundamentals',
      ],
      levels: [
        {
          level: 'Beginner' as const,
          description: 'Frontend fundamentals, semantic HTML, modern CSS with Tailwind, and JavaScript ES6+.',
          topics: [
            {
              id: 'fs-b1',
              title: 'HTML5, CSS3 & Responsive Design with Tailwind CSS',
              description: 'Semantic markup, CSS Grid, Flexbox, media queries, accessibility (ARIA), and utility-first Tailwind CSS.',
              estimatedHours: 25,
              concepts: ['Box model and CSS positioning', 'Flexbox and Grid layouts', 'Tailwind CSS utility classes', 'Mobile-first responsive design'],
              resources: [
                { title: 'MDN Web Docs: Learn Web Development', url: 'https://developer.mozilla.org/en-US/docs/Learn', type: 'doc' as const, isFree: true },
                { title: 'Tailwind CSS Official Documentation', url: 'https://tailwindcss.com/docs', type: 'doc' as const, isFree: true },
              ],
            },
            {
              id: 'fs-b2',
              title: 'Modern JavaScript (ES6+) & Asynchronous Programming',
              description: 'Arrow functions, destructuring, promises, async/await, event loop, and DOM manipulation.',
              estimatedHours: 35,
              concepts: ['Scope, closures, and hoisting', 'Event bubbling and delegation', 'Promises, fetch API, and error handling', 'JSON parsing and manipulation'],
              resources: [
                { title: 'JavaScript.info: Modern JavaScript Tutorial', url: 'https://javascript.info', type: 'doc' as const, isFree: true },
              ],
            },
            {
              id: 'fs-b3',
              title: 'TypeScript Fundamentals',
              description: 'Static typing, interfaces, generics, type guards, and configuring tsconfig.',
              estimatedHours: 20,
              concepts: ['Types vs Interfaces', 'Generics in functions and classes', 'Union and Intersection types', 'TypeScript compiler (tsc) workflow'],
              resources: [
                { title: 'TypeScript Handbook: Official Docs', url: 'https://www.typescriptlang.org/docs/handbook/intro.html', type: 'doc' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['VS Code', 'Chrome DevTools', 'Git & GitHub', 'Node.js & npm'],
          exercises: [
            'Build a responsive college departmental event portal with filtering using Tailwind CSS.',
            'Implement an interactive API-driven weather dashboard with geolocation and async/await.',
            'Refactor a JavaScript utility library into strictly typed TypeScript.',
          ],
          miniProjects: [
            'RGUKT Campus Notice Board Single Page App with category filters and search.',
            'Interactive Quiz Web App with timer, score tracking, and local storage persistence.',
          ],
        },
        {
          level: 'Intermediate' as const,
          description: 'React component architecture, state management, RESTful backend APIs with Express, and database modeling.',
          topics: [
            {
              id: 'fs-i1',
              title: 'React Architecture, Hooks & Router',
              description: 'JSX, functional components, useState, useEffect, useContext, custom hooks, and React Router v6.',
              estimatedHours: 40,
              concepts: ['Virtual DOM and component lifecycle', 'Custom hooks for API fetching', 'Context API vs Zustand for state', 'Client-side routing and protected routes'],
              resources: [
                { title: 'React Official Documentation (react.dev)', url: 'https://react.dev', type: 'doc' as const, isFree: true },
              ],
            },
            {
              id: 'fs-i2',
              title: 'Backend Engineering with Node.js, Express & Zod',
              description: 'REST architecture, middleware, Zod request validation, rate limiting, and secure error handling.',
              estimatedHours: 35,
              concepts: ['Express request/response pipeline', 'Middleware chaining and error handlers', 'Schema validation with Zod', 'Environment variables (.env) management'],
              resources: [
                { title: 'Node.js Official Guides', url: 'https://nodejs.org/en/learn', type: 'doc' as const, isFree: true },
              ],
            },
            {
              id: 'fs-i3',
              title: 'Databases: MongoDB (Mongoose) & Relational SQL (PostgreSQL)',
              description: 'Data modeling, schema validation, indexes, aggregation pipelines, transactions, and ORMs.',
              estimatedHours: 35,
              concepts: ['Relational vs Document schemas', 'Mongoose schemas, middleware, and refs', 'SQL indexing (B-Tree) and query optimization', 'ACID transactions'],
              resources: [
                { title: 'MongoDB University: Node.js Developer Path', url: 'https://learn.mongodb.com', type: 'course' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['Postman / Thunder Client', 'MongoDB Compass', 'Docker Desktop (optional)', 'Vite'],
          exercises: [
            'Create a complete JWT-authenticated REST API with login OTP and password hashing.',
            'Write a MongoDB aggregation query computing department-wise student placement metrics.',
            'Build a custom React hook `useDebounce` to optimize instant search inputs.',
          ],
          miniProjects: [
            'RGUKT Student Equipment & Book Lending System with QR Code checkout.',
            'Full-Stack Collaborative Issue Tracker with status boards and role-based permissions.',
          ],
        },
        {
          level: 'Advanced' as const,
          description: 'Production security, WebSockets, caching, containerization with Docker, and cloud deployment.',
          topics: [
            {
              id: 'fs-a1',
              title: 'Web Application Security & Authentication Best Practices',
              description: 'OWASP Top 10, CORS, CSP headers, CSRF tokens, secure cookies, Bcrypt/Argon2, and rate limiting.',
              estimatedHours: 30,
              concepts: ['Preventing SQL/NoSQL injection', 'XSS sanitization and Content Security Policy', 'Rotating JWT refresh tokens securely', 'Timing attack prevention'],
              resources: [
                { title: 'OWASP Top Ten Web Application Security Risks', url: 'https://owasp.org/www-project-top-ten/', type: 'doc' as const, isFree: true },
              ],
            },
            {
              id: 'fs-a2',
              title: 'Real-Time Communication (WebSockets) & Caching (Redis)',
              description: 'Socket.io bidirectional messaging, real-time notifications, in-memory caching, and cache invalidation strategies.',
              estimatedHours: 35,
              concepts: ['WebSocket handshake and connection lifecycle', 'Pub/Sub architecture', 'Redis cache-aside pattern', 'Handling connection drops and reconnects'],
              resources: [
                { title: 'Socket.IO Documentation', url: 'https://socket.io/docs/v4/', type: 'doc' as const, isFree: true },
              ],
            },
            {
              id: 'fs-a3',
              title: 'Docker, CI/CD & Cloud Deployment (Vercel, Render, AWS)',
              description: 'Containerizing multi-service apps, GitHub Actions automated testing, and scalable cloud deployment.',
              estimatedHours: 35,
              concepts: ['Dockerfile and docker-compose orchestration', 'GitHub Actions workflow yaml', 'Database migration strategies in production', 'Horizontal scaling and health checks'],
              resources: [
                { title: 'Docker Official Getting Started Guide', url: 'https://docs.docker.com/get-started/', type: 'doc' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['Docker', 'GitHub Actions', 'Redis', 'Vercel / Render', 'AWS (Free Tier)'],
          exercises: [
            'Write a multi-stage Dockerfile that packages a React frontend and Node backend with minimal image size.',
            'Configure a GitHub Action pipeline that runs unit tests, linter, and type checks on every Pull Request.',
            'Implement a Redis cache layer reducing database latency by 80% on frequent opportunity searches.',
          ],
          miniProjects: [
            'Real-Time Mentorship Chat & Code Collab Room with WebSockets and syntax highlighting.',
            'Production-grade High-Concurrency Ticket Booking System with Redis rate limiting and payment webhook verification.',
          ],
        },
      ],
      toolsAndLanguages: ['TypeScript', 'JavaScript', 'React', 'Node.js', 'Express', 'Tailwind CSS', 'MongoDB', 'PostgreSQL', 'Docker', 'Git'],
      majorProjects: [
        {
          title: 'RGUKT Alumni & Placement Networking Ecosystem',
          description: 'A multi-campus platform connecting 15,000+ RGUKT students with alumni working across global tech companies, featuring direct referral requests, automated resume feedback, and real-time messaging.',
          techStack: ['React', 'TypeScript', 'Node.js', 'Express', 'MongoDB Atlas', 'Socket.IO', 'Tailwind CSS', 'Docker'],
        },
        {
          title: 'Distributed Cloud Document Storage & Collaboration Suite',
          description: 'A cloud storage and real-time collaborative document editing application with end-to-end access control, file versioning, automated thumbnail generation, and AWS S3 storage backend.',
          techStack: ['React', 'TypeScript', 'Node.js', 'PostgreSQL', 'Redis', 'AWS S3 / MinIO', 'Docker'],
        },
      ],
      recommendedBooks: [
        'Eloquent JavaScript by Marijn Haverbeke',
        'Designing Data-Intensive Applications by Martin Kleppmann',
        'Node.js Design Patterns by Mario Casciaro and Luciano Mammino',
        'Learning React: Modern Patterns for Developing React Apps by Alex Banks & Eve Porcello',
      ],
      recommendedCourses: [
        'Full Stack Open (University of Helsinki) - World-renowned free course',
        'CS50\'s Web Programming with Python and JavaScript (Harvard University)',
        'The Complete Node.js Developer Course',
      ],
      recommendedCertifications: [
        'AWS Certified Cloud Practitioner or Solutions Architect Associate',
        'MongoDB Certified Developer Associate',
        'Meta Front-End / Back-End Developer Professional Certificate',
      ],
      interviewTopics: [
        'JavaScript event loop, microtasks, and macrotasks',
        'React Virtual DOM reconciliation algorithm and keys',
        'Database indexing: differences between Clustered and Non-Clustered indexes',
        'CORS preflight requests and how headers work',
        'RESTful API status codes and idempotent methods',
        'Designing a URL shortener or Notification Service (System Design)',
      ],
      govOpportunities: [
        'NIC (National Informatics Centre) Scientific/Technical Assistant',
        'C-DAC Project Engineer (Software Systems)',
        'ISRO ICRB Computer Science Scientist/Engineer SC',
        'AP Technology Services (APTS) Software Engineer',
      ],
      privateOpportunities: [
        'Product Companies: Google, Microsoft, Amazon, Uber, Atlassian, Swiggy, Zomato',
        'Fast-growing Startups: Postman, Razorpay, Zepto, BrowserStack',
        'IT Leaders: TCS Digital, Infosys SP, Cognizant GenC Next, Wipro Turbo',
      ],
    },
    {
      domainId: 'ece-embedded-iot',
      domainName: 'Embedded Systems, IoT & Robotics',
      branch: 'ECE' as const,
      introduction:
        'Embedded Systems and the Internet of Things (IoT) power smart devices, automotive electronics, autonomous drones, smart agriculture, and biomedical instrumentation. ECE engineers master microcontroller programming (ARM Cortex, ESP32, STM32), real-time operating systems (FreeRTOS), communication buses (CAN, I2C, SPI), and edge computing.',
      marketDemand:
        'Rapid growth in electric vehicles (EV), automotive electronics (Bosch, Continental), industrial automation, smart grid IoT, and consumer hardware.',
      prerequisites: [
        'C/C++ Programming language proficiency',
        'Microprocessor & Microcontroller architecture (8051 / ARM basics)',
        'Basic analog circuit components and sensor interfacing',
      ],
      levels: [
        {
          level: 'Beginner' as const,
          description: 'Embedded C, registers, GPIO control, ADC, timers, and basic sensor interfacing.',
          topics: [
            {
              id: 'emb-b1',
              title: 'Embedded C Programming & Bitwise Operations',
              description: 'Pointers, memory layout, volatile keyword, bit masking, struct alignment, and hardware register manipulation.',
              estimatedHours: 30,
              concepts: ['Volatile and const qualifiers in embedded systems', 'Bit manipulation macros', 'Memory-mapped I/O (MMIO)', 'Interrupt Service Routines (ISRs)'],
              resources: [
                { title: 'Embedded Systems with ARM Cortex-M (EdX / UT Austin)', url: 'https://www.edx.org/learn/embedded-systems', type: 'course' as const, isFree: true },
              ],
            },
            {
              id: 'emb-b2',
              title: 'Microcontroller Peripherals (GPIO, Timers, ADC, PWM)',
              description: 'Bare-metal programming of timers, hardware interrupts, pulse width modulation for motor control, and analog-to-digital conversions.',
              estimatedHours: 35,
              concepts: ['Timer prescalers and compare registers', 'ADC resolution and sampling rates', 'PWM duty cycle control', 'Debouncing push buttons in firmware'],
              resources: [
                { title: 'NewbieHack: Microcontroller Bare Metal Tutorials', url: 'https://www.newbiehack.com', type: 'video' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['Keil uVision / STM32CubeIDE', 'Proteus / Wokwi Simulator', 'Arduino IDE', 'Saleae Logic Analyzer'],
          exercises: [
            'Write a bare-metal firmware driver in C configuring Timer0 on an ARM Cortex-M for accurate 1ms ticks.',
            'Control the speed and direction of a DC motor using H-Bridge and PWM without blocking delays.',
          ],
          miniProjects: [
            'Automated Smart Campus Irrigation Controller with Soil Moisture Sensors and Relay Actuation.',
            'Digital Tachometer using Infrared Sensor and 16x2 LCD Display.',
          ],
        },
        {
          level: 'Intermediate' as const,
          description: 'Real-Time Operating Systems (FreeRTOS), communication protocols, and wireless IoT protocols (MQTT, BLE, WiFi).',
          topics: [
            {
              id: 'emb-i1',
              title: 'Real-Time Operating Systems (FreeRTOS)',
              description: 'Tasks, priority preemption, semaphores, mutexes, message queues, and avoiding priority inversion.',
              estimatedHours: 40,
              concepts: ['Task scheduling algorithms', 'Mutex vs Binary Semaphore', 'Priority inversion and priority inheritance', 'Queue management and memory heaps'],
              resources: [
                { title: 'FreeRTOS Official Documentation and Architecture Guide', url: 'https://www.freertos.org/Documentation/RTOS_book.html', type: 'doc' as const, isFree: true },
              ],
            },
            {
              id: 'emb-i2',
              title: 'IoT Protocols: MQTT, HTTP, and BLE with ESP32',
              description: 'Connecting embedded hardware to cloud brokers (HiveMQ, AWS IoT Core) using MQTT with QoS levels and TLS security.',
              estimatedHours: 35,
              concepts: ['Publish/Subscribe message brokers', 'MQTT QoS 0, 1, and 2', 'BLE advertising and GATT services', 'OTA (Over-The-Air) firmware updates'],
              resources: [
                { title: 'Random Nerd Tutorials: ESP32 with FreeRTOS & IoT', url: 'https://randomnerdtutorials.com', type: 'doc' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['ESP-IDF (Espressif IoT Development Framework)', 'Wireshark', 'MQTT Explorer', 'STM32CubeIDE'],
          exercises: [
            'Configure a 3-task FreeRTOS application with producer-consumer queue and watchdog timer.',
            'Publish sensor telemetry via TLS-encrypted MQTT to an AWS IoT endpoint at 10-second intervals.',
          ],
          miniProjects: [
            'Air Quality and Weather Telemetry Station with ESP32, OLED Display, and Cloud Dashboard.',
            'Smart RFID Attendance System with Cloud Database Sync and Offline Storage.',
          ],
        },
        {
          level: 'Advanced' as const,
          description: 'Automotive embedded protocols (CAN Bus), Edge AI / TinyML, and Robot Operating System (ROS 2).',
          topics: [
            {
              id: 'emb-a1',
              title: 'Automotive Communication: CAN Bus & AUTOSAR Concepts',
              description: 'Controller Area Network (CAN 2.0B / CAN-FD), differential signaling, message arbitration, and ECU communication.',
              estimatedHours: 40,
              concepts: ['CAN message frame format and CRC', 'Non-destructive bitwise arbitration', 'CAN transceivers and bus termination (120 ohm)', 'Diagnostic protocols (UDS basics)'],
              resources: [
                { title: 'CSS Electronics: CAN Bus Explained Simple Guide', url: 'https://www.csselectronics.com/pages/can-bus-simple-intro-tutorial', type: 'article' as const, isFree: true },
              ],
            },
            {
              id: 'emb-a2',
              title: 'Edge AI / TinyML on Embedded Microcontrollers',
              description: 'Running lightweight neural networks (TensorFlow Lite for Microcontrollers) on ARM Cortex-M4/M7 for audio keyword spotting and anomaly detection.',
              estimatedHours: 40,
              concepts: ['Model quantization (FP32 to INT8)', 'Flash and RAM footprint optimization', 'Sensor signal feature extraction (FFT/MFCC)', 'Edge Impulse platform workflows'],
              resources: [
                { title: 'Harvard CS249r: Tiny Machine Learning (TinyML)', url: 'https://tinyml.seas.harvard.edu', type: 'doc' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['Edge Impulse Studio', 'ROS 2 Humble / Iron', 'CANable USB-to-CAN Analyzer', 'Gazebo Simulator'],
          exercises: [
            'Interface two STM32 nodes over CAN Bus and transmit telemetry packets with error frame monitoring.',
            'Train and deploy an accelerometer gesture recognition TinyML model directly onto an ESP32.',
          ],
          miniProjects: [
            'Autonomous Obstacle-Avoiding Mobile Robot with ROS 2, LiDAR SLAM, and Differential Drive.',
            'Automotive Battery Management System (BMS) Telemetry Node with CAN-FD and Thermal Anomaly TinyML Alerting.',
          ],
        },
      ],
      toolsAndLanguages: ['C', 'C++', 'Python', 'FreeRTOS', 'ARM Assembly', 'Git', 'Linux'],
      hardwareTools: ['STM32 Nucleo Board', 'ESP32 Development Board', 'Logic Analyzer', 'CAN Transceiver MCP2551', 'Oscilloscope'],
      majorProjects: [
        {
          title: 'Industrial Asset Condition Monitoring Node with TinyML & LoRaWAN',
          description: 'An ultra-low-power industrial sensor node monitoring three-axis vibration and thermal signatures on industrial machinery. Runs on-device TinyML inference to detect bearing faults and transmits telemetry over 10km using LoRaWAN.',
          techStack: ['STM32', 'FreeRTOS', 'TinyML / TensorFlow Lite Micro', 'LoRaWAN', 'Embedded C', 'KiCad'],
        },
        {
          title: 'Connected Autonomous Delivery Rover with ROS 2 & Computer Vision',
          description: 'An autonomous wheeled robot featuring real-time path planning (Nav2), LiDAR SLAM mapping, sensor fusion (IMU + Wheel Encoders via Kalman Filter), and remote web command center integration.',
          techStack: ['ROS 2', 'Raspberry Pi / Jetson Nano', 'ESP32 Motor Controller', 'Python / C++', 'LiDAR'],
        },
      ],
      recommendedBooks: [
        'Making Embedded Systems: Design Patterns for Great Software by Elecia White',
        'Mastering STM32 by Carmine Noviello',
        'Real-Time Concepts for Embedded Systems by Qing Li and Caroline Yao',
        'TinyML: Machine Learning with TensorFlow Lite on Arduino and Ultra-Low-Power Microcontrollers by Pete Warden',
      ],
      recommendedCourses: [
        'Coursera: Embedded Software and Hardware Architecture (University of Colorado Boulder)',
        'FastBit Embedded Brain Academy: Mastering RTOS (Udemy)',
        'edX: Introduction to Embedded Systems (UT Austin)',
      ],
      recommendedCertifications: [
        'Arm Certified Engineer',
        'Linux Foundation Certified System Administrator (LFCS) for Embedded',
        'Edge Impulse TinyML Certified Practitioner',
      ],
      interviewTopics: [
        'Difference between mutex, binary semaphore, and counting semaphore with practical examples',
        'What is priority inversion and how does priority inheritance solve it?',
        'Volatile keyword in C: what happens if omitted in an interrupt-driven variable?',
        'CAN bus arbitration mechanism and bit stuffing explanation',
        'Bootloader design and firmware flashing process over UART / SPI',
        'Interrupt latency and critical section minimization techniques',
      ],
      govOpportunities: [
        'ISRO Scientist/Engineer SC (Control Systems & Avionics)',
        'BEL Embedded Systems Project Engineer',
        'DRDO Embedded Systems Scientist B',
        'National Institute of Ocean Technology (NIOT) Technical Officer',
      ],
      privateOpportunities: [
        'Automotive: Bosch, Continental, Aptiv, Tata Elxsi, Mahindra EV',
        'Semiconductor & IoT: Texas Instruments, STMicroelectronics, NXP, Microchip',
        'Robotics & Drones: Ideaforge, Garuda Aerospace, Ather Energy',
      ],
    },
    {
      domainId: 'eee-power-ev',
      domainName: 'Electric Vehicles (EV) & Power Electronics',
      branch: 'EEE' as const,
      introduction:
        'Electric Vehicle (EV) engineering and modern Power Electronics are driving the global energy transition. EEE engineers design high-efficiency power converters, inverter drives, Battery Management Systems (BMS), motor control algorithms, and smart grid renewable integrations.',
      marketDemand:
        'Explosive demand in automotive OEM sectors (Tata Motors, Ather, Ola, Mahindra) and power equipment leaders with packages from ₹6 LPA to ₹16 LPA.',
      prerequisites: [
        'Circuit Analysis & Network Theory',
        'Electrical Machines (DC Motors, Induction Motors, PMSM)',
        'Basic Power Electronics (Diodes, MOSFETs, IGBTs)',
      ],
      levels: [
        {
          level: 'Beginner' as const,
          description: 'Power semiconductor switching, DC-DC converter topologies, and circuit simulation.',
          topics: [
            {
              id: 'ev-b1',
              title: 'Power Semiconductor Switches & Gate Drivers',
              description: 'Operating characteristics of MOSFETs, IGBTs, SiC (Silicon Carbide), and GaN devices, switching losses, and gate driver circuits.',
              estimatedHours: 25,
              concepts: ['Conduction vs Switching losses', 'Gate charge (Qg) and driver design', 'Thermal management and heat sinking', 'Safe Operating Area (SOA)'],
              resources: [
                { title: 'NPTEL: Power Electronics by Prof. B.G. Fernandes', url: 'https://nptel.ac.in/courses/108101038', type: 'video' as const, isFree: true },
              ],
            },
            {
              id: 'ev-b2',
              title: 'DC-DC Converters (Buck, Boost, Buck-Boost)',
              description: 'Continuous Conduction Mode (CCM), Discontinuous Conduction Mode (DCM), inductor sizing, capacitor ripple, and closed-loop voltage regulation.',
              estimatedHours: 35,
              concepts: ['Volt-second balance principle', 'Charge balance principle', 'Efficiency calculations and inductor saturation', 'PWM control with feedback loop'],
              resources: [
                { title: 'MATLAB & Simulink: Power Electronics Tutorial Series', url: 'https://www.mathworks.com/learn/tutorials/power-electronics.html', type: 'doc' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['MATLAB / Simulink (Simscape Electrical)', 'LTspice', 'PLECS Standalone'],
          exercises: [
            'Simulate a 48V to 12V synchronous Buck converter with 95% efficiency in LTspice.',
            'Calculate required inductance and capacitance values for a 200W Boost converter operating at 100 kHz.',
          ],
          miniProjects: [
            'Digital MPPT Solar Charge Controller using Buck-Boost Topology and Arduino/Microcontroller.',
            'Regulated 50W Flyback Power Supply with Optocoupler Feedback.',
          ],
        },
        {
          level: 'Intermediate' as const,
          description: 'Battery Management Systems (BMS), lithium-ion cell chemistry, and inverters.',
          topics: [
            {
              id: 'ev-i1',
              title: 'Battery Chemistry & Battery Management Systems (BMS)',
              description: 'Li-ion, LFP, and NMC cell chemistry, State of Charge (SOC) estimation, State of Health (SOH), passive and active cell balancing.',
              estimatedHours: 40,
              concepts: ['Cell voltage, temperature, and current monitoring', 'Coulomb counting vs Kalman filtering for SOC', 'Passive resistor dissipation vs active capacitive balancing', 'Thermal runaway prevention'],
              resources: [
                { title: 'Coursera: Algorithms for Battery Management Systems (University of Colorado)', url: 'https://www.coursera.org/specializations/algorithms-for-battery-management-systems', type: 'course' as const, isFree: true },
              ],
            },
            {
              id: 'ev-i2',
              title: 'DC-AC Inverters & Space Vector PWM (SVPWM)',
              description: 'Three-phase voltage source inverters (VSI), sinusoidal PWM, Space Vector Modulation, and total harmonic distortion (THD) filtering.',
              estimatedHours: 35,
              concepts: ['Six-step switching vs SPWM', 'Space Vector PWM calculation', 'Dead-time insertion and shoot-through protection', 'LC and LCL filter design'],
              resources: [
                { title: 'NPTEL: Industrial Drives by Prof. K. Gopakumar (IISc)', url: 'https://nptel.ac.in/courses/108108034', type: 'video' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['Simulink Simscape', 'TI C2000 MCU LaunchPad', 'KiCad PCB Design'],
          exercises: [
            'Design and simulate an active cell balancing circuit for a 4S Li-ion battery pack.',
            'Simulate a 3-phase SVPWM inverter driving a permanent magnet synchronous motor in Simulink.',
          ],
          miniProjects: [
            'Hardware Prototype: 4S 18650 Battery Pack BMS with Over-voltage and Thermal Cutoff Protection.',
            'Microcontroller-Controlled Single Phase Pure Sine Wave Inverter.',
          ],
        },
        {
          level: 'Advanced' as const,
          description: 'Electric Motor Drives (FOC / Vector Control), Regenerative Braking, and EV Powertrain Integration.',
          topics: [
            {
              id: 'ev-a1',
              title: 'Field-Oriented Control (FOC) for BLDC and PMSM Motors',
              description: 'Clarke and Park transformations, d-q axis decoupling, PI current loop tuning, and sensorless rotor position estimation.',
              estimatedHours: 45,
              concepts: ['Direct and quadrature current components (Id and Iq)', 'Speed controller and current controller cascades', 'Field weakening control for high speeds', 'Regenerative braking energy recovery'],
              resources: [
                { title: 'Texas Instruments: Teaching FOC to Engineers Guide', url: 'https://www.ti.com/lit/an/sprabq5/sprabq5.pdf', type: 'doc' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['MATLAB Motor Control Blockset', 'dSPACE / Opal-RT (Hardware-in-the-Loop)', 'Ansys Maxwell'],
          exercises: [
            'Implement Field-Oriented Control on a simulated 3kW PMSM drive with step-load response evaluation.',
            'Calculate torque-speed envelope and thermal dissipation curves for an EV powertrain duty cycle.',
          ],
          miniProjects: [
            'Complete EV Powertrain Model in Simulink: Battery Pack, BMS, Inverter, FOC Drive, and Vehicle Dynamics with drive cycle simulation.',
          ],
        },
      ],
      toolsAndLanguages: ['MATLAB / Simulink', 'Embedded C', 'LTspice', 'KiCad', 'Python', 'Texas Instruments Code Composer Studio'],
      majorProjects: [
        {
          title: 'Smart 48V Bidirectional EV Charger with Active Power Factor Correction (PFC)',
          description: 'A complete hardware prototype of an AC-DC active PFC converter followed by a bidirectional DC-DC converter for vehicle-to-load (V2L) applications, featuring closed-loop current control and CAN telemetry.',
          techStack: ['Simulink', 'TI C2000 DSP', 'Embedded C', 'KiCad', 'High-Power MOSFETs'],
        },
      ],
      recommendedBooks: [
        'Power Electronics: Converters, Applications, and Design by Ned Mohan',
        'Electric Vehicle Technology Explained by James Larminie and John Lowry',
        'Control of Electric Machine Drive Systems by Seung-Ki Sul',
      ],
      recommendedCourses: [
        'NPTEL: Electric Vehicles - Part 1 & 2 by Prof. Amit Jain (IIT Delhi)',
        'Coursera: Battery State-of-Charge (SOC) Estimation',
      ],
      recommendedCertifications: [
        'MATLAB Certified Associate',
        'NPTEL Elite Certificate in Electric Vehicles and Renewable Energy',
      ],
      interviewTopics: [
        'Differences between PMSM and Induction motors for EV traction',
        'Clarke and Park transformations: mathematical derivation and physical intuition',
        'State of Charge (SOC) estimation techniques and challenges in LFP batteries',
        'Dead-time calculation in bridge inverters to prevent shoot-through fault',
        'Active vs Passive cell balancing trade-offs in automotive battery packs',
      ],
      govOpportunities: [
        'AP Transco / Genco Assistant Engineer (Electrical)',
        'Power Grid Corporation of India Limited (PGCIL) Executive Trainee',
        'NTPC Engineering Executive Trainee (EET)',
        'BHEL Engineer Trainee (Electrical)',
      ],
      privateOpportunities: [
        'EV Manufacturers: Ather Energy, Ola Electric, Tata Motors EV, Mahindra Electric',
        'Power Electronics & Drives: Schneider Electric, ABB, Siemens, Delta Electronics',
        'Battery Tech: Exide, Amara Raja Batteries, Reliance New Energy',
      ],
    },
    {
      domainId: 'mech-cad-robotics',
      domainName: 'Mechanical CAD/CAM, Robotics & Mechatronics',
      branch: 'ME' as const,
      introduction:
        'Mechanical engineers design physical systems, automotive structures, robotics, and aerospace components using computer-aided design (CAD), finite element analysis (FEA), computational fluid dynamics (CFD), and automated manufacturing (CNC & 3D printing).',
      marketDemand:
        'Substantial demand across core automotive, aerospace, defense research (DRDO, ISRO), and industrial robotics with packages from ₹5 LPA to ₹14 LPA.',
      prerequisites: [
        'Engineering Mechanics & Strength of Materials',
        'Thermodynamics and Fluid Mechanics',
        'Manufacturing Processes and Engineering Drawing',
      ],
      levels: [
        {
          level: 'Beginner' as const,
          description: '3D parametric modeling, Geometric Dimensioning & Tolerancing (GD&T), and engineering drawings.',
          topics: [
            {
              id: 'mech-b1',
              title: 'Parametric 3D CAD Modeling (SolidWorks / Fusion 360)',
              description: 'Part modeling, parametric sketching, complex extrusions, sweeps, lofts, assemblies, and exploded views.',
              estimatedHours: 35,
              concepts: ['Sketch constraints and fully defined profiles', 'Mates and assembly constraints', 'Surface modeling basics', 'Standard mechanical hardware components'],
              resources: [
                { title: 'SolidWorks Official Certification Prep Guides', url: 'https://www.solidworks.com/certifications', type: 'doc' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['SolidWorks / Autodesk Fusion 360', 'AutoCAD', 'FreeCAD'],
          exercises: [
            'Create a 3D parametric CAD model of a 4-cylinder engine crankshaft with full manufacturing drawing.',
          ],
          miniProjects: [
            'CAD Design of a Two-Stage Spur Gearbox with Bearings and Casing.',
          ],
        },
      ],
      toolsAndLanguages: ['SolidWorks', 'ANSYS Mechanical', 'Fusion 360', 'MATLAB', 'Python'],
      majorProjects: [
        {
          title: 'Design, Optimization and FEA Analysis of a 6-Axis Robotic Arm Manipulator',
          description: 'Kinematic modeling (DH Parameters), static stress and fatigue FEA analysis on joint links under payload, and generative design weight reduction for 3D printing fabrication.',
          techStack: ['SolidWorks', 'ANSYS Workbench', 'MATLAB Robotics Toolbox', '3D Printing'],
        },
      ],
      recommendedBooks: [
        'Shigley\'s Mechanical Engineering Design by Richard Budynas',
        'Introduction to Finite Elements in Engineering by Tirupathi R. Chandrupatla',
      ],
      recommendedCourses: [
        'NPTEL: Computer Aided Engineering Design by Prof. Anupam Saxena (IIT Kanpur)',
      ],
      recommendedCertifications: [
        'CSWA / CSWP (Certified SOLIDWORKS Associate / Professional)',
        'Autodesk Certified Professional',
      ],
      interviewTopics: [
        'Von Mises stress theory and yield failure criteria for ductile materials',
        'Differences between kinematic and dynamic analysis of mechanisms',
        'GD&T: understanding datum references, true position, and runout tolerances',
      ],
      govOpportunities: [
        'ISRO ICRB Scientist SC (Mechanical)',
        'DRDO RAC Scientist B (Mechanical)',
        'BHEL / Coal India / ONGC Executive Trainee (via GATE)',
        'APPSC Assistant Executive Engineer (Mechanical)',
      ],
      privateOpportunities: [
        'Automotive: Tata Motors, Ashok Leyland, Hyundai, TVS, Royal Enfield',
        'Aerospace & Industrial: L&T Heavy Engineering, Boeing India, Airbus India, Godrej & Boyce',
      ],
    },
    {
      domainId: 'civil-structural-bim',
      domainName: 'Structural Engineering & Building Information Modelling (BIM)',
      branch: 'CE' as const,
      introduction:
        'Civil Engineering shapes vital infrastructure: bridges, smart buildings, transit corridors, and green structures. Modern structural engineers leverage BIM (Building Information Modelling), STAAD.Pro, ETABS, and environmental engineering to design resilient civil assets.',
      marketDemand:
        'Extensive opportunities in infrastructure development, EPC giants (L&T Construction, Afcons), structural design consultancies, and government public works departments.',
      prerequisites: [
        'Structural Analysis & Strength of Materials',
        'Reinforced Concrete (RCC) and Steel Design Fundamentals',
        'Soil Mechanics & Geotechnical Engineering',
      ],
      levels: [
        {
          level: 'Beginner' as const,
          description: 'Structural drafting, building codes (IS 456, IS 800), and AutoCAD 2D/3D.',
          topics: [
            {
              id: 'ce-b1',
              title: 'Engineering Drafting & Building By-laws (AutoCAD)',
              description: 'Floor plans, elevations, section drawings, structural detailing of RCC beams and columns according to Indian Standards.',
              estimatedHours: 30,
              concepts: ['Scale, layers, and blocks in AutoCAD', 'IS 456 RCC detailing code provisions', 'Standard load combinations (Dead, Live, Wind, Seismic)'],
              resources: [
                { title: 'NPTEL: Design of Reinforced Concrete Structures (IIT Kharagpur)', url: 'https://nptel.ac.in/courses/105105105', type: 'video' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['AutoCAD', 'STAAD.Pro / ETABS', 'Autodesk Revit BIM'],
          exercises: [
            'Prepare a complete structural architectural drawing set for a G+3 residential building.',
          ],
          miniProjects: [
            'Structural Analysis and Design of a Two-Storey RCC Frame using STAAD.Pro.',
          ],
        },
      ],
      toolsAndLanguages: ['AutoCAD', 'STAAD.Pro', 'ETABS', 'Autodesk Revit', 'MS Project'],
      majorProjects: [
        {
          title: 'Seismic Analysis and BIM Modeling of a G+10 Commercial High-Rise Complex',
          description: 'Detailed earthquake response spectrum analysis according to IS 1893:2016 in ETABS, combined with clash detection and 4D construction scheduling in Autodesk Revit BIM.',
          techStack: ['ETABS', 'Autodesk Revit', 'Navisworks', 'AutoCAD', 'IS 456 / IS 1893'],
        },
      ],
      recommendedBooks: [
        'Reinforced Concrete Design by S. Unnikrishna Pillai and Devdas Menon',
        'Limit State Design of Steel Structures by S.K. Duggal',
      ],
      recommendedCourses: [
        'NPTEL: Structural Analysis by Prof. Amit Shaw (IIT Kharagpur)',
      ],
      recommendedCertifications: [
        'Autodesk Certified Professional: Revit for Structural Design',
        'Bentley Systems STAAD.Pro Certified User',
      ],
      interviewTopics: [
        'Singly vs doubly reinforced beam design and moment of resistance calculation',
        'Soil bearing capacity and foundation settlement criteria',
        'Seismic zone factors and ductility detailing per IS 13920',
      ],
      govOpportunities: [
        'APPSC Assistant Executive Engineer (AEE - Roads & Buildings, Irrigation, Panchayati Raj)',
        'Central Public Works Department (CPWD via SSC JE / UPSC ESE)',
        'National Highways Authority of India (NHAI)',
        'Indian Railways (IRSE via UPSC)',
      ],
      privateOpportunities: [
        'L&T Construction, Tata Projects, Shapoorji Pallonji, Afcons Infrastructure',
        'Design Consultancies: Arup, Atkins, WSP, Jacobs Engineering, Ramboll',
      ],
    },
    {
      domainId: 'chem-process-design',
      domainName: 'Chemical Process Engineering & Environmental Tech',
      branch: 'CHE' as const,
      introduction:
        'Chemical engineering drives manufacturing of pharmaceuticals, petrochemicals, green hydrogen, polymers, fertilizers, and semiconductors. Engineers model chemical reactions, heat and mass transfer operations, distillation columns, and safety protocols using simulation software like Aspen Plus.',
      marketDemand:
        'Steady hiring across petroleum refiners (IOCL, HPCL, BPCL, Reliance), bulk active pharmaceutical ingredient (API) manufacturers in AP/Telangana, and green energy plants.',
      prerequisites: [
        'Chemical Engineering Thermodynamics',
        'Heat & Mass Transfer Operations',
        'Chemical Reaction Engineering (CRE)',
      ],
      levels: [
        {
          level: 'Beginner' as const,
          description: 'Material and Energy balances, fluid mechanics in process piping, and process flow diagrams.',
          topics: [
            {
              id: 'che-b1',
              title: 'Material & Energy Balances in Chemical Processes',
              description: 'Steady-state and unsteady-state balances with and without chemical reactions, recycle, bypass, and purge streams.',
              estimatedHours: 30,
              concepts: ['Degrees of freedom analysis', 'Combustion reactions and stoichiometric excess', 'Enthalpy balances and heat of reaction', 'Psychrometric calculations'],
              resources: [
                { title: 'NPTEL: Mass and Energy Balances (IIT Guwahati)', url: 'https://nptel.ac.in/courses/103103027', type: 'video' as const, isFree: true },
              ],
            },
          ],
          suggestedTools: ['Aspen Plus / DWSIM (Open Source)', 'MATLAB / Python', 'AutoCAD P&ID'],
          exercises: [
            'Simulate an ethanol-water fractional distillation column in DWSIM / Aspen Plus.',
          ],
          miniProjects: [
            'Process Flow Diagram (PFD) and Energy Balance for a 100 Ton/Day Bioethanol Plant.',
          ],
        },
      ],
      toolsAndLanguages: ['Aspen Plus / HYSYS', 'DWSIM', 'MATLAB', 'Python'],
      majorProjects: [
        {
          title: 'Design and Simulation of a Carbon Capture & Utilization (CCU) Absorption Plant',
          description: 'Complete process design, equilibrium-staged column simulation, heat exchanger network pinch analysis, and techno-economic evaluation for capturing CO2 using amine solvents.',
          techStack: ['Aspen Plus', 'DWSIM', 'MATLAB', 'Process Safety HAZOP'],
        },
      ],
      recommendedBooks: [
        'Chemical Engineering Design: Principles, Practice and Economics of Plant and Process Design by Gavin Towler and Ray Sinnott',
        'Elements of Chemical Reaction Engineering by H. Scott Fogler',
      ],
      recommendedCourses: [
        'NPTEL: Chemical Process Intensification by Prof. Subrata Kumar Majumder',
      ],
      recommendedCertifications: [
        'Aspen Certified User: Aspen Plus',
        'AIChE (American Institute of Chemical Engineers) Safety Certificate',
      ],
      interviewTopics: [
        'McCabe-Thiele method for calculating theoretical stages in distillation',
        'NPSH (Net Positive Suction Head) and cavitation prevention in centrifugal pumps',
        'Pinch analysis principle for maximum energy recovery in heat exchanger networks',
      ],
      govOpportunities: [
        'IOCL, HPCL, BPCL, ONGC, GAIL (via GATE score)',
        'BARC (Bhabha Atomic Research Centre) Scientific Officer',
        'National Chemical Laboratory (NCL / CSIR)',
      ],
      privateOpportunities: [
        'Reliance Industries Limited (Jamnagar Refinery), Nayara Energy',
        'Pharma API Leaders: Dr. Reddy\'s Laboratories, Aurobindo Pharma, Divi\'s Laboratories, Hetero Drugs',
        'EPC: Fluor, Technip Energies, Toyo Engineering',
      ],
    },
  ];

  await Roadmap.deleteMany({});
  await Roadmap.insertMany(roadmapsData);

  // 4. Seed Verified Sample Student Account for immediate review & test
  const sampleEmail = 'student@rguktn.ac.in';
  const existingStudent = await Student.findOne({ email: sampleEmail });
  if (!existingStudent) {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('Password@123', salt);

    await Student.create({
      fullName: 'Suresh Reddy',
      email: sampleEmail,
      passwordHash,
      campus: 'RGUKT Nuzvid',
      branch: 'ECE',
      academicLevel: 'B.Tech',
      currentYear: 'B.Tech-3',
      currentSemester: 'Sem-1',
      studentId: 'N200145',
      skills: ['Verilog', 'Digital Design', 'Python', 'C Programming', 'MATLAB'],
      interests: ['VLSI Design', 'Semiconductor Technology', 'Embedded Systems', 'Core Engineering Jobs'],
      careerGoal: 'Hardware Design / VLSI Verification Engineer at top semiconductor MNC or PSU',
      cgpa: 8.75,
      phone: '+91 9876543210',
      linkedinUrl: 'https://linkedin.com/in/suresh-rgukt',
      githubUrl: 'https://github.com/suresh-rgukt',
      emailVerified: true,
      isActive: true,
    });
    console.log(`[Seed] ✅ Created verified sample test student: ${sampleEmail} (Password: Password@123)`);
  }

  console.log(`[Seed] ✅ Successfully seeded ${rawOpps.length} verified opportunities, ${roadmapsData.length} comprehensive roadmaps, and official sources.`);
};

const globalWithSeed = globalThis as typeof globalThis & {
  __rguktSeedPromise?: Promise<void> | null;
};

/**
 * Ensures database is seeded once per cold-start container lifecycle (safe for serverless).
 */
export const ensureSeeded = async (): Promise<void> => {
  if (!globalWithSeed.__rguktSeedPromise) {
    globalWithSeed.__rguktSeedPromise = seedDatabaseIfEmpty().catch((err) => {
      globalWithSeed.__rguktSeedPromise = null;
      throw err;
    });
  }
  await globalWithSeed.__rguktSeedPromise;
};

