import '../config/env';
import assert from 'assert';
import http from 'http';
import { connectDatabase, disconnectDatabase } from '../config/db';
import app from '../app';
import { Opportunity } from '../models/Opportunity';
import { OpportunitySource } from '../models/OpportunitySource';
import { Student } from '../models/Student';
import { Session } from '../models/Session';
import { OpportunityCollectorService, computeDeduplicationHash } from '../services/opportunityCollector';
import { fetchUnstopOpportunities, fetchDevfolioHackathons } from '../fetchers/apiAndFeedFetcher';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';

async function runTests() {
  process.env.NODE_ENV = 'test';
  await connectDatabase();

  try {
    console.log('\n🧪 TEST 1: Live External Fetch - Unstop Hackathons API');
    const unstopSrc = await OpportunitySource.create({
      name: 'Unstop Hackathons (Official API)',
      sourceType: 'official-api',
      endpointUrl: 'https://unstop.com/api/public/opportunity/search-result?opportunity=hackathons&per_page=5&oppstatus=open',
      category: 'hackathon',
      stateUT: 'All India',
      govType: 'Private',
      checkIntervalHours: 3,
      isActive: true,
    });
    const unstopItems = await fetchUnstopOpportunities(unstopSrc);
    assert.ok(unstopItems.length > 0, 'Expected real hackathons from Unstop API');
    console.log(`✅ PASS 1: Fetched ${unstopItems.length} real hackathons from Unstop API (sample: "${unstopItems[0].title}")`);

    console.log('\n🧪 TEST 2: Live External Fetch - Devfolio Hackathons');
    const devfolioSrc = await OpportunitySource.create({
      name: 'Devfolio Open Hackathons',
      sourceType: 'official-api',
      endpointUrl: 'https://devfolio.co/hackathons',
      category: 'hackathon',
      stateUT: 'All India',
      govType: 'Private',
      checkIntervalHours: 3,
      isActive: true,
    });
    const devfolioItems = await fetchDevfolioHackathons(devfolioSrc);
    assert.ok(devfolioItems.length > 0, 'Expected real hackathons from Devfolio');
    console.log(`✅ PASS 2: Fetched ${devfolioItems.length} real hackathons from Devfolio (sample: "${devfolioItems[0].title}")`);

    console.log('\n🧪 TEST 3: DB Insertion, Validation, XSS Sanitization & Duplicate Detection');
    const badAndGood = [
      ...unstopItems.slice(0, 3),
      {
        ...unstopItems[0],
        title: '<script>alert(1)</script>Malicious Listing',
        officialApplyUrl: 'javascript:alert(1)', // must be rejected
      },
    ];
    const res1 = await OpportunityCollectorService.processCollectedItems(unstopSrc, badAndGood);
    assert.strictEqual(res1.added, 3, 'Expected 3 valid items inserted');
    assert.strictEqual(res1.invalidRejected, 1, 'Expected 1 javascript: URL rejected');

    // Re-process same 3 items -> should skip all 3 as duplicates
    const res2 = await OpportunityCollectorService.processCollectedItems(unstopSrc, unstopItems.slice(0, 3));
    assert.strictEqual(res2.added, 0, 'Expected 0 added on duplicate run');
    assert.strictEqual(res2.skipped, 3, 'Expected 3 duplicates skipped');
    console.log('✅ PASS 3: Inserted 3, rejected 1 unsafe URL, skipped 3 duplicates on re-run');

    console.log('\n🧪 TEST 4: Update Detection & Expiry Detection');
    const modifiedItem = { ...unstopItems[0], salaryOrStipend: '₹1,00,000 Grand Prize' };
    const res3 = await OpportunityCollectorService.processCollectedItems(unstopSrc, [modifiedItem]);
    assert.strictEqual(res3.updated, 1, 'Expected 1 item updated when stipend/prize changed');

    // Force an opportunity deadline into the past and verify checkAndExpireDeadlines()
    const hash0 = computeDeduplicationHash(unstopItems[0].title, unstopItems[0].organization, unstopItems[0].officialApplyUrl);
    await Opportunity.updateOne(
      { deduplicationHash: hash0 },
      { $set: { applicationDeadline: new Date(Date.now() - 86400000), unknownDeadline: false } }
    );
    const expiredCount = await OpportunityCollectorService.checkAndExpireDeadlines();
    assert.ok(expiredCount >= 1, 'Expected checkAndExpireDeadlines to flag past-deadline item as Expired');
    console.log('✅ PASS 4: Change tracking updated 1 item & expiry check flagged past-deadline item');

    console.log('\n🧪 TEST 5: Role-Based Authorization on Admin Sync Endpoints');
    const passwordHash = await bcrypt.hash('TestPass@123', 10);
    const studentUser = await Student.create({
      fullName: 'Test Student',
      email: '2010011111@rguktn.ac.in',
      studentId: 'N2010011111',
      passwordHash,
      campus: 'RGUKT Nuzvid',
      branch: 'ECE',
      currentYear: 'B.Tech-3',
      role: 'student',
      emailVerified: true,
      isActive: true,
    });

    const token = jwt.sign(
      { id: studentUser._id.toString(), email: studentUser.email, role: 'student', jti: crypto.randomUUID() },
      process.env.JWT_SECRET || 'rgukt_test_secret',
      { expiresIn: '1h' }
    );
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    await Session.create({
      studentId: studentUser._id,
      tokenHash,
      expiresAt: new Date(Date.now() + 3600000),
      isActive: true,
    });

    const server = http.createServer(app);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const port = (server.address() as any).port;
    const baseUrl = `http://127.0.0.1:${port}`;

    try {
      const syncAdminRes = await fetch(`${baseUrl}/api/admin/sync`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.strictEqual(syncAdminRes.status, 403, 'Student must get 403 on POST /api/admin/sync');

      const retryAdminRes = await fetch(`${baseUrl}/api/admin/sync/retry-failed`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.strictEqual(retryAdminRes.status, 403, 'Student must get 403 on POST /api/admin/sync/retry-failed');

      const oppSyncRes = await fetch(`${baseUrl}/api/opportunities/sync`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.strictEqual(oppSyncRes.status, 403, 'Student must get 403 on POST /api/opportunities/sync');

      const oppsApiRes = await fetch(`${baseUrl}/api/opportunities?limit=10`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      assert.strictEqual(oppsApiRes.status, 200);
      const oppsJson: any = await oppsApiRes.json();
      assert.ok(oppsJson.opportunities.length >= 2, 'Expected persisted non-expired opportunities from API');
      console.log('✅ PASS 5: Admin sync routes enforce 403 for students & /api/opportunities returns persisted records');
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }

    console.log('\n🎉 ALL 5 REAL-TIME COLLECTOR & API INTEGRATION TESTS PASSED!\n');
  } finally {
    await disconnectDatabase();
  }
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
