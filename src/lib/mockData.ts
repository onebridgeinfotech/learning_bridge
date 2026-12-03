import { 
  UserProfile, 
  SchoolSettings, 
  Student, 
  FeeStructure, 
  Invoice, 
  Payment, 
  Notice, 
  Complaint, 
  NotificationItem, 
  PermissionRow, 
  NoticeRuleRow,
  HomeworkItem,
  StudentRemark,
  ExamScheduleItem,
  MarkRecord,
  SectionFacultyMatrix,
  SectionSubjectTeacher,
  AuditLogEntry,
  BusRoute,
  StudentBusAssignment,
  BusTrip,
  BusAttendanceRecord
} from '../types';
import { computeStudentFeeTotal } from './domainLogic';

export const INITIAL_SCHOOL_SETTINGS: SchoolSettings = {
  id: 'school-main-01',
  schoolName: 'Delhi Public Academy',
  tagline: 'Excellence in Education, Character & Innovation',
  logoUrl: '',
  academicYear: '2026-2027',
  affiliationNo: 'CBSE/AFF/2026/89421',
  phone: '+91 (040) 2345-6789',
  principalName: 'Dr. V. R. Sharma',
  principalPhone: '+91 98490 11223',
  feeOfficePhone: '+91 98490 55667',
  email: 'office@dpa.edu.in',
  address: 'Campus Square, Jubilee Hills Road No. 36, Hyderabad, Telangana 500033',
  demoMode: true,
  primaryColor: '#2563eb'
};

export const DEMO_USERS: Record<string, UserProfile> = {
  admin: {
    id: 'user-admin-01',
    role: 'admin',
    fullName: 'Dr. V. R. Sharma',
    email: 'principal@dpa.edu.in',
    phone: '+91 98490 11223',
    branch: 'All',
    isPrincipal: true,
    departmentName: 'Main Administration'
  },
  hod: {
    id: 'user-hod-01',
    role: 'hod',
    fullName: 'Mrs. Sunita Menon',
    email: 'hod.primary@dpa.edu.in',
    phone: '+91 98490 22334',
    branch: 'Primary',
    departmentName: 'Primary Branch (Classes 1–5)'
  },
  hod_high: {
    id: 'user-hod-02',
    role: 'hod',
    fullName: 'Dr. Anand Deshmukh',
    email: 'hod.high@dpa.edu.in',
    phone: '+91 98490 33445',
    branch: 'High School',
    departmentName: 'High School Branch (Classes 6–10)'
  },
  teacher: {
    id: 'user-teacher-01',
    role: 'teacher',
    fullName: 'Rajesh Kulkarni',
    email: 'teacher.rajesh@dpa.edu.in',
    phone: '+91 98490 44556',
    branch: 'Primary',
    departmentName: 'Mathematics & Science',
    isClassTeacher: true,
    classTeacherSection: 'Class 5-A',
    assignedSections: ['Class 5-A', 'Class 5-B', 'Class 6-A']
  },
  fee_dept: {
    id: 'user-fee-01',
    role: 'fee_dept',
    fullName: 'Vikramaditya Patel',
    email: 'fees@dpa.edu.in',
    phone: '+91 98490 55667',
    branch: 'All',
    departmentName: 'Fee Management & Accounts'
  },
  parent: {
    id: 'user-parent-01',
    role: 'parent',
    fullName: 'Rakesh Sharma',
    email: 'parent.rakesh@dpa.edu.in',
    phone: '+91 99887 76655',
    childrenIds: ['stu-05a-01', 'stu-08b-03']
  },
  student: {
    id: 'user-student-01',
    role: 'student',
    fullName: 'Aarav Sharma',
    email: 'aarav.sharma@student.dpa.edu.in',
    phone: '+91 99887 76655',
    linkedStudentId: 'stu-05a-01'
  },
  bus_staff: {
    id: 'user-bus-01',
    role: 'bus_staff',
    fullName: 'Venkatesh Goud',
    email: 'bus14@dpa.edu.in',
    phone: '+91 98490 77214',
    assignedBusId: 'bus-14'
  }
};

export const CLASSES = [
  { id: 'cls-1', name: 'Class 1', grade: 1, branch: 'Primary' as const },
  { id: 'cls-2', name: 'Class 2', grade: 2, branch: 'Primary' as const },
  { id: 'cls-3', name: 'Class 3', grade: 3, branch: 'Primary' as const },
  { id: 'cls-4', name: 'Class 4', grade: 4, branch: 'Primary' as const },
  { id: 'cls-5', name: 'Class 5', grade: 5, branch: 'Primary' as const },
  { id: 'cls-6', name: 'Class 6', grade: 6, branch: 'High School' as const },
  { id: 'cls-7', name: 'Class 7', grade: 7, branch: 'High School' as const },
  { id: 'cls-8', name: 'Class 8', grade: 8, branch: 'High School' as const },
  { id: 'cls-9', name: 'Class 9', grade: 9, branch: 'High School' as const },
  { id: 'cls-10', name: 'Class 10', grade: 10, branch: 'High School' as const },
];

export const SECTIONS = ['A', 'B', 'C'];

const CLASS_TEACHER_MAP: Record<string, { name: string; phone: string }> = {
  'Class 5-A': { name: 'Rajesh Kulkarni', phone: '+91 98490 44556' },
  'Class 5-B': { name: 'Priya Nair', phone: '+91 98490 44559' },
  'Class 8-B': { name: 'Meera Iyer', phone: '+91 98490 66778' },
  'Class 10-A': { name: 'Sandeep Verma', phone: '+91 98490 77889' }
};

const FIRST_NAMES_MALE = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Sai', 'Reyansh', 'Ayaan', 'Krishna', 'Ishaan',
  'Shaurya', 'Atharv', 'Advik', 'Pranav', 'Advaith', 'Kabir', 'Dhruv', 'Darsh', 'Rudra', 'Anish'
];
const FIRST_NAMES_FEMALE = [
  'Ananya', 'Aadhya', 'Saanvi', 'Diya', 'Myra', 'Ira', 'Avani', 'Pari', 'Anika', 'Navya',
  'Riya', 'Kavya', 'Sneha', 'Tanvi', 'Meera', 'Khushi', 'Aditi', 'Prisha', 'Siya', 'Shanaya'
];
const LAST_NAMES = [
  'Sharma', 'Verma', 'Reddy', 'Patel', 'Rao', 'Gupta', 'Menon', 'Nair', 'Deshmukh', 'Kulkarni',
  'Choudhary', 'Iyer', 'Bhat', 'Mehta', 'Joshi', 'Mishra', 'Singh', 'Kapoor', 'Banerjee', 'Pillai'
];

