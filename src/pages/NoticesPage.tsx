import React, { useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { CLASSES, SECTIONS } from '../lib/mockData';
import { Notice } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Pin, 
  Send, 
  MessageSquare, 
  PlusCircle, 
  X, 
  Eye
} from 'lucide-react';

export const NoticesPage: React.FC = () => {
  const { 
    currentUser, 
    notices, 
    students,
    createNotice, 
    replyNotice, 
    markNoticeRead,
    hasPermission, 
    noticeRules,
    isNoticeVisibleToMe,
    isStudentInScope
  } = useAuth();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeNoticeId, setActiveNoticeId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [replyText, setReplyText] = useState('');

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<Notice['category']>('General');
  const [audienceType, setAudienceType] = useState<Notice['audienceType']>(
    currentUser.role === 'teacher' ? 'section' : (currentUser.role === 'hod' ? 'parents_of_class' : 'school')
  );
  const [targetName, setTargetName] = useState(
    currentUser.role === 'teacher' ? 'Class 5-A (Parents & Students)' :
    currentUser.role === 'hod' ? 'Class 5 Parents Only' : 'Whole School (Classes 1–10)'
  );
  const [targetSectionKey, setTargetSectionKey] = useState('Class 5-A');
  const [targetClassName, setTargetClassName] = useState(currentUser.branch === 'High School' ? 'Class 10' : 'Class 5');
  const [directClass, setDirectClass] = useState(currentUser.role === 'admin' ? 'Class 9' : (currentUser.branch === 'High School' ? 'Class 10' : 'Class 5'));
  const [directSection, setDirectSection] = useState(currentUser.role === 'admin' ? 'C' : 'A');
  const [targetStudentId, setTargetStudentId] = useState('stu-05a-01');
  const [isPinned, setIsPinned] = useState(false);
  const [formError, setFormError] = useState('');

  const scopedNotices = notices
    .filter(isNoticeVisibleToMe)
    .filter(n => categoryFilter === 'All' || n.category === categoryFilter);

  const scopedStudents = students.filter(isStudentInScope);

  const availableDirectClasses = useMemo(() => {
    const names = new Set(scopedStudents.map(s => s.className));
    return CLASSES.filter(c => names.has(c.name)).map(c => c.name);
  }, [scopedStudents]);

  const directSectionStudents = useMemo(
    () => scopedStudents.filter(s => s.className === directClass && s.sectionName === directSection),
    [scopedStudents, directClass, directSection]
  );

  const isAudienceAllowed = (type: string) => {
    if (currentUser.role === 'admin') return true;
    const rule = noticeRules.find(r => r.senderRole === currentUser.role && r.audienceType === type);
    return rule ? rule.allowed : false;
  };

  const syncDirectSelection = (clsName: string, secName: string) => {
    setDirectClass(clsName);
    setDirectSection(secName);
    const match = scopedStudents.find(s => s.className === clsName && s.sectionName === secName);
    if (match) setTargetStudentId(match.id);
  };

  const handleOpenCreate = () => {
    if (currentUser.role === 'teacher') {
      setAudienceType('section');
      setTargetName('Class 5-A (Parents & Students)');
      syncDirectSelection('Class 5', 'A');
    } else if (currentUser.role === 'hod') {
      setAudienceType('parents_of_class');
      const cls = currentUser.branch === 'High School' ? 'Class 10' : 'Class 5';
      setTargetClassName(cls);
      setTargetName(`${cls} Parents Only`);
      syncDirectSelection(cls, 'A');
    } else {
      setAudienceType('school');
      setTargetName('Whole School (Classes 1–10)');
      syncDirectSelection('Class 9', 'C');
    }
    setIsCreateModalOpen(true);
  };

  const handleCreateNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !body.trim()) {
      setFormError('Please enter both title and announcement body.');
      return;
    }

    let resolvedTargetName = targetName;
    let resolvedStudentId: string | undefined = targetStudentId;
    if (audienceType === 'user') {
      const stu = directSectionStudents.find(s => s.id === targetStudentId) || directSectionStudents[0] || students.find(s => s.id === targetStudentId);
      resolvedStudentId = stu?.id;
      resolvedTargetName = stu ? `Direct Connect: ${stu.fullName} (${stu.className}-${stu.sectionName})` : 'Individual Student/Parent';
    } else if (audienceType === 'parents_of_class') {
      resolvedTargetName = `${targetClassName} Parents Only`;
    } else if (audienceType === 'teachers_of_class') {
      resolvedTargetName = `${targetClassName} Teachers Only`;
    } else if (audienceType === 'section') {
      resolvedTargetName = `${targetSectionKey} (Parents & Students)`;
    } else if (audienceType === 'managements') {
      resolvedTargetName = 'All Managements (Teachers, HODs & Fee Dept)';
    } else if (audienceType === 'hods') {
      resolvedTargetName = 'All Wing HODs (Primary & High School)';
    } else if (audienceType === 'fee_dept') {
      resolvedTargetName = 'Fee Management Department';
    } else if (audienceType === 'branch') {
      resolvedTargetName = `${currentUser.branch || 'Primary'} Branch Wing`;
    }

    createNotice(title, body, category, audienceType, resolvedTargetName, isPinned, {
      branch: currentUser.branch === 'All' ? undefined : currentUser.branch,
      className: audienceType === 'user' ? directClass : targetClassName,
      sectionKey: audienceType === 'user' ? `${directClass}-${directSection}` : targetSectionKey,
      studentId: audienceType === 'user' ? resolvedStudentId : undefined
    });
    setIsCreateModalOpen(false);
    setTitle('');
    setBody('');
    setFormError('');
  };

  const handleSendReply = (noticeId: string) => {
    if (!replyText.trim()) return;
    replyNotice(noticeId, replyText);
    setReplyText('');
  };

  const canReplyNotice = currentUser.role !== 'student';

  return (
    <div className="space-y-6 text-left">
      <div className="halden-graphite-panel p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-white">
              Notice Board
            </span>
            <span className="text-xs text-white/80 font-medium">Scoped Audience Delivery</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#FFFFFF] mt-1.5 tracking-tight">
            School Notices, Special Classes & Mentions
          </h1>
          <p className="text-xs text-white/75 mt-1">
            Only announcements addressed to your scope appear here. Private parent-staff reply threads supported.
          </p>
        </div>

        {hasPermission('notices', 'create') && (
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={handleOpenCreate}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#163829] hover:bg-[#214E3A] shadow-md flex items-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Publish Notice</span>
          </motion.button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {['All', 'Special Class', 'Academic', 'Events', 'Fee Alert', 'Private Mention'].map(cat => (
          <button
            key={cat}
            onClick={() => setCategoryFilter(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer border ${
              categoryFilter === cat
                ? 'bg-[#12291F] text-white border-[#12291F]'
                : 'bg-[#FFFFFF] text-[#58635D] border-[#E5E7E4] hover:bg-[#F5F6F4]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {scopedNotices.length === 0 ? (
          <div className="halden-surface p-10 rounded-2xl text-center text-[#58635D] text-sm">
            No notices match this filter in your scope.
          </div>
        ) : (
          scopedNotices.map(notice => {
            const isExpanded = activeNoticeId === notice.id;
            return (
              <div
                key={notice.id}
                onClick={() => markNoticeRead(notice.id)}
                className={`halden-surface p-6 rounded-2xl border transition-colors text-left space-y-3 ${
                  notice.pinned ? 'border-[#163829]/50' : 'border-[#E5E7E4]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7E4] pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    {notice.pinned && (
                      <span className="px-2 py-0.5 rounded bg-[#163829] text-white text-[10px] font-bold flex items-center gap-1">
                        <Pin className="w-3 h-3" />
                        <span>PINNED</span>
                      </span>
                    )}
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      notice.category === 'Special Class' ? 'bg-[#163829]/10 text-[#163829]' :
                      notice.category === 'Fee Alert' ? 'bg-rose-700 text-white' :
                      'bg-[#12291F] text-white'
                    }`}>
                      {notice.category}
                    </span>
                    <span className="text-xs text-[#58635D]">
                      Audience: <strong className="text-[#12291F]">{notice.audienceTargetName}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-[11px] text-[#58635D] tabular-nums">
                    <span className="flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5 text-[#163829]" />
                      <span>{notice.readCount} Reads</span>
                    </span>
                    <span>{new Date(notice.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>

                <div>
                  <h2 className="text-base font-extrabold text-[#12291F]">{notice.title}</h2>
                  <p className="text-xs text-[#58635D] mt-2 leading-relaxed whitespace-pre-line">{notice.body}</p>
                  <div className="mt-2.5 text-[11px] text-[#58635D]">
                    Issued by <strong className="text-[#12291F]">{notice.authorName}</strong>
                  </div>
                </div>

                <div className="pt-2 border-t border-[#E5E7E4] flex items-center justify-between">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveNoticeId(isExpanded ? null : notice.id);
                    }}
                    className="text-xs font-bold text-[#163829] hover:underline flex items-center gap-1.5 cursor-pointer"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{notice.replies?.length || 0} Private Replies</span>
                  </button>
                </div>

                {isExpanded && (
                  <div className="p-4 rounded-xl bg-[#F5F6F4]/60 border border-[#E5E7E4] space-y-3">
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {notice.replies?.length === 0 ? (
                        <p className="text-xs text-[#58635D] italic">No private questions yet.</p>
                      ) : (
                        notice.replies?.map(rep => (
                          <div key={rep.id} className="p-2.5 rounded-lg bg-[#FFFFFF] border border-[#E5E7E4] text-xs">
                            <div className="flex items-center justify-between font-bold text-[#12291F]">
                              <span>{rep.authorName}</span>
                              <span className="text-[10px] text-[#58635D] tabular-nums">
                                {new Date(rep.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                            <p className="text-[#58635D] mt-1">{rep.body}</p>
                          </div>
                        ))
                      )}
                    </div>

                    {canReplyNotice && (
                      <div className="flex gap-2 pt-2">
                        <input
                          type="text"
                          placeholder="Write a private inquiry or clarification..."
                          value={replyText}
                          onChange={(e) => setReplyText(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleSendReply(notice.id)}
                          className="flex-1 px-3 py-2 rounded-xl text-xs bg-[#FFFFFF] border border-[#E5E7E4] text-[#12291F] placeholder-[#58635D] focus:outline-none focus:border-[#163829]"
                        />
                        <motion.button
                          whileTap={{ scale: 0.96 }}
                          onClick={() => handleSendReply(notice.id)}
                          className="px-3.5 py-2 rounded-xl bg-[#163829] hover:bg-[#12291F] text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Reply</span>
                        </motion.button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <AnimatePresence>
        {isCreateModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/45 backdrop-blur-sm p-4"
            onClick={() => setIsCreateModalOpen(false)}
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
                  <span className="text-[10px] text-[#163829] uppercase font-extrabold tracking-wider">
                    Scoped Notice Composer
                  </span>
                  <h3 className="text-base font-extrabold text-[#12291F]">Publish Announcement or Private Mention</h3>
                </div>
                <button
                  onClick={() => setIsCreateModalOpen(false)}
                  className="text-[#58635D] hover:text-[#12291F] p-1.5 rounded-lg bg-[#F5F6F4] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateNotice} className="space-y-3 text-xs">
                {formError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block text-[#12291F] font-bold mb-1">Notice Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Tomorrow Special Class or Private Fee Reminder"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] focus:outline-none focus:border-[#163829]"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#12291F] font-bold mb-1">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold focus:outline-none focus:border-[#163829]"
                    >
                      <option value="General">General</option>
                      <option value="Special Class">Special Class</option>
                      <option value="Academic">Academic</option>
                      <option value="Events">Events & Trips</option>
                      <option value="Fee Alert">Fee Alert</option>
                      <option value="Private Mention">Private Mention</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[#12291F] font-bold mb-1">Target Audience</label>
                    <select
                      value={audienceType}
                      onChange={(e) => setAudienceType(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold focus:outline-none focus:border-[#163829]"
                    >
                      {isAudienceAllowed('school') && <option value="school">Whole School (All)</option>}
                      {isAudienceAllowed('managements') && <option value="managements">All Managements (Teachers, HODs &amp; Fee Dept)</option>}
                      {isAudienceAllowed('hods') && <option value="hods">Wing HODs Only (Primary &amp; High School)</option>}
                      {isAudienceAllowed('fee_dept') && <option value="fee_dept">Fee Management Dept Only</option>}
                      {isAudienceAllowed('branch') && <option value="branch">My Branch Wing</option>}
                      {isAudienceAllowed('parents_of_class') && <option value="parents_of_class">Specific Class (Parents Only)</option>}
                      {isAudienceAllowed('teachers_of_class') && <option value="teachers_of_class">Specific Class (Teachers Only)</option>}
                      {isAudienceAllowed('class') && <option value="class">Specific Class (All)</option>}
                      {isAudienceAllowed('section') && <option value="section">Assigned Section</option>}
                      {isAudienceAllowed('teachers') && <option value="teachers">Teachers Only</option>}
                      {isAudienceAllowed('user') && <option value="user">Direct Connect: Specific Student &amp; Parent</option>}
                    </select>
                  </div>
                </div>

                {audienceType === 'section' && (
                  <div>
                    <label className="block text-[#12291F] font-bold mb-1">Select Section</label>
                    <select
                      value={targetSectionKey}
                      onChange={(e) => setTargetSectionKey(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold"
                    >
                      {(currentUser.assignedSections || ['Class 5-A', 'Class 5-B', 'Class 6-A']).map(sec => (
                        <option key={sec} value={sec}>{sec}</option>
                      ))}
                    </select>
                  </div>
                )}

                {(audienceType === 'class' || audienceType === 'parents_of_class' || audienceType === 'teachers_of_class') && (
                  <div>
                    <label className="block text-[#12291F] font-bold mb-1">Select Class</label>
                    <select
                      value={targetClassName}
                      onChange={(e) => setTargetClassName(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold"
                    >
                      {['Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10']
                        .filter(c => {
                          if (currentUser.role !== 'hod') return true;
                          const g = parseInt(c.replace('Class ', ''), 10);
                          return currentUser.branch === 'High School' ? g >= 6 : g <= 5;
                        })
                        .map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                )}

                {audienceType === 'user' && (
                  <div className="p-3 rounded-xl bg-[#F5F6F4]/65 border border-[#E5E7E4] space-y-2.5">
                    <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#163829]">
                      Direct Connect: Class &rarr; Section &rarr; Student
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[#12291F] font-bold mb-1">Class</label>
                        <select
                          value={directClass}
                          onChange={(e) => syncDirectSelection(e.target.value, directSection)}
                          className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E5E7E4] text-[#12291F] font-semibold"
                        >
                          {availableDirectClasses.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[#12291F] font-bold mb-1">Section</label>
                        <select
                          value={directSection}
                          onChange={(e) => syncDirectSelection(directClass, e.target.value)}
                          className="w-full px-2.5 py-2 rounded-lg bg-white border border-[#E5E7E4] text-[#12291F] font-semibold"
                        >
                          {SECTIONS.map(sec => (
                            <option key={sec} value={sec}>Section {sec}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[#12291F] font-bold mb-1">
                        Student in {directClass}-{directSection} ({directSectionStudents.length})
                      </label>
                      <select
                        value={directSectionStudents.some(s => s.id === targetStudentId) ? targetStudentId : (directSectionStudents[0]?.id || '')}
                        onChange={(e) => setTargetStudentId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold"
                      >
                        {directSectionStudents.map(s => (
                          <option key={s.id} value={s.id}>
                            Roll #{s.rollNo || '—'} • {s.fullName} ({s.admissionNo}) — Parent: {s.parentName}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-[#12291F] font-bold mb-1">Announcement Content</label>
                  <textarea
                    rows={4}
                    placeholder="Write clear instructions, schedule timings, or private feedback..."
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] focus:outline-none focus:border-[#163829] resize-none"
                    required
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="pinNotice"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="rounded text-[#163829] focus:ring-0"
                  />
                  <label htmlFor="pinNotice" className="text-[#12291F] font-semibold select-none cursor-pointer">
                    Pin notice to top
                  </label>
                </div>

                <div className="pt-2">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="submit"
                    className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-[#163829] hover:bg-[#12291F] shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Publish to Target Audience</span>
                  </motion.button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
