import { IStudentDocument } from '../models/Student';
import { IOpportunityDocument } from '../models/Opportunity';

export interface EligibilityResult {
  eligible: boolean;
  reasons: string[];
  unmetCriteria: string[];
}

/**
 * Dynamic eligibility evaluator.
 * IMPORTANT: Never automatically reject a student based on gender, caste/category,
 * family income, or state unless the official scheme explicitly specifies that restriction.
 * Missing optional student fields never cause automatic rejection.
 */
export function evaluateOpportunityEligibility(
  student: Record<string, any>,
  opp: Record<string, any>
): EligibilityResult {
  const reasons: string[] = [];
  const unmetCriteria: string[] = [];

  // 1. Campus check (if specified and not ALL)
  if (opp.eligibleCampuses && !opp.eligibleCampuses.includes('ALL') && student.campus) {
    if (!opp.eligibleCampuses.includes(student.campus)) {
      unmetCriteria.push(`Restricted to campuses: ${opp.eligibleCampuses.join(', ')}`);
    } else {
      reasons.push(`Open to ${student.campus}`);
    }
  }

  // 2. Branch check
  if (opp.eligibleBranches && !opp.eligibleBranches.includes('ALL') && student.branch) {
    if (!opp.eligibleBranches.includes(student.branch)) {
      unmetCriteria.push(`Restricted to branches: ${opp.eligibleBranches.join(', ')}`);
    } else {
      reasons.push(`Matches your ${student.branch} branch`);
    }
  }

  // 3. Year check
  if (opp.eligibleYears && !opp.eligibleYears.includes('ALL') && student.currentYear) {
    if (!opp.eligibleYears.includes(student.currentYear)) {
      unmetCriteria.push(`Restricted to years: ${opp.eligibleYears.join(', ')}`);
    } else {
      reasons.push(`Open to ${student.currentYear}`);
    }
  }

  // 4. Gender check — ONLY reject if scheme explicitly restricts gender AND student provided a different gender
  if (opp.genderEligibility && opp.genderEligibility !== 'All') {
    if (student.gender && student.gender !== 'Prefer not to say') {
      if (student.gender !== opp.genderEligibility) {
        unmetCriteria.push(`Scheme is specifically for ${opp.genderEligibility} applicants`);
      } else {
        reasons.push(`Matches ${opp.genderEligibility} eligibility`);
      }
    } else {
      reasons.push(`Scheme requires ${opp.genderEligibility} (profile gender not set)`);
    }
  }

  // 5. Category check — ONLY reject if scheme explicitly restricts category AND student provided a different category
  if (
    opp.categoryEligibility &&
    opp.categoryEligibility.length > 0 &&
    !opp.categoryEligibility.includes('ALL')
  ) {
    if (student.category) {
      const normalizedAllowed = opp.categoryEligibility.map((c: string) => c.toUpperCase());
      if (!normalizedAllowed.includes(student.category.toUpperCase())) {
        unmetCriteria.push(`Scheme is for ${opp.categoryEligibility.join('/')} category`);
      } else {
        reasons.push(`Matches ${student.category} category`);
      }
    } else {
      reasons.push(`Category-specific (${opp.categoryEligibility.join('/')}); update profile category to confirm`);
    }
  }

  // 6. Income limit check — ONLY reject if scheme explicitly has an incomeLimit AND student provided annualFamilyIncome > limit
  if (typeof opp.incomeLimit === 'number' && opp.incomeLimit > 0) {
    if (typeof student.annualFamilyIncome === 'number') {
      if (student.annualFamilyIncome > opp.incomeLimit) {
        unmetCriteria.push(
          `Family income exceeds scheme limit of ₹${opp.incomeLimit.toLocaleString('en-IN')}`
        );
      } else {
        reasons.push(`Within income limit (≤ ₹${opp.incomeLimit.toLocaleString('en-IN')})`);
      }
    } else {
      reasons.push(`Income limit ₹${opp.incomeLimit.toLocaleString('en-IN')} (optional income not set)`);
    }
  }

  // 7. State/Domicile check — ONLY restrict by domicile state when it is a State/UT government scheme
  const isStateRestrictedScheme = opp.govType === 'State' || opp.govType === 'UT';
  if (isStateRestrictedScheme && opp.stateUT && opp.stateUT !== 'All India') {
    const studentState = student.domicileState || student.state;
    if (studentState) {
      if (studentState.toLowerCase() !== opp.stateUT.toLowerCase()) {
        unmetCriteria.push(`State-specific scheme for ${opp.stateUT}`);
      } else {
        reasons.push(`Matches your domicile/state (${opp.stateUT})`);
      }
    } else {
      reasons.push(`For ${opp.stateUT} residents (set state in profile to confirm)`);
    }
  } else if (opp.stateUT === 'All India') {
    reasons.push('Open across All India');
  }

  return {
    eligible: unmetCriteria.length === 0,
    reasons,
    unmetCriteria,
  };
}