export const generateSyntheticStudents = (): Student[] => {
  const students: Student[] = [
    {
      id: 'stu-05a-01',
      admissionNo: 'DPA-2022-0412',
      fullName: 'Aarav Sharma',
      dob: '2016-04-14',
      gender: 'Male',
      classId: 'cls-5',
      className: 'Class 5',
      grade: 5,
      branch: 'Primary',
      sectionId: 'sec-5a',
      sectionName: 'A',
      rollNo: 1,
      bloodGroup: 'B+',
      parentName: 'Rakesh Sharma',
      parentPhone: '+91 99887 76655',
      parentEmail: 'parent.rakesh@dpa.edu.in',
      classTeacherName: 'Rajesh Kulkarni',
      classTeacherPhone: '+91 98490 44556',
      active: true,
      feeMatched: true,
      usesBus: true,
      attendancePct: 94.5,
      recentRemarksCount: 1,
      feeStatus: 'partial'
    },
    {
      id: 'stu-08b-03',
      admissionNo: 'DPA-2019-0188',
      fullName: 'Ananya Sharma',
      dob: '2013-09-22',
      gender: 'Female',
      classId: 'cls-8',
      className: 'Class 8',
      grade: 8,
      branch: 'High School',
      sectionId: 'sec-8b',
      sectionName: 'B',
      rollNo: 3,
      bloodGroup: 'O+',
      parentName: 'Rakesh Sharma',
      parentPhone: '+91 99887 76655',
      parentEmail: 'parent.rakesh@dpa.edu.in',
      classTeacherName: 'Meera Iyer',
      classTeacherPhone: '+91 98490 66778',
      active: true,
      feeMatched: true,
      usesBus: true,
      attendancePct: 98.2,
      recentRemarksCount: 0,
      feeStatus: 'paid'
    },
    // Pre-seeded Late Joiners created by Fee Dept (awaiting Teacher matching!)
    {
      id: 'stu-late-01',
      admissionNo: 'DPA-2026-0901',
      fullName: 'Kabir Malhotra',
      dob: '2016-08-19',
      gender: 'Male',
      classId: 'cls-5',
      className: 'Class 5',
      grade: 5,
      branch: 'Primary',
      sectionId: 'sec-5a',
      sectionName: 'A',
      rollNo: 0, // Assigned by teacher upon portal link
      bloodGroup: 'A+',
      parentName: 'Vikram Malhotra',
      parentPhone: '+91 98111 22334',
      parentEmail: 'vikram.malhotra@example.com',
      classTeacherName: 'Rajesh Kulkarni',
      classTeacherPhone: '+91 98490 44556',
      active: true,
      feeMatched: false,
      usesBus: true,
      isLateJoiner: true,
      joinedOn: '2026-11-28',
      attendancePct: 100,
      recentRemarksCount: 0,
      feeStatus: 'partial'
    },
    {
      id: 'stu-late-02',
      admissionNo: 'DPA-2026-0902',
      fullName: 'Diya Nair',
      dob: '2016-06-11',
      gender: 'Female',
      classId: 'cls-5',
      className: 'Class 5',
      grade: 5,
      branch: 'Primary',
      sectionId: 'sec-5b',
      sectionName: 'B',
      rollNo: 0,
      bloodGroup: 'O+',
      parentName: 'Ramesh Nair',
      parentPhone: '+91 98222 33445',
      parentEmail: 'ramesh.nair@example.com',
      classTeacherName: 'Priya Nair',
      classTeacherPhone: '+91 98490 44559',
      active: true,
      feeMatched: false,
      usesBus: false,
      isLateJoiner: true,
      joinedOn: '2026-11-29',
      attendancePct: 100,
      recentRemarksCount: 0,
      feeStatus: 'due'
    }
  ];

  let count = 2;
  CLASSES.forEach((cls) => {
    SECTIONS.forEach((sec) => {
      const studentsPerSection = 15;
      const sectionKey = `${cls.name}-${sec}`;
      const ct = CLASS_TEACHER_MAP[sectionKey] || {
        name: `Faculty ${cls.grade}${sec}`,
        phone: `+91 98491 ${String(10000 + cls.grade * 100 + sec.charCodeAt(0)).slice(0, 5)}`
      };

      for (let i = 1; i <= studentsPerSection; i++) {
        // Use continue instead of return so the rest of 5-A and 8-B still populate!
        if (cls.id === 'cls-5' && sec === 'A' && i === 1) continue;
        if (cls.id === 'cls-8' && sec === 'B' && i === 3) continue;

        const isMale = count % 2 === 0;
        const fName = isMale 
          ? FIRST_NAMES_MALE[(count * 3) % FIRST_NAMES_MALE.length]
          : FIRST_NAMES_FEMALE[(count * 5) % FIRST_NAMES_FEMALE.length];
        const lName = LAST_NAMES[(count * 7) % LAST_NAMES.length];
        const fullName = `${fName} ${lName}`;
        const pName = `${isMale ? 'Suresh' : 'Rajesh'} ${lName}`;

        const feeStatuses: Array<'paid' | 'partial' | 'due' | 'overdue'> = ['paid', 'paid', 'partial', 'due', 'overdue'];
        const feeStatus = feeStatuses[count % feeStatuses.length];

        students.push({
          id: `stu-${cls.grade}${sec.toLowerCase()}-${String(i).padStart(2, '0')}`,
          admissionNo: `DPA-${2027 - cls.grade}-${String(count + 100).padStart(4, '0')}`,
          fullName,
          dob: `${2021 - cls.grade}-05-${String((i % 25) + 1).padStart(2, '0')}`,
          gender: isMale ? 'Male' : 'Female',
          classId: cls.id,
          className: cls.name,
          grade: cls.grade,
          branch: cls.branch,
          sectionId: `sec-${cls.grade}${sec.toLowerCase()}`,
          sectionName: sec,
          rollNo: i,
          bloodGroup: ['A+', 'B+', 'O+', 'AB+'][count % 4],
          parentName: pName,
          parentPhone: `+91 98490 ${String(10000 + count).slice(0, 5)}`,
          parentEmail: `parent.${fName.toLowerCase()}${count}@example.com`,
          classTeacherName: ct.name,
          classTeacherPhone: ct.phone,
          active: true,
          feeMatched: true,
          usesBus: count % 4 !== 3,
          attendancePct: Math.round((70 + (count % 29)) * 10) / 10,
          recentRemarksCount: count % 6 === 0 ? 3 : (count % 3 === 0 ? 1 : 0),
          feeStatus
        });
        count++;
      }
    });
  });

  return students;
};

export const INITIAL_FEE_STRUCTURES: FeeStructure[] = CLASSES.map((cls) => {
  const baseTuition = cls.grade <= 5 ? 45000 : 65000;
  const transport = 18000;
  const activityLab = cls.grade <= 5 ? 7000 : 12000;
  const examFee = 5000;
  const total = baseTuition + transport + activityLab + examFee;

  return {
    id: `fs-${cls.id}`,
    classId: cls.id,
    className: cls.name,
    academicYear: '2026-2027',
    title: `Annual Fee Structure (${cls.name})`,
    totalAnnualAmount: total,
    items: [
      { id: `fi-t1-${cls.id}`, head: 'Term 1 Tuition & Curriculum', amount: Math.round(baseTuition * 0.5), dueDate: '2026-06-15', term: 'Term 1' },
      { id: `fi-t2-${cls.id}`, head: 'Term 2 Tuition & Curriculum', amount: Math.round(baseTuition * 0.5), dueDate: '2026-12-10', term: 'Term 2' },
      { id: `fi-tr-${cls.id}`, head: 'Annual Transport Facility', amount: transport, dueDate: '2026-07-01', term: 'Annual' },
      { id: `fi-act-${cls.id}`, head: 'Science Lab, Robotics & Activity', amount: activityLab, dueDate: '2026-08-10', term: 'Annual' },
      { id: `fi-ex-${cls.id}`, head: 'Term Examination Fee', amount: examFee, dueDate: '2026-11-20', term: 'Annual' },
    ]
  };
});

