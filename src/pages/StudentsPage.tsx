import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Student, MatchCheckResult } from '../types';
import { AnimatePresence, motion } from 'motion/react';
import { 
  Search, 
  AlertCircle, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  UserPlus, 
  Link2, 
  CheckCircle2, 
  AlertTriangle,
  Sparkles,
  Bus,
  LogOut
} from 'lucide-react';

export const StudentsPage: React.FC = () => {
  const { 
    currentUser, 
    students, 
    invoices,
    busRoutes,
    busAssignments,
    busAttendance,
    isStudentInScope, 
    createFeeMasterStudent, 
    matchStudentWithFeeDept, 
    completeTeacherStudentPortal,
    markStudentLeftEarly 
  } = useAuth();
  const today = new Date().toISOString().split('T')[0];

  const [activeTab, setActiveTab] = useState<'directory' | 'onboard' | 'match'>('directory');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;

  const [admNo, setAdmNo] = useState(`DPA-2026-09${Math.floor(10 + Math.random() * 89)}`);
  const [fullName, setFullName] = useState('');
  const [dob, setDob] = useState('2016-07-15');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [className, setClassName] = useState('Class 5');
  const [sectionName, setSectionName] = useState('A');
  const [parentName, setParentName] = useState('');
  const [parentPhone, setParentPhone] = useState('+91 98100 11223');
  const [parentEmail, setParentEmail] = useState('');
  const [isLateJoiner, setIsLateJoiner] = useState(true);
  const [concession, setConcession] = useState(25000);
  const [concessionReason, setConcessionReason] = useState('Late Joiner Mid-Year Proration');
  const [initialPaid, setInitialPaid] = useState(25000);
  const [enrollUsesBus, setEnrollUsesBus] = useState(true);
  const [enrollBusId, setEnrollBusId] = useState<string>(busRoutes[0]?.id || 'bus-14');
  const [enrollStopId, setEnrollStopId] = useState<string>(busRoutes[0]?.stops[0]?.id || 'stop-14-1');
  const [feeEnrollSuccess, setFeeEnrollSuccess] = useState<string | null>(null);
  const [feeEnrollError, setFeeEnrollError] = useState<string | null>(null);

  const [matchAdmNo, setMatchAdmNo] = useState('');
  const [matchName, setMatchName] = useState('');
  const [matchDob, setMatchDob] = useState('');
  const [matchClass, setMatchClass] = useState('Class 5');
  const [matchPhone, setMatchPhone] = useState('');
  const [matchResult, setMatchResult] = useState<MatchCheckResult | null>(null);
  const [assignRollNo, setAssignRollNo] = useState(16);
  const [assignBloodGroup, setAssignBloodGroup] = useState('B+');
  const [linkConfirmedMsg, setLinkConfirmedMsg] = useState<string | null>(null);

  const scopedStudents = students.filter(isStudentInScope);
  const unlinkedQueue = scopedStudents.filter(s => !s.feeMatched);

  const filteredStudents = scopedStudents.filter(student => {
    const matchesQuery = 
      student.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.admissionNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.parentName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesClass = selectedClass === 'all' || student.className === selectedClass;
    return matchesQuery && matchesClass;
  });

  useEffect(() => {
    setPage(1);
    setActiveTab('directory');
    setMatchResult(null);
    setLinkConfirmedMsg(null);
    setFeeEnrollSuccess(null);
  }, [currentUser]);

  useEffect(() => {
    setPage(1);
  }, [searchQuery, selectedClass]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const paginatedStudents = filteredStudents.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const availableClasses = Array.from(new Set(scopedStudents.map(s => s.className))).sort((a, b) => {
    const na = parseInt(a.replace('Class ', ''), 10);
    const nb = parseInt(b.replace('Class ', ''), 10);
    return na - nb;
  });

  const canEnrollFeeMaster = currentUser.role === 'fee_dept' || currentUser.role === 'admin';
  const canMatchTeacher = currentUser.role === 'teacher' || currentUser.role === 'admin';
  const canMarkLeftEarly = currentUser.role === 'teacher' || currentUser.role === 'hod' || currentUser.role === 'admin';

  const handleEnrollSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeeEnrollError(null);
    setFeeEnrollSuccess(null);
    try {
      const res = createFeeMasterStudent({
        admissionNo: admNo,
        fullName,
        dob,
        gender,
        className,
        sectionName,
        parentName,
        parentPhone,
        parentEmail: parentEmail || `${fullName.toLowerCase().replace(/\s+/g, '.')}@dpacademy.edu.in`,
        isLateJoiner,
        concession,
        concessionReason,
        initialPaidAmount: initialPaid,
        initialPayMode: 'UPI',
        usesBus: enrollUsesBus,
        busId: enrollUsesBus ? enrollBusId : null,
        stopId: enrollUsesBus ? enrollStopId : null
      });
      setFeeEnrollSuccess(
        `Master account & Invoice ${res.invoice.invoiceNo} (₹${res.invoice.total.toLocaleString('en-IN')}${enrollUsesBus ? ' incl. Bus' : ' — Bus Deducted'}) created for ${res.student.fullName}.`
      );
      setAdmNo(`DPA-2026-09${Math.floor(10 + Math.random() * 89)}`);
      setFullName('');
      setParentName('');
    } catch (err: any) {
      setFeeEnrollError(err.message || 'Unable to create student master record.');
    }
  };

  const handleRunMatch = (e: React.FormEvent) => {
    e.preventDefault();
    setLinkConfirmedMsg(null);
    const result = matchStudentWithFeeDept({
      admissionNo: matchAdmNo,
      fullName: matchName,
      dob: matchDob,
      className: matchClass,
      parentPhone: matchPhone
    });
    setMatchResult(result);
  };

  const handleAutoFillCandidate = (stu: Student) => {
    setMatchAdmNo(stu.admissionNo);
    setMatchName(stu.fullName);
    setMatchDob(stu.dob);
    setMatchClass(stu.className);
    setMatchPhone(stu.parentPhone);
    setMatchResult(null);
    setLinkConfirmedMsg(null);
  };

  const handleActivatePortal = () => {
    if (!matchResult?.student) return;
    completeTeacherStudentPortal(matchResult.student.id, assignRollNo, assignBloodGroup);
    setLinkConfirmedMsg(
      `Portal Activated! ${matchResult.student.fullName} (${matchResult.student.admissionNo}) is now linked to ${matchResult.student.className}-${matchResult.student.sectionName} (Roll #${assignRollNo}) with live Fee Dept sync.`
    );
    setMatchResult(null);
    setMatchAdmNo('');
    setMatchName('');
    setMatchDob('');
    setMatchPhone('');
  };

  return (
    <div className="space-y-6 text-left">
      {/* Unboxed Architectural Title Row + Underline Tab Bar */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-[#F1ECE3]">
                {currentUser.role === 'student'
                  ? 'Student Portal'
                  : currentUser.role === 'parent'
                  ? 'Parent Companion'
                  : 'Student Records'}
              </span>
              <span className="text-xs text-[#58635D] tabular-nums font-medium">
                {filteredStudents.length} {filteredStudents.length === 1 ? 'student' : 'students'}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-[#111915] tracking-tight">
              {currentUser.role === 'student'
                ? 'My Student Profile'
                : currentUser.role === 'parent'
                ? 'My Children'
                : 'Students & Admissions'}
            </h1>
            <p className="text-xs sm:text-sm text-[#58635D]">
              {canEnrollFeeMaster && 'Browse students, add new admissions or late joiners, and sync fee records with Class Teachers.'}
              {currentUser.role === 'teacher' && `Showing ${currentUser.assignedSections?.join(', ')}. Verify newly added students from Fee Office to activate their portal.`}
              {currentUser.role === 'hod' && `Showing students strictly inside ${currentUser.branch} Wing (Classes ${currentUser.branch === 'Primary' ? '1–5' : '6–10'}).`}
              {(currentUser.role === 'parent' || currentUser.role === 'student') && 'Enrolled class details, teacher contact, and attendance overview.'}
            </p>
          </div>

          {canEnrollFeeMaster && activeTab !== 'onboard' && (
            <button
              type="button"
              onClick={() => setActiveTab('onboard')}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#163829] hover:bg-[#214E3A] text-white flex items-center gap-1.5 cursor-pointer btn-tactile shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#F1ECE3]" />
              <span>Add New Student</span>
            </button>
          )}
          {currentUser.role === 'teacher' && unlinkedQueue.length > 0 && activeTab !== 'match' && (
            <button
              type="button"
              onClick={() => setActiveTab('match')}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#163829] hover:bg-[#214E3A] text-white flex items-center gap-1.5 cursor-pointer btn-tactile shrink-0"
            >
              <Link2 className="w-3.5 h-3.5 text-[#F1ECE3]" />
              <span>Verify Pending Admissions ({unlinkedQueue.length})</span>
            </button>
          )}
        </div>

        {(canEnrollFeeMaster || canMatchTeacher) && (
          <div className="border-b border-[#E5E7E4] flex items-center gap-6 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveTab('directory')}
              className={`relative pb-3 text-xs sm:text-[13px] whitespace-nowrap cursor-pointer transition-colors ${
                activeTab === 'directory' ? 'font-bold text-[#12291F]' : 'font-medium text-[#58635D] hover:text-[#111915]'
              }`}
            >
              Student Directory
              {activeTab === 'directory' && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#163829] rounded-full" />}
            </button>

            {canEnrollFeeMaster && (
              <button
                type="button"
                onClick={() => setActiveTab('onboard')}
                className={`relative pb-3 text-xs sm:text-[13px] whitespace-nowrap cursor-pointer transition-colors flex items-center gap-1.5 ${
                  activeTab === 'onboard' ? 'font-bold text-[#12291F]' : 'font-medium text-[#58635D] hover:text-[#111915]'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Add New / Late Joiner</span>
                {activeTab === 'onboard' && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#163829] rounded-full" />}
              </button>
            )}

            {canMatchTeacher && (
              <button
                type="button"
                onClick={() => setActiveTab('match')}
                className={`relative pb-3 text-xs sm:text-[13px] whitespace-nowrap cursor-pointer transition-colors flex items-center gap-1.5 ${
                  activeTab === 'match' ? 'font-bold text-[#12291F]' : 'font-medium text-[#58635D] hover:text-[#111915]'
                }`}
              >
                <Link2 className="w-3.5 h-3.5" />
                <span>Verify Admissions ({unlinkedQueue.length})</span>
                {activeTab === 'match' && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#163829] rounded-full" />}
              </button>
            )}
          </div>
        )}
      </div>

      {activeTab === 'directory' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative w-full max-w-sm">
                <Search className="w-4 h-4 text-[#58635D] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by name, admission #, or parent..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-9 pl-9 pr-3 rounded-xl text-xs bg-white border border-[#D1D5DB] text-[#111915] placeholder-[#58635D] focus:outline-none focus:border-[#163829]"
                />
              </div>

              {availableClasses.length > 1 && (
                <select
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="h-9 px-3 rounded-xl text-xs bg-white border border-[#D1D5DB] text-[#111915] font-medium focus:outline-none focus:border-[#163829]"
                >
                  <option value="all">All Classes ({availableClasses.length})</option>
                  {availableClasses.map(cls => (
                    <option key={cls} value={cls}>{cls}</option>
                  ))}
                </select>
              )}
            </div>

            <span className="text-xs text-[#58635D] tabular-nums">
              Showing {paginatedStudents.length} of {filteredStudents.length}
            </span>
          </div>

          <div className="halden-surface rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[#58635D] font-semibold border-b border-[#E5E7E4] text-xs">
                  <tr>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Class</th>
                    <th className="py-3.5 px-4">Portal Status</th>
                    <th className="py-3.5 px-4 text-right">Attendance</th>
                    <th className="py-3.5 px-4">Parent Contact</th>
                    <th className="py-3.5 px-4">Fee Status</th>
                    <th className="py-3.5 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEEEB]">
                  {paginatedStudents.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-10 px-4 text-center text-sm text-[#58635D]">
                        No students matched your search or class filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedStudents.map(student => (
                      <tr key={student.id} className="hover:bg-[#F5F6F4]/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#F1ECE3] border border-[#DCD2C0] text-[#12291F] flex items-center justify-center font-bold text-xs shrink-0">
                              {student.fullName[0]}
                            </div>
                            <div>
                              <span className="font-semibold text-[#111915] block">{student.fullName}</span>
                              <span className="text-[11px] text-[#58635D] tabular-nums">{student.admissionNo}</span>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#F5F6F4] text-[#111915] border border-[#E5E7E4]">
                            {student.className}-{student.sectionName}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {student.feeMatched ? (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#DCFAE5] text-[#04250E]">
                              Active • Roll #{student.rollNo}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]">
                              Waiting for Teacher Check
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <span className={`font-semibold tabular-nums ${student.attendancePct < 75 ? 'text-[#831C1E]' : 'text-[#111915]'}`}>
                              {student.attendancePct}%
                            </span>
                            {student.attendancePct < 75 && (
                              <span title="Below 75% attendance requirement">
                                <AlertCircle className="w-3.5 h-3.5 text-[#831C1E]" />
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="text-[#111915] block font-medium">{student.parentName}</span>
                          <span className="text-[11px] text-[#58635D] tabular-nums">{student.parentPhone}</span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold capitalize ${
                            student.feeStatus === 'paid' ? 'bg-[#DCFAE5] text-[#04250E]' :
                            student.feeStatus === 'partial' ? 'bg-[#F1ECE3] text-[#6E5A44]' :
                            student.feeStatus === 'overdue' ? 'bg-[#FFEDEA] text-[#831C1E]' : 'bg-[#FFFBEB] text-[#92400E]'
                          }`}>
                            {student.feeStatus}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {canMarkLeftEarly && (() => {
                              const isEarly = busAttendance.some(
                                a => a.studentId === student.id && a.attDate === today && a.shift === 'evening' && a.status === 'left_early'
                              );
                              return (
                                <button
                                  type="button"
                                  disabled={isEarly}
                                  onClick={() => markStudentLeftEarly(student.id, 'Marked Left Early by Teacher')}
                                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                                    isEarly
                                      ? 'bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A] cursor-default'
                                      : 'bg-white border border-[#E5E7E4] text-[#92400E] hover:bg-[#FFFBEB] cursor-pointer'
                                  }`}
                                  title="Mark student left school early (auto-syncs to Bus & Parent)"
                                >
                                  <LogOut className="w-3 h-3" />
                                  <span>{isEarly ? 'Marked Early' : 'Left Early'}</span>
                                </button>
                              );
                            })()}
                            <button
                              type="button"
                              onClick={() => setSelectedStudent(student)}
                              className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#111915] bg-[#F5F6F4] border border-[#E5E7E4] hover:bg-[#163829] hover:text-white transition-colors cursor-pointer"
                            >
                              View
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-4 py-3 bg-[#F5F6F4]/60 border-t border-[#E5E7E4] flex items-center justify-between text-xs text-[#58635D]">
                <span className="tabular-nums">
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({filteredStudents.length} students)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5E7E4] bg-white hover:bg-[#F1ECE3] disabled:opacity-40 cursor-pointer flex items-center gap-1 font-semibold text-[#111915]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5E7E4] bg-white hover:bg-[#F1ECE3] disabled:opacity-40 cursor-pointer flex items-center gap-1 font-semibold text-[#111915]"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'onboard' && canEnrollFeeMaster && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 halden-surface p-6 rounded-2xl space-y-4">
            <div className="border-b border-[#E5E7E4] pb-3">
              <span className="text-xs font-semibold text-[#163829]">Step 1 • Fee Office Entry</span>
              <h2 className="text-lg font-bold text-[#111915] mt-0.5">Add New Student or Mid-Year Joiner</h2>
              <p className="text-xs text-[#58635D] mt-0.5">
                Creates the student record and initial fee invoice. Their Class Teacher will verify these details to activate the portal.
              </p>
            </div>

            {feeEnrollSuccess && (
              <div className="p-3.5 rounded-xl bg-[#DCFAE5] border border-[#BBF7D0] text-[#04250E] text-xs font-semibold flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#163829] mt-0.5 shrink-0" />
                <span>{feeEnrollSuccess}</span>
              </div>
            )}

            {feeEnrollError && (
              <div className="p-3.5 rounded-xl bg-[#FFEDEA] border border-rose-200 text-[#831C1E] text-xs font-semibold">
                {feeEnrollError}
              </div>
            )}

            <form onSubmit={handleEnrollSubmit} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Admission Number</label>
                  <input
                    type="text"
                    value={admNo}
                    onChange={(e) => setAdmNo(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-[#F5F6F4] border border-[#D1D5DB] font-semibold text-[#111915] tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Student Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Rohan Kulkarni"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Date of Birth</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-medium"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Class</label>
                  <select
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-medium"
                  >
                    {['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Section</label>
                  <select
                    value={sectionName}
                    onChange={(e) => setSectionName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-medium"
                  >
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                    <option value="C">Section C</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Parent Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Suresh Kulkarni"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Parent Mobile</label>
                  <input
                    type="text"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Parent Email</label>
                  <input
                    type="email"
                    placeholder="parent@dpacademy.edu.in"
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 font-semibold text-[#111915] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isLateJoiner}
                      onChange={(e) => setIsLateJoiner(e.target.checked)}
                      className="rounded accent-[#163829]"
                    />
                    <span>Joining Mid-Year (Apply Fee Proration)</span>
                  </label>
                  <span className="text-[11px] font-medium text-[#163829]">Creates invoice automatically</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#58635D] mb-1">Fee Concession (₹)</label>
                    <input
                      type="number"
                      value={concession}
                      onChange={(e) => setConcession(Number(e.target.value))}
                      className="w-full h-9 px-3 rounded-xl bg-white border border-[#D1D5DB] font-semibold text-[#111915] tabular-nums"
                      min={0}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#58635D] mb-1">Reason for Discount</label>
                    <input
                      type="text"
                      value={concessionReason}
                      onChange={(e) => setConcessionReason(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#58635D] mb-1">Amount Paid Today (₹)</label>
                    <input
                      type="number"
                      value={initialPaid}
                      onChange={(e) => setInitialPaid(Number(e.target.value))}
                      className="w-full h-9 px-3 rounded-xl bg-white border border-[#D1D5DB] font-semibold text-[#163829] tabular-nums"
                      min={0}
                    />
                  </div>
                </div>

                {/* School Bus Facility Selection at Joining */}
                <div className="pt-3 border-t border-[#E5E7E4] space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex items-center gap-2 font-semibold text-[#111915] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={enrollUsesBus}
                        onChange={(e) => setEnrollUsesBus(e.target.checked)}
                        className="rounded accent-[#163829]"
                      />
                      <Bus className="w-4 h-4 text-[#163829]" />
                      <span>Opt-in School Bus Facility</span>
                    </label>
                    <span className={`text-[11px] font-bold tabular-nums ${enrollUsesBus ? 'text-[#163829]' : 'text-[#92400E]'}`}>
                      {enrollUsesBus
                        ? `+ ₹${(busRoutes.find(b => b.id === enrollBusId)?.annualFee || 18000).toLocaleString('en-IN')} added to fee`
                        : '₹18,000 Transport Fee deducted'}
                    </span>
                  </div>

                  {enrollUsesBus && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <select
                        aria-label="Bus Route at admission"
                        value={enrollBusId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setEnrollBusId(nextId);
                          const r = busRoutes.find(b => b.id === nextId);
                          setEnrollStopId(r?.stops[0]?.id || '');
                        }}
                        className="h-9 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs font-medium text-[#111915]"
                      >
                        {busRoutes.map(r => (
                          <option key={r.id} value={r.id}>
                            {r.busNumber} — {r.routeName}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Boarding Stop at admission"
                        value={enrollStopId}
                        onChange={(e) => setEnrollStopId(e.target.value)}
                        className="h-9 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs font-medium text-[#111915]"
                      >
                        {(busRoutes.find(r => r.id === enrollBusId)?.stops || []).slice(0, -1).map(st => (
                          <option key={st.id} value={st.id}>
                            {st.stopName} ({st.pickupTime})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-xl text-xs font-semibold text-white bg-[#163829] hover:bg-[#214E3A] flex items-center justify-center gap-2 cursor-pointer btn-tactile"
              >
                <UserPlus className="w-4 h-4" />
                <span>Save Student &amp; Create Fee Account</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 halden-limestone-panel p-6 rounded-2xl space-y-4">
            <div>
              <span className="text-xs font-semibold text-[#6E5A44]">Next Step: Teacher Check</span>
              <h3 className="text-base font-bold text-[#12291F] mt-0.5">Waiting for Class Teacher ({unlinkedQueue.length})</h3>
              <p className="text-xs text-[#58635D] mt-1">
                Students listed below have a Fee Account ready and are waiting for their Class Teacher to confirm details and assign a Roll Number.
              </p>
            </div>

            <div className="space-y-2.5">
              {unlinkedQueue.length === 0 ? (
                <div className="p-6 rounded-xl bg-white border border-[#E5E7E4] text-center text-xs text-[#58635D]">
                  All added students have been verified and activated.
                </div>
              ) : (
                unlinkedQueue.map(stu => (
                  <div key={stu.id} className="p-3.5 rounded-xl bg-white border border-[#E5E7E4] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#163829] tabular-nums">{stu.admissionNo}</span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#FFFBEB] text-[#92400E] border border-[#FDE68A]">
                        {stu.isLateJoiner ? 'Late Joiner' : 'New'}
                      </span>
                    </div>
                    <div className="font-semibold text-xs text-[#111915]">{stu.fullName} ({stu.className}-{stu.sectionName})</div>
                    <div className="text-[11px] text-[#58635D] tabular-nums">
                      DOB: {stu.dob} • Parent: {stu.parentName} ({stu.parentPhone})
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'match' && canMatchTeacher && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 5 Cols: Pick Pending Student First (Much Clearer Workflow Order!) */}
          <div className="lg:col-span-5 halden-limestone-panel p-6 rounded-2xl space-y-4">
            <div>
              <span className="text-xs font-semibold text-[#6E5A44]">Step 1 • Pick Pending Student</span>
              <h3 className="text-base font-bold text-[#12291F] mt-0.5">From Fee Office ({unlinkedQueue.length})</h3>
              <p className="text-xs text-[#58635D] mt-1">
                Click <strong>Fill Form to Check</strong> on any student added by Fee Office, then verify their details on the right.
              </p>
            </div>

            <div className="space-y-2.5">
              {unlinkedQueue.length === 0 ? (
                <div className="p-6 rounded-xl bg-white border border-[#E5E7E4] text-center text-xs text-[#58635D]">
                  No new admissions waiting for check in your classes.
                </div>
              ) : (
                unlinkedQueue.map(stu => (
                  <div key={stu.id} className="p-4 rounded-xl bg-white border border-[#E5E7E4] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#163829] tabular-nums">{stu.admissionNo}</span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#F5F6F4] border border-[#E5E7E4] text-[#111915]">
                        {stu.className}-{stu.sectionName}
                      </span>
                    </div>
                    <div className="font-bold text-xs text-[#111915]">{stu.fullName}</div>
                    <div className="text-[11px] text-[#58635D] tabular-nums">
                      DOB: {stu.dob} • {stu.parentPhone}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleAutoFillCandidate(stu)}
                      className="w-full h-8 rounded-lg text-xs font-semibold bg-[#F1ECE3] border border-[#DCD2C0] text-[#12291F] hover:bg-[#163829] hover:text-white transition-colors cursor-pointer"
                    >
                      Fill Form to Check
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Right 7 Cols: Verify 5 Details & Activate */}
          <div className="lg:col-span-7 halden-surface p-6 rounded-2xl space-y-4">
            <div className="border-b border-[#E5E7E4] pb-3">
              <span className="text-xs font-semibold text-[#163829]">Step 2 • Confirm Details &amp; Activate</span>
              <h2 className="text-lg font-bold text-[#111915] mt-0.5">Verify Admission &amp; Link Fee Record</h2>
              <p className="text-xs text-[#58635D] mt-0.5">
                All 5 fields must match the Fee Office record before linking the student’s fee ledger and activating their portal.
              </p>
            </div>

            {linkConfirmedMsg && (
              <div className="p-4 rounded-xl bg-[#DCFAE5] border border-[#BBF7D0] text-[#04250E] text-xs font-semibold flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#163829] shrink-0" />
                <span>{linkConfirmedMsg}</span>
              </div>
            )}

            <form onSubmit={handleRunMatch} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">1. Admission Number</label>
                  <input
                    type="text"
                    placeholder="e.g. DPA-2026-0901"
                    value={matchAdmNo}
                    onChange={(e) => setMatchAdmNo(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] font-semibold text-[#111915] tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">2. Student Full Name</label>
                  <input
                    type="text"
                    placeholder="Exact full name"
                    value={matchName}
                    onChange={(e) => setMatchName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">3. Date of Birth</label>
                  <input
                    type="date"
                    value={matchDob}
                    onChange={(e) => setMatchDob(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">4. Class</label>
                  <select
                    value={matchClass}
                    onChange={(e) => setMatchClass(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-medium"
                  >
                    {['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">5. Parent Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98111 22334"
                    value={matchPhone}
                    onChange={(e) => setMatchPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] tabular-nums"
                    required
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full h-10 rounded-xl text-xs font-semibold text-white bg-[#163829] hover:bg-[#214E3A] flex items-center justify-center gap-2 cursor-pointer btn-tactile"
              >
                <Link2 className="w-4 h-4" />
                <span>Verify Details with Fee Office</span>
              </button>
            </form>

            {matchResult && !matchResult.matched && (
              <div className="p-4 rounded-xl bg-[#FFEDEA] border border-rose-200 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-[#831C1E]">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Details Do Not Match Fee Office Record</span>
                </div>
                <p className="text-[#831C1E]">
                  Please double-check the highlighted field(s) before activating:
                </p>
                <ul className="list-disc pl-5 text-[#831C1E] font-semibold">
                  {matchResult.mismatchedFields.map(f => <li key={f}>{f}</li>)}
                </ul>
              </div>
            )}

            {matchResult && matchResult.matched && matchResult.student && (
              <div className="p-5 rounded-2xl bg-[#F1ECE3] border border-[#DCD2C0] space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#DCD2C0] pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#163829]" />
                    <span className="font-bold text-[#12291F] text-sm">All 5 Details Matched!</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-md bg-[#DCFAE5] text-[#04250E] font-semibold text-[11px]">
                    Fee Record Found
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 rounded-xl bg-white border border-[#E5E7E4]">
                    <span className="text-[11px] text-[#58635D] block">Invoice #</span>
                    <span className="font-bold text-[#111915] tabular-nums">{matchResult.invoice?.invoiceNo}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-[#E5E7E4]">
                    <span className="text-[11px] text-[#58635D] block">Paid at Admission</span>
                    <span className="font-bold text-[#163829] tabular-nums">
                      ₹{(matchResult.invoice?.paidAmount ?? 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-[#E5E7E4]">
                    <span className="text-[11px] text-[#58635D] block">Remaining Due</span>
                    <span className="font-bold text-[#111915] tabular-nums">
                      ₹{(matchResult.invoice?.balanceAmount ?? 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-[#12291F] font-semibold mb-1.5">Assign Class Roll #</label>
                    <input
                      type="number"
                      value={assignRollNo}
                      onChange={(e) => setAssignRollNo(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-bold tabular-nums"
                      min={1}
                    />
                  </div>
                  <div>
                    <label className="block text-[#12291F] font-semibold mb-1.5">Blood Group</label>
                    <input
                      type="text"
                      value={assignBloodGroup}
                      onChange={(e) => setAssignBloodGroup(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-semibold"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleActivatePortal}
                  className="w-full h-10 rounded-xl font-semibold text-white bg-[#163829] hover:bg-[#214E3A] flex items-center justify-center gap-2 cursor-pointer btn-tactile"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Activate Student &amp; Parent Portal</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Calm Slide-Over Student Detail Sheet */}
      <AnimatePresence>
        {selectedStudent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 flex justify-end bg-[#12291F]/35"
            onClick={() => setSelectedStudent(null)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md h-full bg-white border-l border-[#E5E7E4] p-6 overflow-y-auto space-y-5 shadow-2xl flex flex-col justify-between"
            >
              <div className="space-y-5">
                <div className="flex items-start justify-between border-b border-[#E5E7E4] pb-4">
                  <div>
                    <span className="text-xs font-semibold text-[#163829]">Student Details</span>
                    <h3 className="text-xl font-bold text-[#111915] mt-0.5">{selectedStudent.fullName}</h3>
                    <p className="text-xs text-[#58635D] mt-0.5 tabular-nums">
                      {selectedStudent.admissionNo} • {selectedStudent.className}-{selectedStudent.sectionName} (Roll #{selectedStudent.rollNo || 'Pending'})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedStudent(null)}
                    aria-label="Close student details"
                    className="text-[#58635D] hover:text-[#111915] p-2 rounded-lg bg-[#F5F6F4] border border-[#E5E7E4] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="divide-y divide-[#ECEEEB] border border-[#E5E7E4] rounded-xl text-xs">
                  <div className="px-4 py-3 flex items-center justify-between">
                    <span className="text-[#58635D]">Class &amp; Wing</span>
                    <span className="font-semibold text-[#111915]">{selectedStudent.className} - {selectedStudent.sectionName} ({selectedStudent.branch})</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between">
                    <span className="text-[#58635D]">Class Teacher</span>
                    <span className="font-semibold text-[#111915]">{selectedStudent.classTeacherName}</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between">
                    <span className="text-[#58635D]">Date of Birth</span>
                    <span className="font-medium text-[#111915] tabular-nums">{selectedStudent.dob}</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between">
                    <span className="text-[#58635D]">Blood Group</span>
                    <span className="font-medium text-[#111915]">{selectedStudent.bloodGroup || '—'}</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between">
                    <span className="text-[#58635D]">Attendance</span>
                    <span className="font-bold text-[#163829] tabular-nums">{selectedStudent.attendancePct}%</span>
                  </div>
                  <div className="px-4 py-3 flex items-center justify-between">
                    <span className="text-[#58635D]">School Bus</span>
                    {(() => {
                      const assign = busAssignments.find(a => a.studentId === selectedStudent.id);
                      const route = assign?.busId ? busRoutes.find(b => b.id === assign.busId) : undefined;
                      return (
                        <span className="font-semibold text-[#111915]">
                          {assign?.usesBus && route ? `${route.busNumber} (Active)` : 'Opted Out (Fee Deducted)'}
                        </span>
                      );
                    })()}
                  </div>
                </div>

                <div className="p-4 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] space-y-2 text-xs">
                  <span className="text-xs font-semibold text-[#58635D] block">Parent / Guardian</span>
                  <div className="font-bold text-sm text-[#111915]">{selectedStudent.parentName}</div>
                  <div className="text-[#58635D] tabular-nums">{selectedStudent.parentPhone} • {selectedStudent.parentEmail}</div>
                  <a
                    href={`tel:${selectedStudent.parentPhone}`}
                    className="inline-flex items-center gap-1.5 mt-1 px-3 py-1.5 rounded-lg bg-white border border-[#DCD2C0] text-[#163829] font-semibold hover:bg-[#163829] hover:text-white transition-colors"
                  >
                    <span>Call Parent</span>
                  </a>
                </div>

                {(() => {
                  const inv = invoices.find(i => i.studentId === selectedStudent.id);
                  return (
                    <div className="p-4 rounded-xl bg-[#F1ECE3] border border-[#DCD2C0] flex items-center justify-between text-xs">
                      <div>
                        <span className="text-[#6E5A44] font-semibold block">Fee Balance ({inv?.invoiceNo || '—'})</span>
                        <span className="text-lg font-bold text-[#12291F] tabular-nums">
                          ₹{(inv?.balanceAmount ?? 0).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <span className="px-2.5 py-1 rounded-md bg-white border border-[#DCD2C0] text-[#12291F] font-semibold capitalize">
                        {selectedStudent.feeStatus}
                      </span>
                    </div>
                  );
                })()}
              </div>

              <button
                type="button"
                onClick={() => setSelectedStudent(null)}
                className="w-full h-10 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] text-xs font-semibold text-[#111915] hover:bg-[#F1ECE3] cursor-pointer"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
