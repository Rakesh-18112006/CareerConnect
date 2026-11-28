/**
 * checkStudentMigration.ts
 * Non-destructive migration inspection script:
 * - Inspects existing MongoDB Atlas student records
 * - Reports duplicate Student IDs, duplicate emails, and missing/invalid formats
 * - Never deletes or overwrites student records
 */
import '../config/env';
import { connectDatabase, disconnectDatabase } from '../config/db';
import { Student } from '../models/Student';
import { validateRguktIdentity } from '../services/rguktIdentityService';

async function runMigrationAudit() {
  await connectDatabase();
  try {
    const students = await Student.find({}).select('fullName email studentId emailVerified isActive createdAt').lean();
    console.log(`\n=== RGUKT STUDENT MIGRATION REPORT (Total records: ${students.length}) ===`);

    const byEmail = new Map<string, any[]>();
    const byStudentId = new Map<string, any[]>();
    const missingStudentId: any[] = [];
    const mismatchedIdentity: any[] = [];

    for (const s of students) {
      const emailKey = (s.email || '').toLowerCase().trim();
      byEmail.set(emailKey, [...(byEmail.get(emailKey) || []), s]);

      if (!s.studentId || !s.studentId.trim()) {
        missingStudentId.push(s);
      } else {
        const sidKey = s.studentId.toUpperCase().trim();
        byStudentId.set(sidKey, [...(byStudentId.get(sidKey) || []), s]);

        const check = validateRguktIdentity(emailKey, sidKey);
        if (!check.valid) {
          mismatchedIdentity.push({ email: s.email, studentId: s.studentId, reason: check.message });
        }
      }
    }

    const dupEmails = [...byEmail.entries()].filter(([, list]) => list.length > 1);
    const dupSids = [...byStudentId.entries()].filter(([, list]) => list.length > 1);

    console.log(`Duplicate emails: ${dupEmails.length}`);
    console.log(`Duplicate Student IDs: ${dupSids.length}`);
    console.log(`Accounts missing Student ID: ${missingStudentId.length}`);
    console.log(`Accounts with non-standard RGUKT email/ID match: ${mismatchedIdentity.length}`);

    if (dupSids.length === 0 && dupEmails.length === 0) {
      await Student.syncIndexes();
      console.log('✅ Unique indexes on email & studentId synced safely.');
    } else {
      console.warn('⚠️ Resolve duplicate records via Admin review before enforcing unique indexes.');
    }
  } finally {
    await disconnectDatabase();
  }
}

runMigrationAudit().catch((err) => {
  console.error('❌ Migration audit failed:', err.message);
  process.exit(1);
});