export const generateInitialInvoicesAndPayments = (students: Student[]): { invoices: Invoice[]; payments: Payment[] } => {
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  let paySeq = 1;

  students.forEach((stu, idx) => {
    const struct = INITIAL_FEE_STRUCTURES.find(fs => fs.classId === stu.classId) || INITIAL_FEE_STRUCTURES[0];
    const usesBus = stu.usesBus !== false;
    const { total, transportFeeAmount } = computeStudentFeeTotal(struct, usesBus);
    const concession = stu.id === 'stu-05a-01' ? 5000 : (stu.id === 'stu-late-01' ? 25000 : 0);
    const concessionReason =
      stu.id === 'stu-05a-01'
        ? 'Sibling concession (Sister Ananya in Class 8)'
        : stu.id === 'stu-late-01'
        ? 'Late Joiner Term 1 Proration (Joined Nov 2026)'
        : !usesBus
        ? 'Transport facility opted out at joining'
        : undefined;
    const payable = Math.max(0, total - concession);

    let paidAmount = 0;
    let dueDate = '2026-12-10';
    if (stu.feeStatus === 'paid') {
      paidAmount = payable;
      dueDate = '2026-06-15';
    } else if (stu.feeStatus === 'partial') {
      paidAmount = stu.id === 'stu-05a-01' ? 40000 : Math.round(payable * 0.5);
      dueDate = '2026-12-10';
    } else if (stu.feeStatus === 'overdue') {
      paidAmount = 0;
      dueDate = '2026-11-10'; // Past due (current date Nov 30, 2026 -> 20 days overdue!)
    } else {
      paidAmount = 0;
      dueDate = '2026-12-05'; // Due within 5 days (warning window!)
    }

    const balanceAmount = Math.max(0, payable - paidAmount);
    const invId = `inv-${stu.id}`;
    const invNo = `INV-26-${String(idx + 1).padStart(5, '0')}`;

    invoices.push({
      id: invId,
      invoiceNo: invNo,
      studentId: stu.id,
      studentName: stu.fullName,
      admissionNo: stu.admissionNo,
      className: stu.className,
      grade: stu.grade,
      branch: stu.branch,
      sectionName: stu.sectionName,
      structureId: struct.id,
      total,
      concession,
      concessionReason,
      paidAmount,
      balanceAmount,
      status: stu.feeStatus,
      includesTransport: usesBus,
      transportFeeAmount,
      dueDate,
      createdAt: '2026-06-01'
    });

    if (paidAmount > 0) {
      const modes: Array<'UPI' | 'Bank Transfer' | 'Cash' | 'Cheque'> = ['UPI', 'Bank Transfer', 'Cash', 'Cheque'];
      const mode = stu.id === 'stu-05a-01' ? 'UPI' : (stu.id === 'stu-08b-03' ? 'Bank Transfer' : modes[idx % modes.length]);
      payments.push({
        id: `pay-${stu.id}`,
        receiptNo: `RCP-2026-${String(paySeq++).padStart(5, '0')}`,
        invoiceId: invId,
        studentId: stu.id,
        studentName: stu.fullName,
        admissionNo: stu.admissionNo,
        className: `${stu.className}-${stu.sectionName}`,
        grade: stu.grade,
        branch: stu.branch,
        amount: paidAmount,
        paidOn: stu.id === 'stu-05a-01' ? '2026-06-12' : '2026-06-14',
        mode,
        reference: `${mode.replace(/\s+/g, '').toUpperCase()}/2606/${String(100000 + paySeq)}`,
        recordedBy: 'Vikramaditya Patel (Fee Dept)',
        notes: stu.feeStatus === 'paid' ? 'Full year composite fee received' : 'Term 1 installment received'
      });
    }
  });

  return { invoices, payments };
};

export const INITIAL_HOMEWORK: HomeworkItem[] = [
  {
    id: 'hw-01',
    sectionKey: 'Class 5-A',
    className: 'Class 5',
    sectionName: 'A',
    subject: 'Mathematics',
    title: 'Fractions & Decimals Practice Sheet (#4)',
    description: 'Solve Exercise 6.3 questions 1 to 12 in your Math homework notebook. Show step-by-step LCM working.',
    dueDate: '2026-12-01',
    teacherName: 'Rajesh Kulkarni',
    completedByIds: [],
    createdAt: '2026-11-30T08:30:00Z'
  },
  {
    id: 'hw-02',
    sectionKey: 'Class 5-A',
    className: 'Class 5',
    sectionName: 'A',
    subject: 'Science',
    title: 'Solar System & Planetary Orbit Diagram',
    description: 'Draw and label the 8 planets in your Science scrapbook and write 2 facts about Mars and Jupiter.',
    dueDate: '2026-12-02',
    teacherName: 'Kavita Deshpande',
    completedByIds: ['stu-05a-01'],
    createdAt: '2026-11-29T13:00:00Z'
  },
  {
    id: 'hw-03',
    sectionKey: 'Class 5-A',
    className: 'Class 5',
    sectionName: 'A',
    subject: 'English',
    title: 'Comprehension Passage & Grammar Worksheet',
    description: 'Read Chapter 7 ("The Little Explorer") and write answers to Q1–Q5 plus 10 irregular verbs.',
    dueDate: '2026-12-03',
    teacherName: 'Anjali Menon',
    completedByIds: [],
    createdAt: '2026-11-29T15:00:00Z'
  },
  {
    id: 'hw-04',
    sectionKey: 'Class 8-B',
    className: 'Class 8',
    sectionName: 'B',
    subject: 'Physics',
    title: 'Force, Friction & Pressure Numerical Problems',
    description: 'Complete NCERT Chapter 11 back exercises 1–8 and prepare lab observations for Friday.',
    dueDate: '2026-12-01',
    teacherName: 'Meera Iyer',
    completedByIds: [],
    createdAt: '2026-11-30T09:00:00Z'
  }
];

export const INITIAL_REMARKS: StudentRemark[] = [
  {
    id: 'rem-01',
    studentId: 'stu-05a-01',
    studentName: 'Aarav Sharma',
    sectionKey: 'Class 5-A',
    authorId: 'user-teacher-01',
    authorName: 'Rajesh Kulkarni (Class Teacher)',
    subject: 'Mathematics',
    severity: 'positive',
    note: 'Scored 19/20 in Mental Math surprise quiz and helped peers with fractions revision.',
    createdAt: '2026-11-29T11:30:00Z'
  },
  {
    id: 'rem-02',
    studentId: 'stu-05a-01',
    studentName: 'Aarav Sharma',
    sectionKey: 'Class 5-A',
    authorId: 'user-teacher-02',
    authorName: 'Anjali Menon (English)',
    subject: 'English',
    severity: 'neutral',
    note: 'Forgot English workbook on Friday; requested to bring it signed by parent on Monday.',
    createdAt: '2026-11-27T14:20:00Z'
  },
  {
    id: 'rem-03',
    studentId: 'stu-08b-03',
    studentName: 'Ananya Sharma',
    sectionKey: 'Class 8-B',
    authorId: 'user-teacher-03',
    authorName: 'Meera Iyer (Physics)',
    subject: 'Physics',
    severity: 'positive',
    note: 'Selected for Zonal Science Olympiad Stage 2 after topping mock test.',
    createdAt: '2026-11-28T16:10:00Z'
  }
];

