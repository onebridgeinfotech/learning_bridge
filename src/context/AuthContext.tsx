import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { 
  UserProfile, 
  AppRole, 
  Student, 
  Invoice, 
  Payment, 
  Notice, 
  Complaint, 
  NotificationItem, 
  PermissionRow, 
  NoticeRuleRow, 
  SchoolSettings,
  HomeworkItem,
  StudentRemark,
  ExamScheduleItem,
  MarkRecord,
  MatchCheckResult,
  SectionFacultyMatrix,
  AuditLogEntry,
  BusRoute,
  BusStop,
  StudentBusAssignment,
  BusTrip,
  BusTripShift,
  BusAttendanceRecord,
  BusAttendanceStatus
} from '../types';
import { 
  DEMO_USERS, 
  CLASSES,
  INITIAL_SCHOOL_SETTINGS, 
  generateSyntheticStudents, 
  generateInitialInvoicesAndPayments,
  INITIAL_NOTICES, 
  INITIAL_COMPLAINTS, 
  INITIAL_NOTIFICATIONS, 
  INITIAL_PERMISSIONS, 
  INITIAL_NOTICE_RULES,
  INITIAL_FEE_STRUCTURES,
  INITIAL_HOMEWORK,
  INITIAL_REMARKS,
  INITIAL_EXAMS,
  INITIAL_MARKS,
  generateFacultyMatrix,
  INITIAL_AUDIT_LOGS,
  INITIAL_BUS_ROUTES,
  generateInitialBusAssignments,
  generateInitialBusTripsAndAttendance
} from '../lib/mockData';
import {
  TeacherMatchInput,
  computeStudentFeeTotal,
  reconcileInvoiceTransportToggle,
  isUserInStudentScope,
  isNoticeVisibleForUser,
  matchStudentFeeRecord
} from '../lib/domainLogic';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
export type { TeacherMatchInput };
import confetti from 'canvas-confetti';

const STORAGE_PREFIX = 'classbridge_v1_';

export interface FeeMasterStudentPayload {
  admissionNo: string;
  fullName: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  className: string;
  sectionName: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  isLateJoiner: boolean;
  concession?: number;
  concessionReason?: string;
  initialPaidAmount?: number;
  initialPayMode?: 'Cash' | 'UPI' | 'Cheque' | 'Bank Transfer';
  initialPayRef?: string;
  usesBus?: boolean;
  busId?: string | null;
  stopId?: string | null;
}

export interface CreateBusRoutePayload {
  busNumber: string;
  registrationNo: string;
  routeName: string;
  capacity: number;
  driverName: string;
  driverPhone: string;
  attendantName: string;
  attendantPhone: string;
  annualFee: number;
  stops: Array<{
    stopName: string;
    pickupTime: string;
    dropTime: string;
    lat: number;
    lng: number;
  }>;
}

