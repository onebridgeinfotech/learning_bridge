import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { StudentRemark } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Calendar, 
  CheckCircle2, 
  Circle, 
  Clock, 
  Award,
  MapPin,
  PlusCircle,
  X,
  AlertTriangle,
  PhoneCall,
  Send,
  Star
} from 'lucide-react';

export const AcademicsPage: React.FC = () => {
  const { 
    currentUser, 
    students, 
    homework, 
    remarks, 
    exams, 
    marks,
    selectedChildId, 
    toggleHomeworkCompletion,
    createHomework,
    addStudentRemark,
    upsertStudentMark,
    createNotice,
    isStudentInScope
  } = useAuth();

  const isFamilyView = currentUser.role === 'parent' || currentUser.role === 'student';
  const isStaff = currentUser.role === 'teacher' || currentUser.role === 'hod' || currentUser.role === 'admin';
  const canEditAcademics = currentUser.role === 'teacher' || currentUser.role === 'admin';

  const [activeTab, setActiveTab] = useState<'homework' | 'exams' | 'remarks' | 'action-needed'>('homework');
  const [selectedTeacherSection, setSelectedTeacherSection] = useState<string>(
    currentUser.classTeacherSection || 'Class 5-A'
  );

  // Modals State (Slice 4)
  const [isHwModalOpen, setIsHwModalOpen] = useState(false);
  const [hwSection, setHwSection] = useState(currentUser.classTeacherSection || 'Class 5-A');
  const [hwSubject, setHwSubject] = useState('Mathematics');
  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwDue, setHwDue] = useState('2026-12-03');

  const [isRemModalOpen, setIsRemModalOpen] = useState(false);
  const [remStudentId, setRemStudentId] = useState('stu-05a-01');
  const [remSubject, setRemSubject] = useState('Mathematics');
  const [remSeverity, setRemSeverity] = useState<StudentRemark['severity']>('positive');
  const [remNote, setRemNote] = useState('');

  // Quick Mark Editor State
  const [markStudentId, setMarkStudentId] = useState('stu-05a-01');
  const [markSubject, setMarkSubject] = useState('Mathematics');
  const [markScore, setMarkScore] = useState(85);
  const [markSavedToast, setMarkSavedToast] = useState<string | null>(null);

  const activeStudent = students.find(s => s.id === (currentUser.role === 'student' ? currentUser.linkedStudentId : selectedChildId)) || students[0];
  const activeSectionKey = `${activeStudent.className}-${activeStudent.sectionName}`;

  const scopedStudents = students.filter(isStudentInScope);
  const teacherSectionStudents = scopedStudents.filter(
    s => `${s.className}-${s.sectionName}` === selectedTeacherSection
  );

  const scopedHomework = homework.filter(hw => {
    if (isFamilyView) return hw.sectionKey === activeSectionKey;
    if (currentUser.role === 'teacher') return hw.sectionKey === selectedTeacherSection;
    if (currentUser.role === 'hod') {
      const stu = students.find(s => `${s.className}-${s.sectionName}` === hw.sectionKey);
      return stu ? stu.branch === currentUser.branch : true;
    }
    return true;
  });

  const scopedExams = exams.filter(ex => {
    if (isFamilyView) return ex.className === activeStudent.className;
    if (currentUser.role === 'hod') {
      const grade = parseInt(ex.className.replace('Class ', ''), 10);
      return currentUser.branch === 'High School' ? grade >= 6 : grade <= 5;
    }
    return true;
  });

  const scopedRemarks = remarks.filter(rem => {
    if (isFamilyView) return rem.studentId === activeStudent.id;
    const stu = students.find(s => s.id === rem.studentId);
    return stu ? isStudentInScope(stu) : false;
  });

  const scopedMarks = marks.filter(m => {
    if (isFamilyView) return m.studentId === activeStudent.id;
    const stu = students.find(s => s.id === m.studentId);
    return stu ? isStudentInScope(stu) : false;
  });

  // Action-Needed Computation (Slice 4)
  const actionNeededList = scopedStudents.map(stu => {
    const stuMarks = marks.filter(m => m.studentId === stu.id);
    const lowMark = stuMarks.find(m => (m.score / m.maxMarks) * 100 < 35);
    const dropMark = stuMarks.find(m => m.previousScore !== undefined && (m.previousScore - m.score) >= 15);
    const reasons: string[] = [];

    if (lowMark) reasons.push(`Score <35% (${lowMark.subject}: ${lowMark.score}/${lowMark.maxMarks})`);
    if (dropMark) reasons.push(`Score Drop (${dropMark.subject}: ${dropMark.previousScore}→${dropMark.score})`);
    if (stu.recentRemarksCount >= 3) reasons.push(`Discipline (${stu.recentRemarksCount} negative remarks)`);
    if (stu.attendancePct < 75) reasons.push(`Attendance Low (${stu.attendancePct}%)`);
    if (stu.feeStatus === 'overdue') reasons.push('Overdue Fee Balance');

    return { student: stu, reasons };
  }).filter(item => item.reasons.length > 0);

  const handlePostHomework = (e: React.FormEvent) => {
    e.preventDefault();
    createHomework(hwSection, hwSubject, hwTitle, hwDesc, hwDue);
    setIsHwModalOpen(false);
    setHwTitle('');
    setHwDesc('');
  };

  const handlePostRemark = (e: React.FormEvent) => {
    e.preventDefault();
    addStudentRemark(remStudentId, remSubject, remSeverity, remNote);
    setIsRemModalOpen(false);
    setRemNote('');
  };

  const handleSaveMark = (e: React.FormEvent) => {
    e.preventDefault();
    upsertStudentMark(markStudentId, 'Term 1 Final', markSubject, markScore, 100);
    const stu = students.find(s => s.id === markStudentId);
    setMarkSavedToast(`Saved ${markSubject} score (${markScore}/100) for ${stu?.fullName || 'student'}.`);
    setTimeout(() => setMarkSavedToast(null), 3500);
  };

  const handleQuickPrivateMention = (studentId: string, studentName: string, reasonText: string) => {
    createNotice(
      `Academic Follow-Up: ${studentName}`,
      `Attention Parent of ${studentName}: Your ward was flagged on the Immediate Action Needed desk (${reasonText}). Please meet or call the Class Teacher.`,
      'Private Mention',
      'user',
      `Private: ${studentName}`,
      false,
      { studentId }
    );
    setMarkSavedToast(`Private mention sent directly to ${studentName}'s parent.`);
    setTimeout(() => setMarkSavedToast(null), 3500);
  };

  return (
    <div className="space-y-6 text-left">
      {/* Halden Graphite Header */}
      <div className="halden-graphite-panel p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-white">
              {isFamilyView ? `${activeStudent.className}-${activeStudent.sectionName} Desk` : 'Academics & Action Desk'}
            </span>
            <span className="text-xs text-white/80 font-medium">
              {isFamilyView ? activeStudent.fullName : currentUser.departmentName}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#FFFFFF] mt-1.5 tracking-tight">
            Homework, Marks, Remarks & Action Needed
          </h1>
          <p className="text-xs text-white/75 mt-1">
            {isFamilyView
              ? 'Daily assignments, upcoming exam timetables, teacher remarks, and published term scores.'
              : 'Post section homework, report student remarks to parents, enter subject marks, and review flagged students.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center bg-black/35 rounded-xl p-1 border border-white/15">
          {[
            { id: 'homework', label: `Homework (${scopedHomework.length})` },
            { id: 'exams', label: `Exams & Marks` },
            { id: 'remarks', label: `Remarks (${scopedRemarks.length})` },
            { id: 'action-needed', label: `Action Needed (${actionNeededList.length})`, show: isStaff }
          ]
            .filter(t => t.show !== false)
            .map(tab => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`relative px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                    active ? 'text-white' : 'text-white/80 hover:text-white'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="academicsTabPill"
                      transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                      className="absolute inset-0 rounded-lg bg-[#163829]"
                    />
                  )}
                  <span className="relative z-10">{tab.label}</span>
                </button>
              );
            })}
        </div>
      </div>

      {/* TEACHER MULTI-CLASS & MAIN CLASS SELECTOR BAR */}
      {currentUser.role === 'teacher' && currentUser.assignedSections && (
        <div className="halden-surface p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-extrabold text-[#58635D] uppercase tracking-wider mr-1">Teaching Classes:</span>
            {currentUser.assignedSections.map(sec => {
              const isMain = sec === currentUser.classTeacherSection;
              const isSelected = sec === selectedTeacherSection;
              return (
                <button
                  key={sec}
                  onClick={() => setSelectedTeacherSection(sec)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors border ${
                    isSelected
                      ? 'bg-[#163829] text-white border-[#163829]'
                      : 'bg-[#F5F6F4]/60 text-[#12291F] border-[#E5E7E4] hover:bg-[#F5F6F4]'
                  }`}
                >
                  {isMain && <Star className="w-3.5 h-3.5 fill-current" />}
                  <span>{sec}</span>
                  {isMain && <span className="text-[10px] opacity-85">(Class Teacher)</span>}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => {
                setHwSection(selectedTeacherSection);
                setIsHwModalOpen(true);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#12291F] text-white hover:bg-[#163829] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Post Homework</span>
            </motion.button>
            <motion.button
              whileTap={{ scale: 0.96 }}
              onClick={() => setIsRemModalOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#F5F6F4] text-[#12291F] hover:bg-[#163829] hover:text-white border border-[#E5E7E4] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>Add Remark</span>
            </motion.button>
          </div>
        </div>
      )}

      {markSavedToast && (
        <div className="p-3.5 rounded-xl bg-[#163829]/10 border border-[#163829]/30 text-[#12291F] text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#163829]" />
          <span>{markSavedToast}</span>
        </div>
      )}

      {/* TAB 1: HOMEWORK */}
      {activeTab === 'homework' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scopedHomework.length === 0 ? (
            <div className="halden-surface p-10 rounded-2xl text-center text-[#58635D] text-sm md:col-span-2">
              No active homework assigned for this section yet.
            </div>
          ) : (
            scopedHomework.map((hw, idx) => {
              const isDone = isFamilyView && hw.completedByIds.includes(activeStudent.id);
              return (
                <motion.div
                  key={hw.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04, duration: 0.22 }}
                  whileHover={{ y: -2 }}
                  className={`halden-card p-5 rounded-2xl flex flex-col justify-between ${
                    isDone ? 'bg-[#F5F6F4]/45' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-lg text-[11px] font-bold bg-[#12291F] text-white">
                        {hw.subject}
                      </span>
                      <span className="text-[11px] font-bold text-[#163829] bg-[#163829]/10 px-2.5 py-0.5 rounded-full flex items-center gap-1 tabular-nums">
                        <Clock className="w-3 h-3" />
                        Due {hw.dueDate}
                      </span>
                    </div>
                    <h3 className={`text-sm font-extrabold mt-3 ${isDone ? 'line-through text-[#58635D]' : 'text-[#12291F]'}`}>
                      {hw.title}
                    </h3>
                    <p className="text-xs text-[#58635D] mt-1.5 leading-relaxed">{hw.description}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E5E7E4] flex items-center justify-between">
                    <span className="text-[11px] text-[#58635D] font-medium">
                      Assigned by <strong className="text-[#12291F]">{hw.teacherName}</strong> • {hw.sectionKey}
                    </span>

                    {isFamilyView && (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        onClick={() => toggleHomeworkCompletion(hw.id, activeStudent.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                          isDone
                            ? 'bg-emerald-700 text-white'
                            : 'bg-[#F5F6F4] text-[#12291F] hover:bg-[#163829] hover:text-white'
                        }`}
                      >
                        {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                        <span>{isDone ? 'Completed' : 'Mark Done'}</span>
                      </motion.button>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: EXAMS & MARKS + CLASS TEACHER CONSOLIDATED VIEW */}
      {activeTab === 'exams' && (
        <div className="space-y-6">
          {/* Teacher Marks Entry Form */}
          {canEditAcademics && (
            <div className="halden-surface p-6 rounded-2xl space-y-4">
              <div className="border-b border-[#E5E7E4] pb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-extrabold text-[#12291F]">Subject Marks Entry Panel</h2>
                  <p className="text-xs text-[#58635D]">Enter or update Term 1 marks for students in {selectedTeacherSection}</p>
                </div>
                <span className="text-[11px] font-bold bg-[#F5F6F4] text-[#12291F] px-2.5 py-1 rounded-full">
                  Max Marks: 100
                </span>
              </div>

              <form onSubmit={handleSaveMark} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs">
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Student</label>
                  <select
                    value={markStudentId}
                    onChange={(e) => setMarkStudentId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] font-semibold"
                  >
                    {(teacherSectionStudents.length ? teacherSectionStudents : scopedStudents.slice(0, 20)).map(s => (
                      <option key={s.id} value={s.id}>{s.fullName} (Roll #{s.rollNo})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Subject</label>
                  <select
                    value={markSubject}
                    onChange={(e) => setMarkSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] font-semibold"
                  >
                    <option value="Mathematics">Mathematics</option>
                    <option value="Science">Science</option>
                    <option value="English">English</option>
                    <option value="Social Studies">Social Studies</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-[#12291F] mb-1">Score (0–100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={markScore}
                    onChange={(e) => setMarkScore(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] font-bold tabular-nums"
                  />
                </div>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  className="py-2.5 px-4 rounded-xl bg-[#163829] hover:bg-[#12291F] text-white font-bold cursor-pointer"
                >
                  Save Mark
                </motion.button>
              </form>
            </div>
          )}

          {/* Class Teacher Consolidated Marks Table */}
          {canEditAcademics && (
            <div className="halden-surface p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#12291F]">
                    Class Teacher Consolidated Marksheet ({currentUser.classTeacherSection || selectedTeacherSection})
                  </h2>
                  <p className="text-xs text-[#58635D]">View all subject marks across students in your main class</p>
                </div>
                <Award className="w-4 h-4 text-[#163829]" />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F5F6F4]/60 text-[#58635D] uppercase text-[11px] font-bold border-b border-[#E5E7E4]">
                    <tr>
                      <th className="py-3 px-4">Student</th>
                      <th className="py-3 px-4 text-right">Mathematics</th>
                      <th className="py-3 px-4 text-right">Science</th>
                      <th className="py-3 px-4 text-right">English</th>
                      <th className="py-3 px-4 text-right">Standing</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5E7E4]/50">
                    {(teacherSectionStudents.length ? teacherSectionStudents : scopedStudents).slice(0, 15).map(stu => {
                      const math = marks.find(m => m.studentId === stu.id && m.subject === 'Mathematics');
                      const sci = marks.find(m => m.studentId === stu.id && m.subject === 'Science');
                      const eng = marks.find(m => m.studentId === stu.id && m.subject === 'English');
                      const anyLow = [math, sci, eng].some(m => m && m.score < 35);

                      return (
                        <tr key={stu.id} className="hover:bg-[#F5F6F4]/40">
                          <td className="py-3 px-4 font-bold text-[#12291F]">
                            {stu.fullName} <span className="text-[#58635D] font-normal">(#{stu.rollNo})</span>
                          </td>
                          <td className={`py-3 px-4 text-right font-bold tabular-nums ${math && math.score < 35 ? 'text-rose-700' : 'text-[#12291F]'}`}>
                            {math ? `${math.score}/100` : '—'}
                          </td>
                          <td className={`py-3 px-4 text-right font-bold tabular-nums ${sci && sci.score < 35 ? 'text-rose-700' : 'text-[#12291F]'}`}>
                            {sci ? `${sci.score}/100` : '—'}
                          </td>
                          <td className={`py-3 px-4 text-right font-bold tabular-nums ${eng && eng.score < 35 ? 'text-rose-700' : 'text-[#12291F]'}`}>
                            {eng ? `${eng.score}/100` : '—'}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              anyLow ? 'bg-rose-700 text-white' : 'bg-[#F5F6F4] text-[#12291F]'
                            }`}>
                              {anyLow ? 'Needs Action' : 'Normal'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Exam Timetable */}
          <div className="halden-surface p-6 rounded-2xl space-y-4">
            <div className="flex items-center gap-2 border-b border-[#E5E7E4] pb-3">
              <div className="p-2 rounded-xl bg-[#12291F] text-white">
                <Calendar className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-[#12291F]">Upcoming Examination Timetable</h2>
                <p className="text-xs text-[#58635D]">Confirmed dates, timings, exam rooms & syllabus</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {scopedExams.map((ex, idx) => (
                <motion.div
                  key={ex.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                  className="p-4 rounded-xl bg-[#F5F6F4]/60 border border-[#E5E7E4] space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-white bg-[#163829] px-2 py-0.5 rounded-md">
                      {ex.className} • {ex.subject}
                    </span>
                    <span className="text-xs font-bold text-[#12291F] tabular-nums">{ex.examDate}</span>
                  </div>
                  <h3 className="text-xs font-extrabold text-[#12291F]">{ex.examTitle}</h3>
                  <p className="text-[11px] text-[#58635D] leading-relaxed">{ex.syllabus}</p>
                  <div className="pt-2 border-t border-[#E5E7E4] flex items-center justify-between text-[11px] text-[#58635D]">
                    <span>{ex.startTime}</span>
                    <span className="flex items-center gap-1 font-bold text-[#12291F]">
                      <MapPin className="w-3 h-3 text-[#163829]" />
                      {ex.roomNo}
                    </span>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Family Published Marks */}
          {isFamilyView && scopedMarks.length > 0 && (
            <div className="halden-surface p-6 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 border-b border-[#E5E7E4] pb-3">
                <Award className="w-4 h-4 text-[#163829]" />
                <h2 className="text-base font-extrabold text-[#12291F]">Published Term Scores</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {scopedMarks.map(mk => {
                  const pct = Math.round((mk.score / mk.maxMarks) * 100);
                  return (
                    <div key={mk.id} className="p-4 rounded-xl bg-[#F5F6F4]/60 border border-[#E5E7E4] flex items-center justify-between">
                      <div>
                        <span className="text-[11px] font-bold text-[#58635D] block">{mk.examTitle}</span>
                        <span className="text-sm font-extrabold text-[#12291F] block">{mk.subject}</span>
                      </div>
                      <div className="text-right">
                        <span className={`text-xl font-extrabold tabular-nums ${pct < 35 ? 'text-rose-700' : 'text-[#163829]'}`}>
                          {mk.score}/{mk.maxMarks}
                        </span>
                        <span className="block text-[11px] font-bold text-[#58635D] tabular-nums">{pct}%</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: REMARKS */}
      {activeTab === 'remarks' && (
        <div className="space-y-4">
          {canEditAcademics && (
            <div className="flex justify-end">
              <motion.button
                whileTap={{ scale: 0.96 }}
                onClick={() => setIsRemModalOpen(true)}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#163829] text-white flex items-center gap-2 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Add Student Remark (Notifies Parent)</span>
              </motion.button>
            </div>
          )}

          {scopedRemarks.length === 0 ? (
            <div className="halden-surface p-10 rounded-2xl text-center text-[#58635D] text-sm">
              No remarks recorded yet.
            </div>
          ) : (
            scopedRemarks.map((rem, idx) => (
              <motion.div
                key={rem.id}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.04 }}
                className={`p-5 rounded-2xl border ${
                  rem.severity === 'serious' || rem.severity === 'negative'
                    ? 'bg-rose-50 border-rose-200'
                    : 'bg-[#FFFFFF] border-[#E5E7E4]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      rem.severity === 'positive' ? 'bg-emerald-700 text-white' :
                      rem.severity === 'serious' || rem.severity === 'negative' ? 'bg-rose-700 text-white' : 'bg-[#12291F] text-white'
                    }`}>
                      {rem.severity}
                    </span>
                    <span className="text-xs font-extrabold text-[#12291F]">{rem.subject}</span>
                    <span className="text-xs text-[#58635D]">• {rem.studentName} ({rem.sectionKey})</span>
                  </div>
                  <span className="text-[11px] text-[#58635D] tabular-nums">
                    {new Date(rem.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
                <p className="text-xs font-medium mt-2.5 leading-relaxed text-[#12291F]">{rem.note}</p>
                <div className="mt-2.5 text-[11px] text-[#58635D] flex items-center justify-between">
                  <span>Recorded by: <strong className="text-[#12291F]">{rem.authorName}</strong></span>
                  <span className="text-[#163829] font-bold">Auto-reported to Parent Portal</span>
                </div>
              </motion.div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: SLICE 4 DEDICATED IMMEDIATE ACTION NEEDED SECTION */}
      {activeTab === 'action-needed' && isStaff && (
        <div className="space-y-4">
          <div className="halden-surface p-5 rounded-2xl flex flex-wrap items-center justify-between gap-3 border-l-4 border-l-rose-600">
            <div>
              <h2 className="text-base font-extrabold text-[#12291F] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-600" />
                <span>Students Requiring Immediate Attention ({actionNeededList.length})</span>
              </h2>
              <p className="text-xs text-[#58635D] mt-0.5">
                Automatically flagged when score &lt;35%, score drop &ge;15%, 3+ negative disciplinary remarks, attendance &lt;75%, or overdue fee.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {actionNeededList.map(({ student: stu, reasons }) => (
              <div key={stu.id} className="halden-card p-5 rounded-2xl space-y-3 border-l-4 border-l-rose-600">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[11px] font-bold text-[#58635D] tabular-nums">{stu.admissionNo} • {stu.className}-{stu.sectionName}</span>
                    <h3 className="text-sm font-extrabold text-[#12291F]">{stu.fullName}</h3>
                    <p className="text-xs text-[#58635D] mt-0.5">
                      Parent: <strong className="text-[#12291F]">{stu.parentName}</strong> • {stu.parentPhone}
                    </p>
                  </div>
                  <a
                    href={`tel:${stu.parentPhone}`}
                    className="p-2 rounded-xl bg-[#F5F6F4] hover:bg-[#163829] hover:text-white text-[#12291F] transition-colors"
                    title="Call Parent"
                  >
                    <PhoneCall className="w-4 h-4" />
                  </a>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {reasons.map(r => (
                    <span key={r} className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                      {r}
                    </span>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#E5E7E4] flex items-center justify-between gap-2">
                  <button
                    onClick={() => {
                      setRemStudentId(stu.id);
                      setRemSeverity('negative');
                      setIsRemModalOpen(true);
                    }}
                    className="text-xs font-bold text-[#12291F] hover:text-[#163829] cursor-pointer"
                  >
                    + Log Disciplinary Note
                  </button>
                  <button
                    onClick={() => handleQuickPrivateMention(stu.id, stu.fullName, reasons.join(', '))}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-[#163829] text-white hover:bg-[#12291F] flex items-center gap-1 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>Notify Parent</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: POST HOMEWORK */}
      <AnimatePresence>
        {isHwModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/45 backdrop-blur-sm p-4"
            onClick={() => setIsHwModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#FFFFFF] p-6 rounded-2xl border border-[#E5E7E4] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <h3 className="text-base font-extrabold text-[#12291F]">Post Daily Homework</h3>
                <button onClick={() => setIsHwModalOpen(false)} className="p-1.5 rounded-lg bg-[#F5F6F4] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handlePostHomework} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Section</label>
                    <select value={hwSection} onChange={(e) => setHwSection(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] font-semibold">
                      {(currentUser.assignedSections || ['Class 5-A', 'Class 5-B', 'Class 6-A']).map(sec => (
                        <option key={sec} value={sec}>{sec}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Subject</label>
                    <select value={hwSubject} onChange={(e) => setHwSubject(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] font-semibold">
                      <option value="Mathematics">Mathematics</option>
                      <option value="Science">Science</option>
                      <option value="English">English</option>
                      <option value="Social Studies">Social Studies</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">Homework Title</label>
                  <input type="text" required value={hwTitle} onChange={(e) => setHwTitle(e.target.value)} placeholder="e.g. Exercise 7.2 Q1–Q10" className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4]" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Instructions</label>
                  <textarea rows={3} required value={hwDesc} onChange={(e) => setHwDesc(e.target.value)} placeholder="Describe page numbers and submission notes..." className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] resize-none" />
                </div>
                <div>
                  <label className="block font-bold mb-1">Due Date</label>
                  <input type="date" required value={hwDue} onChange={(e) => setHwDue(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4]" />
                </div>
                <motion.button whileTap={{ scale: 0.96 }} type="submit" className="w-full py-2.5 rounded-xl bg-[#163829] text-white font-bold cursor-pointer">
                  Publish Homework to Students & Parents
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: ADD REMARK */}
      <AnimatePresence>
        {isRemModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/45 backdrop-blur-sm p-4"
            onClick={() => setIsRemModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#FFFFFF] p-6 rounded-2xl border border-[#E5E7E4] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <h3 className="text-base font-extrabold text-[#12291F]">Post Student Remark (Direct Parent Alert)</h3>
                <button onClick={() => setIsRemModalOpen(false)} className="p-1.5 rounded-lg bg-[#F5F6F4] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handlePostRemark} className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold mb-1">Student</label>
                  <select value={remStudentId} onChange={(e) => setRemStudentId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] font-semibold">
                    {scopedStudents.slice(0, 45).map(s => (
                      <option key={s.id} value={s.id}>{s.fullName} ({s.className}-{s.sectionName})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold mb-1">Subject</label>
                    <input type="text" required value={remSubject} onChange={(e) => setRemSubject(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4]" />
                  </div>
                  <div>
                    <label className="block font-bold mb-1">Severity</label>
                    <select value={remSeverity} onChange={(e) => setRemSeverity(e.target.value as any)} className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] font-semibold">
                      <option value="positive">Positive</option>
                      <option value="neutral">Neutral</option>
                      <option value="negative">Negative</option>
                      <option value="serious">Serious</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-bold mb-1">Remark Note</label>
                  <textarea rows={3} required value={remNote} onChange={(e) => setRemNote(e.target.value)} placeholder="Specific observation or achievement..." className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] resize-none" />
                </div>
                <motion.button whileTap={{ scale: 0.96 }} type="submit" className="w-full py-2.5 rounded-xl bg-[#163829] text-white font-bold cursor-pointer">
                  Save Remark & Notify Parent Immediately
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