export const INITIAL_EXAMS: ExamScheduleItem[] = [
  {
    id: 'ex-01',
    examTitle: 'Term 2 Mid-Term Assessment',
    className: 'Class 5',
    subject: 'Mathematics',
    examDate: '2026-12-08',
    startTime: '09:30 AM – 11:30 AM',
    roomNo: 'Block A • Room 204',
    maxMarks: 50,
    syllabus: 'Chapters 5 & 6: Factors, Multiples, Fractions & Decimals'
  },
  {
    id: 'ex-02',
    examTitle: 'Term 2 Mid-Term Assessment',
    className: 'Class 5',
    subject: 'Science',
    examDate: '2026-12-10',
    startTime: '09:30 AM – 11:30 AM',
    roomNo: 'Block A • Room 204',
    maxMarks: 50,
    syllabus: 'Chapters 7 & 8: Earth, Space & Matter States'
  },
  {
    id: 'ex-03',
    examTitle: 'Term 2 Mid-Term Assessment',
    className: 'Class 5',
    subject: 'English',
    examDate: '2026-12-12',
    startTime: '09:30 AM – 11:30 AM',
    roomNo: 'Block A • Room 204',
    maxMarks: 50,
    syllabus: 'Grammar: Tenses, Unseen Comprehension & Letter Writing'
  },
  {
    id: 'ex-04',
    examTitle: 'Pre-Annual Unit Assessment',
    className: 'Class 8',
    subject: 'Physics & Chemistry',
    examDate: '2026-12-07',
    startTime: '09:00 AM – 11:30 AM',
    roomNo: 'Senior Wing • Hall 102',
    maxMarks: 80,
    syllabus: 'Force, Pressure, Sound & Chemical Effects of Current'
  },
  {
    id: 'ex-05',
    examTitle: 'Pre-Annual Unit Assessment',
    className: 'Class 8',
    subject: 'Mathematics',
    examDate: '2026-12-09',
    startTime: '09:00 AM – 11:30 AM',
    roomNo: 'Senior Wing • Hall 102',
    maxMarks: 80,
    syllabus: 'Algebraic Expressions, Mensuration & Direct/Inverse Proportions'
  }
];

export const INITIAL_MARKS: MarkRecord[] = [
  { id: 'mk-01', examTitle: 'Term 1 Final', studentId: 'stu-05a-01', subject: 'Mathematics', score: 92, maxMarks: 100, previousScore: 88, enteredBy: 'Rajesh Kulkarni' },
  { id: 'mk-02', examTitle: 'Term 1 Final', studentId: 'stu-05a-01', subject: 'Science', score: 87, maxMarks: 100, previousScore: 84, enteredBy: 'Kavita Deshpande' },
  { id: 'mk-03', examTitle: 'Term 1 Final', studentId: 'stu-08b-03', subject: 'Physics', score: 96, maxMarks: 100, previousScore: 91, enteredBy: 'Meera Iyer' },
  { id: 'mk-04', examTitle: 'Term 1 Final', studentId: 'stu-5a-02', subject: 'Mathematics', score: 29, maxMarks: 100, previousScore: 52, enteredBy: 'Rajesh Kulkarni' }
];

export const INITIAL_NOTICES: Notice[] = [
  {
    id: 'not-01',
    authorId: 'user-admin-01',
    authorName: 'Dr. V. R. Sharma (Principal)',
    authorRole: 'admin',
    title: 'Annual Sports & Athletic Meet 2026 — Schedule & Guidelines',
    body: 'The Annual Sports Day for Classes 1 to 10 will be held on December 18th & 19th at the Senior School Grounds. All parents are cordially invited. Track events start promptly at 8:30 AM.',
    category: 'Events',
    audienceType: 'school',
    audienceTargetName: 'Whole School (Classes 1–10)',
    pinned: true,
    createdAt: '2026-11-28T09:30:00Z',
    readCount: 384,
    totalTargetCount: 450,
    isReadByCurrentUser: true,
    replies: [
      {
        id: 'rep-01',
        authorId: 'user-parent-01',
        authorName: 'Rakesh Sharma',
        authorRole: 'parent',
        body: 'Will transport buses run as per regular morning timings on both days?',
        createdAt: '2026-11-28T14:15:00Z'
      },
      {
        id: 'rep-02',
        authorId: 'user-admin-01',
        authorName: 'Dr. V. R. Sharma (Principal)',
        authorRole: 'admin',
        body: 'Yes, regular bus pickups in the morning. Evening drop at 4:30 PM.',
        createdAt: '2026-11-28T16:00:00Z'
      }
    ]
  },
  {
    id: 'not-02',
    authorId: 'user-teacher-01',
    authorName: 'Rajesh Kulkarni (Class Teacher)',
    authorRole: 'teacher',
    title: 'Tomorrow Special Class: Class 5-A Mathematics Revision Workshop',
    body: 'Tomorrow (Tuesday) there will be an extra 45-minute Olympiad & Fractions special revision class from 3:15 PM to 4:00 PM in Room 204 for Class 5-A. Afternoon bus students will be accommodated on the 4:15 PM late route.',
    category: 'Special Class',
    audienceType: 'section',
    audienceTargetName: 'Class 5-A (Parents & Students)',
    targetSectionKey: 'Class 5-A',
    pinned: true,
    createdAt: '2026-11-30T08:00:00Z',
    readCount: 14,
    totalTargetCount: 15,
    isReadByCurrentUser: false,
    replies: []
  },
  {
    id: 'not-03',
    authorId: 'user-fee-01',
    authorName: 'Vikramaditya Patel (Fee Dept)',
    authorRole: 'fee_dept',
    title: 'Term 2 Fee Clearance Reminder (Last Date: 10 December)',
    body: 'Parents with outstanding Term 2 tuition balances are requested to settle accounts before 10 December 2026. Offline payments via UPI, Cheque, or Bank Transfer are accepted at the Fee Counter (9 AM – 3 PM).',
    category: 'Fee Alert',
    audienceType: 'school',
    audienceTargetName: 'Pending Fee Accounts',
    pinned: false,
    createdAt: '2026-11-25T10:00:00Z',
    readCount: 218,
    totalTargetCount: 450,
    isReadByCurrentUser: false,
    replies: []
  },
  {
    id: 'not-04',
    authorId: 'user-hod-02',
    authorName: 'Dr. Anand Deshmukh (HOD High School)',
    authorRole: 'hod',
    title: 'Class 8 Parents Only: Science Exhibition & Lab Orientation',
    body: 'Parents of Class 8 students are invited to inspect student robotics prototypes on Saturday 10:30 AM – 12:30 PM at High School Innovation Lab.',
    category: 'Academic',
    audienceType: 'parents_of_class',
    audienceTargetName: 'Class 8 Parents Only',
    targetBranch: 'High School',
    targetClassName: 'Class 8',
    pinned: false,
    createdAt: '2026-11-29T12:00:00Z',
    readCount: 38,
    totalTargetCount: 45,
    isReadByCurrentUser: false,
    replies: []
  }
];

