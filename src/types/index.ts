export type AppRole = 'admin' | 'hod' | 'teacher' | 'fee_dept' | 'parent' | 'student' | 'bus_staff';

export interface UserProfile {
  id: string;
  role: AppRole;
  fullName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  departmentId?: string;
  departmentName?: string;
  branch?: 'Primary' | 'High School' | 'All';
  isPrincipal?: boolean;
  assignedSections?: string[]; // e.g. ['Class 5-A', 'Class 5-B']
  isClassTeacher?: boolean;
  classTeacherSection?: string; // e.g. 'Class 5-A'
  childrenIds?: string[]; // For parent role
  linkedStudentId?: string; // For student portal role
  assignedBusId?: string; // For bus_staff role
}

export interface SchoolSettings {
  id: string;
  schoolName: string;
  tagline: string;
  logoUrl: string;
  academicYear: string;
  affiliationNo: string;
  phone: string;
  principalName: string;
  principalPhone: string;
  feeOfficePhone: string;
  email: string;
  address: string;
  demoMode: boolean;
  primaryColor: string;
}

export interface Student {
  id: string;
  admissionNo: string;
  fullName: string;
  dob: string;
  gender: 'Male' | 'Female' | 'Other';
  classId: string;
  className: string;
  grade: number;
  branch: 'Primary' | 'High School';
  sectionId: string;
  sectionName: string;
  rollNo: number;
  bloodGroup: string;
  parentName: string;
  parentPhone: string;
  parentEmail: string;
  classTeacherName: string;
  classTeacherPhone: string;
  active: boolean;
  feeMatched: boolean;
  usesBus?: boolean;
  isLateJoiner?: boolean;
  joinedOn?: string;
  attendancePct: number;
  recentRemarksCount: number;
  feeStatus: 'paid' | 'partial' | 'due' | 'overdue';
}

export interface MatchCheckResult {
  matched: boolean;
  mismatchedFields: string[];
  student?: Student;
  invoice?: Invoice;
}

export interface FeeHead {
  id: string;
  head: string;
  amount: number;
  dueDate: string;
  term: string;
}

export interface FeeStructure {
  id: string;
  classId: string;
  className: string;
  academicYear: string;
  title: string;
  totalAnnualAmount: number;
  items: FeeHead[];
}

export interface Invoice {
  id: string;
  invoiceNo: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  className: string;
  grade: number;
  branch: 'Primary' | 'High School';
  sectionName: string;
  structureId: string;
  total: number;
  concession: number;
  concessionReason?: string;
  paidAmount: number;
  balanceAmount: number;
  status: 'paid' | 'partial' | 'due' | 'overdue';
  includesTransport?: boolean;
  transportFeeAmount?: number;
  dueDate: string;
  createdAt: string;
}

export interface Payment {
  id: string;
  receiptNo: string;
  invoiceId: string;
  studentId: string;
  studentName: string;
  admissionNo: string;
  className: string;
  grade: number;
  branch: 'Primary' | 'High School';
  amount: number;
  paidOn: string;
  mode: 'Cash' | 'UPI' | 'Cheque' | 'Bank Transfer';
  reference: string;
  recordedBy: string;
  notes?: string;
}

export interface Notice {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: AppRole;
  title: string;
  body: string;
  category: 'Academic' | 'Special Class' | 'Events' | 'Fee Alert' | 'General' | 'Private Mention';
  audienceType: 'school' | 'branch' | 'class' | 'section' | 'department' | 'teachers' | 'parents_of_class' | 'teachers_of_class' | 'managements' | 'fee_dept' | 'hods' | 'user';
  audienceTargetName: string;
  targetBranch?: 'Primary' | 'High School';
  targetClassName?: string;
  targetSectionKey?: string; // e.g., 'Class 5-A'
  targetStudentId?: string;
  expiresOn?: string;
  pinned: boolean;
  createdAt: string;
  readCount: number;
  totalTargetCount: number;
  isReadByCurrentUser?: boolean;
  replies?: NoticeReply[];
}

export interface NoticeReply {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: AppRole;
  body: string;
  createdAt: string;
}

