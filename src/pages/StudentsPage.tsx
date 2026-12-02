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
  Sparkles
} from 'lucide-react';

export const StudentsPage: React.FC = () => {
  const { 
    currentUser, 
    students, 
    invoices,
    isStudentInScope, 
    createFeeMasterStudent, 
    matchStudentWithFeeDept, 
    completeTeacherStudentPortal 
  } = useAuth();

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
        parentEmail: parentEmail || `${fullName.toLowerCase().replace(/\s+/g, '.')}@example.com`,
        isLateJoiner,
        concession,
        concessionReason,
        initialPaidAmount: initialPaid,
        initialPayMode: 'UPI'
      });
      setFeeEnrollSuccess(
        `Master account & Invoice ${res.invoice.invoiceNo} created for ${res.student.fullName} (${res.student.admissionNo}). Queued for Teacher portal link.`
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
      <div className="halden-graphite-panel p-6 rounded-2xl flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-white">
              Student Roster & Onboarding
            </span>
            <span className="text-xs text-white/80 tabular-nums font-semibold">
              {filteredStudents.length} Students in Scope
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#FFFFFF] mt-1.5 tracking-tight">
            {currentUser.role === 'student'
              ? 'My Student Profile'
              : currentUser.role === 'parent'
              ? 'Linked Ward Profiles'
              : 'Students, Late Joiners & Fee Matching'}
          </h1>
          <p className="text-xs text-white/75 mt-1">
            {canEnrollFeeMaster && 'Create master accounts for new admissions or late joiners and sync with Class Teachers.'}
            {currentUser.role === 'teacher' && `Scoped to ${currentUser.assignedSections?.join(', ')}. Match new students with Fee Management to auto-fetch dues.`}
            {currentUser.role === 'hod' && `Strictly scoped to ${currentUser.branch} Wing classes.`}
            {(currentUser.role === 'parent' || currentUser.role === 'student') && 'Read-only enrolled student profiles.'}
          </p>
        </div>

        {(canEnrollFeeMaster || canMatchTeacher) && (
          <div className="flex items-center bg-black/35 rounded-xl p-1 border border-white/15">
            <button
              onClick={() => setActiveTab('directory')}
              className={`relative px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                activeTab === 'directory' ? 'text-white' : 'text-white/80 hover:text-white'
              }`}
            >
              {activeTab === 'directory' && (
                <motion.span
                  layoutId="studentsTabPill"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-lg bg-[#163829]"
                />
              )}
              <span className="relative z-10">Directory</span>
            </button>

            {canEnrollFeeMaster && (
              <button
                onClick={() => setActiveTab('onboard')}
                className={`relative px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 ${
                  activeTab === 'onboard' ? 'text-white' : 'text-white/80 hover:text-white'
                }`}
              >
                {activeTab === 'onboard' && (
                  <motion.span
                    layoutId="studentsTabPill"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-[#163829]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1">
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Enroll / Late Joiner</span>
                </span>
              </button>
            )}

            {canMatchTeacher && (
              <button
                onClick={() => setActiveTab('match')}
                className={`relative px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 ${
                  activeTab === 'match' ? 'text-white' : 'text-white/80 hover:text-white'
                }`}
              >
                {activeTab === 'match' && (
                  <motion.span
                    layoutId="studentsTabPill"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-[#163829]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-1">
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Fee Match ({unlinkedQueue.length})</span>
                </span>
              </button>
            )}
          </div>
        )}
      </div>

      {activeTab === 'directory' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative w-full max-w-sm">
              <Search className="w-4 h-4 text-[#58635D] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search student name, admission #, parent..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-[#FFFFFF] border border-[#E5E7E4] text-[#12291F] placeholder-[#58635D] focus:outline-none focus:border-[#163829]"
              />
            </div>

            {availableClasses.length > 1 && (
              <select
                value={selectedClass}
                onChange={(e) => setSelectedClass(e.target.value)}
                className="px-3 py-2 rounded-xl text-xs bg-[#FFFFFF] border border-[#E5E7E4] text-[#12291F] font-bold focus:outline-none focus:border-[#163829]"
              >
                <option value="all">All Classes ({availableClasses.length})</option>
                {availableClasses.map(cls => (
                  <option key={cls} value={cls}>{cls}</option>
                ))}
              </select>
            )}
          </div>

          <div className="halden-surface rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F6F4]/60 text-[#58635D] font-bold border-b border-[#E5E7E4] uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Class & Section</th>
                    <th className="py-3.5 px-4">Portal Status</th>
                    <th className="py-3.5 px-4">Attendance</th>
                    <th className="py-3.5 px-4">Parent Contact</th>
                    <th className="py-3.5 px-4">Fee Status</th>
                    <th className="py-3.5 px-4 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7E4]/55">
                  {paginatedStudents.map(student => (
                    <tr key={student.id} className="hover:bg-[#F5F6F4]/45 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-[#12291F] text-white flex items-center justify-center font-bold text-xs">
                            {student.fullName[0]}
                          </div>
                          <div>
                            <span className="font-bold text-[#12291F] block">{student.fullName}</span>
                            <span className="text-[11px] text-[#58635D] tabular-nums">{student.admissionNo}</span>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-[#F5F6F4] text-[#12291F] border border-[#E5E7E4]">
                          {student.className}-{student.sectionName}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {student.feeMatched ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#163829]/10 text-[#163829]">
                            Fee Linked • Roll #{student.rollNo}
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            Awaiting Teacher Match
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className={`font-bold tabular-nums ${student.attendancePct < 75 ? 'text-rose-700' : 'text-[#12291F]'}`}>
                            {student.attendancePct}%
                          </span>
                          {student.attendancePct < 75 && (
                            <span title="Below 75% attendance threshold">
                              <AlertCircle className="w-3.5 h-3.5 text-rose-700" />
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-[#12291F] block font-semibold">{student.parentName}</span>
                        <span className="text-[11px] text-[#58635D] tabular-nums">{student.parentPhone}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          student.feeStatus === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                          student.feeStatus === 'partial' ? 'bg-[#163829]/10 text-[#163829]' :
                          student.feeStatus === 'overdue' ? 'bg-rose-700 text-white' : 'bg-amber-100 text-amber-900'
                        }`}>
                          {student.feeStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          onClick={() => setSelectedStudent(student)}
                          className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#12291F] bg-[#F5F6F4] hover:bg-[#163829] hover:text-white transition-colors cursor-pointer"
                        >
                          Inspect
                        </motion.button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-4 py-3 bg-[#F5F6F4]/50 border-t border-[#E5E7E4] flex items-center justify-between text-xs text-[#58635D]">
                <span className="tabular-nums">
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({filteredStudents.length} students)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5E7E4] bg-[#FFFFFF] hover:bg-[#F5F6F4] disabled:opacity-40 cursor-pointer flex items-center gap-1 font-bold"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5E7E4] bg-[#FFFFFF] hover:bg-[#F5F6F4] disabled:opacity-40 cursor-pointer flex items-center gap-1 font-bold"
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 halden-surface p-6 rounded-2xl space-y-4">
            <div className="border-b border-[#E5E7E4] pb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#163829]">Step 1 • Fee Management Master Entry</span>
              <h2 className="text-lg font-extrabold text-[#12291F] mt-0.5">Enroll New Student or Late Joiner</h2>
              <p className="text-xs text-[#58635D] mt-0.5">
                Creates the master student record + fee invoice. Teachers can immediately match this Admission ID to auto-fetch fee details.
              </p>
            </div>

            {feeEnrollSuccess && (
              <div className="p-3.5 rounded-xl bg-[#163829]/10 border border-[#163829]/30 text-[#12291F] text-xs font-bold flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#163829] mt-0.5 shrink-0" />
                <span>{feeEnrollSuccess}</span>
              </div>
            )}

            {feeEnrollError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold">
                {feeEnrollError}
              </div>
            )}

            <form onSubmit={handleEnrollSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Unique Admission Number</label>
                  <input
                    type="text"
                    value={admNo}
                    onChange={(e) => setAdmNo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-[#F5F6F4]/60 border border-[#E5E7E4] font-bold text-[#12291F]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Student Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Rohan Kulkarni"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Gender</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Class</label>
                  <select
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold"
                  >
                    {['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Section</label>
                  <select
                    value={sectionName}
                    onChange={(e) => setSectionName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold"
                  >
                    <option value="A">Section A</option>
                    <option value="B">Section B</option>
                    <option value="C">Section C</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Parent / Guardian Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Suresh Kulkarni"
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Parent Mobile</label>
                  <input
                    type="text"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Parent Email</label>
                  <input
                    type="email"
                    placeholder="parent@example.com"
                    value={parentEmail}
                    onChange={(e) => setParentEmail(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F]"
                  />
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#F5F6F4]/60 border border-[#E5E7E4] space-y-3">
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 font-bold text-[#12291F] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isLateJoiner}
                      onChange={(e) => setIsLateJoiner(e.target.checked)}
                      className="rounded"
                    />
                    <span>Mark as Mid-Term Late Joiner</span>
                  </label>
                  <span className="text-[11px] font-bold text-[#163829]">Auto-generates Fee Ledger</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-[#58635D] mb-1">Concession / Proration (₹)</label>
                    <input
                      type="number"
                      value={concession}
                      onChange={(e) => setConcession(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] font-bold text-[#12291F]"
                      min={0}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#58635D] mb-1">Concession Reason</label>
                    <input
                      type="text"
                      value={concessionReason}
                      onChange={(e) => setConcessionReason(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-[#58635D] mb-1">Initial Paid (₹)</label>
                    <input
                      type="number"
                      value={initialPaid}
                      onChange={(e) => setInitialPaid(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] font-bold text-emerald-700"
                      min={0}
                    />
                  </div>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.96 }}
                type="submit"
                className="w-full py-3 rounded-xl text-xs font-bold text-white bg-[#163829] hover:bg-[#12291F] shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                <span>Create Student Master & Generate Fee Invoice</span>
              </motion.button>
            </form>
          </div>

          <div className="lg:col-span-5 halden-limestone-panel p-6 rounded-2xl space-y-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#58635D]">Sync Queue</span>
              <h3 className="text-base font-extrabold text-[#12291F] mt-0.5">Awaiting Teacher Portal Link</h3>
              <p className="text-xs text-[#58635D] mt-1">
                Students created by Fee Management appear here until the Class Teacher matches their details.
              </p>
            </div>

            <div className="space-y-2.5">
              {unlinkedQueue.length === 0 ? (
                <div className="p-6 rounded-xl bg-white/70 text-center text-xs text-[#58635D]">
                  All enrolled students are matched and active.
                </div>
              ) : (
                unlinkedQueue.map(stu => (
                  <div key={stu.id} className="p-3.5 rounded-xl bg-[#FFFFFF] border border-[#E5E7E4] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#163829] tabular-nums">{stu.admissionNo}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                        {stu.isLateJoiner ? 'Late Joiner' : 'New'}
                      </span>
                    </div>
                    <div className="font-bold text-xs text-[#12291F]">{stu.fullName} ({stu.className}-{stu.sectionName})</div>
                    <div className="text-[11px] text-[#58635D]">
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
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 halden-surface p-6 rounded-2xl space-y-4">
            <div className="border-b border-[#E5E7E4] pb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#163829]">Step 2 • Teacher Onboarding Verification</span>
              <h2 className="text-lg font-extrabold text-[#12291F] mt-0.5">Match Student with Fee Department</h2>
              <p className="text-xs text-[#58635D] mt-0.5">
                Enter the student&apos;s exact Admission Number, Full Name, DOB, Class, and Parent Mobile. Every detail is verified against Fee Management before auto-fetching fees.
              </p>
            </div>

            {linkConfirmedMsg && (
              <div className="p-4 rounded-xl bg-[#163829]/10 border border-[#163829] text-[#12291F] text-xs font-bold flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-[#163829] shrink-0" />
                <span>{linkConfirmedMsg}</span>
              </div>
            )}

            <form onSubmit={handleRunMatch} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Admission Number</label>
                  <input
                    type="text"
                    placeholder="e.g. DPA-2026-0901"
                    value={matchAdmNo}
                    onChange={(e) => setMatchAdmNo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] font-bold text-[#12291F]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Student Full Name</label>
                  <input
                    type="text"
                    placeholder="Exact full name"
                    value={matchName}
                    onChange={(e) => setMatchName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F]"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={matchDob}
                    onChange={(e) => setMatchDob(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F]"
                    required
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Class</label>
                  <select
                    value={matchClass}
                    onChange={(e) => setMatchClass(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold"
                  >
                    {['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'].map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Parent Phone</label>
                  <input
                    type="text"
                    placeholder="+91 98111 22334"
                    value={matchPhone}
                    onChange={(e) => setMatchPhone(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F]"
                    required
                  />
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.96 }}
                type="submit"
                className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-[#163829] hover:bg-[#12291F] shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <Link2 className="w-4 h-4" />
                <span>Verify Details & Auto-Fetch Fee Account</span>
              </motion.button>
            </form>

            {matchResult && !matchResult.matched && (
              <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-2 text-xs">
                <div className="flex items-center gap-2 font-extrabold text-rose-800">
                  <AlertTriangle className="w-4 h-4" />
                  <span>Detail Mismatch Detected with Fee Management</span>
                </div>
                <p className="text-rose-700">
                  The following field(s) did not match the Fee Management master record:
                </p>
                <ul className="list-disc pl-5 text-rose-800 font-bold">
                  {matchResult.mismatchedFields.map(f => <li key={f}>{f}</li>)}
                </ul>
              </div>
            )}

            {matchResult && matchResult.matched && matchResult.student && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="halden-graphite-panel p-5 rounded-2xl space-y-4 text-xs"
              >
                <div className="flex items-center justify-between border-b border-white/15 pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#F1ECE3]" />
                    <span className="font-extrabold text-white text-sm">Fee Details Auto-Fetched!</span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#163829] border border-[#F1ECE3]/35 text-[#F1ECE3] font-bold uppercase text-[10px]">
                    100% Match Verified
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  <div className="p-2.5 rounded-xl bg-black/30 border border-white/15">
                    <span className="text-[10px] text-white/70 block">Invoice #</span>
                    <span className="font-bold text-white tabular-nums">{matchResult.invoice?.invoiceNo}</span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-black/30 border border-white/15">
                    <span className="text-[10px] text-white/70 block">Paid at Admission</span>
                    <span className="font-bold text-white tabular-nums">
                      ₹{(matchResult.invoice?.paidAmount ?? 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-xl bg-black/30 border border-white/15">
                    <span className="text-[10px] text-white/70 block">Pending Balance</span>
                    <span className="font-bold text-white tabular-nums">
                      ₹{(matchResult.invoice?.balanceAmount ?? 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-white font-bold mb-1">Assign Section Roll #</label>
                    <input
                      type="number"
                      value={assignRollNo}
                      onChange={(e) => setAssignRollNo(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/25 text-white font-bold"
                      min={1}
                    />
                  </div>
                  <div>
                    <label className="block text-white font-bold mb-1">Confirm Blood Group</label>
                    <input
                      type="text"
                      value={assignBloodGroup}
                      onChange={(e) => setAssignBloodGroup(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/25 text-white font-bold"
                    />
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={handleActivatePortal}
                  className="w-full py-2.5 rounded-xl font-bold text-white bg-[#163829] hover:bg-[#214E3A] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Complete Portal Link & Activate Student</span>
                </motion.button>
              </motion.div>
            )}
          </div>

          <div className="lg:col-span-5 halden-limestone-panel p-6 rounded-2xl space-y-4">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#58635D]">Fee Dept Master Records</span>
              <h3 className="text-base font-extrabold text-[#12291F] mt-0.5">Pending Unlinked Students</h3>
              <p className="text-xs text-[#58635D] mt-1">
                Click any pending late-joiner below to auto-fill their Fee Dept details into the matcher, or edit a field to verify mismatch protection.
              </p>
            </div>

            <div className="space-y-2.5">
              {unlinkedQueue.length === 0 ? (
                <div className="p-6 rounded-xl bg-white/70 text-center text-xs text-[#58635D]">
                  No unlinked students remaining in your assigned sections.
                </div>
              ) : (
                unlinkedQueue.map(stu => (
                  <div key={stu.id} className="p-4 rounded-xl bg-[#FFFFFF] border border-[#E5E7E4] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#163829] tabular-nums">{stu.admissionNo}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F5F6F4] text-[#12291F]">
                        {stu.className}-{stu.sectionName}
                      </span>
                    </div>
                    <div className="font-extrabold text-xs text-[#12291F]">{stu.fullName}</div>
                    <div className="text-[11px] text-[#58635D] tabular-nums">
                      DOB: {stu.dob} • {stu.parentPhone}
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      onClick={() => handleAutoFillCandidate(stu)}
                      className="w-full py-1.5 rounded-lg text-[11px] font-bold bg-[#12291F] text-white hover:bg-[#163829] cursor-pointer"
                    >
                      Auto-Fill Into Matcher
                    </motion.button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      <AnimatePresence>
        {selectedStudent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/45 backdrop-blur-sm p-4"
            onClick={() => setSelectedStudent(null)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-[#FFFFFF] p-6 rounded-2xl border border-[#E5E7E4] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <div>
                  <span className="text-[11px] text-[#163829] font-bold uppercase tracking-wider">Student Profile Card</span>
                  <h3 className="text-lg font-extrabold text-[#12291F]">{selectedStudent.fullName}</h3>
                </div>
                <button
                  onClick={() => setSelectedStudent(null)}
                  className="text-[#58635D] hover:text-[#12291F] p-1.5 rounded-lg bg-[#F5F6F4] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F5F6F4]/60 border border-[#E5E7E4]">
                  <span className="text-[10px] text-[#58635D] font-bold uppercase block">Admission Number</span>
                  <span className="font-bold text-[#12291F] tabular-nums">{selectedStudent.admissionNo}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F5F6F4]/60 border border-[#E5E7E4]">
                  <span className="text-[10px] text-[#58635D] font-bold uppercase block">Class & Section</span>
                  <span className="font-bold text-[#12291F]">{selectedStudent.className} - {selectedStudent.sectionName}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F5F6F4]/60 border border-[#E5E7E4]">
                  <span className="text-[10px] text-[#58635D] font-bold uppercase block">Date of Birth</span>
                  <span className="text-[#12291F] font-medium tabular-nums">{selectedStudent.dob}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F5F6F4]/60 border border-[#E5E7E4]">
                  <span className="text-[10px] text-[#58635D] font-bold uppercase block">Class Teacher</span>
                  <span className="text-[#12291F] font-bold">{selectedStudent.classTeacherName}</span>
                </div>
                <div className="p-3 rounded-xl bg-[#F5F6F4]/60 border border-[#E5E7E4] col-span-2">
                  <span className="text-[10px] text-[#58635D] font-bold uppercase block">Parent / Guardian Details</span>
                  <span className="font-bold text-[#12291F] block mt-0.5">{selectedStudent.parentName}</span>
                  <span className="text-[#58635D] text-[11px] block tabular-nums">{selectedStudent.parentPhone} • {selectedStudent.parentEmail}</span>
                </div>
              </div>

              {(() => {
                const inv = invoices.find(i => i.studentId === selectedStudent.id);
                return (
                  <div className="p-3.5 rounded-xl halden-limestone-panel flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] text-[#58635D] font-bold uppercase block">Fee Balance ({inv?.invoiceNo || 'N/A'})</span>
                      <span className="font-extrabold text-[#12291F] tabular-nums">
                        ₹{(inv?.balanceAmount ?? 0).toLocaleString('en-IN')} ({selectedStudent.feeStatus.toUpperCase()})
                      </span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#58635D] font-bold uppercase block">Attendance</span>
                      <span className="font-extrabold text-[#163829] tabular-nums">{selectedStudent.attendancePct}%</span>
                    </div>
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