export const INITIAL_COMPLAINTS: Complaint[] = [
  {
    id: 'comp-01',
    ticketNo: 'CMP-26-089',
    studentId: 'stu-05a-01',
    studentName: 'Aarav Sharma',
    className: 'Class 5',
    grade: 5,
    branch: 'Primary',
    sectionName: 'A',
    raisedBy: 'user-parent-01',
    parentName: 'Rakesh Sharma',
    assignedTo: 'user-hod-01',
    assignedToName: 'Mrs. Sunita Menon (HOD Primary)',
    category: 'Transport',
    subject: 'Bus Route #14 consistently arriving 35 minutes late at Jubilee Hills stop',
    status: 'replied',
    awaitingSince: '2026-11-29T10:00:00Z',
    createdAt: '2026-11-28T08:15:00Z',
    messages: [
      {
        id: 'cmsg-01',
        authorId: 'user-parent-01',
        authorName: 'Rakesh Sharma (Parent)',
        authorRole: 'parent',
        body: 'Over the last 4 school days, Bus 14 has reached the Jubilee Hills stop at 8:40 AM instead of 8:05 AM. Please coordinate with the transport supervisor.',
        createdAt: '2026-11-28T08:15:00Z'
      },
      {
        id: 'cmsg-02',
        authorId: 'user-hod-01',
        authorName: 'Mrs. Sunita Menon (HOD Primary)',
        authorRole: 'hod',
        body: 'Thank you Mr. Sharma. We rerouted Bus #14 via Road 10 to bypass metro roadwork starting tomorrow morning.',
        createdAt: '2026-11-29T10:00:00Z'
      }
    ]
  },
  {
    id: 'comp-02',
    ticketNo: 'CMP-26-081',
    studentId: 'stu-5a-02',
    studentName: 'Aditya Reddy',
    className: 'Class 5',
    grade: 5,
    branch: 'Primary',
    sectionName: 'A',
    raisedBy: 'user-parent-02',
    parentName: 'Venkat Reddy',
    assignedTo: 'user-admin-01',
    assignedToName: 'Dr. V. R. Sharma (Principal)',
    category: 'Safety',
    subject: 'Broken playground swing chain near Primary Wing court',
    status: 'escalated',
    awaitingSince: '2026-11-26T07:30:00Z',
    escalatedAt: '2026-11-29T08:00:00Z',
    createdAt: '2026-11-26T07:30:00Z',
    messages: [
      {
        id: 'cmsg-03',
        authorId: 'user-parent-02',
        authorName: 'Venkat Reddy (Parent)',
        authorRole: 'parent',
        body: 'The left swing metal chain snapped and needs urgent maintenance before recess.',
        createdAt: '2026-11-26T07:30:00Z'
      }
    ]
  },
  {
    id: 'comp-03',
    ticketNo: 'CMP-26-074',
    studentId: 'stu-08b-03',
    studentName: 'Ananya Sharma',
    className: 'Class 8',
    grade: 8,
    branch: 'High School',
    sectionName: 'B',
    raisedBy: 'user-parent-01',
    parentName: 'Rakesh Sharma',
    assignedTo: 'user-hod-02',
    assignedToName: 'Dr. Anand Deshmukh (HOD High School)',
    category: 'Academic',
    subject: 'Request for additional doubt-clearing sessions before Science Olympiad',
    status: 'resolved',
    awaitingSince: '2026-11-20T11:00:00Z',
    createdAt: '2026-11-18T11:00:00Z',
    messages: [
      {
        id: 'cmsg-04',
        authorId: 'user-parent-01',
        authorName: 'Rakesh Sharma (Parent)',
        authorRole: 'parent',
        body: 'Can the Physics department arrange two remedial sessions on Saturdays for Science Olympiad?',
        createdAt: '2026-11-18T11:00:00Z'
      },
      {
        id: 'cmsg-05',
        authorId: 'user-hod-02',
        authorName: 'Dr. Anand Deshmukh (HOD High School)',
        authorRole: 'hod',
        body: 'Arranged. Special Olympiad workshops scheduled every Saturday 10:00 AM – 12:00 PM in Physics Lab 2.',
        createdAt: '2026-11-19T09:00:00Z'
      }
    ]
  }
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-01',
    userId: 'user-parent-01',
    type: 'remark_posted',
    title: 'Positive Remark for Aarav Sharma (Mathematics)',
    message: 'Rajesh Kulkarni noted: "Scored 19/20 in Mental Math surprise quiz and helped peers."',
    createdAt: '2026-11-29T11:30:00Z'
  },
  {
    id: 'notif-02',
    userId: 'user-parent-01',
    type: 'notice_published',
    title: 'Tomorrow Special Class: Class 5-A Math Workshop',
    message: 'Special revision workshop scheduled tomorrow 3:15 PM – 4:00 PM in Room 204.',
    createdAt: '2026-11-30T08:00:00Z'
  },
  {
    id: 'notif-03',
    userId: 'user-parent-01',
    type: 'complaint_reply',
    title: 'HOD Replied to Ticket #CMP-26-089',
    message: 'Mrs. Sunita Menon (HOD Primary) replied to your transport inquiry regarding Bus #14.',
    createdAt: '2026-11-29T10:00:00Z'
  },
  {
    id: 'notif-04',
    userId: 'user-admin-01',
    type: 'complaint_escalated',
    title: 'URGENT: Complaint Auto-Escalated',
    message: 'Complaint #CMP-26-081 (Safety) on Primary Playground exceeded 3-day SLA.',
    createdAt: '2026-11-29T08:00:00Z'
  }
];

