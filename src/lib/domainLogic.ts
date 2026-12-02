import {
  Invoice,
  MatchCheckResult,
  Notice,
  Payment,
  SectionFacultyMatrix,
  Student,
  UserProfile
} from '../types';

export interface TeacherMatchInput {
  admissionNo: string;
  fullName: string;
  dob: string;
  className: string;
  parentPhone: string;
}

/**
 * Pure role-based visibility check for a Student record.
 */
export function isUserInStudentScope(user: UserProfile, student: Student): boolean {
  if (user.role === 'admin' || user.role === 'fee_dept') return true;
  if (user.role === 'hod') {
    return student.branch === (user.branch || 'Primary');
  }
  if (user.role === 'teacher') {
    return Boolean(user.assignedSections?.includes(`${student.className}-${student.sectionName}`));
  }
  if (user.role === 'parent') {
    return Boolean(user.childrenIds?.includes(student.id));
  }
  if (user.role === 'student') {
    return student.id === user.linkedStudentId;
  }
  return false;
}

/**
 * Pure audience-rule evaluator for Notice visibility across all 7 school personas.
 */
export function isNoticeVisibleForUser(
  user: UserProfile,
  notice: Notice,
  students: Student[],
  facultyMatrix: SectionFacultyMatrix[]
): boolean {
  if (user.role === 'admin' || notice.authorId === user.id) return true;
  if (notice.audienceType === 'school') return true;
  if (notice.audienceType === 'teachers') {
    return ['teacher', 'hod', 'admin'].includes(user.role);
  }
  if (notice.audienceType === 'managements') {
    return ['teacher', 'hod', 'fee_dept', 'admin'].includes(user.role);
  }
  if (notice.audienceType === 'hods') {
    return ['hod', 'admin'].includes(user.role);
  }
  if (notice.audienceType === 'fee_dept') {
    return ['fee_dept', 'admin'].includes(user.role);
  }
  if (notice.audienceType === 'branch') {
    if (user.role === 'hod' || user.role === 'teacher') {
      return notice.targetBranch === user.branch;
    }
    const myKids = students.filter(s => isUserInStudentScope(user, s));
    return myKids.some(s => s.branch === notice.targetBranch);
  }
  if (notice.audienceType === 'class') {
    const myKids = students.filter(s => isUserInStudentScope(user, s));
    return myKids.some(s => s.className === notice.targetClassName);
  }
  if (notice.audienceType === 'parents_of_class') {
    if (user.role !== 'parent') return false;
    const myKids = students.filter(s => isUserInStudentScope(user, s));
    return myKids.some(s => s.className === notice.targetClassName);
  }
  if (notice.audienceType === 'teachers_of_class') {
    if (user.role === 'parent' || user.role === 'student') return false;
    if (user.role === 'hod') {
      const branchForClass =
        notice.targetBranch ||
        (Number((notice.targetClassName || '').replace(/\D/g, '')) <= 5 ? 'Primary' : 'High School');
      return branchForClass === user.branch;
    }
    if (user.assignedSections?.some(sec => sec.startsWith(notice.targetClassName || ''))) {
      return true;
    }
    return facultyMatrix.some(
      m =>
        m.className === notice.targetClassName &&
        (m.classTeacherId === user.id || m.subjectTeachers.some(st => st.teacherId === user.id))
    );
  }
  if (notice.audienceType === 'section') {
    if (user.role === 'teacher') {
      return Boolean(user.assignedSections?.includes(notice.targetSectionKey || ''));
    }
    if (user.role === 'hod') {
      const stu = students.find(s => `${s.className}-${s.sectionName}` === notice.targetSectionKey);
      return stu ? stu.branch === user.branch : false;
    }
    const myKids = students.filter(s => isUserInStudentScope(user, s));
    return myKids.some(s => `${s.className}-${s.sectionName}` === notice.targetSectionKey);
  }
  if (notice.audienceType === 'user') {
    if (user.role === 'parent') return Boolean(user.childrenIds?.includes(notice.targetStudentId || ''));
    if (user.role === 'student') return user.linkedStudentId === notice.targetStudentId;
    if (user.role === 'teacher' && notice.category === 'Fee Alert') {
      return Boolean(user.assignedSections?.includes(notice.targetSectionKey || ''));
    }
    return notice.targetStudentId === user.id;
  }
  return false;
}

/**
 * Pure Teacher <-> Fee Dept 5-point matching verification and invoice auto-fetch.
 */
export function matchStudentFeeRecord(
  students: Student[],
  invoices: Invoice[],
  input: TeacherMatchInput
): MatchCheckResult {
  const normPhone = (val: string) => val.replace(/\D/g, '').slice(-10);
  const normStr = (val: string) => val.trim().toLowerCase();

  const byAdm = students.find(s => normStr(s.admissionNo) === normStr(input.admissionNo));
  const candidate =
    byAdm ||
    students.find(
      s => normStr(s.fullName) === normStr(input.fullName) && normStr(s.className) === normStr(input.className)
    );

  if (!candidate) {
    return {
      matched: false,
      mismatchedFields: ['No matching Admission ID or Student record found in Fee Management']
    };
  }

  const mismatchedFields: string[] = [];
  if (normStr(candidate.admissionNo) !== normStr(input.admissionNo)) mismatchedFields.push('Admission Number');
  if (normStr(candidate.fullName) !== normStr(input.fullName)) mismatchedFields.push('Full Name');
  if (candidate.dob !== input.dob) mismatchedFields.push('Date of Birth');
  if (normStr(candidate.className) !== normStr(input.className)) mismatchedFields.push('Class');
  if (normPhone(candidate.parentPhone) !== normPhone(input.parentPhone)) mismatchedFields.push('Parent Mobile Number');

  const invoice = invoices.find(i => i.studentId === candidate.id);

  return {
    matched: mismatchedFields.length === 0,
    mismatchedFields,
    student: candidate,
    invoice
  };
}

/**
 * Computes institutional fee analytics metrics and payment mode reconciliation.
 */
export function computeFeeAnalyticsSummary(invoices: Invoice[], payments: Payment[]) {
  const totalBilled = invoices.reduce((sum, i) => sum + (i.total - i.concession), 0);
  const totalDepositedFromInvoices = invoices.reduce((sum, i) => sum + i.paidAmount, 0);
  const totalDepositedFromPayments = payments.reduce((sum, p) => sum + p.amount, 0);
  const totalBalance = invoices.reduce((sum, i) => sum + i.balanceAmount, 0);

  const paidFullCount = invoices.filter(i => i.status === 'paid').length;
  const pendingCount = invoices.filter(i => i.balanceAmount > 0).length;
  const overdueActionCount = invoices.filter(i => i.status === 'overdue').length;

  const byMode = payments.reduce<Record<string, number>>((acc, p) => {
    acc[p.mode] = (acc[p.mode] || 0) + p.amount;
    return acc;
  }, {});

  return {
    totalBilled,
    totalDepositedFromInvoices,
    totalDepositedFromPayments,
    totalBalance,
    paidFullCount,
    pendingCount,
    overdueActionCount,
    byMode
  };
}