interface AuthContextType {
  currentUser: UserProfile;
  activeRole: AppRole;
  isAuthenticated: boolean;
  motionEnabled: boolean;
  setMotionEnabled: (enabled: boolean) => void;
  loginDemoRole: (role: AppRole, subKey?: string) => void;
  loginWithCredentials: (
    portalGroup: 'family' | 'teacher' | 'fee_dept' | 'leadership' | 'bus_staff',
    identifier: string,
    passcode: string,
    specificSubRole?: string
  ) => { ok: boolean; error?: string };
  logout: () => void;
  switchRole: (role: AppRole, subKey?: string) => void;
  students: Student[];
  invoices: Invoice[];
  payments: Payment[];
  notices: Notice[];
  complaints: Complaint[];
  notifications: NotificationItem[];
  homework: HomeworkItem[];
  remarks: StudentRemark[];
  exams: ExamScheduleItem[];
  marks: MarkRecord[];
  permissions: PermissionRow[];
  noticeRules: NoticeRuleRow[];
  facultyMatrix: SectionFacultyMatrix[];
  auditLogs: AuditLogEntry[];
  busRoutes: BusRoute[];
  busAssignments: StudentBusAssignment[];
  busTrips: BusTrip[];
  busAttendance: BusAttendanceRecord[];
  schoolSettings: SchoolSettings;
  feeStructures: typeof INITIAL_FEE_STRUCTURES;
  selectedChildId: string;
  setSelectedChildId: (id: string) => void;
  hasPermission: (resource: string, action: string) => boolean;
  isStudentInScope: (student: Student) => boolean;
  isNoticeVisibleToMe: (notice: Notice) => boolean;
  toggleHomeworkCompletion: (homeworkId: string, studentId: string) => void;
  recordPayment: (invoiceId: string, amount: number, mode: 'Cash' | 'UPI' | 'Cheque' | 'Bank Transfer', reference: string, notes?: string) => Payment;
  createNotice: (title: string, body: string, category: Notice['category'], audienceType: Notice['audienceType'], targetName: string, pinned?: boolean, targetMeta?: { branch?: 'Primary' | 'High School'; className?: string; sectionKey?: string; studentId?: string }) => void;
  replyNotice: (noticeId: string, body: string) => void;
  markNoticeRead: (noticeId: string) => void;
  createComplaint: (studentId: string, category: Complaint['category'], subject: string, message: string) => void;
  replyComplaint: (complaintId: string, message: string) => void;
  resolveComplaint: (complaintId: string) => void;
  escalateComplaint: (complaintId: string) => void;
  updateSchoolSettings: (settings: Partial<SchoolSettings>) => void;
  updatePermission: (role: AppRole, resource: string, action: string, allowed: boolean) => void;
  updateNoticeRule: (senderRole: AppRole, audienceType: string, allowed: boolean) => void;
  markAllNotificationsRead: () => void;
  createFeeMasterStudent: (payload: FeeMasterStudentPayload) => { student: Student; invoice: Invoice; payment?: Payment };
  matchStudentWithFeeDept: (input: TeacherMatchInput) => MatchCheckResult;
  completeTeacherStudentPortal: (studentId: string, rollNo: number, bloodGroup: string) => void;
  sendBulkFeeNotice: (invoiceIds: string[], title: string, message: string) => { notifiedParents: number; notifiedTeachers: number; totalDues: number };
  createHomework: (sectionKey: string, subject: string, title: string, description: string, dueDate: string) => void;
  addStudentRemark: (studentId: string, subject: string, severity: StudentRemark['severity'], note: string) => void;
  upsertStudentMark: (studentId: string, examTitle: string, subject: string, score: number, maxMarks: number) => void;
  addBusRoute: (payload: CreateBusRoutePayload) => BusRoute;
  updateBusRoute: (busId: string, updates: Partial<Omit<BusRoute, 'id' | 'stops'>> & { stops?: BusStop[] }) => void;
  assignStudentToBus: (studentId: string, busId: string | null, stopId: string | null) => void;
  toggleStudentBusFacility: (studentId: string, usesBus: boolean, reason?: string, busId?: string | null, stopId?: string | null) => void;
  startBusTrip: (busId: string, shift: BusTripShift, coords?: { lat: number; lng: number }) => BusTrip;
  updateBusLivePosition: (tripId: string, lat: number, lng: number, speedKmh?: number, heading?: number) => void;
  completeBusTrip: (tripId: string) => void;
  markBusAttendance: (studentId: string, shift: BusTripShift, status: BusAttendanceStatus, note?: string) => void;
  bulkMarkStopDropped: (busId: string, stopId: string, shift: BusTripShift) => void;
  markStudentLeftEarly: (studentId: string, note?: string) => void;
  resetDemoData: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function loadFromStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // Fallback to clean seed
  }
  return fallback();
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialBundle = useMemo(() => {
    const seededStudents = generateSyntheticStudents();
    const { invoices: seededInvoices, payments: seededPayments } = generateInitialInvoicesAndPayments(seededStudents);
    const seededAssignments = generateInitialBusAssignments(seededStudents, INITIAL_BUS_ROUTES);
    const { trips: seededTrips, attendance: seededAttendance } = generateInitialBusTripsAndAttendance(
      seededStudents,
      seededAssignments
    );
    return { seededStudents, seededInvoices, seededPayments, seededAssignments, seededTrips, seededAttendance };
  }, []);

  const [currentUser, setCurrentUser] = useState<UserProfile>(() => {
    const saved = localStorage.getItem(STORAGE_PREFIX + 'user_key');
    return (saved && DEMO_USERS[saved]) ? DEMO_USERS[saved] : DEMO_USERS.parent;
  });
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    return localStorage.getItem(STORAGE_PREFIX + 'authenticated') === 'true';
  });
  const [motionEnabled, setMotionEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem(STORAGE_PREFIX + 'motion');
    return saved === null ? true : saved === 'true';
  });

  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(() => loadFromStorage('settings', () => INITIAL_SCHOOL_SETTINGS));
  const [students, setStudents] = useState<Student[]>(() => loadFromStorage('students', () => initialBundle.seededStudents));
  const [invoices, setInvoices] = useState<Invoice[]>(() => loadFromStorage('invoices', () => initialBundle.seededInvoices));
  const [payments, setPayments] = useState<Payment[]>(() => loadFromStorage('payments', () => initialBundle.seededPayments));
  const [notices, setNotices] = useState<Notice[]>(() => loadFromStorage('notices', () => INITIAL_NOTICES));
  const [complaints, setComplaints] = useState<Complaint[]>(() => loadFromStorage('complaints', () => INITIAL_COMPLAINTS));
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => loadFromStorage('notifications', () => INITIAL_NOTIFICATIONS));
  const [homework, setHomework] = useState<HomeworkItem[]>(() => loadFromStorage('homework', () => INITIAL_HOMEWORK));
  const [remarks, setRemarks] = useState<StudentRemark[]>(() => loadFromStorage('remarks', () => INITIAL_REMARKS));
  const [exams, setExams] = useState<ExamScheduleItem[]>(() => loadFromStorage('exams', () => INITIAL_EXAMS));
  const [marks, setMarks] = useState<MarkRecord[]>(() => loadFromStorage('marks', () => INITIAL_MARKS));
  const [permissions, setPermissions] = useState<PermissionRow[]>(() => loadFromStorage('permissions', () => INITIAL_PERMISSIONS));
  const [noticeRules, setNoticeRules] = useState<NoticeRuleRow[]>(() => loadFromStorage('notice_rules', () => INITIAL_NOTICE_RULES));
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => loadFromStorage('audit_logs', () => INITIAL_AUDIT_LOGS));
  const [busRoutes, setBusRoutes] = useState<BusRoute[]>(() => loadFromStorage('bus_routes', () => INITIAL_BUS_ROUTES));
  const [busAssignments, setBusAssignments] = useState<StudentBusAssignment[]>(() => loadFromStorage('bus_assignments', () => initialBundle.seededAssignments));
  const [busTrips, setBusTrips] = useState<BusTrip[]>(() => loadFromStorage('bus_trips', () => initialBundle.seededTrips));
  const [busAttendance, setBusAttendance] = useState<BusAttendanceRecord[]>(() => loadFromStorage('bus_attendance', () => initialBundle.seededAttendance));

  const facultyMatrix = useMemo(() => generateFacultyMatrix(), []);

  const [selectedChildId, setSelectedChildId] = useState<string>('stu-05a-01');

  // Persist every entity cleanly
  useEffect(() => {
    const key = currentUser.role === 'hod' && currentUser.branch === 'High School' ? 'hod_high' : currentUser.role;
    localStorage.setItem(STORAGE_PREFIX + 'user_key', key);
  }, [currentUser]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'authenticated', String(isAuthenticated)); }, [isAuthenticated]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'motion', String(motionEnabled)); }, [motionEnabled]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'settings', JSON.stringify(schoolSettings)); }, [schoolSettings]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'students', JSON.stringify(students)); }, [students]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'invoices', JSON.stringify(invoices)); }, [invoices]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'payments', JSON.stringify(payments)); }, [payments]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'notices', JSON.stringify(notices)); }, [notices]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'complaints', JSON.stringify(complaints)); }, [complaints]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'notifications', JSON.stringify(notifications)); }, [notifications]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'homework', JSON.stringify(homework)); }, [homework]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'remarks', JSON.stringify(remarks)); }, [remarks]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'exams', JSON.stringify(exams)); }, [exams]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'marks', JSON.stringify(marks)); }, [marks]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'permissions', JSON.stringify(permissions)); }, [permissions]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'notice_rules', JSON.stringify(noticeRules)); }, [noticeRules]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'audit_logs', JSON.stringify(auditLogs)); }, [auditLogs]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'bus_routes', JSON.stringify(busRoutes)); }, [busRoutes]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'bus_assignments', JSON.stringify(busAssignments)); }, [busAssignments]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'bus_trips', JSON.stringify(busTrips)); }, [busTrips]);
  useEffect(() => { localStorage.setItem(STORAGE_PREFIX + 'bus_attendance', JSON.stringify(busAttendance)); }, [busAttendance]);

  const appendAuditLog = (action: string, resource: string, details: string, targetId?: string) => {
    setAuditLogs(prev => [{
      id: `aud-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      actorId: currentUser.id,
      actorName: currentUser.fullName,
      actorRole: currentUser.role,
      action,
      resource,
      targetId,
      details,
      createdAt: new Date().toISOString()
    }, ...prev]);
  };

  const switchRole = (role: AppRole, subKey?: string) => {
    const targetKey = subKey || (role === 'hod' ? 'hod' : role);
    const user = DEMO_USERS[targetKey] || DEMO_USERS[role];
    if (user) {
      setCurrentUser(user);
      if (user.role === 'student' && user.linkedStudentId) {
        setSelectedChildId(user.linkedStudentId);
      } else if (user.role === 'parent' && user.childrenIds && !user.childrenIds.includes(selectedChildId)) {
        setSelectedChildId(user.childrenIds[0]);
      }
    }
  };

  const loginDemoRole = (role: AppRole, subKey?: string) => {
    switchRole(role, subKey);
    setIsAuthenticated(true);
    appendAuditLog('PORTAL_SIGNIN', 'auth', `Authenticated via sandbox access as ${subKey || role}.`, role);
  };

  const loginWithCredentials = (
    portalGroup: 'family' | 'teacher' | 'fee_dept' | 'leadership' | 'bus_staff',
    identifier: string,
    passcode: string,
    specificSubRole?: string
  ): { ok: boolean; error?: string } => {
    const trimmedId = identifier.trim().toLowerCase();
    const trimmedPass = passcode.trim();
    if (!trimmedId) {
      return { ok: false, error: 'Enter your Admission No., School Email, or Registered Mobile.' };
    }
    if (trimmedPass.length < 4) {
      return { ok: false, error: 'Passcode must be at least 4 characters (demo PIN: 2026).' };
    }

    if (portalGroup === 'family') {
      const matchedStudent = students.find(
        s =>
          s.admissionNo.toLowerCase() === trimmedId ||
          s.parentEmail.toLowerCase() === trimmedId ||
          s.parentPhone.replace(/\D/g, '').slice(-10) === trimmedId.replace(/\D/g, '').slice(-10)
      );
      const roleKey = specificSubRole === 'student' ? 'student' : 'parent';
      if (matchedStudent && roleKey === 'student') {
        setCurrentUser({
          ...DEMO_USERS.student,
          fullName: matchedStudent.fullName,
          phone: matchedStudent.parentPhone,
          linkedStudentId: matchedStudent.id
        });
        setSelectedChildId(matchedStudent.id);
      } else if (matchedStudent && roleKey === 'parent') {
        setCurrentUser({
          ...DEMO_USERS.parent,
          fullName: matchedStudent.parentName,
          email: matchedStudent.parentEmail,
          phone: matchedStudent.parentPhone,
          childrenIds: DEMO_USERS.parent.childrenIds?.includes(matchedStudent.id)
            ? DEMO_USERS.parent.childrenIds
            : [matchedStudent.id]
        });
        setSelectedChildId(matchedStudent.id);
      } else {
        switchRole(roleKey);
      }
      setIsAuthenticated(true);
      return { ok: true };
    }

    if (portalGroup === 'teacher') {
      switchRole('teacher');
      setIsAuthenticated(true);
      return { ok: true };
    }
    if (portalGroup === 'fee_dept') {
      switchRole('fee_dept');
      setIsAuthenticated(true);
      return { ok: true };
    }
    if (portalGroup === 'bus_staff') {
      switchRole('bus_staff');
      setIsAuthenticated(true);
      return { ok: true };
    }

    const leadershipKey = specificSubRole === 'hod' || specificSubRole === 'hod_high' ? specificSubRole : 'admin';
    switchRole(leadershipKey === 'admin' ? 'admin' : 'hod', leadershipKey);
    setIsAuthenticated(true);
    return { ok: true };
  };

  const logout = () => {
    setIsAuthenticated(false);
  };

  const hasPermission = (resource: string, action: string): boolean => {
    if (currentUser.role === 'admin') return true;
    const rule = permissions.find(p => p.role === currentUser.role && p.resource === resource && p.action === action);
    return rule ? rule.allowed : false;
  };

  const isStudentInScope = (student: Student): boolean =>
    isUserInStudentScope(currentUser, student);

  const isNoticeVisibleToMe = (notice: Notice): boolean =>
    isNoticeVisibleForUser(currentUser, notice, students, facultyMatrix);

  const toggleHomeworkCompletion = (homeworkId: string, studentId: string) => {
    setHomework(prev => prev.map(hw => {
      if (hw.id !== homeworkId) return hw;
      const exists = hw.completedByIds.includes(studentId);
      return {
        ...hw,
        completedByIds: exists
          ? hw.completedByIds.filter(id => id !== studentId)
          : [...hw.completedByIds, studentId]
      };
    }));
  };

  const recordPayment = (
    invoiceId: string, 
    amount: number, 
    mode: 'Cash' | 'UPI' | 'Cheque' | 'Bank Transfer', 
    reference: string, 
    notes?: string
  ): Payment => {
    const inv = invoices.find(i => i.id === invoiceId);
    if (!inv) throw new Error('Invoice not found');

    const receiptNo = `RCP-2026-${String(payments.length + 1).padStart(5, '0')}`;
    const newPayment: Payment = {
      id: `pay-${Date.now()}`,
      receiptNo,
      invoiceId,
      studentId: inv.studentId,
      studentName: inv.studentName,
      admissionNo: inv.admissionNo,
      className: `${inv.className}-${inv.sectionName}`,
      grade: inv.grade,
      branch: inv.branch,
      amount,
      paidOn: new Date().toISOString().split('T')[0],
      mode,
      reference,
      recordedBy: currentUser.fullName,
      notes
    };

    const newPaidAmount = inv.paidAmount + amount;
    const newBalance = Math.max(0, inv.total - inv.concession - newPaidAmount);
    const newStatus = newBalance <= 0 ? 'paid' : 'partial';

    setInvoices(prev => prev.map(item => 
      item.id === invoiceId 
        ? { ...item, paidAmount: newPaidAmount, balanceAmount: newBalance, status: newStatus }
        : item
    ));

    setStudents(prev => prev.map(s => 
      s.id === inv.studentId ? { ...s, feeStatus: newStatus } : s
    ));

    setPayments(prev => [newPayment, ...prev]);
    appendAuditLog('PAYMENT_RECORDED', 'payments', `Recorded Rs ${amount.toLocaleString('en-IN')} (${mode}) for ${inv.studentName} • ${receiptNo}.`, inv.studentId);

    setNotifications(prev => [{
      id: `notif-${Date.now()}`,
      userId: 'user-parent-01',
      type: 'payment_recorded',
      title: `Fee Payment Receipt #${receiptNo}`,
      message: `Received Rs ${amount.toLocaleString('en-IN')} via ${mode} for ${inv.studentName}. Remaining balance: Rs ${newBalance.toLocaleString('en-IN')}.`,
      createdAt: new Date().toISOString()
    }, ...prev]);

    return newPayment;
  };

  const createNotice = (
    title: string, 
    body: string, 
    category: Notice['category'], 
    audienceType: Notice['audienceType'], 
    targetName: string, 
    pinned: boolean = false,
    targetMeta?: { branch?: 'Primary' | 'High School'; className?: string; sectionKey?: string; studentId?: string }
  ) => {
    const computedCount =
      audienceType === 'school' ? students.length
      : audienceType === 'branch' ? students.filter(s => s.branch === targetMeta?.branch).length
      : audienceType === 'section' ? students.filter(s => `${s.className}-${s.sectionName}` === targetMeta?.sectionKey).length
      : audienceType === 'parents_of_class' ? students.filter(s => s.className === targetMeta?.className).length
      : audienceType === 'teachers_of_class' ? 18
      : audienceType === 'managements' ? 24
      : audienceType === 'hods' ? 2
      : audienceType === 'fee_dept' ? 3
      : audienceType === 'user' ? 1
      : 45;

    const newNotice: Notice = {
      id: `not-${Date.now()}`,
      authorId: currentUser.id,
      authorName: `${currentUser.fullName} (${currentUser.role.replace('_', ' ').toUpperCase()})`,
      authorRole: currentUser.role,
      title,
      body,
      category,
      audienceType,
      audienceTargetName: targetName,
      targetBranch: targetMeta?.branch,
      targetClassName: targetMeta?.className,
      targetSectionKey: targetMeta?.sectionKey,
      targetStudentId: targetMeta?.studentId,
      pinned,
      createdAt: new Date().toISOString(),
      readCount: 1,
      totalTargetCount: computedCount,
      isReadByCurrentUser: true,
      replies: []
    };

    setNotices(prev => [newNotice, ...prev]);
    appendAuditLog('NOTICE_PUBLISHED', 'notices', `Published "${title}" to ${targetName} (${audienceType}).`, newNotice.id);

    setNotifications(prev => [{
      id: `notif-${Date.now()}`,
      userId: targetMeta?.studentId === 'stu-05a-01' ? 'user-student-01' : 'user-parent-01',
      type: 'notice_published',
      title: `${category}: ${title}`,
      message: `${currentUser.fullName} posted a notice for ${targetName}.`,
      createdAt: new Date().toISOString()
    }, ...prev]);
  };

  const replyNotice = (noticeId: string, body: string) => {
    setNotices(prev => prev.map(n => {
      if (n.id !== noticeId) return n;
      return {
        ...n,
        replies: [
          ...(n.replies || []),
          {
            id: `rep-${Date.now()}`,
            authorId: currentUser.id,
            authorName: currentUser.fullName,
            authorRole: currentUser.role,
            body,
            createdAt: new Date().toISOString()
          }
        ]
      };
    }));
  };

  const markNoticeRead = (noticeId: string) => {
    setNotices(prev => prev.map(n => 
      n.id === noticeId && !n.isReadByCurrentUser
        ? { ...n, isReadByCurrentUser: true, readCount: n.readCount + 1 }
        : n
    ));
  };

  const createComplaint = (studentId: string, category: Complaint['category'], subject: string, message: string) => {
    const student = students.find(s => s.id === studentId) || students[0];
    const isHighSchool = student.branch === 'High School';
    const hodId = isHighSchool ? 'user-hod-02' : 'user-hod-01';
    const hodName = isHighSchool ? 'Dr. Anand Deshmukh (HOD High School)' : 'Mrs. Sunita Menon (HOD Primary)';
    const ticketNo = `CMP-26-${String(complaints.length + 90).padStart(3, '0')}`;

    const newComplaint: Complaint = {
      id: `comp-${Date.now()}`,
      ticketNo,
      studentId: student.id,
      studentName: student.fullName,
      className: student.className,
      grade: student.grade,
      branch: student.branch,
      sectionName: student.sectionName,
      raisedBy: currentUser.id,
      parentName: currentUser.fullName,
      assignedTo: hodId,
      assignedToName: hodName,
      category,
      subject,
      status: 'open',
      awaitingSince: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      messages: [
        {
          id: `cmsg-${Date.now()}`,
          authorId: currentUser.id,
          authorName: `${currentUser.fullName} (Parent)`,
          authorRole: 'parent',
          body: message,
          createdAt: new Date().toISOString()
        }
      ]
    };

    setComplaints(prev => [newComplaint, ...prev]);

    setNotifications(prev => [{
      id: `notif-${Date.now()}`,
      userId: hodId,
      type: 'complaint_reply',
      title: `New Parent Complaint #${ticketNo} → Routed to HOD`,
      message: `${currentUser.fullName} filed a ${category} ticket for ${student.fullName} (${student.className}-${student.sectionName}).`,
      createdAt: new Date().toISOString()
    }, ...prev]);
  };

  const replyComplaint = (complaintId: string, message: string) => {
    setComplaints(prev => prev.map(c => {
      if (c.id !== complaintId) return c;
      const isParent = currentUser.role === 'parent';
      return {
        ...c,
        status: isParent ? 'open' : 'replied',
        awaitingSince: isParent ? new Date().toISOString() : c.awaitingSince,
        messages: [
          ...c.messages,
          {
            id: `cmsg-${Date.now()}`,
            authorId: currentUser.id,
            authorName: `${currentUser.fullName} (${currentUser.role.toUpperCase()})`,
            authorRole: currentUser.role,
            body: message,
            createdAt: new Date().toISOString()
          }
        ]
      };
    }));
  };

  const resolveComplaint = (complaintId: string) => {
    setComplaints(prev => prev.map(c => c.id === complaintId ? { ...c, status: 'resolved' } : c));
  };

  const escalateComplaint = (complaintId: string) => {
    setComplaints(prev => prev.map(c => {
      if (c.id !== complaintId) return c;
      return {
        ...c,
        status: 'escalated',
        escalatedAt: new Date().toISOString(),
        assignedTo: 'user-admin-01',
        assignedToName: 'Dr. V. R. Sharma (Principal)'
      };
    }));

    setNotifications(prev => [{
      id: `notif-${Date.now()}`,
      userId: 'user-admin-01',
      type: 'complaint_escalated',
      title: 'URGENT: Complaint Auto-Escalated',
      message: `Complaint ticket escalated directly to Principal due to 3-day inactivity SLA.`,
      createdAt: new Date().toISOString()
    }, ...prev]);
    appendAuditLog('COMPLAINT_ESCALATED', 'complaints', `Complaint ${complaintId} escalated to Principal SLA.`, complaintId);
  };

  const updateSchoolSettings = (newSettings: Partial<SchoolSettings>) => {
    setSchoolSettings(prev => ({ ...prev, ...newSettings }));
    appendAuditLog('SETTINGS_UPDATED', 'school_settings', `Updated school profile settings (${Object.keys(newSettings).join(', ')}).`);
  };

  const updatePermission = (role: AppRole, resource: string, action: string, allowed: boolean) => {
    setPermissions(prev => prev.map(p => 
      p.role === role && p.resource === resource && p.action === action
        ? { ...p, allowed }
        : p
    ));
    appendAuditLog('RBAC_TOGGLED', 'permissions', `Set ${role}.${resource}:${action} = ${allowed}.`, role);
  };

  const updateNoticeRule = (senderRole: AppRole, audienceType: string, allowed: boolean) => {
    setNoticeRules(prev => prev.map(r => 
      r.senderRole === senderRole && r.audienceType === audienceType
        ? { ...r, allowed }
        : r
    ));
    appendAuditLog('NOTICE_RULE_TOGGLED', 'notice_rules', `Set ${senderRole} -> ${audienceType} = ${allowed}.`, senderRole);
  };

  const markAllNotificationsRead = () => {
    const now = new Date().toISOString();
    setNotifications(prev => prev.map(n => n.readAt ? n : { ...n, readAt: now }));
  };

  // SLICE 2: Fee Dept creates Student / Late Joiner master record & fee invoice
  const createFeeMasterStudent = (payload: FeeMasterStudentPayload) => {
    const exists = students.some(
      s => s.admissionNo.trim().toLowerCase() === payload.admissionNo.trim().toLowerCase()
    );
    if (exists) {
      throw new Error(`Admission Number ${payload.admissionNo} already exists.`);
    }

    const cls = CLASSES.find(c => c.name === payload.className) || CLASSES[4];
    const struct = INITIAL_FEE_STRUCTURES.find(fs => fs.classId === cls.id) || INITIAL_FEE_STRUCTURES[0];
    const usesBus = payload.usesBus !== false;
    const selectedBus = usesBus ? busRoutes.find(b => b.id === (payload.busId || 'bus-14')) || busRoutes[0] : undefined;
    const selectedStop = selectedBus
      ? selectedBus.stops.find(st => st.id === payload.stopId) || selectedBus.stops[0]
      : undefined;
    const { total, transportFeeAmount } = computeStudentFeeTotal(
      struct,
      usesBus,
      selectedBus?.annualFee
    );
    const concession = payload.concession || 0;
    const payable = Math.max(0, total - concession);
    const paidAmount = Math.min(payable, payload.initialPaidAmount || 0);
    const balanceAmount = Math.max(0, payable - paidAmount);
    const feeStatus: Invoice['status'] =
      balanceAmount <= 0 ? 'paid' : paidAmount > 0 ? 'partial' : 'due';

    const studentId = `stu-new-${Date.now()}`;
    const newStudent: Student = {
      id: studentId,
      admissionNo: payload.admissionNo.trim().toUpperCase(),
      fullName: payload.fullName.trim(),
      dob: payload.dob,
      gender: payload.gender,
      classId: cls.id,
      className: cls.name,
      grade: cls.grade,
      branch: cls.branch,
      sectionId: `sec-${cls.grade}${payload.sectionName.toLowerCase()}`,
      sectionName: payload.sectionName,
      rollNo: 0, // To be finalized when Teacher links portal
      bloodGroup: 'TBD',
      parentName: payload.parentName.trim(),
      parentPhone: payload.parentPhone.trim(),
      parentEmail: payload.parentEmail.trim(),
      classTeacherName: cls.grade === 5 && payload.sectionName === 'A' ? 'Rajesh Kulkarni' : `Faculty ${cls.grade}${payload.sectionName}`,
      classTeacherPhone: cls.grade === 5 && payload.sectionName === 'A' ? '+91 98490 44556' : '+91 98490 44559',
      active: true,
      feeMatched: false,
      usesBus,
      isLateJoiner: payload.isLateJoiner,
      joinedOn: new Date().toISOString().split('T')[0],
      attendancePct: 100,
      recentRemarksCount: 0,
      feeStatus
    };

    const invId = `inv-${studentId}`;
    const newInvoice: Invoice = {
      id: invId,
      invoiceNo: `INV-26-${String(invoices.length + 1).padStart(5, '0')}`,
      studentId,
      studentName: newStudent.fullName,
      admissionNo: newStudent.admissionNo,
      className: cls.name,
      grade: cls.grade,
      branch: cls.branch,
      sectionName: payload.sectionName,
      structureId: struct.id,
      total,
      concession,
      concessionReason:
        payload.concessionReason ||
        (!usesBus ? 'Bus facility opted out at joining' : undefined),
      paidAmount,
      balanceAmount,
      status: feeStatus,
      includesTransport: usesBus,
      transportFeeAmount,
      dueDate: '2026-12-15',
      createdAt: new Date().toISOString().split('T')[0]
    };

    const newBusAssignment: StudentBusAssignment = {
      id: `assign-${studentId}`,
      studentId,
      busId: usesBus && selectedBus ? selectedBus.id : null,
      stopId: usesBus && selectedStop ? selectedStop.id : null,
      usesBus,
      optedOutAt: usesBus ? undefined : new Date().toISOString(),
      optOutReason: usesBus ? undefined : 'Opted out during joining',
      updatedBy: currentUser.id,
      updatedAt: new Date().toISOString()
    };

    let newPayment: Payment | undefined;
    if (paidAmount > 0) {
      newPayment = {
        id: `pay-${Date.now()}`,
        receiptNo: `RCP-2026-${String(payments.length + 1).padStart(5, '0')}`,
        invoiceId: invId,
        studentId,
        studentName: newStudent.fullName,
        admissionNo: newStudent.admissionNo,
        className: `${cls.name}-${payload.sectionName}`,
        grade: cls.grade,
        branch: cls.branch,
        amount: paidAmount,
        paidOn: new Date().toISOString().split('T')[0],
        mode: payload.initialPayMode || 'UPI',
        reference: payload.initialPayRef || `ADM/${Date.now().toString().slice(-6)}`,
        recordedBy: currentUser.fullName,
        notes: payload.isLateJoiner ? 'Late Joiner initial admission payment' : 'New admission payment'
      };
      setPayments(prev => [newPayment!, ...prev]);
    }

    setStudents(prev => [newStudent, ...prev]);
    setInvoices(prev => [newInvoice, ...prev]);
    setBusAssignments(prev => [newBusAssignment, ...prev]);
    appendAuditLog(
      payload.isLateJoiner ? 'LATE_JOINER_CREATED' : 'FEE_MASTER_CREATED',
      'students',
      `Created Fee Master for ${newStudent.fullName} (${newStudent.admissionNo}, ${cls.name}-${payload.sectionName}) • Bus: ${usesBus ? (selectedBus?.busNumber || 'Yes') : 'Deducted (Opted Out)'}.`,
      studentId
    );
    setNotifications(prev => [{
      id: `notif-${Date.now()}`,
      userId: 'user-teacher-01',
      type: 'invoice_generated',
      title: `${payload.isLateJoiner ? 'Late Joiner' : 'New Admission'} Ready for Portal Link`,
      message: `${newStudent.fullName} (${newStudent.admissionNo}, ${cls.name}-${payload.sectionName}) added by Fee Dept. Enter details in Student Matching to auto-fetch fees.`,
      createdAt: new Date().toISOString()
    }, ...prev]);

    return { student: newStudent, invoice: newInvoice, payment: newPayment };
  };

  // SLICE 2: Teacher enters student details to verify against Fee Dept & auto-fetch fee account
  const matchStudentWithFeeDept = (input: TeacherMatchInput): MatchCheckResult =>
    matchStudentFeeRecord(students, invoices, input);

  // SLICE 2: Teacher completes portal activation after Fee Dept auto-fetch confirms
  const completeTeacherStudentPortal = (studentId: string, rollNo: number, bloodGroup: string) => {
    const target = students.find(s => s.id === studentId);
    setStudents(prev => prev.map(s => 
      s.id === studentId
        ? { ...s, feeMatched: true, rollNo, bloodGroup: bloodGroup || s.bloodGroup }
        : s
    ));
    if (target) {
      setNotifications(prev => [{
        id: `notif-${Date.now()}`,
        userId: 'user-fee-01',
        type: 'notice_published',
        title: `Student Portal Linked: ${target.fullName}`,
        message: `${currentUser.fullName} matched ${target.admissionNo} (${target.className}-${target.sectionName}, Roll #${rollNo}) with Fee Management.`,
        createdAt: new Date().toISOString()
      }, ...prev]);
    }
  };

  // SLICE 3: Bulk Select Pending Fee Students -> Notify BOTH Parents & Respective Teachers
  const sendBulkFeeNotice = (invoiceIds: string[], title: string, message: string) => {
    const selected = invoices.filter(i => invoiceIds.includes(i.id));
    const totalDues = selected.reduce((sum, i) => sum + i.balanceAmount, 0);
    const teacherSections = new Set<string>();
    const newNotifs: NotificationItem[] = [];
    const newNotices: Notice[] = [];

    selected.forEach((inv, idx) => {
      const secKey = `${inv.className}-${inv.sectionName}`;
      teacherSections.add(secKey);

      // Notify Parent (includes Aarav's account if selected)
      newNotifs.push({
        id: `notif-bulk-p-${Date.now()}-${idx}`,
        userId: 'user-parent-01',
        type: 'invoice_overdue',
        title: `${title} (${inv.studentName})`,
        message: `${message} Pending balance: ₹${inv.balanceAmount.toLocaleString('en-IN')} (Due: ${inv.dueDate}).`,
        createdAt: new Date().toISOString()
      });

      // If parent of Aarav or Ananya, or any student, post private targeted fee reminder
      newNotices.push({
        id: `not-bulk-${Date.now()}-${idx}`,
        authorId: currentUser.id,
        authorName: `${currentUser.fullName} (Fee Dept)`,
        authorRole: currentUser.role,
        title: `${title} — ${inv.studentName} (${secKey})`,
        body: `${message}\n\nInvoice: ${inv.invoiceNo} | Pending Balance: ₹${inv.balanceAmount.toLocaleString('en-IN')} | Due Date: ${inv.dueDate}.`,
        category: 'Fee Alert',
        audienceType: 'user',
        audienceTargetName: `Parent & Teacher of ${inv.studentName} (${secKey})`,
        targetStudentId: inv.studentId,
        targetSectionKey: secKey,
        pinned: false,
        createdAt: new Date().toISOString(),
        readCount: 0,
        totalTargetCount: 2,
        isReadByCurrentUser: false,
        replies: []
      });
    });

    // Notify respective class teachers simultaneously
    Array.from(teacherSections).forEach((secKey, idx) => {
      const countInSec = selected.filter(i => `${i.className}-${i.sectionName}` === secKey).length;
      newNotifs.push({
        id: `notif-bulk-t-${Date.now()}-${idx}`,
        userId: 'user-teacher-01',
        type: 'invoice_overdue',
        title: `Fee Follow-Up (${secKey}): ${countInSec} Student(s)`,
        message: `Fee Dept sent bulk reminders to ${countInSec} pending student(s) in ${secKey}. Please follow up with parents.`,
        createdAt: new Date().toISOString()
      });
    });

    setNotifications(prev => [...newNotifs, ...prev]);
    setNotices(prev => [...newNotices.slice(0, 10), ...prev]);

    return {
      notifiedParents: selected.length,
      notifiedTeachers: teacherSections.size,
      totalDues
    };
  };

  // SLICE 4: Teacher Homework Composer
  const createHomework = (
    sectionKey: string,
    subject: string,
    title: string,
    description: string,
    dueDate: string
  ) => {
    const [clsName, secName] = sectionKey.split('-');
    const newHw: HomeworkItem = {
      id: `hw-${Date.now()}`,
      sectionKey,
      className: clsName || 'Class 5',
      sectionName: secName || 'A',
      subject,
      title,
      description,
      dueDate,
      teacherName: currentUser.fullName,
      completedByIds: [],
      createdAt: new Date().toISOString()
    };

    setHomework(prev => [newHw, ...prev]);
    setNotifications(prev => [{
      id: `notif-hw-${Date.now()}`,
      userId: 'user-parent-01',
      type: 'homework_posted',
      title: `New ${subject} Homework (${sectionKey})`,
      message: `${title} — Due ${dueDate}. Posted by ${currentUser.fullName}.`,
      createdAt: new Date().toISOString()
    }, ...prev]);
  };

  // SLICE 4: Teacher Remarks (auto-reported directly to Parent!)
  const addStudentRemark = (
    studentId: string,
    subject: string,
    severity: StudentRemark['severity'],
    note: string
  ) => {
    const stu = students.find(s => s.id === studentId);
    if (!stu) return;

    const newRem: StudentRemark = {
      id: `rem-${Date.now()}`,
      studentId: stu.id,
      studentName: stu.fullName,
      sectionKey: `${stu.className}-${stu.sectionName}`,
      authorId: currentUser.id,
      authorName: `${currentUser.fullName} (Teacher)`,
      subject,
      severity,
      note,
      createdAt: new Date().toISOString()
    };

    setRemarks(prev => [newRem, ...prev]);
    if (severity === 'negative' || severity === 'serious') {
      setStudents(prev => prev.map(s => 
        s.id === stu.id ? { ...s, recentRemarksCount: s.recentRemarksCount + 1 } : s
      ));
    }

    setNotifications(prev => [{
      id: `notif-rem-${Date.now()}`,
      userId: 'user-parent-01',
      type: 'remark_posted',
      title: `${severity.toUpperCase()} Remark for ${stu.fullName} (${subject})`,
      message: `${note} — Recorded by ${currentUser.fullName}.`,
      createdAt: new Date().toISOString()
    }, ...prev]);
  };

  // SLICE 4: Teacher Marks Entry & Class Teacher Consolidation
  const upsertStudentMark = (
    studentId: string,
    examTitle: string,
    subject: string,
    score: number,
    maxMarks: number
  ) => {
    setMarks(prev => {
      const existing = prev.find(m => m.studentId === studentId && m.examTitle === examTitle && m.subject === subject);
      if (existing) {
        return prev.map(m => 
          m.id === existing.id
            ? { ...m, previousScore: m.score, score, maxMarks, enteredBy: currentUser.fullName }
            : m
        );
      }
      return [{
        id: `mk-${Date.now()}`,
        examTitle,
        studentId,
        subject,
        score,
        maxMarks,
        previousScore: 80,
        enteredBy: currentUser.fullName
      }, ...prev];
    });
  };

  // BUS MANAGEMENT ACTIONS
  const addBusRoute = (payload: CreateBusRoutePayload): BusRoute => {
    const busId = `bus-${Date.now()}`;
    const stops: BusStop[] = payload.stops.map((st, idx) => ({
      id: `stop-${busId}-${idx + 1}`,
      busId,
      stopOrder: idx + 1,
      stopName: st.stopName.trim(),
      pickupTime: st.pickupTime.trim(),
      dropTime: st.dropTime.trim(),
      lat: st.lat,
      lng: st.lng
    }));
    const newRoute: BusRoute = {
      id: busId,
      busNumber: payload.busNumber.trim().toUpperCase(),
      registrationNo: payload.registrationNo.trim().toUpperCase(),
      routeName: payload.routeName.trim(),
      capacity: payload.capacity || 40,
      driverName: payload.driverName.trim(),
      driverPhone: payload.driverPhone.trim(),
      attendantName: payload.attendantName.trim() || payload.driverName.trim(),
      attendantPhone: payload.attendantPhone.trim() || payload.driverPhone.trim(),
      annualFee: payload.annualFee || 18000,
      active: true,
      stops
    };
    setBusRoutes(prev => [...prev, newRoute]);
    appendAuditLog(
      'BUS_ROUTE_ADDED',
      'bus',
      `Added ${newRoute.busNumber} (${newRoute.routeName}) with ${stops.length} stops.`,
      busId
    );
    return newRoute;
  };

  const updateBusRoute = (
    busId: string,
    updates: Partial<Omit<BusRoute, 'id' | 'stops'>> & { stops?: BusStop[] }
  ) => {
    setBusRoutes(prev => prev.map(b => (b.id === busId ? { ...b, ...updates } : b)));
    appendAuditLog('BUS_ROUTE_UPDATED', 'bus', `Updated bus route ${busId}.`, busId);
  };

  const assignStudentToBus = (studentId: string, busId: string | null, stopId: string | null) => {
    const stu = students.find(s => s.id === studentId);
    if (!stu) return;
    if (currentUser.role === 'bus_staff' && (!busId || busId !== (currentUser.assignedBusId || 'bus-14'))) {
      return;
    }

    const now = new Date().toISOString();
    const today = now.split('T')[0];
    const usesBus = Boolean(busId);
    const targetRoute = busRoutes.find(r => r.id === busId);

    setBusAssignments(prev => {
      const existing = prev.find(a => a.studentId === studentId);
      const nextRow: StudentBusAssignment = {
        id: existing?.id || `assign-${studentId}`,
        studentId,
        busId,
        stopId,
        usesBus,
        optedOutAt: usesBus ? undefined : now,
        optOutReason: usesBus ? undefined : `Removed from bus route by ${currentUser.fullName}`,
        updatedBy: currentUser.id,
        updatedAt: now
      };
      return existing
        ? prev.map(a => (a.studentId === studentId ? nextRow : a))
        : [nextRow, ...prev];
    });

    let updatedFeeStatus: Student['feeStatus'] | null = null;
    setInvoices(prev =>
      prev.map(inv => {
        if (inv.studentId !== studentId) return inv;
        const nextInv = reconcileInvoiceTransportToggle(
          inv,
          usesBus,
          targetRoute?.annualFee || inv.transportFeeAmount || 18000
        );
        updatedFeeStatus = nextInv.status;
        return nextInv;
      })
    );

    setStudents(prev =>
      prev.map(s =>
        s.id === studentId
          ? { ...s, usesBus, ...(updatedFeeStatus ? { feeStatus: updatedFeeStatus } : {}) }
          : s
      )
    );

    if (usesBus && busId) {
      setBusAttendance(prev => {
        const next = [...prev];
        for (const shift of ['morning', 'evening'] as BusTripShift[]) {
          const trip = busTrips.find(t => t.busId === busId && t.tripDate === today && t.shift === shift);
          const idx = next.findIndex(r => r.studentId === studentId && r.attDate === today && r.shift === shift);
          if (idx >= 0) {
            next[idx] = { ...next[idx], busId, tripId: trip?.id || next[idx].tripId };
          } else {
            next.unshift({
              id: `batt-${shift}-${studentId}-${today}`,
              tripId: trip?.id,
              studentId,
              busId,
              attDate: today,
              shift,
              status: 'pending',
              markedBy: currentUser.id,
              markedByName: currentUser.fullName,
              markedAt: now
            });
          }
        }
        return next;
      });

      if (targetRoute) {
        const stopName = targetRoute.stops.find(st => st.id === stopId)?.stopName || 'Assigned Stop';
        setNotifications(prev => [
          {
            id: `notif-rider-p-${Date.now()}`,
            userId: 'user-parent-01',
            type: 'notice_published',
            title: `Bus Assigned: ${stu.fullName} (${targetRoute.busNumber})`,
            message: `${stu.fullName} was added to ${targetRoute.busNumber} (${targetRoute.routeName}) at ${stopName}.`,
            createdAt: now
          },
          {
            id: `notif-rider-f-${Date.now() + 1}`,
            userId: 'user-fee-01',
            type: 'invoice_generated',
            title: `Bus Rider Added (${targetRoute.busNumber}): ${stu.fullName}`,
            message: `${currentUser.fullName} added ${stu.fullName} (${stu.admissionNo}) to ${targetRoute.busNumber}. Transport fee synced.`,
            createdAt: now
          },
          ...prev
        ]);
      }
    }

    appendAuditLog(
      'BUS_STUDENT_ASSIGNED',
      'bus',
      `${stu.fullName} assigned to ${targetRoute ? `${targetRoute.busNumber} (${targetRoute.routeName})` : 'No Bus (Opted Out)'} by ${currentUser.fullName}.`,
      studentId
    );
  };

  const toggleStudentBusFacility = (
    studentId: string,
    usesBus: boolean,
    reason?: string,
    busId?: string | null,
    stopId?: string | null
  ) => {
    const stu = students.find(s => s.id === studentId);
    if (!stu) return;
    const now = new Date().toISOString();
    const existing = busAssignments.find(a => a.studentId === studentId);
    const resolvedBusId = usesBus ? (busId ?? existing?.busId ?? busRoutes[0]?.id ?? null) : (existing?.busId ?? null);
    const targetRoute = busRoutes.find(r => r.id === resolvedBusId);
    const resolvedStopId = usesBus
      ? (stopId ?? existing?.stopId ?? targetRoute?.stops[0]?.id ?? null)
      : (existing?.stopId ?? null);

    setBusAssignments(prev => {
      const nextRow: StudentBusAssignment = {
        id: existing?.id || `assign-${studentId}`,
        studentId,
        busId: resolvedBusId,
        stopId: resolvedStopId,
        usesBus,
        optedOutAt: usesBus ? undefined : now,
        optOutReason: usesBus ? undefined : (reason || 'Parent turned off bus facility'),
        updatedBy: currentUser.id,
        updatedAt: now
      };
      return existing
        ? prev.map(a => (a.studentId === studentId ? nextRow : a))
        : [nextRow, ...prev];
    });

    setStudents(prev => prev.map(s => (s.id === studentId ? { ...s, usesBus } : s)));

    let updatedFeeStatus: Student['feeStatus'] | null = null;
    setInvoices(prev =>
      prev.map(inv => {
        if (inv.studentId !== studentId) return inv;
        const nextInv = reconcileInvoiceTransportToggle(
          inv,
          usesBus,
          targetRoute?.annualFee || inv.transportFeeAmount || 18000
        );
        updatedFeeStatus = nextInv.status;
        return nextInv;
      })
    );
    if (updatedFeeStatus) {
      setStudents(prev => prev.map(s => (s.id === studentId ? { ...s, feeStatus: updatedFeeStatus! } : s)));
    }

    appendAuditLog(
      usesBus ? 'BUS_FACILITY_ENABLED' : 'BUS_FACILITY_OPTED_OUT',
      'bus',
      `${stu.fullName} bus facility ${usesBus ? 'enabled' : 'turned OFF'} by ${currentUser.fullName}${reason ? ` (${reason})` : ''}.`,
      studentId
    );

    setNotifications(prev => [
      {
        id: `notif-busopt-${Date.now()}`,
        userId: 'user-fee-01',
        type: 'invoice_generated',
        title: `Bus Facility ${usesBus ? 'Enabled' : 'Opted Out'}: ${stu.fullName}`,
        message: `${stu.fullName} (${stu.className}-${stu.sectionName}) ${usesBus ? 'joined' : 'opted out of'} transport. Fee ledger synced automatically.`,
        createdAt: now
      },
      {
        id: `notif-busopt-adm-${Date.now() + 1}`,
        userId: 'user-admin-01',
        type: 'notice_published',
        title: `Transport Update: ${stu.fullName}`,
        message: `${currentUser.fullName} turned ${usesBus ? 'ON' : 'OFF'} bus facility for ${stu.fullName}.`,
        createdAt: now
      },
      ...prev
    ]);
  };

  const startBusTrip = (
    busId: string,
    shift: BusTripShift,
    coords?: { lat: number; lng: number }
  ): BusTrip => {
    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const route = busRoutes.find(r => r.id === busId);
    const firstStop = shift === 'morning' ? route?.stops[0] : route?.stops[route.stops.length - 1];
    const lat = coords?.lat ?? firstStop?.lat ?? 17.4342;
    const lng = coords?.lng ?? firstStop?.lng ?? 78.4041;

    let createdTrip: BusTrip = {
      id: `trip-${busId}-${shift}-${today}`,
      busId,
      tripDate: today,
      shift,
      status: 'in_progress',
      startedBy: currentUser.id,
      startedAt: nowIso,
      lastLat: lat,
      lastLng: lng,
      lastSpeedKmh: 22,
      lastPingAt: nowIso
    };

    setBusTrips(prev => {
      const existing = prev.find(t => t.busId === busId && t.tripDate === today && t.shift === shift);
      if (existing) {
        createdTrip = {
          ...existing,
          status: 'in_progress',
          startedBy: existing.startedBy || currentUser.id,
          startedAt: existing.startedAt || nowIso,
          endedAt: undefined,
          lastLat: coords?.lat ?? existing.lastLat ?? lat,
          lastLng: coords?.lng ?? existing.lastLng ?? lng,
          lastPingAt: nowIso
        };
        return prev.map(t => (t.id === existing.id ? createdTrip : t));
      }
      return [createdTrip, ...prev];
    });

    // Seed pending rows for active riders without overwriting existing left_early / absent entries
    const activeRiderIds = busAssignments
      .filter(a => a.busId === busId && a.usesBus)
      .map(a => a.studentId);

    setBusAttendance(prev => {
      const existingKeys = new Set(
        prev.filter(r => r.attDate === today && r.shift === shift).map(r => r.studentId)
      );
      const seeded: BusAttendanceRecord[] = activeRiderIds
        .filter(sid => !existingKeys.has(sid))
        .map(sid => ({
          id: `batt-${shift}-${sid}-${today}`,
          tripId: createdTrip.id,
          studentId: sid,
          busId,
          attDate: today,
          shift,
          status: 'pending',
          markedBy: currentUser.id,
          markedByName: currentUser.fullName,
          markedAt: nowIso
        }));
      return [...seeded, ...prev];
    });

    if (route) {
      setNotifications(prev => [
        {
          id: `notif-trip-${Date.now()}`,
          userId: 'user-parent-01',
          type: 'notice_published',
          title: `${route.busNumber} ${shift === 'morning' ? 'Morning Pickup' : 'Evening Drop'} Started`,
          message: `${route.routeName} is now live. Open Bus & Tracking to follow live location.`,
          createdAt: nowIso
        },
        ...prev
      ]);
      appendAuditLog(
        'BUS_TRIP_STARTED',
        'bus',
        `${route.busNumber} ${shift} trip started by ${currentUser.fullName}.`,
        createdTrip.id
      );
    }

    return createdTrip;
  };

  const updateBusLivePosition = (
    tripId: string,
    lat: number,
    lng: number,
    speedKmh?: number,
    heading?: number
  ) => {
    const nowIso = new Date().toISOString();
    let targetBusId = '';
    setBusTrips(prev =>
      prev.map(t => {
        if (t.id !== tripId) return t;
        targetBusId = t.busId;
        return {
          ...t,
          lastLat: lat,
          lastLng: lng,
          lastSpeedKmh: speedKmh ?? t.lastSpeedKmh,
          lastHeading: heading ?? t.lastHeading,
          lastPingAt: nowIso
        };
      })
    );

    if (isSupabaseConfigured() && targetBusId) {
      const channel = supabase.channel(`bus-trip:${targetBusId}`);
      channel.send({
        type: 'broadcast',
        event: 'location',
        payload: { tripId, busId: targetBusId, lat, lng, speedKmh, heading, pingAt: nowIso }
      }).catch(() => undefined);
    }
  };

  const completeBusTrip = (tripId: string) => {
    const nowIso = new Date().toISOString();
    const targetTrip = busTrips.find(t => t.id === tripId);
    setBusTrips(prev =>
      prev.map(t => (t.id === tripId ? { ...t, status: 'completed', endedAt: nowIso, lastSpeedKmh: 0 } : t))
    );
    if (targetTrip) {
      setBusAttendance(prev =>
        prev.map(r =>
          r.busId === targetTrip.busId &&
          r.attDate === targetTrip.tripDate &&
          r.shift === targetTrip.shift &&
          r.status === 'boarded'
            ? { ...r, status: 'dropped', markedAt: nowIso, markedBy: currentUser.id, markedByName: currentUser.fullName }
            : r
        )
      );
      const route = busRoutes.find(b => b.id === targetTrip.busId);
      if (route) {
        appendAuditLog(
          'BUS_TRIP_COMPLETED',
          'bus',
          `${route.busNumber} ${targetTrip.shift} trip completed by ${currentUser.fullName}.`,
          tripId
        );
      }
    }
  };

  const markBusAttendance = (
    studentId: string,
    shift: BusTripShift,
    status: BusAttendanceStatus,
    note?: string
  ) => {
    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const assign = busAssignments.find(a => a.studentId === studentId);
    const busId = assign?.busId || 'bus-14';
    const trip = busTrips.find(t => t.busId === busId && t.tripDate === today && t.shift === shift);
    const stu = students.find(s => s.id === studentId);

    setBusAttendance(prev => {
      const existing = prev.find(r => r.studentId === studentId && r.attDate === today && r.shift === shift);
      const nextRec: BusAttendanceRecord = {
        id: existing?.id || `batt-${shift}-${studentId}-${today}`,
        tripId: trip?.id || existing?.tripId,
        studentId,
        busId,
        attDate: today,
        shift,
        status,
        markedBy: currentUser.id,
        markedByName: currentUser.fullName,
        markedAt: nowIso,
        note: note ?? existing?.note
      };
      return existing
        ? prev.map(r => (r.id === existing.id ? nextRec : r))
        : [nextRec, ...prev];
    });

    if (stu && (status === 'boarded' || status === 'dropped' || status === 'absent')) {
      const statusLabel =
        status === 'boarded' ? 'Boarded Bus' : status === 'dropped' ? 'Dropped Safely' : 'Marked Absent';
      setNotifications(prev => [
        {
          id: `notif-batt-${Date.now()}`,
          userId: 'user-parent-01',
          type: 'notice_published',
          title: `Bus Attendance: ${stu.fullName} (${statusLabel})`,
          message: `${stu.fullName} was marked "${statusLabel}" for today's ${shift} trip by ${currentUser.fullName}.`,
          createdAt: nowIso
        },
        ...prev
      ]);
    }
  };

  const bulkMarkStopDropped = (busId: string, stopId: string, shift: BusTripShift) => {
    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const stopStudentIds = new Set(
      busAssignments
        .filter(a => a.busId === busId && a.stopId === stopId && a.usesBus)
        .map(a => a.studentId)
    );
    setBusAttendance(prev =>
      prev.map(r =>
        r.attDate === today &&
        r.shift === shift &&
        r.busId === busId &&
        stopStudentIds.has(r.studentId) &&
        r.status === 'boarded'
          ? { ...r, status: 'dropped', markedBy: currentUser.id, markedByName: currentUser.fullName, markedAt: nowIso }
          : r
      )
    );
  };

  const markStudentLeftEarly = (studentId: string, note: string = 'Left school early with guardian') => {
    const stu = students.find(s => s.id === studentId);
    if (!stu) return;
    const today = new Date().toISOString().split('T')[0];
    const nowIso = new Date().toISOString();
    const assign = busAssignments.find(a => a.studentId === studentId);
    const busId = assign?.busId || '';
    const usesBus = Boolean(assign?.usesBus && busId);
    const eveningTrip = busId
      ? busTrips.find(t => t.busId === busId && t.tripDate === today && t.shift === 'evening')
      : undefined;

    setBusAttendance(prev => {
      const existing = prev.find(r => r.studentId === studentId && r.attDate === today && r.shift === 'evening');
      const nextRec: BusAttendanceRecord = {
        id: existing?.id || `batt-early-${studentId}-${today}`,
        tripId: eveningTrip?.id || existing?.tripId,
        studentId,
        busId,
        attDate: today,
        shift: 'evening',
        status: 'left_early',
        markedBy: currentUser.id,
        markedByName: `${currentUser.fullName} (${currentUser.role.replace('_', ' ')})`,
        markedAt: nowIso,
        note
      };
      return existing
        ? prev.map(r => (r.id === existing.id ? nextRec : r))
        : [nextRec, ...prev];
    });

    const route = busRoutes.find(b => b.id === busId);
    setNotifications(prev => [
      {
        id: `notif-early-p-${Date.now()}`,
        userId: 'user-parent-01',
        type: 'notice_published',
        title: `Left Early Recorded: ${stu.fullName}`,
        message: `${stu.fullName} (${stu.className}-${stu.sectionName}) was marked Left Early by ${currentUser.fullName}. ${usesBus ? `Synced to ${route?.busNumber || 'School Bus'} evening drop list.` : ''}`,
        createdAt: nowIso
      },
      ...(usesBus
        ? [
            {
              id: `notif-early-b-${Date.now() + 1}`,
              userId: 'user-bus-01',
              type: 'notice_published' as const,
              title: `Left Early Alert (${route?.busNumber || 'Bus'})`,
              message: `${stu.fullName} (${stu.className}-${stu.sectionName}) left school early (${note}). Moved to Left Early category for evening drop.`,
              createdAt: nowIso
            }
          ]
        : []),
      ...prev
    ]);

    appendAuditLog(
      'STUDENT_LEFT_EARLY',
      'bus_attendance',
      `${stu.fullName} (${stu.className}-${stu.sectionName}) marked Left Early by ${currentUser.fullName}${usesBus ? ` — synced to ${route?.busNumber}` : ''}.`,
      studentId
    );
  };

  const resetDemoData = () => {
    Object.keys(localStorage)
      .filter(k => k.startsWith(STORAGE_PREFIX) || k.startsWith('classbridge_') || k.startsWith('campusly_'))
      .forEach(k => localStorage.removeItem(k));

    const freshStudents = generateSyntheticStudents();
    const { invoices: freshInvoices, payments: freshPayments } = generateInitialInvoicesAndPayments(freshStudents);
    const freshAssignments = generateInitialBusAssignments(freshStudents, INITIAL_BUS_ROUTES);
    const { trips: freshTrips, attendance: freshAttendance } = generateInitialBusTripsAndAttendance(
      freshStudents,
      freshAssignments
    );

    setSchoolSettings(INITIAL_SCHOOL_SETTINGS);
    setStudents(freshStudents);
    setInvoices(freshInvoices);
    setPayments(freshPayments);
    setNotices(INITIAL_NOTICES);
    setComplaints(INITIAL_COMPLAINTS);
    setNotifications(INITIAL_NOTIFICATIONS);
    setHomework(INITIAL_HOMEWORK);
    setRemarks(INITIAL_REMARKS);
    setExams(INITIAL_EXAMS);
    setMarks(INITIAL_MARKS);
    setPermissions(INITIAL_PERMISSIONS);
    setNoticeRules(INITIAL_NOTICE_RULES);
    setAuditLogs(INITIAL_AUDIT_LOGS);
    setBusRoutes(INITIAL_BUS_ROUTES);
    setBusAssignments(freshAssignments);
    setBusTrips(freshTrips);
    setBusAttendance(freshAttendance);
    setCurrentUser(DEMO_USERS.parent);
    setIsAuthenticated(true);
    setSelectedChildId('stu-05a-01');

    try {
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.85 }
      });
    } catch {
      // Safe fallback
    }
  };

  return (
    <AuthContext.Provider value={{
      currentUser,
      activeRole: currentUser.role,
      isAuthenticated,
      motionEnabled,
      setMotionEnabled,
      loginDemoRole,
      loginWithCredentials,
      logout,
      switchRole,
      students,
      invoices,
      payments,
      notices,
      complaints,
      notifications,
      homework,
      remarks,
      exams,
      marks,
      permissions,
      noticeRules,
      facultyMatrix,
      auditLogs,
      busRoutes,
      busAssignments,
      busTrips,
      busAttendance,
      schoolSettings,
      feeStructures: INITIAL_FEE_STRUCTURES,
      selectedChildId,
      setSelectedChildId,
      hasPermission,
      isStudentInScope,
      isNoticeVisibleToMe,
      toggleHomeworkCompletion,
      recordPayment,
      createNotice,
      replyNotice,
      markNoticeRead,
      createComplaint,
      replyComplaint,
      resolveComplaint,
      escalateComplaint,
      updateSchoolSettings,
      updatePermission,
      updateNoticeRule,
      markAllNotificationsRead,
      createFeeMasterStudent,
      matchStudentWithFeeDept,
      completeTeacherStudentPortal,
      sendBulkFeeNotice,
      createHomework,
      addStudentRemark,
      upsertStudentMark,
      addBusRoute,
      updateBusRoute,
      assignStudentToBus,
      toggleStudentBusFacility,
      startBusTrip,
      updateBusLivePosition,
      completeBusTrip,
      markBusAttendance,
      bulkMarkStopDropped,
      markStudentLeftEarly,
      resetDemoData
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