export const INITIAL_PERMISSIONS: PermissionRow[] = [
  // Admin
  { role: 'admin', resource: 'students', action: 'view', allowed: true },
  { role: 'admin', resource: 'students', action: 'write', allowed: true },
  { role: 'admin', resource: 'fees', action: 'manage', allowed: true },
  { role: 'admin', resource: 'invoices', action: 'view', allowed: true },
  { role: 'admin', resource: 'payments', action: 'record', allowed: true },
  { role: 'admin', resource: 'notices', action: 'create', allowed: true },
  { role: 'admin', resource: 'notices', action: 'view', allowed: true },
  { role: 'admin', resource: 'complaints', action: 'create', allowed: true },
  { role: 'admin', resource: 'complaints', action: 'reply', allowed: true },
  { role: 'admin', resource: 'complaints', action: 'view', allowed: true },
  { role: 'admin', resource: 'settings', action: 'write', allowed: true },
  { role: 'admin', resource: 'bus', action: 'view', allowed: true },
  { role: 'admin', resource: 'bus', action: 'manage', allowed: true },
  { role: 'admin', resource: 'bus_attendance', action: 'take', allowed: true },

  // HOD
  { role: 'hod', resource: 'students', action: 'view', allowed: true },
  { role: 'hod', resource: 'students', action: 'write', allowed: false },
  { role: 'hod', resource: 'fees', action: 'manage', allowed: false },
  { role: 'hod', resource: 'invoices', action: 'view', allowed: true },
  { role: 'hod', resource: 'payments', action: 'record', allowed: false },
  { role: 'hod', resource: 'notices', action: 'create', allowed: true },
  { role: 'hod', resource: 'notices', action: 'view', allowed: true },
  { role: 'hod', resource: 'complaints', action: 'create', allowed: false },
  { role: 'hod', resource: 'complaints', action: 'reply', allowed: true },
  { role: 'hod', resource: 'complaints', action: 'view', allowed: true },
  { role: 'hod', resource: 'settings', action: 'write', allowed: false },
  { role: 'hod', resource: 'bus', action: 'view', allowed: true },
  { role: 'hod', resource: 'bus', action: 'manage', allowed: false },
  { role: 'hod', resource: 'bus_attendance', action: 'take', allowed: false },

  // Teacher
  { role: 'teacher', resource: 'students', action: 'view', allowed: true },
  { role: 'teacher', resource: 'students', action: 'write', allowed: true },
  { role: 'teacher', resource: 'fees', action: 'manage', allowed: false },
  { role: 'teacher', resource: 'invoices', action: 'view', allowed: true },
  { role: 'teacher', resource: 'payments', action: 'record', allowed: false },
  { role: 'teacher', resource: 'notices', action: 'create', allowed: true },
  { role: 'teacher', resource: 'notices', action: 'view', allowed: true },
  { role: 'teacher', resource: 'complaints', action: 'create', allowed: false },
  { role: 'teacher', resource: 'complaints', action: 'reply', allowed: true },
  { role: 'teacher', resource: 'complaints', action: 'view', allowed: true },
  { role: 'teacher', resource: 'settings', action: 'write', allowed: false },
  { role: 'teacher', resource: 'bus', action: 'view', allowed: true },
  { role: 'teacher', resource: 'bus', action: 'manage', allowed: false },
  { role: 'teacher', resource: 'bus_attendance', action: 'take', allowed: false },

  // Fee Dept
  { role: 'fee_dept', resource: 'students', action: 'view', allowed: true },
  { role: 'fee_dept', resource: 'students', action: 'write', allowed: true },
  { role: 'fee_dept', resource: 'fees', action: 'manage', allowed: true },
  { role: 'fee_dept', resource: 'invoices', action: 'view', allowed: true },
  { role: 'fee_dept', resource: 'payments', action: 'record', allowed: true },
  { role: 'fee_dept', resource: 'notices', action: 'create', allowed: true },
  { role: 'fee_dept', resource: 'notices', action: 'view', allowed: true },
  { role: 'fee_dept', resource: 'complaints', action: 'create', allowed: false },
  { role: 'fee_dept', resource: 'complaints', action: 'reply', allowed: false },
  { role: 'fee_dept', resource: 'complaints', action: 'view', allowed: false },
  { role: 'fee_dept', resource: 'settings', action: 'write', allowed: false },
  { role: 'fee_dept', resource: 'bus', action: 'view', allowed: true },
  { role: 'fee_dept', resource: 'bus', action: 'manage', allowed: false },
  { role: 'fee_dept', resource: 'bus_attendance', action: 'take', allowed: false },

  // Parent
  { role: 'parent', resource: 'students', action: 'view', allowed: true },
  { role: 'parent', resource: 'students', action: 'write', allowed: false },
  { role: 'parent', resource: 'fees', action: 'manage', allowed: false },
  { role: 'parent', resource: 'invoices', action: 'view', allowed: true },
  { role: 'parent', resource: 'payments', action: 'record', allowed: false },
  { role: 'parent', resource: 'notices', action: 'create', allowed: false },
  { role: 'parent', resource: 'notices', action: 'view', allowed: true },
  { role: 'parent', resource: 'complaints', action: 'create', allowed: true },
  { role: 'parent', resource: 'complaints', action: 'reply', allowed: true },
  { role: 'parent', resource: 'complaints', action: 'view', allowed: true },
  { role: 'parent', resource: 'settings', action: 'write', allowed: false },
  { role: 'parent', resource: 'bus', action: 'view', allowed: true },
  { role: 'parent', resource: 'bus', action: 'manage', allowed: false },
  { role: 'parent', resource: 'bus_attendance', action: 'take', allowed: false },

  // Student (Read-Only Portal)
  { role: 'student', resource: 'students', action: 'view', allowed: true },
  { role: 'student', resource: 'students', action: 'write', allowed: false },
  { role: 'student', resource: 'fees', action: 'manage', allowed: false },
  { role: 'student', resource: 'invoices', action: 'view', allowed: true },
  { role: 'student', resource: 'payments', action: 'record', allowed: false },
  { role: 'student', resource: 'notices', action: 'create', allowed: false },
  { role: 'student', resource: 'notices', action: 'view', allowed: true },
  { role: 'student', resource: 'complaints', action: 'create', allowed: false },
  { role: 'student', resource: 'complaints', action: 'reply', allowed: false },
  { role: 'student', resource: 'complaints', action: 'view', allowed: false },
  { role: 'student', resource: 'settings', action: 'write', allowed: false },
  { role: 'student', resource: 'bus', action: 'view', allowed: true },
  { role: 'student', resource: 'bus', action: 'manage', allowed: false },
  { role: 'student', resource: 'bus_attendance', action: 'take', allowed: false },

  // Bus Staff (Driver / Attendant — minimal focused workspace)
  { role: 'bus_staff', resource: 'students', action: 'view', allowed: false },
  { role: 'bus_staff', resource: 'students', action: 'write', allowed: false },
  { role: 'bus_staff', resource: 'fees', action: 'manage', allowed: false },
  { role: 'bus_staff', resource: 'invoices', action: 'view', allowed: false },
  { role: 'bus_staff', resource: 'payments', action: 'record', allowed: false },
  { role: 'bus_staff', resource: 'notices', action: 'create', allowed: false },
  { role: 'bus_staff', resource: 'notices', action: 'view', allowed: true },
  { role: 'bus_staff', resource: 'complaints', action: 'create', allowed: false },
  { role: 'bus_staff', resource: 'complaints', action: 'reply', allowed: false },
  { role: 'bus_staff', resource: 'complaints', action: 'view', allowed: false },
  { role: 'bus_staff', resource: 'settings', action: 'write', allowed: false },
  { role: 'bus_staff', resource: 'bus', action: 'view', allowed: true },
  { role: 'bus_staff', resource: 'bus', action: 'manage', allowed: false },
  { role: 'bus_staff', resource: 'bus_attendance', action: 'take', allowed: true }
];

export const INITIAL_NOTICE_RULES: NoticeRuleRow[] = [
  { senderRole: 'admin', audienceType: 'school', allowed: true },
  { senderRole: 'admin', audienceType: 'branch', allowed: true },
  { senderRole: 'admin', audienceType: 'managements', allowed: true },
  { senderRole: 'admin', audienceType: 'hods', allowed: true },
  { senderRole: 'admin', audienceType: 'fee_dept', allowed: true },
  { senderRole: 'admin', audienceType: 'class', allowed: true },
  { senderRole: 'admin', audienceType: 'section', allowed: true },
  { senderRole: 'admin', audienceType: 'teachers', allowed: true },
  { senderRole: 'admin', audienceType: 'user', allowed: true },

  { senderRole: 'hod', audienceType: 'branch', allowed: true },
  { senderRole: 'hod', audienceType: 'parents_of_class', allowed: true },
  { senderRole: 'hod', audienceType: 'teachers_of_class', allowed: true },
  { senderRole: 'hod', audienceType: 'teachers', allowed: true },
  { senderRole: 'hod', audienceType: 'school', allowed: false },

  { senderRole: 'teacher', audienceType: 'section', allowed: true },
  { senderRole: 'teacher', audienceType: 'user', allowed: true },
  { senderRole: 'teacher', audienceType: 'school', allowed: false },

  { senderRole: 'fee_dept', audienceType: 'school', allowed: true },
  { senderRole: 'fee_dept', audienceType: 'class', allowed: true },
  { senderRole: 'fee_dept', audienceType: 'user', allowed: true },

  { senderRole: 'parent', audienceType: 'school', allowed: false },
  { senderRole: 'student', audienceType: 'school', allowed: false }
];

const SUBJECT_POOL_PRIMARY = [
  'Mathematics',
  'Environmental Science',
  'English Literature',
  'Social Studies',
  'Second Language (Hindi)',
  'Computer Lab'
];

const SUBJECT_POOL_HIGH = [
  'Mathematics',
  'Physics & Chemistry',
  'English Core',
  'Social Science & History',
  'Second Language (Telugu / Hindi)',
  'Computer Science & Robotics'
];

const FACULTY_NAME_POOL = [
  'Rajesh Kulkarni', 'Kavita Deshpande', 'Meera Iyer', 'Sandeep Verma', 'Priya Nair',
  'Anand Prakash', 'Shalini Menon', 'Deepak Joshi', 'Ritu Malhotra', 'Harish Chandra',
  'Nandini Bose', 'Vikramaditya Sen', 'Pooja Gokhale', 'Tarun Chatterjee', 'Sneha Bansal',
  'Karthik Subramanian', 'Divya Agarwal', 'Nikhil Kulkarni'
];

