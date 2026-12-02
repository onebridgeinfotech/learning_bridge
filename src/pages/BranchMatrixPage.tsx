import React, { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { CLASSES, SECTIONS } from '../lib/mockData';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  GraduationCap,
  Lock,
  Mail,
  Megaphone,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Users,
  X
} from 'lucide-react';

export const BranchMatrixPage: React.FC = () => {
  const { currentUser, students, facultyMatrix, createNotice } = useAuth();

  const isHod = currentUser.role === 'hod';
  const isAdmin = currentUser.role === 'admin';
  const lockedBranch = isHod ? (currentUser.branch || 'Primary') : null;

  const [adminWingFilter, setAdminWingFilter] = useState<'ALL' | 'Primary' | 'High School'>('ALL');
  const [selectedClass, setSelectedClass] = useState<string>('Class 5');
  const [selectedSection, setSelectedSection] = useState<string>('A');
  const [studentQuery, setStudentQuery] = useState('');

  // Targeted Notice Modal state (Parents of Class vs Teachers of Class)
  const [noticeMode, setNoticeMode] = useState<'parents_of_class' | 'teachers_of_class' | null>(null);
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeBody, setNoticeBody] = useState('');
  const [noticePinned, setNoticePinned] = useState(false);
  const [dispatchSuccess, setDispatchSuccess] = useState<string | null>(null);

  const scopedClasses = useMemo(() => {
    if (lockedBranch) {
      return CLASSES.filter(c => c.branch === lockedBranch);
    }
    if (adminWingFilter !== 'ALL') {
      return CLASSES.filter(c => c.branch === adminWingFilter);
    }
    return CLASSES;
  }, [lockedBranch, adminWingFilter]);

  // Keep selectedClass strictly inside the scoped branch when switching personas (e.g. Primary HOD <-> High School HOD)
  useEffect(() => {
    const valid = scopedClasses.some(c => c.name === selectedClass);
    if (!valid && scopedClasses.length > 0) {
      const preferred =
        lockedBranch === 'High School'
          ? scopedClasses.find(c => c.name === 'Class 10') || scopedClasses[0]
          : scopedClasses[scopedClasses.length - 1];
      setSelectedClass(preferred.name);
      setSelectedSection('A');
    }
  }, [scopedClasses, selectedClass, lockedBranch]);

  if (!isHod && !isAdmin) {
    return (
      <div className="halden-surface rounded-2xl p-12 text-center max-w-xl mx-auto mt-10">
        <Lock className="w-10 h-10 text-[#163829] mx-auto mb-3" />
        <h2 className="text-xl font-extrabold text-[#12291F]">Wing &amp; Faculty Matrix Restricted</h2>
        <p className="text-sm text-[#58635D] mt-2">
          Only Wing Heads of Department (HODs) and the Main Administrator can inspect branch-wide class-section faculty rosters.
        </p>
      </div>
    );
  }

  const activeClassObj = CLASSES.find(c => c.name === selectedClass) || scopedClasses[0];
  const sectionKey = `${selectedClass}-${selectedSection}`;

  const activeMatrix = facultyMatrix.find(m => m.sectionKey === sectionKey);

  const sectionStudents = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    return students.filter(s => {
      if (s.className !== selectedClass || s.sectionName !== selectedSection) return false;
      if (!q) return true;
      return (
        s.fullName.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q)
      );
    });
  }, [students, selectedClass, selectedSection, studentQuery]);

  const classTotalStudents = useMemo(
    () => students.filter(s => s.className === selectedClass).length,
    [students, selectedClass]
  );

  const handleOpenNoticeModal = (mode: 'parents_of_class' | 'teachers_of_class') => {
    setNoticeMode(mode);
    if (mode === 'parents_of_class') {
      setNoticeTitle(`${selectedClass} Parents Advisory: Parent-Teacher Academic Review`);
      setNoticeBody(`Dear Parents of ${selectedClass}, please review the updated timetable and ensure term assessments readiness.`);
    } else {
      setNoticeTitle(`${selectedClass} Faculty Briefing: Syllabus & Evaluation Sync`);
      setNoticeBody(`Dear Teachers handling ${selectedClass} (All Sections), please submit Term 2 question bank blueprints by Friday.`);
    }
    setNoticePinned(false);
  };

  const handleSendTargetedNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeMode || !noticeTitle.trim() || !noticeBody.trim()) return;

    const targetLabel =
      noticeMode === 'parents_of_class'
        ? `${selectedClass} Parents Only (${classTotalStudents} students)`
        : `${selectedClass} Subject & Class Teachers Only`;

    createNotice(
      noticeTitle.trim(),
      noticeBody.trim(),
      'Academic',
      noticeMode,
      targetLabel,
      noticePinned,
      {
        branch: activeClassObj.branch,
        className: selectedClass
      }
    );

    setNoticeMode(null);
    setDispatchSuccess(`Sent separate notice to ${targetLabel}.`);
    setTimeout(() => setDispatchSuccess(null), 5000);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Halden Graphite Header Banner */}
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 360, damping: 30 }}
        className="halden-graphite-panel rounded-2xl p-6 md:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#163829] border border-[#F1ECE3]/35 text-[#F1ECE3] text-[11px] font-bold uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5" />
              {lockedBranch ? `Branch Lock: ${lockedBranch}` : 'All Wings Inspector'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 text-white text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#F1ECE3]" />
              {lockedBranch === 'Primary'
                ? 'Scoped Strictly to Classes 1–5'
                : lockedBranch === 'High School'
                  ? 'Scoped Strictly to Classes 6–10'
                  : 'Primary (1–5) & High School (6–10)'}
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-[#FFFFFF]">
            Branch &amp; Faculty Matrix
          </h1>
          <p className="text-sm text-white/75 mt-1 max-w-2xl">
            Inspect every class section&apos;s designated Class Teacher, all 6 Subject Teachers, and section student roster—or dispatch separate notices to Parents vs. Teachers for a single class.
          </p>
        </div>

        {/* Separate Class Notice Launchers */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => handleOpenNoticeModal('parents_of_class')}
            className="btn-tactile px-4 py-2.5 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-bold flex items-center gap-2 shadow-sm cursor-pointer"
          >
            <Megaphone className="w-4 h-4" />
            Notice: {selectedClass} Parents
          </button>
          <button
            type="button"
            onClick={() => handleOpenNoticeModal('teachers_of_class')}
            className="btn-tactile px-4 py-2.5 rounded-xl bg-[#F5F6F4] hover:bg-white text-[#12291F] text-xs font-bold flex items-center gap-2 cursor-pointer"
          >
            <Users className="w-4 h-4" />
            Notice: {selectedClass} Teachers
          </button>
        </div>
      </motion.div>

      {dispatchSuccess && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl bg-[#163829] text-white px-4 py-3 text-sm font-semibold flex items-center justify-between shadow-sm"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {dispatchSuccess}
          </span>
          <button type="button" onClick={() => setDispatchSuccess(null)} className="text-white/80 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {/* Admin Wing Filter + Scoped Class & Section Switcher */}
      <div className="halden-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E7E4]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#58635D]">
              Step 1 • Select Class in {lockedBranch ? `${lockedBranch} Branch` : 'School'}
            </p>
          </div>
          {isAdmin && (
            <div className="flex items-center gap-1.5 bg-[#F5F6F4] p-1 rounded-xl border border-[#E5E7E4]">
              {(['ALL', 'Primary', 'High School'] as const).map(wing => (
                <button
                  key={wing}
                  type="button"
                  onClick={() => setAdminWingFilter(wing)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    adminWingFilter === wing
                      ? 'bg-[#12291F] text-[#FFFFFF]'
                      : 'text-[#58635D] hover:text-[#12291F]'
                  }`}
                >
                  {wing === 'ALL' ? 'All Wings' : wing}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Class Pills */}
        <div className="flex flex-wrap gap-2">
          {scopedClasses.map(cls => {
            const active = cls.name === selectedClass;
            return (
              <button
                key={cls.id}
                type="button"
                onClick={() => setSelectedClass(cls.name)}
                className={`btn-tactile px-4 py-2 rounded-xl text-xs font-extrabold transition-all border cursor-pointer ${
                  active
                    ? 'bg-[#163829] text-white border-[#163829] shadow-sm'
                    : 'bg-[#F5F6F4]/60 text-[#12291F] border-[#E5E7E4] hover:border-[#12291F]'
                }`}
              >
                {cls.name}
                <span className={`ml-1.5 text-[10px] font-semibold ${active ? 'text-white/80' : 'text-[#58635D]'}`}>
                  ({cls.branch === 'Primary' ? 'P' : 'HS'})
                </span>
              </button>
            );
          })}
        </div>

        {/* Section Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#58635D] mr-1">
              Section:
            </span>
            {SECTIONS.map(sec => {
              const active = sec === selectedSection;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSelectedSection(sec)}
                  className={`btn-tactile px-4 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                    active
                      ? 'bg-[#12291F] text-[#FFFFFF] border-[#12291F]'
                      : 'bg-white text-[#12291F] border-[#E5E7E4] hover:border-[#12291F]'
                  }`}
                >
                  Section {sec}
                </button>
              );
            })}
          </div>
          <div className="text-xs font-semibold text-[#58635D] tabular-nums">
            Viewing <span className="font-extrabold text-[#12291F]">{sectionKey}</span> • {sectionStudents.length} students • 1 Class Teacher + {activeMatrix?.subjectTeachers.length || 6} Subject Teachers
          </div>
        </div>
      </div>

      {/* Main Content Grid: Class Teacher + 6 Subject Teachers */}
      {activeMatrix && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Designated Class Teacher Anchor Card */}
          <motion.div
            key={`${sectionKey}-ct`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="lg:col-span-4 halden-graphite-panel rounded-2xl p-6 flex flex-col justify-between"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#163829] border border-[#F1ECE3]/35 text-[#F1ECE3] text-[10px] font-extrabold uppercase tracking-wider mb-4">
                <GraduationCap className="w-3.5 h-3.5" />
                Designated Class Teacher
              </span>
              <h2 className="text-xl font-extrabold text-[#FFFFFF]">
                {activeMatrix.classTeacherName}
              </h2>
              <p className="text-xs text-white/70 mt-1">
                In-charge of <strong className="text-white">{activeMatrix.sectionKey}</strong> ({activeMatrix.branch} Wing)
              </p>

              <div className="mt-5 space-y-2.5 pt-4 border-t border-white/15">
                <a
                  href={`tel:${activeMatrix.classTeacherPhone}`}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/8 hover:bg-white/15 transition-colors text-xs"
                >
                  <span className="flex items-center gap-2 text-white/80">
                    <Phone className="w-3.5 h-3.5 text-[#F1ECE3]" />
                    Mobile
                  </span>
                  <span className="font-bold text-white tabular-nums">{activeMatrix.classTeacherPhone}</span>
                </a>
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/5 text-xs">
                  <span className="flex items-center gap-2 text-white/80">
                    <Users className="w-3.5 h-3.5 text-white/60" />
                    Section Strength
                  </span>
                  <span className="font-bold text-white tabular-nums">{sectionStudents.length} Students</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleOpenNoticeModal('teachers_of_class')}
              className="btn-tactile mt-6 w-full py-2.5 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              Message {selectedClass} Teachers
            </button>
          </motion.div>

          {/* Right Column: All 6 Subject Teachers for This Specific Section */}
          <div className="lg:col-span-8 halden-surface rounded-2xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-extrabold text-[#12291F] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#163829]" />
                  All 6 Subject Teachers — {activeMatrix.sectionKey}
                </h3>
                <p className="text-xs text-[#58635D] mt-0.5">
                  Subject allocation and direct faculty contacts for this section.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-[#F5F6F4] border border-[#E5E7E4] text-[11px] font-bold text-[#12291F] tabular-nums">
                {activeMatrix.subjectTeachers.length} Subjects
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {activeMatrix.subjectTeachers.map((st, idx) => (
                <motion.div
                  key={`${sectionKey}-${st.subject}`}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.03, type: 'spring', stiffness: 360, damping: 30 }}
                  className="halden-card rounded-xl p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#F5F6F4] text-[#12291F]">
                        0{idx + 1} • Subject
                      </span>
                      {st.teacherName === activeMatrix.classTeacherName && (
                        <span className="text-[10px] font-bold text-[#163829]">Class Teacher</span>
                      )}
                    </div>
                    <h4 className="text-xs font-extrabold text-[#163829] leading-snug">
                      {st.subject}
                    </h4>
                    <p className="text-sm font-bold text-[#12291F] mt-1">
                      {st.teacherName}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#E5E7E4]/70 space-y-1 text-[11px] text-[#58635D]">
                    <a
                      href={`tel:${st.phone}`}
                      className="flex items-center gap-1.5 hover:text-[#163829] font-semibold tabular-nums"
                    >
                      <Phone className="w-3 h-3 text-[#12291F]" />
                      {st.phone}
                    </a>
                    {st.email && (
                      <div className="flex items-center gap-1.5 truncate">
                        <Mail className="w-3 h-3 text-[#12291F] shrink-0" />
                        <span className="truncate">{st.email}</span>
                      </div>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Students Roster for This Exact Class & Section */}
      <div className="halden-surface rounded-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#E5E7E4] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#F5F6F4]/45">
          <div>
            <h3 className="text-base font-extrabold text-[#12291F]">
              Section Student Roster — {sectionKey}
            </h3>
            <p className="text-xs text-[#58635D]">
              Showing {sectionStudents.length} students enrolled in {selectedClass}, Section {selectedSection} ({activeClassObj.branch} Wing).
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#58635D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={studentQuery}
              onChange={e => setStudentQuery(e.target.value)}
              placeholder="Filter student, adm no, parent..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E5E7E4] focus:border-[#163829] outline-none text-xs font-medium text-[#12291F]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7E4] bg-[#FFFFFF] text-[11px] font-bold uppercase tracking-wider text-[#58635D]">
                <th className="py-3 px-4">Roll / Adm #</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Parent &amp; Mobile</th>
                <th className="py-3 px-4">Attendance</th>
                <th className="py-3 px-4">Fee Status</th>
                <th className="py-3 px-4">Portal Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7E4]/70 text-sm">
              {sectionStudents.map(stu => (
                <tr key={stu.id} className="hover:bg-[#F5F6F4]/35 transition-colors">
                  <td className="py-3 px-4 tabular-nums">
                    <span className="font-extrabold text-[#12291F]">#{stu.rollNo || '—'}</span>
                    <span className="block text-[11px] font-semibold text-[#58635D]">{stu.admissionNo}</span>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-bold text-[#12291F]">{stu.fullName}</p>
                    <p className="text-[11px] text-[#58635D]">DOB: {stu.dob}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-[#12291F] text-xs">{stu.parentName}</p>
                    <a href={`tel:${stu.parentPhone}`} className="text-[11px] font-semibold text-[#163829] hover:underline tabular-nums">
                      {stu.parentPhone}
                    </a>
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold ${
                      stu.attendancePct < 75 ? 'bg-red-100 text-red-700' : 'bg-[#F5F6F4] text-[#12291F]'
                    }`}>
                      {stu.attendancePct}%
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                      stu.feeStatus === 'paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : stu.feeStatus === 'overdue'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-amber-100 text-amber-800'
                    }`}>
                      {stu.feeStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`text-xs font-bold ${stu.feeMatched ? 'text-[#163829]' : 'text-amber-700'}`}>
                      {stu.feeMatched ? 'Matched' : 'Pending Match'}
                    </span>
                  </td>
                </tr>
              ))}
              {sectionStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#58635D]">
                    No students match your filter in {sectionKey}.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Targeted Class Notice Modal (Parents Only vs Teachers Only) */}
      <AnimatePresence>
        {noticeMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#12291F]/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              className="w-full max-w-lg rounded-2xl bg-[#FFFFFF] border border-[#E5E7E4] shadow-2xl overflow-hidden"
            >
              <div className="halden-graphite-panel px-6 py-4 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#163829] bg-white px-2 py-0.5 rounded">
                    {noticeMode === 'parents_of_class' ? 'Parents-Only Channel' : 'Teachers-Only Channel'}
                  </span>
                  <h3 className="text-base font-extrabold text-[#FFFFFF] mt-1.5">
                    Send Notice to {selectedClass} {noticeMode === 'parents_of_class' ? 'Parents' : 'Teachers'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setNoticeMode(null)}
                  className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSendTargetedNotice} className="p-6 space-y-4">
                <div className="halden-limestone-panel rounded-xl px-4 py-2.5 text-xs font-semibold text-[#12291F] flex items-center justify-between">
                  <span>Isolated Target Audience:</span>
                  <span className="font-extrabold text-[#163829]">
                    {selectedClass} • {noticeMode === 'parents_of_class' ? 'Parents Only (Hidden from Staff)' : 'Subject & Class Teachers Only (Hidden from Parents)'}
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#12291F] mb-1">Notice Subject</label>
                  <input
                    type="text"
                    required
                    value={noticeTitle}
                    onChange={e => setNoticeTitle(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E7E4] focus:border-[#163829] outline-none text-sm font-medium text-[#12291F]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#12291F] mb-1">Message Content</label>
                  <textarea
                    rows={4}
                    required
                    value={noticeBody}
                    onChange={e => setNoticeBody(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#E5E7E4] focus:border-[#163829] outline-none text-sm text-[#12291F]"
                  />
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-[#12291F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noticePinned}
                    onChange={e => setNoticePinned(e.target.checked)}
                    className="rounded border-[#E5E7E4] text-[#163829] focus:ring-[#163829]"
                  />
                  Pin as High-Priority Notice Board Item
                </label>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setNoticeMode(null)}
                    className="px-4 py-2 rounded-xl border border-[#E5E7E4] text-xs font-bold text-[#58635D] hover:text-[#12291F] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-tactile px-5 py-2.5 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-bold flex items-center gap-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Dispatch {selectedClass} Notice
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
