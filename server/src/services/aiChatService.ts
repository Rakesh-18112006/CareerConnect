import { GoogleGenerativeAI } from '@google/generative-ai';
import { IStudentDocument } from '../models/Student';
import { ChatHistory, IChatMessageDocument } from '../models/ChatHistory';
import { StudentProgress } from '../models/StudentProgress';

export interface ChatReply {
  reply: string;
  source: 'gemini' | 'system-fallback';
  apiKeyConfigured: boolean;
  historyId?: string;
}

export class AIChatService {
  private static getGeminiClient(): GoogleGenerativeAI | null {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      return null;
    }
    return new GoogleGenerativeAI(apiKey);
  }

  /**
   * Send a career guidance prompt to the AI assistant with student context
   */
  public static async generateCareerGuidance(
    student: IStudentDocument,
    userPrompt: string,
    existingHistoryId?: string
  ): Promise<ChatReply> {
    const gemini = this.getGeminiClient();
    const apiKeyConfigured = Boolean(gemini);

    // Retrieve or initialize chat history for this student
    let chatHistoryDoc = existingHistoryId
      ? await ChatHistory.findOne({ _id: existingHistoryId, studentId: student._id })
      : null;

    if (!chatHistoryDoc) {
      chatHistoryDoc = await ChatHistory.create({
        studentId: student._id,
        title: userPrompt.slice(0, 40) + '...',
        messages: [],
      });
    }

    // Fetch student's roadmap progress to enhance guidance context
    const progressList = await StudentProgress.find({ studentId: student._id });
    const progressSummary = progressList
      .map((p) => `${p.domainId}: ${p.overallProgressPercentage}% completed`)
      .join(', ') || 'No roadmap progress logged yet';

    // Construct rich system prompt with student context
    const systemPrompt = `
You are the official RGUKT Career Connect AI Advisor, an expert career counselor specialized in engineering pathways for students at Rajiv Gandhi University of Knowledge Technologies (RGUKT - Nuzvid, RK Valley, Srikakulam, and Ongole campuses in Andhra Pradesh).

Student Profile:
- Name: ${student.fullName}
- Campus: ${student.campus}
- Branch: ${student.branch} Engineering
- Current Academic Year: ${student.currentYear} (${student.academicLevel}, ${student.currentSemester})
- CGPA: ${student.cgpa || 'Not provided'}
- Registered Skills: ${student.skills?.length ? student.skills.join(', ') : 'None listed yet'}
- Interests: ${student.interests?.length ? student.interests.join(', ') : 'General core engineering & tech'}
- Career Goal: ${student.careerGoal || 'Exploring technical opportunities'}
- Learning Roadmap Progress: ${progressSummary}

Guidelines & Guardrails:
1. Provide targeted, actionable advice specific to ${student.branch} Engineering and their campus level (${student.currentYear}).
2. When discussing government jobs (e.g., ISRO, BEL, DRDO, ECIL, PSUs, APPSC), mention realistic entry criteria such as GATE scores, direct PSU written tests, and standard academic requirements.
3. When discussing private tech/core roles, recommend specific technical projects, domain tools (e.g. Verilog/Cadence for VLSI, ROS/Embedded C for Robotics, React/Node for Full Stack), and interview preparation strategies.
4. Accuracy Policy: NEVER invent or fabricate application deadlines or recruitment notifications. Direct the student to verify official portals (e.g., bel-india.in, isro.gov.in, nats.education.gov.in).
5. Never guarantee selection or job placement. Emphasize consistent project building, roadmap completion, and competitive problem solving.
6. Keep formatting clean with bullet points, concise paragraphs, and clear next steps.
`;

    // Append user message to chat history
    chatHistoryDoc.messages.push({
      role: 'user',
      content: userPrompt,
      timestamp: new Date(),
    });

    let botResponseText = '';
    let source: 'gemini' | 'system-fallback' = 'gemini';

    if (gemini) {
      try {
        const model = gemini.getGenerativeModel({
          model: 'gemini-1.5-flash',
          systemInstruction: systemPrompt,
        });

        // Map recent history
        const recentMessages = chatHistoryDoc.messages.slice(-6).map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }],
        }));

        const result = await model.generateContent({
          contents: recentMessages,
        });

        botResponseText = result.response.text();
      } catch (geminiError: any) {
        console.warn('⚠️ [AIChatService] Gemini API call failed:', geminiError.message);
        botResponseText = this.buildContextualFallbackResponse(student, userPrompt);
        source = 'system-fallback';
      }
    } else {
      botResponseText = this.buildContextualFallbackResponse(student, userPrompt);
      source = 'system-fallback';
    }

    // Append bot response to chat history
    chatHistoryDoc.messages.push({
      role: 'model',
      content: botResponseText,
      timestamp: new Date(),
    });

    await chatHistoryDoc.save();

    return {
      reply: botResponseText,
      source,
      apiKeyConfigured,
      historyId: chatHistoryDoc._id.toString(),
    };
  }

  /**
   * High-quality contextual offline response engine when GEMINI_API_KEY is not yet populated in .env
   */
  private static buildContextualFallbackResponse(student: IStudentDocument, prompt: string): string {
    const p = prompt.toLowerCase();
    const branch = student.branch;
    const year = student.currentYear;

    let guidance = '';

    if (p.includes('vlsi') || p.includes('hardware') || (branch === 'ECE' && (p.includes('core') || p.includes('job')))) {
      guidance = `
### ⚡ Core VLSI & Hardware Guidance for ${branch} Students (${student.campus})

For ${branch} students targeting VLSI and Semiconductor careers:
1. **Core Fundamentals**:
   - Master Digital Electronics, Number Systems, and CMOS transistor theory.
   - Learn **Verilog HDL** thoroughly: practice writing Synthesizable RTL vs Testbenches.
2. **Key Tools**:
   - Simulation: Icarus Verilog + GTKWave (Free/Open source), ModelSim/QuestaSim.
   - Synthesis: Yosys, Xilinx Vivado for FPGA prototyping.
3. **Recommended Mini-Projects**:
   - 32-bit ALU with Status Flags.
   - Dual-Port Synchronous FIFO with full/empty flags.
   - AXI-Lite Peripheral or SPI Master/Slave controller.
4. **Target Recruiters**:
   - PSUs: BEL, ECIL, ISRO, DRDO, CDAC.
   - Private Sector: Qualcomm, Intel, Texas Instruments, Synopsys, Cadence, AMD, MediaTek.
`;
    } else if (p.includes('software') || p.includes('web') || p.includes('cse') || (branch === 'CSE' && p.includes('job'))) {
      guidance = `
### 💻 Software Development Career Roadmap for ${branch} (${year})

As a ${year} ${branch} student at ${student.campus}:
1. **Data Structures & Algorithms (DSA)**:
   - Practice consistently in C++ or Java. Target 150-200 LeetCode / GFG problems across Arrays, Linked Lists, Trees, Graphs, and Dynamic Programming.
2. **Modern Full-Stack Stack**:
   - Frontend: TypeScript, React, Tailwind CSS.
   - Backend: Node.js/Express, RESTful API design, PostgreSQL or MongoDB.
   - System Design: Understand Caching (Redis), Indexes, and Microservices architecture.
3. **Standout Resume Projects**:
   - Build a real-world platform with Auth (JWT/OAuth), role-based permissions, and real-time WebSockets.
   - Deploy your applications live on platforms like Render or Vercel with GitHub CI/CD.
`;
    } else if (p.includes('gate') || p.includes('psu') || p.includes('govt') || p.includes('government')) {
      guidance = `
### 🏛️ Government & PSU Opportunities for ${branch} Engineering

Government agencies actively recruit RGUKT graduates through GATE or separate recruitment examinations:
1. **Top PSUs & Research Organizations**:
   - **BEL (Bharat Electronics Ltd)**: Regular recruitments for Project Engineers & Trainee Engineers across AP/TS units.
   - **ISRO (ICRB)**: Scientist/Engineer 'SC' examinations for ECE, CSE, and ME graduates.
   - **DRDO (RAC)**: Scientist 'B' posts via GATE score and descriptive written exams.
   - **NTPC, ONGC, BHEL, PowerGrid**: Primary intake through GATE qualification.
2. **State Government (APPSC / TSPSC)**:
   - Assistant Executive Engineer (AEE) exams for Civil, Mechanical, and Electrical branches.
3. **Preparation Strategy for ${year}**:
   - Begin standard textbook revision (previous 15 years' GATE question papers).
   - Maintain your college CGPA above 6.5 (PSUs typically require 65% aggregate or 6.84 CGPA).
`;
    } else if (p.includes('resume') || p.includes('cv') || p.includes('interview')) {
      guidance = `
### 📄 Resume & Technical Interview Preparation Tips

Tips tailored for RGUKT Campus Placements and off-campus drives:
1. **Use the In-App Resume Builder**:
   - Select our ATS-friendly **Modern Blue** or **Classic Academic** template.
   - Keep your resume strictly to 1 page.
2. **Project Section Guidelines**:
   - Describe each project using the XYZ formula: *"Accomplished [X] as measured by [Y], by doing [Z]"*.
   - Mention GitHub links and live demo links.
3. **Highlight RGUKT Specifics**:
   - Specify your campus (${student.campus}) and academic branch (${branch}).
   - Mention your academic level (${student.academicLevel}) and semester standing.
`;
    } else {
      guidance = `
### 🎯 RGUKT Career Guidance Overview for ${student.fullName} (${branch} - ${year})

Here are immediate strategic actions to elevate your career readiness at ${student.campus}:

1. **Explore the Learning Roadmaps**:
   - Navigate to the **Learning Roadmaps** tab in the sidebar. We have detailed modules for ${branch} domains including tools, resources, and project milestones.
2. **Track Live Opportunities**:
   - Check the **Opportunities** tab for government jobs, internships, and hackathons verified from official portals.
3. **Build Domain Projects**:
   - Recruiters evaluate genuine hands-on code and hardware projects over theoretical knowledge. Complete the mini and major projects suggested in your branch roadmap.
`;
    }

    const note = `
> [!NOTE]
> *GEMINI_API_KEY is not yet populated in the server \`.env\` file. The response above was generated by the RGUKT Career Connect Contextual Career Engine. To unlock real-time Gemini LLM inference, add your \`GEMINI_API_KEY\` in \`.env\`.*
`;

    return guidance + '\n\n' + note;
  }
}

