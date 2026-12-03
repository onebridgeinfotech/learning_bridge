import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Users,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  TrendingUp,
  ArrowUpRight,
  Clock,
  FileText,
  Calendar,
  PhoneCall,
  Download,
  BookOpen,
  Circle,
  MessageSquareHeart,
  GraduationCap,
  Sparkles,
  UserPlus,
  Copy,
  Check,
  Award,
  Backpack,
  Bus
} from 'lucide-react';
import { Link } from 'react-router-dom';

export const DashboardPage: React.FC = () => {
  const {
    currentUser,
    students,
    invoices,
    payments,
    complaints,
    notices,
    homework,
    remarks,
    exams,
    marks,
    schoolSettings,
    selectedChildId,
    setSelectedChildId,
    isStudentInScope,
    isNoticeVisibleToMe,
    toggleHomeworkCompletion,
    busRoutes,
    busAssignments,
    busTrips,
    busAttendance
  } = useAuth();
  const todayStr = new Date().toISOString().split('T')[0];

  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isFamilyView = currentUser.role === 'parent' || currentUser.role === 'student';

  const scopedStudents = students.filter(isStudentInScope);
  const scopedStudentIds = new Set(scopedStudents.map(s => s.id));
  const scopedInvoices = invoices.filter(i => scopedStudentIds.has(i.studentId));
  const scopedPayments = payments.filter(p => scopedStudentIds.has(p.studentId));
  const scopedNotices = notices.filter(isNoticeVisibleToMe);
  const scopedComplaints = complaints.filter(c => {
    if (currentUser.role === 'admin') return true;
    if (currentUser.role === 'hod') return c.branch === currentUser.branch;
    if (currentUser.role === 'teacher') return currentUser.assignedSections?.includes(`${c.className}-${c.sectionName}`);
    if (currentUser.role === 'parent') return c.raisedBy === currentUser.id;
    return false;
  });

  const unlinkedStudents = scopedStudents.filter(s => !s.feeMatched);
  const parentChildren = students.filter(s => currentUser.childrenIds?.includes(s.id));

  const activeChild =
    students.find(s => s.id === (currentUser.role === 'student' ? currentUser.linkedStudentId : selectedChildId)) ||
    scopedStudents[0] ||
    students[0];
  const activeSectionKey = `${activeChild.className}-${activeChild.sectionName}`;
  const activeChildInvoice = invoices.find(i => i.studentId === activeChild.id);
  const activeChildHomework = homework.filter(hw => hw.sectionKey === activeSectionKey);
  const pendingChildHomework = activeChildHomework.filter(hw => !hw.completedByIds.includes(activeChild.id));
  const activeChildRemarks = remarks.filter(r => r.studentId === activeChild.id);
  const activeChildMarks = marks.filter(m => m.studentId === activeChild.id);
  const activeChildExams = exams
    .filter(e => e.className === activeChild.className)
    .sort((a, b) => a.examDate.localeCompare(b.examDate));
  const nextExam = activeChildExams[0];
  const activeChildComplaints = scopedComplaints.filter(c => c.studentId === activeChild.id);

  const pendingTaskCount = pendingChildHomework.length + ((activeChildInvoice?.balanceAmount ?? 0) > 0 ? 1 : 0);

  const hodContact =
    activeChild.branch === 'Primary'
      ? { name: 'Mrs. Sunita Menon', title: 'Primary Wing HOD (1–5)', phone: '+91 98490 22334' }
      : { name: 'Dr. Anand Deshmukh', title: 'High School HOD (6–10)', phone: '+91 98490 33445' };

  const totalFeeExpected = scopedInvoices.reduce((acc, i) => acc + (i.total - i.concession), 0);
  const totalFeeCollected = scopedPayments.reduce((acc, p) => acc + p.amount, 0);
  const collectionPct = Math.round((totalFeeCollected / (totalFeeExpected || 1)) * 100);
  const escalatedCount = scopedComplaints.filter(c => c.status === 'escalated').length;
  const openCount = scopedComplaints.filter(c => c.status === 'open').length;
  const actionNeededStudents = scopedStudents.filter(s => {
    const stuMarks = marks.filter(m => m.studentId === s.id);
    const hasLowScore = stuMarks.some(m => (m.score / m.maxMarks) * 100 < 35);
    return s.attendancePct < 75 || s.recentRemarksCount >= 3 || s.feeStatus === 'overdue' || hasLowScore;
  });

  const handleCopyPhone = (key: string, phone: string) => {
    navigator.clipboard?.writeText(phone).catch(() => undefined);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  return (
    <div className="space-y-6 text-left">
      {/* ===================================================================== */}
      {/* FAMILY VIEW: STUDENT PORTAL & PARENT EXPERIENCE                       */}
      {/* ===================================================================== */}
      {isFamilyView && (
        <>
          {/* Clean Unboxed Architectural Title Row */}
          <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-2">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#163829] text-[#F1ECE3] text-[11px] font-bold uppercase tracking-wider">
                  {currentUser.role === 'student' ? (
                    <>
                      <Backpack className="w-3 h-3" />
                      <span>Student Portal • View-Only</span>
                    </>
                  ) : (
                    <span>Parent Companion</span>
                  )}
                </span>
                <span className="px-2.5 py-1 rounded-md bg-[#F1ECE3] border border-[#DCD2C0] text-[#6E5A44] text-[11px] font-semibold tabular-nums">
                  {activeChild.className} • Section {activeChild.sectionName} ({activeChild.branch})
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-bold text-[#111915] tracking-tight">
                {activeChild.fullName}
              </h1>

              <p className="text-xs sm:text-sm text-[#58635D] tabular-nums">
                Admission <strong className="text-[#111915]">#{activeChild.admissionNo}</strong>
                <span className="mx-2 text-[#CBD3CE]">•</span>
                Roll <strong className="text-[#111915]">#{activeChild.rollNo}</strong>
                <span className="mx-2 text-[#CBD3CE]">•</span>
                Class Teacher: <strong className="text-[#111915]">{activeChild.classTeacherName}</strong>
              </p>

              {/* Inline Ward Switcher on Mobile (<sm) */}
              {currentUser.role === 'parent' && parentChildren.length > 1 && (
                <div className="sm:hidden flex flex-wrap gap-1.5 pt-1">
                  {parentChildren.map(child => {
                    const selected = child.id === selectedChildId;
                    return (
                      <button
                        key={child.id}
                        onClick={() => setSelectedChildId(child.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[#163829] text-white border-[#163829]'
                            : 'bg-[#F1ECE3] text-[#12291F] border-[#DCD2C0]'
                        }`}
                      >
                        {child.fullName.split(' ')[0]} ({child.className}-{child.sectionName})
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {currentUser.role === 'parent' ? (
                <>
                  <Link
                    to="/fees"
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-white hover:bg-[#F1ECE3] text-[#111915] border border-[#E5E7E4] flex items-center gap-2 transition-colors btn-tactile"
                  >
                    <Download className="w-3.5 h-3.5 text-[#163829]" />
                    <span>Fee Receipts</span>
                  </Link>
                  <Link
                    to="/complaints"
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#163829] hover:bg-[#214E3A] text-white flex items-center gap-2 transition-colors btn-tactile"
                  >
                    <MessageSquareHeart className="w-3.5 h-3.5 text-[#F1ECE3]" />
                    <span>Contact HOD / Help</span>
                  </Link>
                </>
              ) : (
                <Link
                  to="/academics"
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#163829] hover:bg-[#214E3A] text-white flex items-center gap-2 transition-colors btn-tactile"
                >
                  <Calendar className="w-3.5 h-3.5 text-[#F1ECE3]" />
                  <span>Full Exam Timetable</span>
                </Link>
              )}
            </div>
          </section>

          {/* Unified Single-Sheet 4-Metric Ledger Strip (Zero Box Clutter) */}
          <section className="bg-white rounded-2xl border border-[#E5E7E4] shadow-xs overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7E4]">
            {/* 1. Fee Due */}
            <div className={`p-5 flex flex-col justify-between ${
              (activeChildInvoice?.balanceAmount ?? 0) > 0 ? 'bg-[#163829] text-white' : ''
            }`}>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-[11px] font-bold uppercase tracking-wider ${
                    (activeChildInvoice?.balanceAmount ?? 0) > 0 ? 'text-[#E6DEC8]' : 'text-[#58635D]'
                  }`}>
                    Remaining Fee Due
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    activeChildInvoice?.status === 'paid'
                      ? 'bg-[#E6DEC8] text-[#12291F]'
                      : 'bg-[#F1ECE3] text-[#12291F]'
                  }`}>
                    {activeChildInvoice?.status || 'due'}
                  </span>
                </div>

                <div className="text-2xl sm:text-3xl font-bold mt-2.5 tabular-nums">
                  ₹{(activeChildInvoice?.balanceAmount ?? 0).toLocaleString('en-IN')}
                </div>
                <p className={`text-xs mt-1 tabular-nums ${
                  (activeChildInvoice?.balanceAmount ?? 0) > 0 ? 'text-white/80' : 'text-[#58635D]'
                }`}>
                  {(activeChildInvoice?.balanceAmount ?? 0) === 0
                    ? `Paid in full (₹${(activeChildInvoice?.paidAmount ?? 0).toLocaleString('en-IN')})`
                    : `Clear by ${activeChildInvoice?.dueDate}`}
                </p>
              </div>
              <Link
                to="/fees"
                className={`mt-4 text-xs font-semibold inline-flex items-center gap-1 ${
                  (activeChildInvoice?.balanceAmount ?? 0) > 0
                    ? 'text-[#F1ECE3] hover:underline'
                    : 'text-[#163829] hover:underline'
                }`}
              >
                <span>{currentUser.role === 'parent' ? 'Ledger & PDF Receipts' : 'View Fee Status'}</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* 2. Pending Today (Fixed singular/plural grammar) */}
            <div className="p-5 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#58635D]">
                  To Do Today
                </span>
                <div className="text-2xl sm:text-3xl font-bold text-[#111915] mt-2.5 tabular-nums">
                  {pendingTaskCount} {pendingTaskCount === 1 ? 'Item' : 'Items'}
                </div>
                <p className="text-xs text-[#58635D] mt-1">
                  {pendingChildHomework.length} homework left • {(activeChildInvoice?.balanceAmount ?? 0) > 0 ? 'Fee balance open' : 'Fees cleared'}
                </p>
              </div>
              <Link to="/academics" className="mt-4 text-xs font-semibold text-[#163829] hover:underline inline-flex items-center gap-1">
                <span>Open Homework</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* 3. Next Examination */}
            <div className="p-5 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#58635D]">
                  Next Examination
                </span>
                {nextExam ? (
                  <>
                    <div className="text-lg font-bold text-[#111915] mt-2.5 leading-snug truncate">
                      {nextExam.subject}
                    </div>
                    <div className="inline-flex items-center gap-1.5 mt-1.5 px-2 py-0.5 rounded bg-[#F1ECE3] border border-[#DCD2C0] text-[#6E5A44] text-[11px] font-bold tabular-nums">
                      <span>{nextExam.examDate}</span>
                      <span>•</span>
                      <span>{nextExam.startTime}</span>
                    </div>
                    <p className="text-[11px] text-[#58635D] mt-1 truncate">{nextExam.roomNo}</p>
                  </>
                ) : (
                  <p className="text-xs text-[#58635D] mt-3">No upcoming exams.</p>
                )}
              </div>
              <Link to="/academics" className="mt-4 text-xs font-semibold text-[#163829] hover:underline inline-flex items-center gap-1">
                <span>Exam Timetable</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* 4. Attendance & Remarks */}
            <div className="p-5 flex flex-col justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#58635D]">
                  Attendance &amp; Standing
                </span>
                <div className="flex items-baseline gap-2 mt-2.5">
                  <span className="text-2xl sm:text-3xl font-bold text-[#111915] tabular-nums">
                    {activeChild.attendancePct}%
                  </span>
                  <span className="text-xs text-[#58635D]">Present</span>
                </div>
                <div className="w-full bg-[#E6DEC8] rounded-full h-2 mt-2.5 overflow-hidden">
                  <div
                    className="bg-[#163829] h-2 rounded-full"
                    style={{ width: `${activeChild.attendancePct}%` }}
                  />
                </div>
                <p className="text-xs text-[#58635D] mt-1.5 tabular-nums">
                  {activeChildRemarks.length} teacher {activeChildRemarks.length === 1 ? 'remark' : 'remarks'}
                </p>
              </div>
              <Link to="/academics" className="mt-4 text-xs font-semibold text-[#163829] hover:underline inline-flex items-center gap-1">
                <span>Remarks History</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </section>

          {/* Asymmetric 2-Column Workspace (8 Cols Primary Content | 4 Cols Contacts & Notices Rail) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT 8 COLS: Homework + Remarks & Marks */}
            <div className="lg:col-span-8 space-y-6">
              {/* Homework Panel */}
              <section className="halden-surface rounded-2xl p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3.5">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-[#F1ECE3] border border-[#DCD2C0] text-[#163829] flex items-center justify-center">
                      <BookOpen className="w-4 h-4" />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-[#111915]">Daily Homework Checklist</h2>
                      <p className="text-[11px] text-[#58635D]">
                        {activeSectionKey} • Click any item to mark completion
                      </p>
                    </div>
                  </div>
                  <Link to="/academics" className="text-xs font-semibold text-[#163829] hover:underline">
                    All Assignments
                  </Link>
                </div>

                <div className="space-y-2.5">
                  {activeChildHomework.length === 0 ? (
                    <div className="p-6 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] text-center text-xs text-[#58635D]">
                      No pending homework assigned for {activeSectionKey}.
                    </div>
                  ) : (
                    activeChildHomework.map(hw => {
                      const done = hw.completedByIds.includes(activeChild.id);
                      return (
                        <div
                          key={hw.id}
                          onClick={() => toggleHomeworkCompletion(hw.id, activeChild.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') toggleHomeworkCompletion(hw.id, activeChild.id);
                          }}
                          className={`p-4 rounded-xl border transition-colors cursor-pointer ${
                            done
                              ? 'bg-[#F5F6F4] border-[#E5E7E4]'
                              : 'bg-white border-[#E5E7E4] hover:border-[#163829]'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                              {done ? (
                                <CheckCircle2 className="w-4 h-4 text-[#163829] mt-0.5 shrink-0" />
                              ) : (
                                <Circle className="w-4 h-4 text-[#58635D] mt-0.5 shrink-0" />
                              )}
                              <div>
                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                  <span className="px-2 py-0.5 rounded bg-[#F1ECE3] border border-[#DCD2C0] text-[#6E5A44] text-[10px] font-bold uppercase tracking-wider">
                                    {hw.subject}
                                  </span>
                                  <span className="text-[11px] text-[#58635D]">By {hw.teacherName}</span>
                                </div>
                                <h3 className={`text-sm font-bold leading-snug ${done ? 'line-through text-[#58635D]' : 'text-[#111915]'}`}>
                                  {hw.title}
                                </h3>
                                <p className="text-xs text-[#58635D] mt-1">{hw.description}</p>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg bg-[#F5F6F4] border border-[#E5E7E4] text-[11px] font-semibold text-[#111915] whitespace-nowrap tabular-nums">
                              Due {hw.dueDate.slice(5)}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>

              {/* Balanced Sub-Grid: Teacher Remarks & Published Term Marks */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Teacher Remarks Card */}
                <section className="halden-surface rounded-2xl p-5 space-y-3.5">
                  <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#163829]" />
                      <h2 className="text-sm font-bold text-[#111915]">Teacher Remarks</h2>
                    </div>
                    <Link to="/academics" className="text-xs font-semibold text-[#163829] hover:underline">
                      All
                    </Link>
                  </div>

                  {activeChildRemarks.length === 0 ? (
                    <p className="text-xs text-[#58635D] py-6 text-center">No remarks recorded yet.</p>
                  ) : (
                    <div className="space-y-2.5">
                      {activeChildRemarks.map(rem => (
                        <div
                          key={rem.id}
                          className={`p-3.5 rounded-xl border ${
                            rem.severity === 'serious' || rem.severity === 'negative'
                              ? 'bg-rose-50/75 border-rose-200'
                              : 'bg-[#F5F6F4] border-[#E5E7E4]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-bold">
                            <span className={`px-2 py-0.5 rounded uppercase ${
                              rem.severity === 'serious' || rem.severity === 'negative'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-[#F1ECE3] border border-[#DCD2C0] text-[#6E5A44]'
                            }`}>
                              {rem.subject} • {rem.severity}
                            </span>
                            <span className="text-[#58635D] tabular-nums">
                              {new Date(rem.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                            </span>
                          </div>
                          <p className="text-xs text-[#111915] mt-2 font-medium leading-relaxed">{rem.note}</p>
                          <span className="block text-[11px] text-[#58635D] mt-1">By {rem.authorName}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Published Term Marks Card */}
                <section className="halden-surface rounded-2xl p-5 space-y-3.5">
                  <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                    <div className="flex items-center gap-2">
                      <Award className="w-4 h-4 text-[#163829]" />
                      <h2 className="text-sm font-bold text-[#111915]">Term Scores</h2>
                    </div>
                    <Link to="/academics" className="text-xs font-semibold text-[#163829] hover:underline">
                      Report Card
                    </Link>
                  </div>

                  {activeChildMarks.length === 0 ? (
                    <p className="text-xs text-[#58635D] py-6 text-center">Term marks pending publication.</p>
                  ) : (
                    <div className="space-y-3">
                      {activeChildMarks.map(mk => {
                        const pct = Math.round((mk.score / mk.maxMarks) * 100);
                        return (
                          <div key={mk.id} className="p-3.5 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] space-y-2">
                            <div className="flex items-center justify-between text-xs">
                              <div>
                                <span className="font-bold text-[#111915] block">{mk.subject}</span>
                                <span className="text-[11px] text-[#58635D]">{mk.examTitle}</span>
                              </div>
                              <div className="text-right tabular-nums">
                                <span className={`font-bold text-sm ${pct < 35 ? 'text-rose-700' : 'text-[#163829]'}`}>
                                  {mk.score}/{mk.maxMarks}
                                </span>
                                <span className="block text-[10px] font-semibold text-[#58635D]">{pct}%</span>
                              </div>
                            </div>
                            <div className="w-full h-1.5 rounded-full bg-[#E6DEC8] overflow-hidden">
                              <div
                                className={`h-1.5 rounded-full ${pct < 35 ? 'bg-rose-600' : 'bg-[#163829]'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </section>
              </div>
            </div>

            {/* RIGHT 4 COLS RAIL: Live Bus Quick Card + Very Light Oak Contacts + Notices + Complaints */}
            <div className="lg:col-span-4 space-y-6">
              {(() => {
                const assign = busAssignments.find(a => a.studentId === activeChild.id);
                const route = assign?.busId ? busRoutes.find(b => b.id === assign.busId) : undefined;
                const liveTrip = route
                  ? busTrips.find(t => t.busId === route.id && t.tripDate === todayStr && t.status === 'in_progress')
                  : undefined;
                const evAtt = busAttendance.find(
                  a => a.studentId === activeChild.id && a.attDate === todayStr && a.shift === 'evening'
                );
                const amAtt = busAttendance.find(
                  a => a.studentId === activeChild.id && a.attDate === todayStr && a.shift === 'morning'
                );
                const currentStatus = evAtt?.status || amAtt?.status || 'pending';
                return (
                  <section className="halden-graphite-panel rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Bus className="w-4 h-4 text-[#F1ECE3]" />
                        <h2 className="text-sm font-bold text-white">School Bus &amp; Live Location</h2>
                      </div>
                      <Link to="/bus" className="text-xs font-semibold text-[#F1ECE3] hover:underline">
                        Open Map
                      </Link>
                    </div>
                    {!assign?.usesBus || !route ? (
                      <p className="text-xs text-[#DCE3DF]">
                        Bus facility is currently turned off for {activeChild.fullName}.
                      </p>
                    ) : (
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#F1ECE3]">{route.busNumber}</span>
                          <span className="px-2 py-0.5 rounded-full bg-white/15 text-white text-[10px] font-bold">
                            {currentStatus === 'left_early'
                              ? 'Left Early'
                              : currentStatus === 'boarded'
                              ? 'On Bus Now'
                              : currentStatus === 'dropped'
                              ? 'Dropped Safely'
                              : currentStatus === 'absent'
                              ? 'Absent'
                              : liveTrip
                              ? 'Bus En Route'
                              : 'Scheduled'}
                          </span>
                        </div>
                        <p className="text-[#DCE3DF] truncate">{route.routeName}</p>
                        <p className="text-[11px] text-[#D7CEBE] tabular-nums">
                          Driver: {route.driverName} • {route.driverPhone}
                        </p>
                      </div>
                    )}
                  </section>
                );
              })()}
              {/* Warm Light Oak-Brown School Helplines Panel */}
              <section className="rounded-2xl bg-[#F1ECE3] border border-[#DCD2C0] p-5 space-y-3.5">
                <div className="flex items-center justify-between pb-2.5 border-b border-[#DCD2C0]">
                  <div>
                    <h2 className="text-sm font-bold text-[#12291F]">School Contacts</h2>
                    <p className="text-[11px] text-[#6E5A44]">Tap to call or copy mobile</p>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-white/75 text-[10px] font-bold text-[#163829] tabular-nums">
                    8:30 AM–4 PM
                  </span>
                </div>

                <div className="space-y-2">
                  {[
                    {
                      key: 'ct',
                      roleLabel: `Class Teacher (${activeSectionKey})`,
                      person: activeChild.classTeacherName,
                      phone: activeChild.classTeacherPhone
                    },
                    {
                      key: 'fee',
                      roleLabel: 'Fee Management Office',
                      person: 'Vikramaditya Patel',
                      phone: schoolSettings.feeOfficePhone
                    },
                    {
                      key: 'principal',
                      roleLabel: 'School Principal',
                      person: schoolSettings.principalName,
                      phone: schoolSettings.principalPhone
                    },
                    {
                      key: 'hod',
                      roleLabel: hodContact.title,
                      person: hodContact.name,
                      phone: hodContact.phone
                    }
                  ].map(contact => (
                    <div
                      key={contact.key}
                      className="p-2.5 rounded-xl bg-white/85 border border-[#DCD2C0]/80 flex items-center justify-between gap-2 hover:bg-white transition-colors"
                    >
                      <a href={`tel:${contact.phone}`} className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded-lg bg-[#163829] text-[#F1ECE3] flex items-center justify-center shrink-0">
                          <PhoneCall className="w-3.5 h-3.5" />
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase text-[#6E5A44] block truncate">
                            {contact.roleLabel}
                          </span>
                          <span className="text-xs font-bold text-[#12291F] block truncate">
                            {contact.person}
                          </span>
                          <span className="text-xs font-semibold text-[#163829] tabular-nums block">
                            {contact.phone}
                          </span>
                        </div>
                      </a>
                      <button
                        type="button"
                        onClick={() => handleCopyPhone(contact.key, contact.phone)}
                        title="Copy mobile number"
                        aria-label={`Copy ${contact.roleLabel} phone number`}
                        className="p-2 rounded-lg bg-[#F1ECE3]/80 hover:bg-[#163829] text-[#6E5A44] hover:text-white shrink-0 cursor-pointer transition-colors"
                      >
                        {copiedKey === contact.key ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </section>

              {/* Notices & Special Classes Rail */}
              <section className="halden-surface rounded-2xl p-5 space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#163829]" />
                    <h2 className="text-sm font-bold text-[#111915]">Notices &amp; Special Classes</h2>
                  </div>
                  <Link to="/notices" className="text-xs font-semibold text-[#163829] hover:underline">
                    All
                  </Link>
                </div>

                <div className="space-y-2.5">
                  {scopedNotices.slice(0, 3).map(notice => (
                    <Link
                      key={notice.id}
                      to="/notices"
                      className={`block p-3 rounded-xl border transition-colors ${
                        notice.category === 'Special Class'
                          ? 'bg-[#F1ECE3] border-[#DCD2C0] hover:border-[#163829]'
                          : 'bg-[#F5F6F4] border-[#E5E7E4] hover:border-[#163829]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          notice.category === 'Special Class'
                            ? 'bg-[#163829] text-white'
                            : notice.category === 'Fee Alert'
                            ? 'bg-rose-700 text-white'
                            : 'bg-white border border-[#E5E7E4] text-[#111915]'
                        }`}>
                          {notice.category}
                        </span>
                        <span className="text-[10px] text-[#58635D] truncate">{notice.audienceTargetName}</span>
                      </div>
                      <h3 className="text-xs font-bold text-[#111915] mt-1.5 line-clamp-1">{notice.title}</h3>
                      <p className="text-[11px] text-[#58635D] mt-0.5 line-clamp-2">{notice.body}</p>
                    </Link>
                  ))}
                </div>
              </section>

              {/* Parent HOD Complaint Summary OR Student Read-Only Helper */}
              <section className="halden-surface rounded-2xl p-5 space-y-3">
                {currentUser.role === 'parent' ? (
                  <>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <MessageSquareHeart className="w-4 h-4 text-[#163829]" />
                        <h2 className="text-sm font-bold text-[#111915]">Help &amp; Complaints</h2>
                      </div>
                      <Link to="/complaints" className="text-xs font-semibold text-[#163829] hover:underline">
                        Open
                      </Link>
                    </div>
                    {activeChildComplaints.length === 0 ? (
                      <p className="text-xs text-[#58635D]">
                        No pending tickets for {activeChild.fullName}. Concerns route straight to {hodContact.name}.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {activeChildComplaints.slice(0, 2).map(comp => (
                          <Link
                            key={comp.id}
                            to="/complaints"
                            className="block p-3 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] hover:border-[#163829] text-xs"
                          >
                            <div className="flex items-center justify-between font-bold">
                              <span className="text-[#111915] tabular-nums">#{comp.ticketNo}</span>
                              <span className="px-2 py-0.5 rounded bg-[#F1ECE3] text-[#6E5A44] text-[10px] uppercase">
                                {comp.status}
                              </span>
                            </div>
                            <p className="text-[#58635D] mt-1 line-clamp-1">{comp.subject}</p>
                          </Link>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-xs text-[#58635D] leading-relaxed space-y-1.5">
                    <div className="flex items-center gap-2 font-bold text-[#111915]">
                      <Backpack className="w-4 h-4 text-[#163829]" />
                      <span>Read-Only Student Portal</span>
                    </div>
                    <p>
                      Fee receipts and formal Wing HOD complaints are managed under the Parent Companion login.
                    </p>
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      )}

      {/* ===================================================================== */}
      {/* STAFF VIEW (ADMIN / HOD / TEACHER / FEE DEPT)                         */}
      {/* ===================================================================== */}
      {!isFamilyView && (() => {
        const staffQuickSteps =
          currentUser.role === 'teacher'
            ? [
                {
                  to: '/students',
                  title: unlinkedStudents.length > 0 ? `Verify ${unlinkedStudents.length} New Admission${unlinkedStudents.length === 1 ? '' : 's'}` : 'View Section Roster',
                  desc: unlinkedStudents.length > 0
                    ? 'Confirm student details added by Fee Office and assign Roll #.'
                    : 'Browse student profiles and contact details in your sections.',
                  badge: unlinkedStudents.length > 0 ? `${unlinkedStudents.length} Waiting` : null
                },
                {
                  to: '/academics',
                  title: 'Post Homework & Enter Marks',
                  desc: `Assign today’s classwork, record exam scores, or send remarks for ${currentUser.classTeacherSection}.`,
                  badge: null
                },
                {
                  to: '/academics',
                  title: `Check Students Needing Help (${actionNeededStudents.length})`,
                  desc: 'Follow up on low attendance, low marks, or overdue tuition balances.',
                  badge: actionNeededStudents.length > 0 ? 'Review' : null
                },
                {
                  to: '/bus',
                  title: 'Mark Left Early & View Bus Routes',
                  desc: 'Log early student departures so Bus Staff and Parents update automatically.',
                  badge: null
                }
              ]
            : currentUser.role === 'fee_dept'
            ? [
                {
                  to: '/fees',
                  title: 'Collect Fees & Download Receipts',
                  desc: 'Search any student, record Cash/UPI/Bank payments, and print PDF receipts.',
                  badge: `${scopedInvoices.filter(i => i.balanceAmount > 0).length} Pending`
                },
                {
                  to: '/students',
                  title: 'Add New or Late-Joiner Student',
                  desc: 'Set up student fee account so their Class Teacher can activate the portal.',
                  badge: null
                },
                {
                  to: '/fees',
                  title: 'Send Fee Due Reminders',
                  desc: 'Select unpaid or overdue families and notify both Parent & Class Teacher.',
                  badge: null
                }
              ]
            : currentUser.role === 'hod'
            ? [
                {
                  to: '/faculty',
                  title: `Inspect ${currentUser.branch} Classes & Teachers`,
                  desc: 'View the Class Teacher and 6 Subject Teachers assigned to each section.',
                  badge: null
                },
                {
                  to: '/complaints',
                  title: 'Reply to Parent Complaints',
                  desc: `Review open or escalated parent issues across ${currentUser.branch} classes.`,
                  badge: openCount + escalatedCount > 0 ? `${openCount + escalatedCount} Open` : null
                },
                {
                  to: '/notices',
                  title: 'Message Class Parents or Teachers',
                  desc: 'Send targeted updates strictly to parents or teachers of a specific class.',
                  badge: null
                }
              ]
            : [
                {
                  to: '/complaints',
                  title: 'Review Escalated Parent Tickets',
                  desc: 'Tickets unanswered for 3 days route directly to the Principal’s desk.',
                  badge: escalatedCount > 0 ? `${escalatedCount} Escalated` : null
                },
                {
                  to: '/faculty',
                  title: 'Browse All Classes & Faculty',
                  desc: 'Inspect both Primary (1–5) and High School (6–10) teacher assignments.',
                  badge: null
                },
                {
                  to: '/settings',
                  title: 'School Permissions & Info',
                  desc: 'Adjust who can access which screens, message rules, and school branding.',
                  badge: null
                }
              ];

        const primaryAction =
          currentUser.role === 'teacher'
            ? {
                to: unlinkedStudents.length > 0 ? '/students' : '/academics',
                label: unlinkedStudents.length > 0 ? `Verify Admission (${unlinkedStudents.length})` : 'Open Classwork & Marks'
              }
            : currentUser.role === 'fee_dept'
            ? { to: '/fees', label: 'Collect Fee Payment' }
            : currentUser.role === 'hod'
            ? { to: '/faculty', label: 'Classes & Teachers' }
            : { to: '/complaints', label: escalatedCount > 0 ? `Review Escalations (${escalatedCount})` : 'View Help & Complaints' };

        return (
          <>
            {/* Unboxed Architectural Title Row */}
            <section className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-1">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-[#F1ECE3]">
                    {currentUser.role === 'admin'
                      ? 'Principal • Whole School'
                      : currentUser.role === 'fee_dept'
                      ? 'Fee Accounts Office'
                      : currentUser.role === 'hod'
                      ? `${currentUser.branch} Wing Head`
                      : `Class Teacher • ${currentUser.classTeacherSection}`}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-[#F1ECE3] border border-[#DCD2C0] text-[#6E5A44] text-[11px] font-semibold tabular-nums">
                    {scopedStudents.length} Students
                  </span>
                </div>
                <h1 className="text-2xl sm:text-3xl font-bold text-[#111915] tracking-tight">
                  {currentUser.fullName}
                </h1>
                <p className="text-xs sm:text-sm text-[#58635D]">
                  {currentUser.role === 'admin' && 'School-wide snapshot across Classes 1–10, tuition collections, and escalated parent tickets.'}
                  {currentUser.role === 'hod' && `Daily oversight for ${currentUser.departmentName} — classes, teachers, notices, and complaints.`}
                  {currentUser.role === 'teacher' && `Teaching sections: ${currentUser.assignedSections?.join(', ')} • Daily classwork, marks, and new student checks.`}
                  {currentUser.role === 'fee_dept' && 'Collect student payments, download PDF receipts, enroll late joiners, and dispatch fee reminders.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <Link
                  to="/notices"
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-white hover:bg-[#F1ECE3] text-[#111915] border border-[#E5E7E4] transition-colors btn-tactile"
                >
                  Notices
                </Link>
                <Link
                  to={primaryAction.to}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#163829] hover:bg-[#214E3A] text-white flex items-center gap-2 transition-colors btn-tactile"
                >
                  <span>{primaryAction.label}</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#F1ECE3]" />
                </Link>
              </div>
            </section>

            {/* Unified Single-Sheet 4-Column Divided KPI Strip */}
            <section className="bg-white rounded-2xl border border-[#E5E7E4] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7E4]">
              <div className="p-5 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-semibold text-[#58635D]">Students</span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-bold text-[#111915] tabular-nums">
                      {scopedStudents.length}
                    </span>
                    <span className="text-xs text-[#58635D]">Enrolled</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#163829] font-medium">
                    {unlinkedStudents.length === 0
                      ? 'All portals verified'
                      : `${unlinkedStudents.length} waiting for verification`}
                  </p>
                </div>
                <Link to="/students" className="mt-4 text-xs font-semibold text-[#163829] hover:underline inline-flex items-center gap-1">
                  <span>Open Student Roster</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="p-5 flex flex-col justify-between bg-[#163829] text-white">
                <div>
                  <span className="text-xs font-semibold text-[#E6DEC8]">Fees Collected</span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-bold tabular-nums">
                      ₹{(totalFeeCollected / 100000).toFixed(2)}L
                    </span>
                    <span className="text-xs font-bold text-[#F1ECE3] tabular-nums">{collectionPct}%</span>
                  </div>
                  <div className="w-full bg-black/25 rounded-full h-1.5 mt-2.5 overflow-hidden">
                    <div
                      className="bg-[#F1ECE3] h-1.5 rounded-full"
                      style={{ width: `${Math.min(collectionPct, 100)}%` }}
                    />
                  </div>
                </div>
                <Link to="/fees" className="mt-4 text-xs font-semibold text-[#F1ECE3] hover:underline inline-flex items-center gap-1">
                  <span>Open Fee Ledger</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="p-5 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-semibold text-[#58635D]">Parent Complaints</span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-bold text-[#111915] tabular-nums">
                      {openCount + escalatedCount}
                    </span>
                    <span className="text-xs font-semibold text-rose-700 tabular-nums">
                      {escalatedCount > 0 ? `${escalatedCount} escalated` : 'All within 3 days'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#58635D]">
                    {openCount} awaiting initial reply
                  </p>
                </div>
                <Link to="/complaints" className="mt-4 text-xs font-semibold text-[#163829] hover:underline inline-flex items-center gap-1">
                  <span>Reply to Tickets</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="p-5 flex flex-col justify-between">
                <div>
                  <span className="text-xs font-semibold text-[#58635D]">Students Needing Help</span>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-2xl sm:text-3xl font-bold text-[#111915] tabular-nums">
                      {actionNeededStudents.length}
                    </span>
                    <span className="text-xs text-[#58635D]">Flagged</span>
                  </div>
                  <p className="mt-1.5 text-xs text-[#58635D]">
                    Low marks, attendance, or overdue fee
                  </p>
                </div>
                <Link to="/academics" className="mt-4 text-xs font-semibold text-[#163829] hover:underline inline-flex items-center gap-1">
                  <span>Review Flagged List</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </section>

            {/* Guided "What to Do Today" 3-Step Cards */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-[#111915]">What You Can Do Next</h2>
                <span className="text-xs text-[#58635D]">Pick a task to jump straight in</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {staffQuickSteps.map((step, idx) => (
                  <Link
                    key={step.title}
                    to={step.to}
                    className="halden-card rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-3 group"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-[#6E5A44] bg-[#F1ECE3] border border-[#DCD2C0] px-2 py-0.5 rounded tabular-nums">
                          Step {idx + 1}
                        </span>
                        {step.badge && (
                          <span className="text-[11px] font-bold text-[#163829] bg-[#F5F6F4] border border-[#E5E7E4] px-2 py-0.5 rounded tabular-nums">
                            {step.badge}
                          </span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-[#111915] group-hover:text-[#163829] pt-1">
                        {step.title}
                      </h3>
                      <p className="text-xs text-[#58635D] leading-relaxed">
                        {step.desc}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#163829] inline-flex items-center gap-1">
                      <span>Open</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>

            {/* Balanced 2-Column Activity Stream: Notices & Complaints */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-6 halden-surface p-5 rounded-2xl space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-[#163829]" />
                    <h2 className="text-sm font-bold text-[#111915]">Recent Notices</h2>
                  </div>
                  <Link to="/notices" className="text-xs text-[#163829] hover:underline font-semibold flex items-center gap-1">
                    <span>Open Inbox</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {scopedNotices.slice(0, 3).map(notice => (
                    <Link
                      key={notice.id}
                      to="/notices"
                      className="block p-3.5 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] hover:border-[#163829] transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-[#F1ECE3] border border-[#DCD2C0] text-[#6E5A44]">
                          {notice.category}
                        </span>
                        <span className="text-[11px] text-[#58635D] truncate">{notice.audienceTargetName}</span>
                      </div>
                      <h3 className="text-xs font-bold text-[#111915] mt-1.5 line-clamp-1">{notice.title}</h3>
                      <p className="text-xs text-[#58635D] mt-1 line-clamp-2">{notice.body}</p>
                    </Link>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 halden-surface p-5 rounded-2xl space-y-3.5">
                <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#163829]" />
                    <h2 className="text-sm font-bold text-[#111915]">Help &amp; Complaints Queue</h2>
                  </div>
                  <Link to="/complaints" className="text-xs text-[#163829] hover:underline font-semibold flex items-center gap-1">
                    <span>View All</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
                <div className="space-y-2.5">
                  {scopedComplaints.length === 0 ? (
                    <div className="p-6 rounded-xl border border-dashed border-[#E5E7E4] text-center text-xs text-[#58635D]">
                      No open parent complaints in your wing or section right now.
                    </div>
                  ) : (
                    scopedComplaints.slice(0, 3).map(comp => (
                      <Link
                        key={comp.id}
                        to="/complaints"
                        className={`block p-3.5 rounded-xl border transition-colors ${
                          comp.status === 'escalated'
                            ? 'bg-rose-50/70 border-rose-200 hover:border-rose-400'
                            : 'bg-[#F5F6F4] border-[#E5E7E4] hover:border-[#163829]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-[#111915] tabular-nums">#{comp.ticketNo}</span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            comp.status === 'escalated' ? 'bg-rose-700 text-white' :
                            comp.status === 'replied' ? 'bg-[#F1ECE3] text-[#6E5A44]' :
                            comp.status === 'resolved' ? 'bg-[#DCFCE7] text-[#163829]' : 'bg-[#163829] text-white'
                          }`}>
                            {comp.status}
                          </span>
                        </div>
                        <h3 className="text-xs font-bold text-[#111915] mt-1.5 line-clamp-1">{comp.subject}</h3>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#58635D]">
                          <span>{comp.studentName} ({comp.className}-{comp.sectionName})</span>
                          <span>{comp.assignedToName}</span>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            </div>
          </>
        );
      })()}
    </div>
  );
};
