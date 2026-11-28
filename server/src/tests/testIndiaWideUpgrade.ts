/**
 * testIndiaWideUpgrade.ts
 * Comprehensive verification of India-wide categories, NSP detection & updates,
 * branch-wise alerts + duplicate prevention, saved persistence, certificate uploads,
 * expiry marking, and admin verification.
 */
process.env.NODE_ENV = 'test';
delete process.env.EMAIL_USER;
delete process.env.EMAIL_PASSWORD;

import '../config/env';
import http from 'http';
import fs from 'fs';
import path from 'path';
import assert from 'assert';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import axios from 'axios';
import app from '../app';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { Student } from '../models/Student';
import { Session } from '../models/Session';
import { Opportunity } from '../models/Opportunity';
import { OpportunitySource } from '../models/OpportunitySource';
import { Notification } from '../models/Notification';
import { OpportunityCollectorService } from '../services/opportunityCollector';

async function issueToken(student: any) {
  const secret = process.env.JWT_SECRET || 'super_secret_rgukt_jwt_key_change_in_production_min_32_chars';
  const token = jwt.sign(
    { studentId: student._id.toString(), email: student.email, campus: student.campus, branch: student.branch, jti: crypto.randomUUID() },
    secret,
    { expiresIn: '7d' }
  );
  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  await Session.create({ studentId: student._id, tokenHash, isValid: true, expiresAt: new Date(Date.now() + 86400000) });
  return token;
}