export interface Complaint {
  id: string;
  ticketNo: string;
  studentId: string;
  studentName: string;
  className: string;
  grade: number;
  branch: 'Primary' | 'High School';
  sectionName: string;
  raisedBy: string;
  parentName: string;
  assignedTo: string;
  assignedToName: string;
  category: 'Academic' | 'Fees' | 'Safety' | 'Transport' | 'Facilities' | 'Discipline';
  subject: string;
  status: 'open' | 'replied' | 'escalated' | 'resolved';
  awaitingSince: string;
  escalatedAt?: string;
  createdAt: string;
  messages: ComplaintMessage[];
}

export interface ComplaintMessage {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: AppRole;
  body: string;
  createdAt: string;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: 'notice_published' | 'invoice_generated' | 'payment_recorded' | 'invoice_overdue' | 'complaint_reply' | 'complaint_escalated' | 'remark_posted' | 'homework_posted';
  title: string;
  message: string;
  readAt?: string;
  createdAt: string;
  refId?: string;
}

export interface HomeworkItem {
  id: string;
  sectionKey: string; // e.g., 'Class 5-A'
  className: string;
  sectionName: string;
  subject: string;
  title: string;
  description: string;
  dueDate: string;
  teacherName: string;
  completedByIds: string[];
  createdAt: string;
}

export interface StudentRemark {
  id: string;
  studentId: string;
  studentName: string;
  sectionKey: string;
  authorId: string;
  authorName: string;
  subject: string;
  severity: 'positive' | 'neutral' | 'negative' | 'serious';
  note: string;
  createdAt: string;
}

export interface ExamScheduleItem {
  id: string;
  examTitle: string;
  className: string;
  subject: string;
  examDate: string;
  startTime: string;
  roomNo: string;
  maxMarks: number;
  syllabus: string;
}

export interface MarkRecord {
  id: string;
  examTitle: string;
  studentId: string;
  subject: string;
  score: number;
  maxMarks: number;
  previousScore?: number;
  enteredBy: string;
}

export interface PermissionRow {
  role: AppRole;
  resource: string;
  action: string;
  allowed: boolean;
}

export interface NoticeRuleRow {
  senderRole: AppRole;
  audienceType: string;
  allowed: boolean;
}

export interface SectionSubjectTeacher {
  subject: string;
  teacherId: string;
  teacherName: string;
  phone: string;
  email?: string;
}

export interface SectionFacultyMatrix {
  sectionKey: string;
  className: string;
  grade: number;
  sectionName: string;
  branch: 'Primary' | 'High School';
  classTeacherId: string;
  classTeacherName: string;
  classTeacherPhone: string;
  subjectTeachers: SectionSubjectTeacher[];
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: AppRole;
  action: string;
  resource: string;
  targetId?: string;
  details: string;
  createdAt: string;
}

export type BusTripShift = 'morning' | 'evening';
export type BusTripStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
export type BusAttendanceStatus = 'pending' | 'boarded' | 'dropped' | 'absent' | 'left_early';

export interface BusStop {
  id: string;
  busId: string;
  stopOrder: number;
  stopName: string;
  pickupTime: string;
  dropTime: string;
  lat: number;
  lng: number;
}

export interface BusRoute {
  id: string;
  busNumber: string;
  registrationNo: string;
  routeName: string;
  capacity: number;
  driverName: string;
  driverPhone: string;
  attendantProfileId?: string;
  attendantName: string;
  attendantPhone: string;
  annualFee: number;
  active: boolean;
  stops: BusStop[];
}

export interface StudentBusAssignment {
  id: string;
  studentId: string;
  busId: string | null;
  stopId: string | null;
  usesBus: boolean;
  optedOutAt?: string;
  optOutReason?: string;
  updatedBy?: string;
  updatedAt: string;
}

export interface BusTrip {
  id: string;
  busId: string;
  tripDate: string;
  shift: BusTripShift;
  status: BusTripStatus;
  startedBy?: string;
  startedAt?: string;
  endedAt?: string;
  lastLat?: number;
  lastLng?: number;
  lastSpeedKmh?: number;
  lastHeading?: number;
  lastPingAt?: string;
}

export interface BusAttendanceRecord {
  id: string;
  tripId?: string;
  studentId: string;
  busId: string;
  attDate: string;
  shift: BusTripShift;
  status: BusAttendanceStatus;
  markedBy: string;
  markedByName: string;
  markedAt: string;
  note?: string;
}