export function generateFacultyMatrix(): SectionFacultyMatrix[] {
  const matrix: SectionFacultyMatrix[] = [];

  for (let cIdx = 0; cIdx < CLASSES.length; cIdx++) {
    const cls = CLASSES[cIdx];
    const subjects = cls.grade <= 5 ? SUBJECT_POOL_PRIMARY : SUBJECT_POOL_HIGH;

    for (let sIdx = 0; sIdx < SECTIONS.length; sIdx++) {
      const sec = SECTIONS[sIdx];
      const sectionKey = `${cls.name}-${sec}`;
      const mapped = CLASS_TEACHER_MAP[sectionKey];
      const fallbackIdx = (cIdx * 3 + sIdx) % FACULTY_NAME_POOL.length;
      const classTeacherName = mapped ? mapped.name : FACULTY_NAME_POOL[fallbackIdx];
      const classTeacherPhone = mapped
        ? mapped.phone
        : `+91 9849${String(10 + ((cIdx * 3 + sIdx) % 89))} ${String(20100 + cIdx * 310 + sIdx * 111).slice(0, 5)}`;
      const classTeacherId =
        sectionKey === 'Class 5-A'
          ? 'user-teacher-01'
          : `fac-${cls.grade}${sec.toLowerCase()}-ct`;

      const subjectTeachers: SectionSubjectTeacher[] = subjects.map((subject, subjIdx) => {
        if (subjIdx === 0) {
          return {
            subject,
            teacherId: classTeacherId,
            teacherName: classTeacherName,
            phone: classTeacherPhone,
            email: `${classTeacherName.toLowerCase().replace(/[^a-z]+/g, '.')}@dpa.edu.in`
          };
        }
        const poolIdx = (cIdx * 5 + sIdx * 2 + subjIdx + 1) % FACULTY_NAME_POOL.length;
        let teacherName = FACULTY_NAME_POOL[poolIdx];
        if (teacherName === classTeacherName) {
          teacherName = FACULTY_NAME_POOL[(poolIdx + 3) % FACULTY_NAME_POOL.length];
        }
        const phoneSuffix = String(30500 + cIdx * 197 + sIdx * 73 + subjIdx * 41).slice(0, 5);
        return {
          subject,
          teacherId: `fac-${cls.grade}${sec.toLowerCase()}-s${subjIdx + 1}`,
          teacherName,
          phone: `+91 9849${String(20 + ((poolIdx + subjIdx) % 79))} ${phoneSuffix}`,
          email: `${teacherName.toLowerCase().replace(/[^a-z]+/g, '.')}@dpa.edu.in`
        };
      });

      matrix.push({
        sectionKey,
        className: cls.name,
        grade: cls.grade,
        sectionName: sec,
        branch: cls.branch,
        classTeacherId,
        classTeacherName,
        classTeacherPhone,
        subjectTeachers
      });
    }
  }

  return matrix;
}

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'aud-01',
    actorId: 'user-admin-01',
    actorName: 'Dr. V. R. Sharma',
    actorRole: 'admin',
    action: 'RULE_VERIFY',
    resource: 'notice_rules',
    details: 'Confirmed Primary & High School HODs scoped strictly to assigned wing.',
    createdAt: '2026-11-28T09:15:00Z'
  },
  {
    id: 'aud-02',
    actorId: 'user-fee-01',
    actorName: 'Suresh Menon',
    actorRole: 'fee_dept',
    action: 'LATE_JOINER_CREATE',
    resource: 'students',
    targetId: 'stu-late-01',
    details: 'Pre-created Fee Master Account for late joiner Kabira Malhotra (Class 6-B).',
    createdAt: '2026-11-29T10:30:00Z'
  },
  {
    id: 'aud-03',
    actorId: 'user-hod-high',
    actorName: 'Prof. Vikram Rao',
    actorRole: 'hod',
    action: 'COMPLAINT_REPLY',
    resource: 'complaints',
    targetId: 'cmp-02',
    details: 'Reviewed High School lab safety ticket CMP-2026-0092 and scheduled briefing.',
    createdAt: '2026-11-29T15:40:00Z'
  }
];

export const INITIAL_BUS_ROUTES: BusRoute[] = [
  {
    id: 'bus-14',
    busNumber: 'BUS-14',
    registrationNo: 'TS-09-UB-4414',
    routeName: 'Route 14 • Jubilee Hills – Madhapur',
    capacity: 42,
    driverName: 'Ramesh Yadav',
    driverPhone: '+91 98490 77114',
    attendantProfileId: 'user-bus-01',
    attendantName: 'Venkatesh Goud',
    attendantPhone: '+91 98490 77214',
    annualFee: 18000,
    active: true,
    stops: [
      { id: 'stop-14-1', busId: 'bus-14', stopOrder: 1, stopName: 'Madhapur Image Hospital', pickupTime: '07:20 AM', dropTime: '04:35 PM', lat: 17.4418, lng: 78.3915 },
      { id: 'stop-14-2', busId: 'bus-14', stopOrder: 2, stopName: 'Hitech City Cyber Towers', pickupTime: '07:30 AM', dropTime: '04:25 PM', lat: 17.4504, lng: 78.3812 },
      { id: 'stop-14-3', busId: 'bus-14', stopOrder: 3, stopName: 'Jubilee Hills Checkpost', pickupTime: '07:42 AM', dropTime: '04:12 PM', lat: 17.4289, lng: 78.4126 },
      { id: 'stop-14-4', busId: 'bus-14', stopOrder: 4, stopName: 'Peddamma Gudi Metro', pickupTime: '07:52 AM', dropTime: '04:02 PM', lat: 17.4307, lng: 78.4084 },
      { id: 'stop-14-5', busId: 'bus-14', stopOrder: 5, stopName: 'Campus Square School Gate', pickupTime: '08:10 AM', dropTime: '03:45 PM', lat: 17.4342, lng: 78.4041 }
    ]
  },
  {
    id: 'bus-07',
    busNumber: 'BUS-07',
    registrationNo: 'TS-09-UB-2207',
    routeName: 'Route 07 • Banjara Hills – Somajiguda',
    capacity: 40,
    driverName: 'Srinivas Rao',
    driverPhone: '+91 98490 77107',
    attendantName: 'Lakshmi Narayana',
    attendantPhone: '+91 98490 77207',
    annualFee: 18000,
    active: true,
    stops: [
      { id: 'stop-07-1', busId: 'bus-07', stopOrder: 1, stopName: 'Somajiguda Circle', pickupTime: '07:25 AM', dropTime: '04:30 PM', lat: 17.4239, lng: 78.4580 },
      { id: 'stop-07-2', busId: 'bus-07', stopOrder: 2, stopName: 'Banjara Hills Road No. 12', pickupTime: '07:38 AM', dropTime: '04:18 PM', lat: 17.4121, lng: 78.4424 },
      { id: 'stop-07-3', busId: 'bus-07', stopOrder: 3, stopName: 'KBR Park Junction', pickupTime: '07:52 AM', dropTime: '04:04 PM', lat: 17.4230, lng: 78.4202 },
      { id: 'stop-07-4', busId: 'bus-07', stopOrder: 4, stopName: 'Campus Square School Gate', pickupTime: '08:10 AM', dropTime: '03:45 PM', lat: 17.4342, lng: 78.4041 }
    ]
  },
  {
    id: 'bus-11',
    busNumber: 'BUS-11',
    registrationNo: 'TS-09-UB-3111',
    routeName: 'Route 11 • Kondapur – Gachibowli',
    capacity: 45,
    driverName: 'Mahesh Kumar',
    driverPhone: '+91 98490 77111',
    attendantName: 'Prakash Reddy',
    attendantPhone: '+91 98490 77211',
    annualFee: 18000,
    active: true,
    stops: [
      { id: 'stop-11-1', busId: 'bus-11', stopOrder: 1, stopName: 'Kondapur RTA Office', pickupTime: '07:15 AM', dropTime: '04:40 PM', lat: 17.4622, lng: 78.3568 },
      { id: 'stop-11-2', busId: 'bus-11', stopOrder: 2, stopName: 'Gachibowli Stadium', pickupTime: '07:32 AM', dropTime: '04:22 PM', lat: 17.4401, lng: 78.3489 },
      { id: 'stop-11-3', busId: 'bus-11', stopOrder: 3, stopName: 'Mindspace Underpass', pickupTime: '07:48 AM', dropTime: '04:05 PM', lat: 17.4435, lng: 78.3772 },
      { id: 'stop-11-4', busId: 'bus-11', stopOrder: 4, stopName: 'Campus Square School Gate', pickupTime: '08:10 AM', dropTime: '03:45 PM', lat: 17.4342, lng: 78.4041 }
    ]
  },
  {
    id: 'bus-19',
    busNumber: 'BUS-19',
    registrationNo: 'TS-09-UB-5519',
    routeName: 'Route 19 • Film Nagar – Tolichowki',
    capacity: 36,
    driverName: 'Imran Khan',
    driverPhone: '+91 98490 77119',
    attendantName: 'Raju Naik',
    attendantPhone: '+91 98490 77219',
    annualFee: 18000,
    active: true,
    stops: [
      { id: 'stop-19-1', busId: 'bus-19', stopOrder: 1, stopName: 'Tolichowki Cross Road', pickupTime: '07:28 AM', dropTime: '04:28 PM', lat: 17.3986, lng: 78.4148 },
      { id: 'stop-19-2', busId: 'bus-19', stopOrder: 2, stopName: 'Film Nagar Temple', pickupTime: '07:42 AM', dropTime: '04:14 PM', lat: 17.4126, lng: 78.4071 },
      { id: 'stop-19-3', busId: 'bus-19', stopOrder: 3, stopName: 'Apollo Hospital Gate', pickupTime: '07:55 AM', dropTime: '04:00 PM', lat: 17.4170, lng: 78.4119 },
      { id: 'stop-19-4', busId: 'bus-19', stopOrder: 4, stopName: 'Campus Square School Gate', pickupTime: '08:10 AM', dropTime: '03:45 PM', lat: 17.4342, lng: 78.4041 }
    ]
  }
];