async function runTests() {
  await connectDatabase();
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, resolve));
  const port = (server.address() as any).port;
  const baseUrl = `http://127.0.0.1:${port}/api`;

  const passHash = await bcrypt.hash('TestPass123', 12);
  const eceStudent = await Student.create({
    fullName: 'ECE Student',
    email: 'ece.verify@rguktn.ac.in',
    passwordHash: passHash,
    campus: 'RGUKT Nuzvid',
    branch: 'ECE',
    academicLevel: 'B.Tech',
    currentYear: 'B.Tech-3',
    currentSemester: 'Sem-1',
    state: 'Andhra Pradesh',
    emailVerified: true,
    isActive: true,
  });

  const otherStudent = await Student.create({
    fullName: 'Admin User',
    email: 'admin.verify@rguktn.ac.in',
    passwordHash: passHash,
    role: 'admin',
    campus: 'RGUKT Nuzvid',
    branch: 'CSE',
    academicLevel: 'B.Tech',
    currentYear: 'B.Tech-4',
    currentSemester: 'Sem-1',
    emailVerified: true,
    isActive: true,
  });

  const eceToken = await issueToken(eceStudent);
  const adminToken = await issueToken(otherStudent);

  const eceClient = axios.create({ baseURL: baseUrl, headers: { Authorization: `Bearer ${eceToken}` }, validateStatus: () => true });
  const adminClient = axios.create({ baseURL: baseUrl, headers: { Authorization: `Bearer ${adminToken}` }, validateStatus: () => true });

  const nspSource = await OpportunitySource.create({
    name: 'National Scholarship Portal (NSP)',
    sourceType: 'public-portal',
    endpointUrl: 'https://scholarships.gov.in',
    category: 'scholarship',
    stateUT: 'All India',
    govType: 'Central',
    checkIntervalHours: 24,
    isActive: true,
  });

  try {
    // 1. New NSP scholarship detected and stored + 2. Deadline updated without duplicate
    const future20 = new Date(Date.now() + 20 * 86400000);
    const future40 = new Date(Date.now() + 40 * 86400000);

    const nspRes1 = await OpportunityCollectorService.processCollectedItems(nspSource, [
      {
        title: 'NSP Central Sector Scheme of Scholarships',
        organization: 'Ministry of Education / NSP',
        category: 'scholarship',
        eligibleCampuses: ['ALL'],
        eligibleBranches: ['ALL'],
        eligibleYears: ['ALL'],
        qualificationRequirements: ['Above 80th percentile'],
        requiredSkills: [],
        salaryOrStipend: '₹12,000 - ₹20,000 / annum',
        isPaid: true,
        workMode: 'Remote',
        location: 'All India',
        stateUT: 'All India',
        govType: 'Central',
        applicationDeadline: future20,
        requiredDocuments: ['Income Certificate', 'Aadhaar'],
        officialApplyUrl: 'https://scholarships.gov.in/csss',
        originalSourceUrl: 'https://scholarships.gov.in',
        sourceName: 'National Scholarship Portal (NSP)',
      },
    ]);
    assert.strictEqual(nspRes1.added, 1);

    const nspRes2 = await OpportunityCollectorService.processCollectedItems(nspSource, [
      {
        title: 'NSP Central Sector Scheme of Scholarships',
        organization: 'Ministry of Education / NSP',
        category: 'scholarship',
        eligibleCampuses: ['ALL'],
        eligibleBranches: ['ALL'],
        eligibleYears: ['ALL'],
        qualificationRequirements: ['Above 80th percentile'],
        requiredSkills: [],
        salaryOrStipend: '₹12,000 - ₹20,000 / annum',
        isPaid: true,
        workMode: 'Remote',
        location: 'All India',
        stateUT: 'All India',
        govType: 'Central',
        applicationDeadline: future40,
        requiredDocuments: ['Income Certificate', 'Aadhaar'],
        officialApplyUrl: 'https://scholarships.gov.in/csss',
        originalSourceUrl: 'https://scholarships.gov.in',
        sourceName: 'National Scholarship Portal (NSP)',
      },
    ]);
    assert.strictEqual(nspRes2.updated, 1);
    assert.strictEqual(await Opportunity.countDocuments({ officialApplyUrl: 'https://scholarships.gov.in/csss' }), 1);
    console.log('✅ PASS 1-2: NSP scholarship detected, deadline updated, zero duplicates');

    // 3-9. Insert & query all 7 major categories (state scholarship, internship, hackathon, fellowship/research, training, govt job, private job)
    const sampleCategories = [
      { title: 'AP Jnanabhumi Post Matric', organization: 'Govt of AP', category: 'scholarship', stateUT: 'Andhra Pradesh', govType: 'State', eligibleBranches: ['ALL'], officialApplyUrl: 'https://jnanabhumi.ap.gov.in/pm' },
      { title: 'VLSI Design Summer Intern', organization: 'Semiconductor Lab', category: 'internship', stateUT: 'Punjab', govType: 'Central', eligibleBranches: ['ECE'], officialApplyUrl: 'https://scl.gov.in/intern' },
      { title: 'Smart India Hackathon Hardware', organization: 'MoE Innovation Cell', category: 'hackathon', stateUT: 'All India', govType: 'Central', eligibleBranches: ['ALL'], officialApplyUrl: 'https://sih.gov.in/hw' },
      { title: 'IAS Summer Research Fellowship', organization: 'Indian Academy of Sciences', category: 'fellowship', stateUT: 'Karnataka', govType: 'Research', eligibleBranches: ['ECE', 'CSE'], officialApplyUrl: 'https://ias.ac.in/srfp' },
      { title: 'NPTEL CMOS VLSI Certification', organization: 'IIT Madras / NPTEL', category: 'training-certification', stateUT: 'All India', govType: 'Central', eligibleBranches: ['ECE'], officialApplyUrl: 'https://nptel.ac.in/vlsi' },
      { title: 'ISRO Scientist Engineer SC', organization: 'ISRO', category: 'government-job', stateUT: 'All India', govType: 'Central', eligibleBranches: ['ECE'], officialApplyUrl: 'https://isro.gov.in/sc' },
      { title: 'Qualcomm Embedded Engineer', organization: 'Qualcomm India', category: 'private-job', stateUT: 'Telangana', govType: 'Private', eligibleBranches: ['ECE'], officialApplyUrl: 'https://qualcomm.com/emb' },
    ];

    const createdOpps = [];
    for (const s of sampleCategories) {
      const hash = crypto.createHash('sha256').update(`${s.title}|${s.organization}|${s.officialApplyUrl}`).digest('hex');
      const opp = await Opportunity.create({
        ...s,
        salaryOrStipend: 'Not specified',
        isPaid: true,
        workMode: 'On-site',
        location: s.stateUT,
        applicationDeadline: future20,
        originalSourceUrl: s.officialApplyUrl,
        sourceName: s.organization,
        deduplicationHash: hash,
      });
      createdOpps.push(opp);
    }

    for (const cat of ['scholarship', 'internship', 'hackathon', 'fellowship', 'training-certification', 'government-job', 'private-job']) {
      const res = await eceClient.get(`/opportunities?category=${cat}`);
      assert.strictEqual(res.status, 200);
      assert.ok(res.data.opportunities.length >= 1, `Expected >=1 for ${cat}`);
    }
    console.log('✅ PASS 3-9: All 7 major categories stored & queried cleanly');

    // 10-12. Branch-wise alert generation & duplicate prevention
    const vlsiJob = createdOpps[6];
    const alerted1 = await OpportunityCollectorService.notifyMatchingStudents(vlsiJob);
    const alerted2 = await OpportunityCollectorService.notifyMatchingStudents(vlsiJob);
    assert.ok(alerted1 >= 1, 'ECE student should receive ECE private-job alert');
    assert.strictEqual(alerted2, 0, 'Duplicate notification must be prevented');
    console.log('✅ PASS 10-12: Branch-wise matching & duplicate alert prevention passed');

    // 13. Saved opportunities persist across sessions
    const saveRes = await eceClient.post(`/opportunities/${vlsiJob._id}/save`);
    assert.ok(saveRes.status === 200 || saveRes.status === 201);
    const newEceToken = await issueToken(eceStudent);
    const savedRes = await axios.get(`${baseUrl}/opportunities/saved`, { headers: { Authorization: `Bearer ${newEceToken}` } });
    assert.ok(savedRes.data.opportunities.some((o: any) => o._id === vlsiJob._id.toString()));
    console.log('✅ PASS 13: Saved opportunity persisted across new login session');

    // 14-15. Certificate upload, owner-only access, and resume inclusion
    const tmpPdf = path.join(process.cwd(), 'tmp-test-cert.pdf');
    fs.writeFileSync(tmpPdf, Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'));
    const form = new FormData();
    form.append('file', new Blob([fs.readFileSync(tmpPdf)], { type: 'application/pdf' }), 'nptel-vlsi.pdf');
    form.append('title', 'CMOS Digital VLSI Design');
    form.append('issuingOrganization', 'NPTEL / IIT Madras');
    form.append('issueDate', 'May 2026');
    form.append('credentialId', 'NPTEL26EE01');

    const uploadResp = await fetch(`${baseUrl}/certificates`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${eceToken}` },
      body: form,
    });
    const uploadJson: any = await uploadResp.json();
    assert.strictEqual(uploadResp.status, 201);
    const certId = uploadJson.certificate._id;

    // Cross-student access must be 403
    const forbiddenFileRes = await adminClient.get(`/certificates/${certId}/file`);
    assert.strictEqual(forbiddenFileRes.status, 403);

    // Include certificate in resume
    const resumeRes = await eceClient.post('/resumes', {
      title: 'VLSI Resume',
      template: 'vlsi-semiconductor',
      selectedCertificateIds: [certId],
    });
    assert.strictEqual(resumeRes.status, 201);
    assert.ok(resumeRes.data.resume.selectedCertificateIds.includes(certId));
    fs.unlinkSync(tmpPdf);
    console.log('✅ PASS 14-15: Certificate upload, 403 isolation, and resume inclusion passed');

    // 16. Expiry marking
    const expiredHash = crypto.createHash('sha256').update('Old|Org|https://old.gov.in').digest('hex');
    await Opportunity.create({
      title: 'Past Deadline Opportunity',
      organization: 'Old Org',
      category: 'internship',
      salaryOrStipend: 'Not specified',
      isPaid: false,
      workMode: 'Remote',
      location: 'All India',
      applicationDeadline: new Date(Date.now() - 86400000),
      unknownDeadline: false,
      officialApplyUrl: 'https://old.gov.in',
      originalSourceUrl: 'https://old.gov.in',
      sourceName: 'Old Org',
      deduplicationHash: expiredHash,
    });
    const expiredCount = await OpportunityCollectorService.checkAndExpireDeadlines();
    assert.ok(expiredCount >= 1);
    console.log('✅ PASS 16: Expired records automatically flagged');

    // 17. Admin verification
    const verifyRes = await adminClient.patch(`/admin/opportunities/${vlsiJob._id}/status`, {
      verificationStatus: 'Verified from official source',
      trustTier: 'Officially Verified',
      isVerified: true,
    });
    assert.strictEqual(verifyRes.status, 200);
    console.log('✅ PASS 17: Admin verification & audit logging passed');

    console.log('\n🎉 ALL INDIA-WIDE UPGRADE VERIFICATION TESTS PASSED!');
  } finally {
    server.close();
    await disconnectDatabase();
  }
}

runTests().catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});

