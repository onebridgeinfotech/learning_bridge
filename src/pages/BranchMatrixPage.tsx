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
    <div className="space-y-6 pb-8 text-left">
      {/* Unboxed Architectural Title Row */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-1">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#163829] text-[#F1ECE3] text-[11px] font-bold uppercase tracking-wider">
              <Building2 className="w-3.5 h-3.5" />
              {lockedBranch ? `${lockedBranch} Wing` : 'All School Wings'}
            </span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#F1ECE3] border border-[#DCD2C0] text-[#6E5A44] text-[11px] font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-[#163829]" />
              {lockedBranch === 'Primary'
                ? 'Classes 1–5'
                : lockedBranch === 'High School'
                  ? 'Classes 6–10'
                  : 'Primary (1–5) & High School (6–10)'}
            </span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#111915]">
            Classes &amp; Teachers
          </h1>
          <p className="text-xs sm:text-sm text-[#58635D]">
            Pick any class and section to view the Class Teacher, 6 Subject Teachers, and enrolled students—or send a class-wide notice.
          </p>
        </div>

        {/* Separate Class Notice Launchers */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleOpenNoticeModal('teachers_of_class')}
            className="btn-tactile h-9 px-3.5 rounded-xl bg-white hover:bg-[#F1ECE3] border border-[#E5E7E4] text-[#111915] text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-[#163829]" />
            <span>Message {selectedClass} Teachers</span>
          </button>
          <button
            type="button"
            onClick={() => handleOpenNoticeModal('parents_of_class')}
            className="btn-tactile h-9 px-4 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Megaphone className="w-3.5 h-3.5 text-[#F1ECE3]" />
            <span>Message {selectedClass} Parents</span>
          </button>
        </div>
      </div>

      {dispatchSuccess && (
        <div className="rounded-xl bg-[#DCFAE5] border border-[#BBF7D0] text-[#04250E] px-4 py-3 text-xs font-semibold flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#163829] shrink-0" />
            {dispatchSuccess}
          </span>
          <button type="button" onClick={() => setDispatchSuccess(null)} aria-label="Dismiss message" className="text-[#04250E]/70 hover:text-[#04250E] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Class & Section Selector Bar */}
      <div className="halden-surface rounded-2xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5E7E4]">
          <p className="text-xs font-semibold text-[#58635D]">
            Select Class &amp; Section ({lockedBranch ? `${lockedBranch} Wing` : 'All Wings'})
          </p>
          {isAdmin && (
            <div className="flex items-center gap-1 bg-[#F5F6F4] p-1 rounded-xl border border-[#E5E7E4]">
              {(['ALL', 'Primary', 'High School'] as const).map(wing => (
                <button
                  key={wing}
                  type="button"
                  onClick={() => setAdminWingFilter(wing)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    adminWingFilter === wing
                      ? 'bg-[#163829] text-white'
                      : 'text-[#58635D] hover:text-[#111915]'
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
                className={`btn-tactile px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors border cursor-pointer ${
                  active
                    ? 'bg-[#163829] text-white border-[#163829]'
                    : 'bg-[#F5F6F4] text-[#111915] border-[#E5E7E4] hover:bg-[#F1ECE3] hover:border-[#DCD2C0]'
                }`}
              >
                {cls.name}
              </button>
            );
          })}
        </div>

        {/* Section Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#58635D] mr-1">
              Section:
            </span>
            {SECTIONS.map(sec => {
              const active = sec === selectedSection;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSelectedSection(sec)}
                  className={`btn-tactile px-3.5 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                    active
                      ? 'bg-[#F1ECE3] text-[#12291F] border-[#163829]'
                      : 'bg-white text-[#58635D] border-[#E5E7E4] hover:text-[#111915]'
                  }`}
                >
                  Section {sec}
                </button>
              );
            })}
          </div>
          <div className="text-xs text-[#58635D] tabular-nums">
            <strong className="text-[#111915]">{sectionKey}</strong> • {sectionStudents.length} students • 1 Class Teacher + {activeMatrix?.subjectTeachers.length || 6} Subject Teachers
          </div>
        </div>
      </div>

      {/* Main Content Grid: Class Teacher + 6 Subject Teachers */}
      {activeMatrix && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Class Teacher in Warm Light Oak */}
          <div className="lg:col-span-4 halden-limestone-panel rounded-2xl p-6 flex flex-col justify-between space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#163829] text-[#F1ECE3] text-[11px] font-semibold mb-4">
                <GraduationCap className="w-3.5 h-3.5" />
                Class Teacher
              </span>
              <h2 className="text-xl font-bold text-[#12291F]">
                {activeMatrix.classTeacherName}
              </h2>
              <p className="text-xs text-[#6E5A44] mt-1">
                Main coordinator for <strong className="text-[#12291F]">{activeMatrix.sectionKey}</strong> ({activeMatrix.branch} Wing)
              </p>

              <div className="mt-5 space-y-2.5 pt-4 border-t border-[#DCD2C0]">
                <a
                  href={`tel:${activeMatrix.classTeacherPhone}`}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white border border-[#DCD2C0] hover:border-[#163829] transition-colors text-xs"
                >
                  <span className="flex items-center gap-2 text-[#58635D]">
                    <Phone className="w-3.5 h-3.5 text-[#163829]" />
                    Mobile
                  </span>
                  <span className="font-bold text-[#111915] tabular-nums">{activeMatrix.classTeacherPhone}</span>
                </a>
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-white/70 border border-[#DCD2C0] text-xs">
                  <span className="flex items-center gap-2 text-[#58635D]">
                    <Users className="w-3.5 h-3.5 text-[#6E5A44]" />
                    Section Strength
                  </span>
                  <span className="font-bold text-[#111915] tabular-nums">{sectionStudents.length} Students</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handleOpenNoticeModal('teachers_of_class')}
              className="btn-tactile w-full h-10 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Message {selectedClass} Teachers</span>
            </button>
          </div>

          {/* Right Column: All 6 Subject Teachers */}
          <div className="lg:col-span-8 halden-surface rounded-2xl p-6">
            <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3.5 mb-4">
              <div>
                <h3 className="text-sm font-bold text-[#111915] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#163829]" />
                  Subject Teachers — {activeMatrix.sectionKey}
                </h3>
                <p className="text-xs text-[#58635D] mt-0.5">
                  Subject allocations and direct faculty contact numbers.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-md bg-[#F5F6F4] border border-[#E5E7E4] text-xs font-semibold text-[#111915] tabular-nums">
                {activeMatrix.subjectTeachers.length} Subjects
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {activeMatrix.subjectTeachers.map(st => (
                <div
                  key={`${sectionKey}-${st.subject}`}
                  className="halden-card rounded-xl p-4 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <span className="text-xs font-bold text-[#163829]">
                        {st.subject}
                      </span>
                      {st.teacherName === activeMatrix.classTeacherName && (
                        <span className="px-1.5 py-0.5 rounded bg-[#F1ECE3] text-[#6E5A44] text-[10px] font-semibold">
                          Main
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-[#111915]">
                      {st.teacherName}
                    </p>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-[#ECEEEB] space-y-1 text-xs text-[#58635D]">
                    <a
                      href={`tel:${st.phone}`}
                      className="flex items-center gap-1.5 hover:text-[#163829] font-medium tabular-nums"
                    >
                      <Phone className="w-3 h-3 text-[#163829]" />
                      {st.phone}
                    </a>
                    {st.email && (
                      <div className="flex items-center gap-1.5 truncate text-[11px]">
                        <Mail className="w-3 h-3 text-[#58635D] shrink-0" />
                        <span className="truncate">{st.email}</span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Students Roster for This Section */}
      <div className="halden-surface rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5E7E4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-[#111915]">
              Students in {sectionKey}
            </h3>
            <p className="text-xs text-[#58635D]">
              Showing {sectionStudents.length} students enrolled in {selectedClass}, Section {selectedSection}.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#58635D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={studentQuery}
              onChange={e => setStudentQuery(e.target.value)}
              placeholder="Search student, admission #, or parent..."
              className="w-full h-9 pl-9 pr-3 rounded-xl bg-white border border-[#D1D5DB] focus:border-[#163829] outline-none text-xs text-[#111915]"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#E5E7E4] text-xs font-semibold text-[#58635D]">
                <th className="py-3 px-4">Roll / ID</th>
                <th className="py-3 px-4">Student Name</th>
                <th className="py-3 px-4">Parent &amp; Phone</th>
                <th className="py-3 px-4 text-right">Attendance</th>
                <th className="py-3 px-4">Fee Status</th>
                <th className="py-3 px-4">Portal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEEEB]">
              {sectionStudents.map(stu => (
                <tr key={stu.id} className="hover:bg-[#F5F6F4]/60 transition-colors">
                  <td className="py-3.5 px-4 tabular-nums">
                    <span className="font-bold text-[#111915]">#{stu.rollNo || '—'}</span>
                    <span className="block text-[11px] text-[#58635D]">{stu.admissionNo}</span>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-[#111915]">{stu.fullName}</p>
                    <p className="text-[11px] text-[#58635D] tabular-nums">DOB: {stu.dob}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-[#111915]">{stu.parentName}</p>
                    <a href={`tel:${stu.parentPhone}`} className="text-[11px] font-medium text-[#163829] hover:underline tabular-nums">
                      {stu.parentPhone}
                    </a>
                  </td>
                  <td className="py-3.5 px-4 text-right tabular-nums">
                    <span className={`font-semibold ${stu.attendancePct < 75 ? 'text-[#831C1E]' : 'text-[#111915]'}`}>
                      {stu.attendancePct}%
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`inline-flex px-2 py-0.5 rounded-md text-[11px] font-semibold capitalize ${
                      stu.feeStatus === 'paid'
                        ? 'bg-[#DCFAE5] text-[#04250E]'
                        : stu.feeStatus === 'overdue'
                          ? 'bg-[#FFEDEA] text-[#831C1E]'
                          : 'bg-[#FFFBEB] text-[#92400E]'
                    }`}>
                      {stu.feeStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className={`text-xs font-semibold ${stu.feeMatched ? 'text-[#163829]' : 'text-[#92400E]'}`}>
                      {stu.feeMatched ? 'Active' : 'Pending Check'}
                    </span>
                  </td>
                </tr>
              ))}
              {sectionStudents.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#58635D]">
                    No students match your search in {sectionKey}.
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
            transition={{ duration: 0.15 }}
            onClick={() => setNoticeMode(null)}
            className="fixed inset-0 z-50 bg-[#12291F]/40 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-white border border-[#E5E7E4] shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-[#E5E7E4] flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-[#163829]">
                    {noticeMode === 'parents_of_class' ? 'Parents Only' : 'Teachers Only'}
                  </span>
                  <h3 className="text-base font-bold text-[#111915] mt-0.5">
                    Message {selectedClass} {noticeMode === 'parents_of_class' ? 'Parents' : 'Teachers'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setNoticeMode(null)}
                  aria-label="Close notice composer"
                  className="p-1.5 rounded-lg text-[#58635D] hover:text-[#111915] bg-[#F5F6F4] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSendTargetedNotice} className="p-6 space-y-4 text-xs">
                <div className="bg-[#F1ECE3] border border-[#DCD2C0] rounded-xl px-4 py-2.5 font-medium text-[#12291F]">
                  Visible strictly to <strong>{selectedClass}</strong>{' '}
                  {noticeMode === 'parents_of_class'
                    ? 'Parents only (hidden from Teachers).'
                    : 'Teachers only (hidden from Parents).'}
                </div>

                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Subject</label>
                  <input
                    type="text"
                    required
                    value={noticeTitle}
                    onChange={e => setNoticeTitle(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-xl bg-white border border-[#D1D5DB] focus:border-[#163829] outline-none text-xs font-medium text-[#111915]"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Message</label>
                  <textarea
                    rows={4}
                    required
                    value={noticeBody}
                    onChange={e => setNoticeBody(e.target.value)}
                    className="w-full p-3.5 rounded-xl bg-white border border-[#D1D5DB] focus:border-[#163829] outline-none text-xs text-[#111915]"
                  />
                </div>

                <label className="flex items-center gap-2 font-medium text-[#111915] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={noticePinned}
                    onChange={e => setNoticePinned(e.target.checked)}
                    className="rounded border-[#D1D5DB] accent-[#163829]"
                  />
                  Pin to top of Notice Board
                </label>

                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setNoticeMode(null)}
                    className="h-9 px-4 rounded-xl border border-[#E5E7E4] text-xs font-semibold text-[#58635D] hover:text-[#111915] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-tactile h-9 px-5 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    Send Notice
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
