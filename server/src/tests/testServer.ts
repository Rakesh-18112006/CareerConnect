process.env.NODE_ENV = 'test';
import '../config/env';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { Opportunity } from '../models/Opportunity';
import { Student } from '../models/Student';
import { Roadmap } from '../models/Roadmap';
import { seedDatabaseIfEmpty } from '../seed/seed';
import { computeDeduplicationHash } from '../services/opportunityCollector';
import { RecommendationService } from '../services/recommendationService';
import { CAMPUS_CONFIGS, RGUKTCampus } from '../../../shared/types';
import { registerSchema } from '../validators/authValidators';

const runTests = async () => {
  console.log('\n================================================================');
  console.log('   🧪 RGUKT CAREER CONNECT - BACKEND AUTOMATED TEST SUITE');
  console.log('================================================================\n');

  let passed = 0;
  let failed = 0;

  const assert = (condition: boolean, testName: string) => {
    if (condition) {
      console.log(`  ✅ PASS: ${testName}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${testName}`);
      failed++;
    }
  };

  try {
    // Test 1: Campus Config Verification
    console.log('[Suite 1] Institutional Campus & Branch Configs');
    const campuses: RGUKTCampus[] = [
      'RGUKT Nuzvid',
      'RGUKT RK Valley',
      'RGUKT Srikakulam',
      'RGUKT Ongole',
    ];
    assert(
      campuses.every((c) => Boolean(CAMPUS_CONFIGS[c])),
      'All 4 verified RGUKT campuses exist in CAMPUS_CONFIGS'
    );
    assert(
      CAMPUS_CONFIGS['RGUKT Nuzvid'].allowedBranches.includes('CHE') &&
      CAMPUS_CONFIGS['RGUKT Nuzvid'].allowedBranches.includes('MME'),
      'Nuzvid campus supports core chemical & metallurgical engineering'
    );
    assert(
      !CAMPUS_CONFIGS['RGUKT Srikakulam'].allowedBranches.includes('CHE'),
      'Srikakulam campus does not offer unverified branches (Chemical is correctly omitted)'
    );

    // Test 2: Validation Schema (Rejecting invalid branch at campus)
    console.log('\n[Suite 2] Zod Registration Security & Branch Integrity');
    const invalidReg = registerSchema.safeParse({
      fullName: 'Test Student',
      email: 'invalid@rguktsklm.ac.in',
      password: 'Password123',
      campus: 'RGUKT Srikakulam',
      branch: 'CHE', // Not offered at Srikakulam!
      academicLevel: 'B.Tech',
      currentYear: 'B.Tech-2',
      currentSemester: 'Sem-1',
    });
    assert(!invalidReg.success, 'Rejects registration with branch unoffered at selected campus');

    const validReg = registerSchema.safeParse({
      fullName: 'Valid Student',
      email: 'valid@rguktn.ac.in',
      password: 'Password123',
      campus: 'RGUKT Nuzvid',
      branch: 'ECE',
      academicLevel: 'B.Tech',
      currentYear: 'B.Tech-3',
      currentSemester: 'Sem-1',
    });
    assert(validReg.success, 'Validates accurate RGUKT student registration details');

    // Test 3: Deduplication Hash Function
    console.log('\n[Suite 3] Automated Opportunity Deduplication');
    const hash1 = computeDeduplicationHash('Project Engineer', 'BEL', 'https://bel-india.in/1');
    const hash2 = computeDeduplicationHash('  project engineer  ', 'bel', 'https://bel-india.in/1');
    const hash3 = computeDeduplicationHash('Scientist SC', 'ISRO', 'https://isro.gov.in/2');
    assert(hash1 === hash2, 'Deduplication hash is deterministic and whitespace/case insensitive');
    assert(hash1 !== hash3, 'Distinct opportunities produce unique cryptographic hashes');

    // Test 4: Database Connection and Seed
    console.log('\n[Suite 4] Database & Data Operations');
    await connectDatabase();
    await seedDatabaseIfEmpty();

    const oppCount = await Opportunity.countDocuments();
    assert(oppCount > 0, `Database contains ${oppCount} active verified opportunities`);

    const roadmapCount = await Roadmap.countDocuments();
    assert(roadmapCount >= 5, `Database contains ${roadmapCount} structured branch roadmaps`);

    // Test 5: Personalized Recommendation Engine
    console.log('\n[Suite 5] Personalized Recommendation Engine');
    const testStudent = await Student.findOne({ email: 'student@rguktn.ac.in' });
    if (testStudent) {
      const recs = await RecommendationService.getPersonalizedRecommendations(testStudent, 5);
      assert(recs.length > 0, `Recommendation engine returned ${recs.length} matched opportunities`);
      assert(
        recs.every((r) => r.isFullyEligible && r.matchScore >= 50),
        'All recommended opportunities strictly satisfy student eligibility constraints'
      );
      assert(
        recs[0].opportunity.eligibleBranches.includes('ECE') || recs[0].opportunity.eligibleBranches.includes('ALL'),
        'Top recommendation matches student major (ECE)'
      );
    } else {
      console.warn('⚠️ Test student record not found for recommendation test.');
    }

    console.log('\n----------------------------------------------------------------');
    console.log(`TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
    console.log('----------------------------------------------------------------\n');

    await disconnectDatabase();

    if (failed > 0) {
      process.exit(1);
    }
  } catch (err: any) {
    console.error('❌ Test suite failed with exception:', err);
    process.exit(1);
  }
};

runTests();