export function generateInitialBusAssignments(
  students: Student[],
  routes: BusRoute[]
): StudentBusAssignment[] {
  const now = new Date().toISOString();
  return students.map((stu, idx) => {
    const usesBus = stu.usesBus !== false;
    if (stu.id === 'stu-05a-01' || stu.id === 'stu-08b-03') {
      return {
        id: `assign-${stu.id}`,
        studentId: stu.id,
        busId: 'bus-14',
        stopId: 'stop-14-3',
        usesBus: true,
        updatedBy: 'user-admin-01',
        updatedAt: now
      };
    }

    const route = routes[idx % routes.length];
    const boardingStops = route.stops.slice(0, Math.max(1, route.stops.length - 1));
    const stop = boardingStops[idx % boardingStops.length];

    return {
      id: `assign-${stu.id}`,
      studentId: stu.id,
      busId: usesBus ? route.id : null,
      stopId: usesBus ? stop.id : null,
      usesBus,
      optedOutAt: usesBus ? undefined : now,
      optOutReason: usesBus ? undefined : 'Parent opted out at admission',
      updatedBy: 'user-admin-01',
      updatedAt: now
    };
  });
}

export function generateInitialBusTripsAndAttendance(
  students: Student[],
  assignments: StudentBusAssignment[]
): { trips: BusTrip[]; attendance: BusAttendanceRecord[] } {
  const today = new Date().toISOString().split('T')[0];
  const nowIso = new Date().toISOString();

  const trips: BusTrip[] = [
    {
      id: `trip-bus14-am-${today}`,
      busId: 'bus-14',
      tripDate: today,
      shift: 'morning',
      status: 'completed',
      startedBy: 'user-bus-01',
      startedAt: `${today}T07:18:00.000Z`,
      endedAt: `${today}T08:12:00.000Z`,
      lastLat: 17.4342,
      lastLng: 78.4041,
      lastSpeedKmh: 0,
      lastPingAt: `${today}T08:12:00.000Z`
    },
    {
      id: `trip-bus14-pm-${today}`,
      busId: 'bus-14',
      tripDate: today,
      shift: 'evening',
      status: 'in_progress',
      startedBy: 'user-bus-01',
      startedAt: `${today}T15:46:00.000Z`,
      lastLat: 17.4316,
      lastLng: 78.4074,
      lastSpeedKmh: 28,
      lastHeading: 145,
      lastPingAt: nowIso
    },
    {
      id: `trip-bus07-pm-${today}`,
      busId: 'bus-07',
      tripDate: today,
      shift: 'evening',
      status: 'in_progress',
      startedBy: 'user-admin-01',
      startedAt: `${today}T15:50:00.000Z`,
      lastLat: 17.4201,
      lastLng: 78.4268,
      lastSpeedKmh: 24,
      lastHeading: 112,
      lastPingAt: nowIso
    }
  ];

  const attendance: BusAttendanceRecord[] = [];
  const bus14Riders = assignments
    .filter(a => a.busId === 'bus-14' && a.usesBus)
    .slice(0, 14);

  const studentById = new Map(students.map(s => [s.id, s]));

  bus14Riders.forEach((assign, idx) => {
    const stu = studentById.get(assign.studentId);
    if (!stu) return;

    const amStatus = idx === 3 ? 'absent' : 'dropped';
    attendance.push({
      id: `batt-am-${stu.id}`,
      tripId: trips[0].id,
      studentId: stu.id,
      busId: 'bus-14',
      attDate: today,
      shift: 'morning',
      status: amStatus,
      markedBy: 'user-bus-01',
      markedByName: 'Venkatesh Goud',
      markedAt: `${today}T08:10:00.000Z`,
      note: amStatus === 'absent' ? 'Not at morning stop' : 'Picked up & reached campus'
    });

    const pmStatus =
      idx === 2
        ? 'left_early'
        : idx === 3
        ? 'absent'
        : idx < 8
        ? 'boarded'
        : 'pending';

    attendance.push({
      id: `batt-pm-${stu.id}`,
      tripId: trips[1].id,
      studentId: stu.id,
      busId: 'bus-14',
      attDate: today,
      shift: 'evening',
      status: pmStatus,
      markedBy: pmStatus === 'left_early' ? 'user-teacher-01' : 'user-bus-01',
      markedByName: pmStatus === 'left_early' ? 'Rajesh Kulkarni (Class Teacher)' : 'Venkatesh Goud',
      markedAt: nowIso,
      note: pmStatus === 'left_early' ? 'Picked up early by guardian at 1:15 PM' : undefined
    });
  });

  return { trips, attendance };
}
