import { IOpportunityDocument, Opportunity } from '../models/Opportunity';
import { IStudentDocument } from '../models/Student';

export interface OpportunityRecommendation {
  opportunity: IOpportunityDocument;
  matchScore: number;
  matchReasons: string[];
  missingSkills: string[];
  suggestedPreparation: string[];
  isFullyEligible: boolean;
}

export class RecommendationService {
  /**
   * Get personalized recommendations for a student based on campus, branch, year, skills & interests
   */
  public static async getPersonalizedRecommendations(
    student: IStudentDocument,
    limit: number = 10
  ): Promise<OpportunityRecommendation[]> {
    const now = new Date();

    // Query non-expired opportunities
    const opportunities = await Opportunity.find({
      verificationStatus: { $ne: 'Expired' },
      applicationDeadline: { $gte: now },
    }).lean();

    const results: OpportunityRecommendation[] = [];

    const studentSkillsLower = (student.skills || []).map((s) => s.toLowerCase().trim());
    const studentInterestsLower = (student.interests || []).map((i) => i.toLowerCase().trim());

    for (const opp of opportunities) {
      // 1. Strict Eligibility Checks
      const isCampusEligible =
        opp.eligibleCampuses.includes('ALL') ||
        opp.eligibleCampuses.includes(student.campus);

      const isBranchEligible =
        opp.eligibleBranches.includes('ALL') ||
        opp.eligibleBranches.includes(student.branch);

      const isYearEligible =
        opp.eligibleYears.includes('ALL') ||
        opp.eligibleYears.includes(student.currentYear);

      // Do NOT recommend if student does not meet campus, branch or year criteria
      if (!isCampusEligible || !isBranchEligible || !isYearEligible) {
        continue;
      }

      let score = 50; // Base score for satisfying core institutional eligibility
      const reasons: string[] = [];

      if (opp.eligibleBranches.includes(student.branch)) {
        score += 15;
        reasons.push(`Directly targets your major: ${student.branch} Engineering`);
      } else if (opp.eligibleBranches.includes('ALL')) {
        reasons.push(`Open to all engineering branches including ${student.branch}`);
      }

      if (opp.eligibleYears.includes(student.currentYear)) {
        score += 10;
        reasons.push(`Perfect for ${student.currentYear} students`);
      }

      // Check Skills
      const oppSkillsLower = (opp.requiredSkills || []).map((s) => s.toLowerCase().trim());
      const matchedSkills: string[] = [];
      const missingSkills: string[] = [];

      oppSkillsLower.forEach((reqSkill) => {
        const found = studentSkillsLower.some((studSkill) =>
          studSkill.includes(reqSkill) || reqSkill.includes(studSkill)
        );
        if (found) {
          matchedSkills.push(reqSkill);
        } else {
          missingSkills.push(reqSkill);
        }
      });

      if (oppSkillsLower.length > 0) {
        const skillMatchRatio = matchedSkills.length / oppSkillsLower.length;
        score += Math.round(skillMatchRatio * 20);
        if (matchedSkills.length > 0) {
          reasons.push(`Matches ${matchedSkills.length} of your current skills (${matchedSkills.slice(0, 3).join(', ')})`);
        }
      }

      // Check Interests
      const hasInterestMatch = studentInterestsLower.some(
        (interest) =>
          opp.title.toLowerCase().includes(interest) ||
          (opp.requiredSkills || []).some((s) => s.toLowerCase().includes(interest))
      );
      if (hasInterestMatch) {
        score += 5;
        reasons.push('Aligns with your specified career interests');
      }

      // Suggested preparation steps
      const suggestedPreparation: string[] = [];
      if (missingSkills.length > 0) {
        suggestedPreparation.push(
          `Review learning roadmap modules for: ${missingSkills.slice(0, 3).join(', ')}`
        );
      }
      if (opp.requiredDocuments && opp.requiredDocuments.length > 0) {
        suggestedPreparation.push(
          `Prepare required documentation: ${opp.requiredDocuments.slice(0, 2).join(', ')}`
        );
      }
      suggestedPreparation.push('Update your RGUKT Career Connect resume to highlight matching projects');

      results.push({
        opportunity: opp as any,
        matchScore: Math.min(100, score),
        matchReasons: reasons,
        missingSkills,
        suggestedPreparation,
        isFullyEligible: true,
      });
    }

    // Sort by match score descending, then by closest deadline
    results.sort((a, b) => {
      if (b.matchScore !== a.matchScore) {
        return b.matchScore - a.matchScore;
      }
      return (
        new Date(a.opportunity.applicationDeadline).getTime() -
        new Date(b.opportunity.applicationDeadline).getTime()
      );
    });

    return results.slice(0, limit);
  }
}

