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
      {/* Unboxed Architectural Title Row + Underline Tab Bar */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-[#F1ECE3]">
                {isFamilyView ? `${activeStudent.className}-${activeStudent.sectionName}` : 'Classwork & Grades'}
              </span>
              <span className="text-xs text-[#58635D] font-medium">
                {isFamilyView ? activeStudent.fullName : currentUser.departmentName}
              </span>
            </div>
            <h1 className="text-2xl font-bold text-[#111915] tracking-tight">
              Homework, Exams &amp; Marks
            </h1>
            <p className="text-xs sm:text-sm text-[#58635D]">
              {isFamilyView
                ? 'Track daily assignments, exam dates, teacher notes, and published term scores.'
                : 'Assign homework, record exam marks, share parent notes, and check students needing extra help.'}
            </p>
          </div>

          {currentUser.role === 'teacher' && (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsRemModalOpen(true)}
                className="px-3.5 py-2 rounded-xl text-xs font-semibold bg-white text-[#111915] hover:bg-[#F1ECE3] border border-[#E5E7E4] transition-colors flex items-center gap-1.5 cursor-pointer btn-tactile"
              >
                <PlusCircle className="w-3.5 h-3.5 text-[#163829]" />
                <span>Add Remark</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setHwSection(selectedTeacherSection);
                  setIsHwModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#163829] text-white hover:bg-[#214E3A] transition-colors flex items-center gap-1.5 cursor-pointer btn-tactile"
              >
                <PlusCircle className="w-3.5 h-3.5 text-[#F1ECE3]" />
                <span>Post Homework</span>
              </button>
            </div>
          )}
        </div>

        {/* Full-Width 1px Underline Tab Strip */}
        <div className="border-b border-[#E5E7E4] flex items-center gap-6 overflow-x-auto">
          {[
            { id: 'homework', label: `Homework (${scopedHomework.length})` },
            { id: 'exams', label: 'Exams & Marks' },
            { id: 'remarks', label: `Teacher Remarks (${scopedRemarks.length})` },
            { id: 'action-needed', label: `Students Needing Help (${actionNeededList.length})`, show: isStaff }
          ]
            .filter(t => t.show !== false)
            .map(tab => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`relative pb-3 text-xs sm:text-[13px] whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'font-bold text-[#12291F]'
                      : 'font-medium text-[#58635D] hover:text-[#111915]'
                  }`}
                >
                  {tab.label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#163829] rounded-full" />
                  )}
                </button>
              );
            })}
        </div>
      </div>

      {/* Teacher Section Selector Strip */}
      {currentUser.role === 'teacher' && currentUser.assignedSections && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-[#E5E7E4] px-4 py-3 rounded-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#58635D] mr-1">Viewing Class:</span>
            {currentUser.assignedSections.map(sec => {
              const isMain = sec === currentUser.classTeacherSection;
              const isSelected = sec === selectedTeacherSection;
              return (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSelectedTeacherSection(sec)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors border ${
                    isSelected
                      ? 'bg-[#163829] text-white border-[#163829]'
                      : 'bg-[#F5F6F4] text-[#111915] border-[#E5E7E4] hover:bg-[#F1ECE3] hover:border-[#DCD2C0]'
                  }`}
                >
                  {isMain && <Star className="w-3 h-3 fill-current text-[#E6DEC8]" />}
                  <span>{sec}</span>
                  {isMain && <span className="text-[10px] opacity-85">(Main)</span>}
                </button>
              );
            })}
          </div>
          <span className="text-xs text-[#58635D] tabular-nums">
            {teacherSectionStudents.length} students in {selectedTeacherSection}
          </span>
        </div>
      )}

      {markSavedToast && (
        <div className="p-3.5 rounded-xl bg-[#F1ECE3] border border-[#DCD2C0] text-[#12291F] text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#163829] shrink-0" />
          <span>{markSavedToast}</span>
        </div>
      )}

      {/* TAB 1: HOMEWORK */}
      {activeTab === 'homework' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scopedHomework.length === 0 ? (
            <div className="halden-surface p-10 rounded-2xl text-center text-[#58635D] text-sm md:col-span-2">
              No homework has been posted for this section yet.
            </div>
          ) : (
            scopedHomework.map(hw => {
              const isDone = isFamilyView && hw.completedByIds.includes(activeStudent.id);
              return (
                <div
                  key={hw.id}
                  className={`halden-card p-5 rounded-2xl flex flex-col justify-between ${
                    isDone ? 'bg-[#F5F6F4]/70' : ''
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-[#F1ECE3] border border-[#DCD2C0] text-[#12291F]">
                        {hw.subject}
                      </span>
                      <span className="text-xs font-medium text-[#58635D] flex items-center gap-1 tabular-nums">
                        <Clock className="w-3.5 h-3.5 text-[#163829]" />
                        Due {hw.dueDate}
                      </span>
                    </div>
                    <h3 className={`text-sm font-bold mt-3 ${isDone ? 'line-through text-[#58635D]' : 'text-[#111915]'}`}>
                      {hw.title}
                    </h3>
                    <p className="text-xs text-[#58635D] mt-1.5 leading-relaxed">{hw.description}</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E5E7E4] flex items-center justify-between gap-2">
                    <span className="text-xs text-[#58635D]">
                      By <strong className="text-[#111915]">{hw.teacherName}</strong> • {hw.sectionKey}
                    </span>

                    {isFamilyView && (
                      <button
                        type="button"
                        onClick={() => toggleHomeworkCompletion(hw.id, activeStudent.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors btn-tactile ${
                          isDone
                            ? 'bg-[#DCFCE7] text-[#163829] border border-[#BBF7D0]'
                            : 'bg-[#F5F6F4] text-[#111915] border border-[#E5E7E4] hover:bg-[#163829] hover:text-white'
                        }`}
                      >
                        {isDone ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Circle className="w-3.5 h-3.5" />}
                        <span>{isDone ? 'Completed' : 'Mark Done'}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: EXAMS & MARKS */}
      {activeTab === 'exams' && (
        <div className="space-y-6">
          {/* Teacher Quick Mark Entry */}
          {canEditAcademics && (
            <div className="halden-surface p-5 sm:p-6 rounded-2xl space-y-4">
              <div className="border-b border-[#E5E7E4] pb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#111915]">Enter Exam Marks</h2>
                  <p className="text-xs text-[#58635D]">
                    Select a student and subject in {selectedTeacherSection} to update Term 1 scores (out of 100).
                  </p>
                </div>
                <span className="text-xs font-semibold bg-[#F1ECE3] border border-[#DCD2C0] text-[#6E5A44] px-2.5 py-1 rounded-md">
                  Out of 100 marks
                </span>
              </div>

              <form onSubmit={handleSaveMark} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end text-xs">
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">1. Student</label>
                  <select
                    value={markStudentId}
                    onChange={(e) => setMarkStudentId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] font-medium text-[#111915]"
                  >
                    {(teacherSectionStudents.length ? teacherSectionStudents : scopedStudents.slice(0, 20)).map(s => (
                      <option key={s.id} value={s.id}>{s.fullName} (Roll #{s.rollNo})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">2. Subject</label>
                  <select
                    value={markSubject}
                    onChange={(e) => setMarkSubject(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] font-medium text-[#111915]"
                  >
                    <option value="Mathematics">Mathematics</option>
                    <option value="Science">Science</option>
                    <option value="English">English</option>
                    <option value="Social Studies">Social Studies</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">3. Score (0–100)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={markScore}
                    onChange={(e) => setMarkScore(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] font-bold tabular-nums text-[#111915]"
                  />
                </div>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white font-semibold cursor-pointer btn-tactile"
                >
                  Save Mark
                </button>
              </form>
            </div>
          )}

          {/* Class Teacher Consolidated Marks Table */}
          {canEditAcademics && (
            <div className="halden-surface p-5 sm:p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <div>
                  <h2 className="text-sm font-bold text-[#111915]">
                    Class Marksheet ({currentUser.classTeacherSection || selectedTeacherSection})
                  </h2>
                  <p className="text-xs text-[#58635D]">Subject scores across your section — scores below 35 are highlighted.</p>
                </div>
                <Award className="w-4 h-4 text-[#163829]" />
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[#58635D] text-xs font-semibold border-b border-[#E5E7E4]">
                    <tr>
                      <th className="py-3 px-3">Student</th>
                      <th className="py-3 px-3 text-right">Mathematics</th>
                      <th className="py-3 px-3 text-right">Science</th>
                      <th className="py-3 px-3 text-right">English</th>
                      <th className="py-3 px-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEEEB]">
                    {(teacherSectionStudents.length ? teacherSectionStudents : scopedStudents).slice(0, 15).map(stu => {
                      const math = marks.find(m => m.studentId === stu.id && m.subject === 'Mathematics');
                      const sci = marks.find(m => m.studentId === stu.id && m.subject === 'Science');
                      const eng = marks.find(m => m.studentId === stu.id && m.subject === 'English');
                      const anyLow = [math, sci, eng].some(m => m && m.score < 35);

                      return (
                        <tr key={stu.id} className="hover:bg-[#F5F6F4]/60">
                          <td className="py-3.5 px-3 font-semibold text-[#111915]">
                            {stu.fullName}{' '}
                            <span className="text-[#58635D] font-normal tabular-nums">#{stu.rollNo}</span>
                          </td>
                          {[math, sci, eng].map((mk, idx) => (
                            <td
                              key={idx}
                              className={`py-3.5 px-3 text-right font-semibold tabular-nums ${
                                mk && mk.score < 35 ? 'text-[#9F1239]' : 'text-[#111915]'
                              }`}
                            >
                              {mk ? (
                                <>
                                  <span>{mk.score}</span>
                                  <span className="text-[#58635D] font-normal"> /100</span>
                                </>
                              ) : (
                                <span className="text-[#58635D]">—</span>
                              )}
                            </td>
                          ))}
                          <td className="py-3.5 px-3 text-right">
                            {anyLow ? (
                              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#FFEDEA] text-[#831C1E]">
                                Needs Support
                              </span>
                            ) : (
                              <span className="text-xs text-[#58635D]">On Track</span>
                            )}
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
          <div className="halden-surface p-5 sm:p-6 rounded-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-4 h-4 text-[#163829]" />
                <div>
                  <h2 className="text-sm font-bold text-[#111915]">Upcoming Exam Timetable</h2>
                  <p className="text-xs text-[#58635D]">Dates, timings, exam rooms &amp; syllabus covered</p>
                </div>
              </div>
              <span className="text-xs text-[#58635D] tabular-nums">{scopedExams.length} scheduled</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {scopedExams.map(ex => (
                <div
                  key={ex.id}
                  className="p-4 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#12291F] bg-[#F1ECE3] border border-[#DCD2C0] px-2 py-0.5 rounded-md">
                        {ex.className} • {ex.subject}
                      </span>
                      <span className="text-xs font-semibold text-[#111915] tabular-nums">{ex.examDate}</span>
                    </div>
                    <h3 className="text-xs font-bold text-[#111915]">{ex.examTitle}</h3>
                    <p className="text-xs text-[#58635D] leading-relaxed">{ex.syllabus}</p>
                  </div>
                  <div className="pt-2 border-t border-[#E5E7E4] flex items-center justify-between text-xs text-[#58635D] tabular-nums">
                    <span>{ex.startTime}</span>
                    <span className="flex items-center gap-1 font-semibold text-[#111915]">
                      <MapPin className="w-3.5 h-3.5 text-[#163829]" />
                      {ex.roomNo}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Family Published Marks */}
          {isFamilyView && scopedMarks.length > 0 && (
            <div className="halden-surface p-5 sm:p-6 rounded-2xl space-y-4">
              <div className="flex items-center gap-2 border-b border-[#E5E7E4] pb-3">
                <Award className="w-4 h-4 text-[#163829]" />
                <h2 className="text-sm font-bold text-[#111915]">Published Term Scores</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {scopedMarks.map(mk => {
                  const pct = Math.round((mk.score / mk.maxMarks) * 100);
                  return (
                    <div key={mk.id} className="p-4 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] flex items-center justify-between">
                      <div>
                        <span className="text-xs text-[#58635D] block">{mk.examTitle}</span>
                        <span className="text-sm font-bold text-[#111915] block">{mk.subject}</span>
                      </div>
                      <div className="text-right tabular-nums">
                        <span className={`text-lg font-bold ${pct < 35 ? 'text-[#831C1E]' : 'text-[#163829]'}`}>
                          {mk.score}<span className="text-xs text-[#58635D] font-normal"> /{mk.maxMarks}</span>
                        </span>
                        <span className="block text-xs font-medium text-[#58635D]">{pct}%</span>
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
              <button
                type="button"
                onClick={() => setIsRemModalOpen(true)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#163829] hover:bg-[#214E3A] text-white flex items-center gap-2 cursor-pointer btn-tactile"
              >
                <PlusCircle className="w-4 h-4 text-[#F1ECE3]" />
                <span>Write Note to Parent</span>
              </button>
            </div>
          )}

          {scopedRemarks.length === 0 ? (
            <div className="halden-surface p-10 rounded-2xl text-center text-[#58635D] text-sm">
              No teacher remarks recorded yet.
            </div>
          ) : (
            scopedRemarks.map(rem => (
              <div
                key={rem.id}
                className={`p-5 rounded-2xl border ${
                  rem.severity === 'serious' || rem.severity === 'negative'
                    ? 'bg-[#FFF5F5] border-rose-200'
                    : 'bg-white border-[#E5E7E4]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold capitalize ${
                      rem.severity === 'positive'
                        ? 'bg-[#DCFCE7] text-[#163829]'
                        : rem.severity === 'serious' || rem.severity === 'negative'
                        ? 'bg-[#FFEDEA] text-[#831C1E]'
                        : 'bg-[#F1ECE3] text-[#6E5A44]'
                    }`}>
                      {rem.severity}
                    </span>
                    <span className="text-xs font-bold text-[#111915]">{rem.subject}</span>
                    <span className="text-xs text-[#58635D]">• {rem.studentName} ({rem.sectionKey})</span>
                  </div>
                  <span className="text-xs text-[#58635D] tabular-nums">
                    {new Date(rem.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </span>
                </div>
                <p className="text-sm mt-2.5 leading-relaxed text-[#111915]">{rem.note}</p>
                <div className="mt-3 pt-2.5 border-t border-[#ECEEEB] text-xs text-[#58635D] flex flex-wrap items-center justify-between gap-2">
                  <span>By <strong className="text-[#111915]">{rem.authorName}</strong></span>
                  <span className="text-[#163829] font-medium">Shared with Parent Portal</span>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TAB 4: STUDENTS NEEDING HELP */}
      {activeTab === 'action-needed' && isStaff && (
        <div className="space-y-4">
          <div className="halden-surface p-4 sm:p-5 rounded-2xl flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#111915] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-[#831C1E]" />
                <span>Students Needing Extra Support ({actionNeededList.length})</span>
              </h2>
              <p className="text-xs text-[#58635D] mt-0.5">
                Listed automatically when marks fall below 35%, scores drop by 15+, attendance is under 75%, or fees are overdue.
              </p>
            </div>
          </div>

          {actionNeededList.length === 0 ? (
            <div className="halden-surface p-10 rounded-2xl text-center text-sm text-[#58635D]">
              No students are currently flagged in your classes.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {actionNeededList.map(({ student: stu, reasons }) => (
                <div key={stu.id} className="halden-card p-5 rounded-2xl space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs text-[#58635D] tabular-nums">{stu.admissionNo} • {stu.className}-{stu.sectionName}</span>
                      <h3 className="text-sm font-bold text-[#111915]">{stu.fullName}</h3>
                      <p className="text-xs text-[#58635D] mt-0.5 tabular-nums">
                        Parent: <strong className="text-[#111915]">{stu.parentName}</strong> • {stu.parentPhone}
                      </p>
                    </div>
                    <a
                      href={`tel:${stu.parentPhone}`}
                      className="min-w-[36px] min-h-[36px] rounded-lg bg-[#F5F6F4] border border-[#E5E7E4] hover:bg-[#163829] hover:text-white text-[#111915] flex items-center justify-center transition-colors"
                      title={`Call ${stu.parentName}`}
                      aria-label={`Call ${stu.parentName}`}
                    >
                      <PhoneCall className="w-4 h-4" />
                    </a>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {reasons.map(r => (
                      <span key={r} className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-[#FFEDEA] text-[#831C1E]">
                        {r}
                      </span>
                    ))}
                  </div>

                  <div className="pt-2.5 border-t border-[#ECEEEB] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRemStudentId(stu.id);
                        setRemSeverity('negative');
                        setIsRemModalOpen(true);
                      }}
                      className="text-xs font-semibold text-[#111915] hover:text-[#163829] cursor-pointer"
                    >
                      + Add Note
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickPrivateMention(stu.id, stu.fullName, reasons.join(', '))}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#163829] text-white hover:bg-[#214E3A] flex items-center gap-1.5 cursor-pointer btn-tactile"
                    >
                      <Send className="w-3 h-3" />
                      <span>Notify Parent</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* MODAL: POST HOMEWORK */}
      <AnimatePresence>
        {isHwModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/40 p-4"
            onClick={() => setIsHwModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white p-6 rounded-2xl border border-[#E5E7E4] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <h3 className="text-base font-bold text-[#111915]">Post Daily Homework</h3>
                <button
                  type="button"
                  onClick={() => setIsHwModalOpen(false)}
                  aria-label="Close homework dialog"
                  className="p-1.5 rounded-lg bg-[#F5F6F4] text-[#58635D] hover:text-[#111915] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handlePostHomework} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#111915] mb-1.5">Section</label>
                    <select value={hwSection} onChange={(e) => setHwSection(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] font-medium text-[#111915]">
                      {(currentUser.assignedSections || ['Class 5-A', 'Class 5-B', 'Class 6-A']).map(sec => (
                        <option key={sec} value={sec}>{sec}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#111915] mb-1.5">Subject</label>
                    <select value={hwSubject} onChange={(e) => setHwSubject(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] font-medium text-[#111915]">
                      <option value="Mathematics">Mathematics</option>
                      <option value="Science">Science</option>
                      <option value="English">English</option>
                      <option value="Social Studies">Social Studies</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Homework Title</label>
                  <input type="text" required value={hwTitle} onChange={(e) => setHwTitle(e.target.value)} placeholder="e.g. Exercise 7.2 Q1–Q10" className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]" />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Instructions</label>
                  <textarea rows={3} required value={hwDesc} onChange={(e) => setHwDesc(e.target.value)} placeholder="Describe page numbers and submission notes..." className="w-full p-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] resize-none" />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Due Date</label>
                  <input type="date" required value={hwDue} onChange={(e) => setHwDue(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]" />
                </div>
                <button type="submit" className="w-full h-10 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white font-semibold cursor-pointer btn-tactile">
                  Publish Homework to Students &amp; Parents
                </button>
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
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/40 p-4"
            onClick={() => setIsRemModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white p-6 rounded-2xl border border-[#E5E7E4] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <h3 className="text-base font-bold text-[#111915]">Write Note to Parent</h3>
                <button
                  type="button"
                  onClick={() => setIsRemModalOpen(false)}
                  aria-label="Close remark dialog"
                  className="p-1.5 rounded-lg bg-[#F5F6F4] text-[#58635D] hover:text-[#111915] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handlePostRemark} className="space-y-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Student</label>
                  <select value={remStudentId} onChange={(e) => setRemStudentId(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] font-medium text-[#111915]">
                    {scopedStudents.slice(0, 45).map(s => (
                      <option key={s.id} value={s.id}>{s.fullName} ({s.className}-{s.sectionName})</option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#111915] mb-1.5">Subject</label>
                    <input type="text" required value={remSubject} onChange={(e) => setRemSubject(e.target.value)} className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]" />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#111915] mb-1.5">Type</label>
                    <select value={remSeverity} onChange={(e) => setRemSeverity(e.target.value as any)} className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] font-medium text-[#111915]">
                      <option value="positive">Positive</option>
                      <option value="neutral">General Note</option>
                      <option value="negative">Needs Improvement</option>
                      <option value="serious">Urgent Attention</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1.5">Note</label>
                  <textarea rows={3} required value={remNote} onChange={(e) => setRemNote(e.target.value)} placeholder="Write clear observation or feedback..." className="w-full p-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] resize-none" />
                </div>
                <button type="submit" className="w-full h-10 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white font-semibold cursor-pointer btn-tactile">
                  Save &amp; Notify Parent
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
