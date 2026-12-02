import {
  CLASSES,
  DEMO_USERS,
  INITIAL_AUDIT_LOGS,
  INITIAL_NOTICE_RULES,
  INITIAL_PERMISSIONS,
  SECTIONS,
  generateFacultyMatrix,
  generateInitialInvoicesAndPayments,
  generateSyntheticStudents
} from '../lib/mockData';
import {
  computeFeeAnalyticsSummary,
  isNoticeVisibleForUser,
  isUserInStudentScope,
  matchStudentFeeRecord
} from '../lib/domainLogic';
import { Notice } from '../types';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

function assertEqual<T>(actual: T, expected: T, label?: string) {
  if (actual !== expected) {
    throw new Error(`${label ? `${label}: ` : ''}Expected ${String(expected)}, got ${String(actual)}`);
  }
}

function assertArraysEqual<T>(actual: T[], expected: T[], label?: string) {
  if (actual.length !== expected.length || actual.some((v, i) => v !== expected[i])) {
    throw new Error(`${label ? `${label}: ` : ''}Expected [${expected.join(', ')}], got [${actual.join(', ')}]`);
  }
}

let passed = 0;
let failed = 0;

function runTest(name: string, fn: () => void) {
  try {
    fn();
    passed += 1;
    console.log(`  PASS  ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  FAIL  ${name}`);
    console.error('       ', err instanceof Error ? err.message : err);
  }
}

console.log('\nCampusly Automated Domain & Security Verification\n' + '='.repeat(52));

const students = generateSyntheticStudents();
const { invoices, payments } = generateInitialInvoicesAndPayments(students);
const facultyMatrix = generateFacultyMatrix();

runTest('1. Synthetic seed generates 452 students & 452 1:1 invoices with 0 orphans', () => {
  assertEqual(students.length, 452, 'student count');
  assertEqual(invoices.length, 452, 'invoice count');
  const studentIds = new Set(students.map(s => s.id));
  for (const inv of invoices) {
    assert(studentIds.has(inv.studentId), `Orphaned invoice ${inv.id}`);
  }
  const lateJoiners = students.filter(s => s.isLateJoiner && !s.feeMatched);
  assertEqual(lateJoiners.length, 2, 'Expected 2 unlinked late joiners');
});

runTest('2. Finance analytics & deposit channels reconcile exact paisa/rupee totals', () => {
  const analytics = computeFeeAnalyticsSummary(invoices, payments);
  assertEqual(analytics.totalDepositedFromInvoices, analytics.totalDepositedFromPayments);
  assertEqual(analytics.totalBilled, analytics.totalDepositedFromInvoices + analytics.totalBalance);
  const modeSum = Object.values(analytics.byMode).reduce((a, b) => a + b, 0);
  assertEqual(modeSum, analytics.totalDepositedFromPayments);
  assert(analytics.paidFullCount > 0 && analytics.pendingCount > 0 && analytics.overdueActionCount > 0, 'Analytics buckets missing');
});

runTest('3. HOD branch scoping strictly isolates Primary (1-5) vs High School (6-10)', () => {
  const primarySeen = students.filter(s => isUserInStudentScope(DEMO_USERS.hod, s));
  const highSeen = students.filter(s => isUserInStudentScope(DEMO_USERS.hod_high, s));
  assert(primarySeen.length > 0 && highSeen.length > 0, 'Branch student buckets empty');
  assert(primarySeen.every(s => s.branch === 'Primary' && s.grade <= 5), 'Primary HOD saw High School student');
  assert(highSeen.every(s => s.branch === 'High School' && s.grade >= 6), 'High School HOD saw Primary student');
  assertEqual(primarySeen.length + highSeen.length, students.length);
});

runTest('4. Faculty matrix maps every Class 1-10 x A-C section with 1 Class Teacher + 6 Subject Teachers', () => {
  assertEqual(facultyMatrix.length, CLASSES.length * SECTIONS.length);
  for (const sec of facultyMatrix) {
    assert(sec.classTeacherName.length > 0, `Missing Class Teacher for ${sec.sectionKey}`);
    assert(sec.classTeacherPhone.length > 0, `Missing Class Teacher phone for ${sec.sectionKey}`);
    assertEqual(sec.subjectTeachers.length, 6, `Expected 6 subject teachers in ${sec.sectionKey}`);
    const uniqueSubjects = new Set(sec.subjectTeachers.map(t => t.subject));
    assertEqual(uniqueSubjects.size, 6, `Duplicate subjects in ${sec.sectionKey}`);
  }
});

runTest('5. Fee Dept <-> Teacher 5-point matching passes exact late joiner & catches mismatches', () => {
  const late = students.find(s => s.isLateJoiner && !s.feeMatched);
  assert(late, 'Expected unlinked late joiner in seed');

  const ok = matchStudentFeeRecord(students, invoices, {
    admissionNo: late.admissionNo,
    fullName: late.fullName,
    dob: late.dob,
    className: late.className,
    parentPhone: late.parentPhone
  });
  assertEqual(ok.matched, true);
  assertEqual(ok.mismatchedFields.length, 0);
  assertEqual(ok.invoice?.studentId, late.id);

  const badPhoneAndDob = matchStudentFeeRecord(students, invoices, {
    admissionNo: late.admissionNo,
    fullName: late.fullName,
    dob: '2010-01-01',
    className: late.className,
    parentPhone: '+91 90000 00000'
  });
  assertEqual(badPhoneAndDob.matched, false);
  assert(badPhoneAndDob.mismatchedFields.includes('Date of Birth'), 'Expected DOB mismatch');
  assert(badPhoneAndDob.mismatchedFields.includes('Parent Mobile Number'), 'Expected Phone mismatch');
});

runTest('6. HOD separate notices isolate Class Parents-Only vs Class Teachers-Only', () => {
  const parentsNotice: Notice = {
    id: 'test-not-p',
    authorId: DEMO_USERS.hod.id,
    authorName: DEMO_USERS.hod.fullName,
    authorRole: 'hod',
    title: 'Class 5 PTM Notice',
    body: 'Parents only briefing.',
    category: 'Academic',
    audienceType: 'parents_of_class',
    audienceTargetName: 'Class 5 Parents Only',
    targetBranch: 'Primary',
    targetClassName: 'Class 5',
    pinned: false,
    createdAt: new Date().toISOString(),
    readCount: 1,
    totalTargetCount: 45
  };

  assertEqual(isNoticeVisibleForUser(DEMO_USERS.parent, parentsNotice, students, facultyMatrix), true);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.teacher, parentsNotice, students, facultyMatrix), false);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.student, parentsNotice, students, facultyMatrix), false);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.hod_high, parentsNotice, students, facultyMatrix), false);

  const hsTeachersNotice: Notice = {
    ...parentsNotice,
    id: 'test-not-t',
    authorId: DEMO_USERS.hod_high.id,
    audienceType: 'teachers_of_class',
    audienceTargetName: 'Class 10 Teachers Only',
    targetBranch: 'High School',
    targetClassName: 'Class 10'
  };

  assertEqual(isNoticeVisibleForUser(DEMO_USERS.hod_high, hsTeachersNotice, students, facultyMatrix), true);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.admin, hsTeachersNotice, students, facultyMatrix), true);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.hod, hsTeachersNotice, students, facultyMatrix), false);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.parent, hsTeachersNotice, students, facultyMatrix), false);
});

runTest('7. Admin management notices & Direct Connect student targeting enforce boundaries', () => {
  const mgmtNotice: Notice = {
    id: 'test-not-mgmt',
    authorId: DEMO_USERS.admin.id,
    authorName: DEMO_USERS.admin.fullName,
    authorRole: 'admin',
    title: 'All Management Review',
    body: 'Principals, HODs, Teachers, and Fee Dept only.',
    category: 'General',
    audienceType: 'managements',
    audienceTargetName: 'All Managements',
    pinned: true,
    createdAt: new Date().toISOString(),
    readCount: 1,
    totalTargetCount: 24
  };

  assertEqual(isNoticeVisibleForUser(DEMO_USERS.hod, mgmtNotice, students, facultyMatrix), true);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.teacher, mgmtNotice, students, facultyMatrix), true);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.fee_dept, mgmtNotice, students, facultyMatrix), true);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.parent, mgmtNotice, students, facultyMatrix), false);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.student, mgmtNotice, students, facultyMatrix), false);

  const c9cStudent = students.find(s => s.className === 'Class 9' && s.sectionName === 'C');
  assert(c9cStudent, 'Expected Class 9-C student');
  const directNotice: Notice = {
    ...mgmtNotice,
    id: 'test-not-direct',
    category: 'Private Mention',
    audienceType: 'user',
    audienceTargetName: `Direct Connect: ${c9cStudent.fullName}`,
    targetClassName: 'Class 9',
    targetSectionKey: 'Class 9-C',
    targetStudentId: c9cStudent.id
  };
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.admin, directNotice, students, facultyMatrix), true);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.parent, directNotice, students, facultyMatrix), false);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.student, directNotice, students, facultyMatrix), false);
  assertEqual(isNoticeVisibleForUser(DEMO_USERS.teacher, directNotice, students, facultyMatrix), false);
});

runTest('8. RBAC matrix enforces Student Portal read-only & Fee Dept finance segregation', () => {
  const studentRules = INITIAL_PERMISSIONS.filter(p => p.role === 'student');
  const allowedStudent = studentRules.filter(p => p.allowed).map(p => `${p.resource}:${p.action}`).sort();
  assertArraysEqual(allowedStudent, ['invoices:view', 'notices:view', 'students:view'], 'Student read-only permissions');

  const teacherCanRecordPay = INITIAL_PERMISSIONS.find(
    p => p.role === 'teacher' && p.resource === 'payments' && p.action === 'record'
  )?.allowed;
  const feeDeptCanRecordPay = INITIAL_PERMISSIONS.find(
    p => p.role === 'fee_dept' && p.resource === 'payments' && p.action === 'record'
  )?.allowed;
  assertEqual(teacherCanRecordPay, false);
  assertEqual(feeDeptCanRecordPay, true);

  assert(INITIAL_NOTICE_RULES.some(r => r.senderRole === 'admin' && r.audienceType === 'managements' && r.allowed), 'Missing admin managements notice rule');
  assert(INITIAL_AUDIT_LOGS.length >= 3, 'Expected initial audit log entries');
});

console.log('='.repeat(52));
console.log(`Summary: ${passed} passed, ${failed} failed\n`);

if (failed > 0) {
  throw new Error(`${failed} verification test(s) failed.`);
}
