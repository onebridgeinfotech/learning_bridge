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
  const selectedNotice = scopedNotices.find(n => n.id === activeNoticeId) || scopedNotices[0] || null;

  return (
    <div className="space-y-6 text-left">
      {/* Unboxed Architectural Title Row */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-[#F1ECE3]">
                Notices &amp; Inbox
              </span>
              <span className="text-xs text-[#58635D] font-medium tabular-nums">
                {scopedNotices.length} {scopedNotices.length === 1 ? 'message' : 'messages'} in your inbox
              </span>
            </div>
            <h1 className="text-2xl font-bold text-[#111915] tracking-tight">
              Notices, Special Classes &amp; Direct Messages
            </h1>
            <p className="text-xs sm:text-sm text-[#58635D]">
              Read announcements sent to your class or role, and reply directly to teachers or staff in private.
            </p>
          </div>

          {hasPermission('notices', 'create') && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="btn-tactile h-10 px-4 rounded-xl text-xs font-semibold text-white bg-[#163829] hover:bg-[#214E3A] flex items-center gap-2 cursor-pointer shrink-0"
            >
              <PlusCircle className="w-4 h-4 text-[#F1ECE3]" />
              <span>Write Notice / Message</span>
            </button>
          )}
        </div>

        {/* Clean Underline Category Filter Strip */}
        <div className="border-b border-[#E5E7E4] flex items-center gap-5 overflow-x-auto">
          {['All', 'Special Class', 'Academic', 'Events', 'Fee Alert', 'Private Mention'].map(cat => {
            const active = categoryFilter === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`relative pb-3 text-xs sm:text-[13px] whitespace-nowrap cursor-pointer transition-colors ${
                  active ? 'font-bold text-[#12291F]' : 'font-medium text-[#58635D] hover:text-[#111915]'
                }`}
              >
                {cat}
                {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#163829] rounded-full" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Two-Pane Inbox Layout (List Left + Reader/Reply Right) */}
      {scopedNotices.length === 0 ? (
        <div className="halden-surface p-12 rounded-2xl text-center text-[#58635D] text-sm">
          No notices found under &ldquo;{categoryFilter}&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 5 Cols: Scannable Inbox List */}
          <div className="lg:col-span-5 halden-surface rounded-2xl overflow-hidden divide-y divide-[#ECEEEB] max-h-[640px] overflow-y-auto">
            {scopedNotices.map(notice => {
              const isSelected = selectedNotice?.id === notice.id;
              return (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => {
                    setActiveNoticeId(notice.id);
                    markNoticeRead(notice.id);
                  }}
                  className={`w-full text-left p-4 transition-colors cursor-pointer block ${
                    isSelected
                      ? 'bg-[#F1ECE3] text-[#111915]'
                      : 'bg-white hover:bg-[#F5F6F4]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {!notice.isReadByCurrentUser && (
                        <span className="w-2 h-2 rounded-full bg-[#163829] shrink-0" title="Unread" />
                      )}
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold shrink-0 ${
                        notice.category === 'Fee Alert'
                          ? 'bg-[#FFEDEA] text-[#831C1E]'
                          : notice.category === 'Special Class'
                          ? 'bg-[#DCFAE5] text-[#04250E]'
                          : 'bg-[#F5F6F4] text-[#111915] border border-[#E5E7E4]'
                      }`}>
                        {notice.category}
                      </span>
                      {notice.pinned && (
                        <span className="text-[10px] font-semibold text-[#163829] inline-flex items-center gap-0.5 shrink-0">
                          <Pin className="w-2.5 h-2.5" />
                          Pinned
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-[#58635D] tabular-nums shrink-0">
                      {new Date(notice.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>

                  <h2 className="text-xs sm:text-sm font-bold text-[#111915] mt-1.5 line-clamp-1">
                    {notice.title}
                  </h2>
                  <p className="text-xs text-[#58635D] mt-0.5 line-clamp-1">
                    {notice.body}
                  </p>
                  <div className="mt-2 flex items-center justify-between text-[11px] text-[#58635D]">
                    <span className="truncate">{notice.audienceTargetName}</span>
                    {(notice.replies?.length || 0) > 0 && (
                      <span className="font-semibold text-[#163829] inline-flex items-center gap-1 shrink-0 ml-2">
                        <MessageSquare className="w-3 h-3" />
                        {notice.replies?.length}
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right 7 Cols: Open Notice + Inline Private Reply Thread */}
          {selectedNotice && (
            <div className="lg:col-span-7 halden-surface rounded-2xl p-6 space-y-5">
              <div className="border-b border-[#E5E7E4] pb-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold ${
                      selectedNotice.category === 'Fee Alert'
                        ? 'bg-[#FFEDEA] text-[#831C1E]'
                        : selectedNotice.category === 'Special Class'
                        ? 'bg-[#DCFAE5] text-[#04250E]'
                        : 'bg-[#F1ECE3] border border-[#DCD2C0] text-[#12291F]'
                    }`}>
                      {selectedNotice.category}
                    </span>
                    <span className="text-xs text-[#58635D]">
                      To: <strong className="text-[#111915]">{selectedNotice.audienceTargetName}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-[#58635D] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5 text-[#163829]" />
                      {selectedNotice.readCount} read
                    </span>
                    <span>
                      {new Date(selectedNotice.createdAt).toLocaleDateString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </span>
                  </div>
                </div>

                <h2 className="text-lg sm:text-xl font-bold text-[#111915]">
                  {selectedNotice.title}
                </h2>
                <p className="text-xs text-[#58635D]">
                  Sent by <strong className="text-[#111915]">{selectedNotice.authorName}</strong>
                </p>
              </div>

              <div className="text-sm text-[#111915] leading-relaxed whitespace-pre-line">
                {selectedNotice.body}
              </div>

              {/* Inline Private Replies Thread */}
              <div className="pt-4 border-t border-[#E5E7E4] space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#111915] flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-[#163829]" />
                    <span>Private Replies ({selectedNotice.replies?.length || 0})</span>
                  </h3>
                  <span className="text-[11px] text-[#58635D]">Only visible between sender &amp; respondent</span>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {(!selectedNotice.replies || selectedNotice.replies.length === 0) ? (
                    <div className="p-4 rounded-xl bg-[#F5F6F4] border border-dashed border-[#E5E7E4] text-xs text-[#58635D] text-center">
                      No questions or replies on this notice yet.
                    </div>
                  ) : (
                    selectedNotice.replies.map(rep => (
                      <div key={rep.id} className="p-3 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] text-xs">
                        <div className="flex items-center justify-between font-semibold text-[#111915]">
                          <span>{rep.authorName}</span>
                          <span className="text-[11px] text-[#58635D] tabular-nums">
                            {new Date(rep.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[#58635D] mt-1 leading-relaxed">{rep.body}</p>
                      </div>
                    ))
                  )}
                </div>

                {canReplyNotice && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      placeholder="Write a private reply or follow-up question..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendReply(selectedNotice.id)}
                      className="flex-1 h-10 px-3.5 rounded-xl text-xs bg-white border border-[#D1D5DB] text-[#111915] placeholder-[#58635D] focus:outline-none focus:border-[#163829]"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendReply(selectedNotice.id)}
                      className="btn-tactile h-10 px-4 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Reply</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      <AnimatePresence>
        {isCreateModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/40 p-4"
            onClick={() => setIsCreateModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white p-6 rounded-2xl border border-[#E5E7E4] shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <div>
                  <span className="text-xs font-semibold text-[#163829]">Notice &amp; Direct Message</span>
                  <h3 className="text-base font-bold text-[#111915]">Send Notice or Message Student</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  aria-label="Close composer"
                  className="text-[#58635D] hover:text-[#111915] p-1.5 rounded-lg bg-[#F5F6F4] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateNotice} className="space-y-3 text-xs">
                {formError && (
                  <div className="p-2.5 rounded-lg bg-[#FFEDEA] border border-rose-200 text-[#831C1E] font-semibold">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">Subject / Title</label>
                  <input
                    type="text"
                    placeholder="e.g. Tomorrow Extra Maths Class or Fee Reminder"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] focus:outline-none focus:border-[#163829]"
                    required
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#111915] font-semibold mb-1.5">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-medium focus:outline-none focus:border-[#163829]"
                    >
                      <option value="General">General</option>
                      <option value="Special Class">Special Class</option>
                      <option value="Academic">Academic</option>
                      <option value="Events">Events &amp; Trips</option>
                      <option value="Fee Alert">Fee Alert</option>
                      <option value="Private Mention">Direct Student Message</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[#111915] font-semibold mb-1.5">Send To</label>
                    <select
                      value={audienceType}
                      onChange={(e) => setAudienceType(e.target.value as any)}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-medium focus:outline-none focus:border-[#163829]"
                    >
                      {isAudienceAllowed('school') && <option value="school">Whole School (All)</option>}
                      {isAudienceAllowed('managements') && <option value="managements">All Staff (Teachers, HODs &amp; Fee Office)</option>}
                      {isAudienceAllowed('hods') && <option value="hods">Wing HODs Only (Primary &amp; High School)</option>}
                      {isAudienceAllowed('fee_dept') && <option value="fee_dept">Fee Office Only</option>}
                      {isAudienceAllowed('branch') && <option value="branch">My Wing (All Classes)</option>}
                      {isAudienceAllowed('parents_of_class') && <option value="parents_of_class">Specific Class — Parents Only</option>}
                      {isAudienceAllowed('teachers_of_class') && <option value="teachers_of_class">Specific Class — Teachers Only</option>}
                      {isAudienceAllowed('class') && <option value="class">Specific Class — Parents &amp; Teachers</option>}
                      {isAudienceAllowed('section') && <option value="section">My Assigned Section</option>}
                      {isAudienceAllowed('teachers') && <option value="teachers">Teachers Only</option>}
                      {isAudienceAllowed('user') && <option value="user">One Student &amp; Their Parent (Direct)</option>}
                    </select>
                  </div>
                </div>

                {audienceType === 'section' && (
                  <div>
                    <label className="block text-[#111915] font-semibold mb-1.5">Select Section</label>
                    <select
                      value={targetSectionKey}
                      onChange={(e) => setTargetSectionKey(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-medium"
                    >
                      {(currentUser.assignedSections || ['Class 5-A', 'Class 5-B', 'Class 6-A']).map(sec => (
                        <option key={sec} value={sec}>{sec}</option>
                      ))}
                    </select>
                  </div>
                )}

                {(audienceType === 'class' || audienceType === 'parents_of_class' || audienceType === 'teachers_of_class') && (
                  <div>
                    <label className="block text-[#111915] font-semibold mb-1.5">Select Class</label>
                    <select
                      value={targetClassName}
                      onChange={(e) => setTargetClassName(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-medium"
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
                  <div className="p-3.5 rounded-xl bg-[#F1ECE3] border border-[#DCD2C0] space-y-3">
                    <p className="text-xs font-bold text-[#12291F]">
                      Pick Class, Section, and Student
                    </p>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[#111915] font-semibold mb-1">Class</label>
                        <select
                          value={directClass}
                          onChange={(e) => syncDirectSelection(e.target.value, directSection)}
                          className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#D1D5DB] text-[#111915] font-medium"
                        >
                          {availableDirectClasses.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[#111915] font-semibold mb-1">Section</label>
                        <select
                          value={directSection}
                          onChange={(e) => syncDirectSelection(directClass, e.target.value)}
                          className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#D1D5DB] text-[#111915] font-medium"
                        >
                          {SECTIONS.map(sec => (
                            <option key={sec} value={sec}>Section {sec}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[#111915] font-semibold mb-1">
                        Student in {directClass}-{directSection} ({directSectionStudents.length})
                      </label>
                      <select
                        value={directSectionStudents.some(s => s.id === targetStudentId) ? targetStudentId : (directSectionStudents[0]?.id || '')}
                        onChange={(e) => setTargetStudentId(e.target.value)}
                        className="w-full h-9 px-3 rounded-lg bg-white border border-[#D1D5DB] text-[#111915] font-medium"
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
                  <label className="block text-[#111915] font-semibold mb-1.5">Message</label>
                  <textarea
                    rows={4}
                    placeholder="Write clear instructions, timings, or direct message..."
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    className="w-full p-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] focus:outline-none focus:border-[#163829] resize-none"
                    required
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="checkbox"
                    id="pinNotice"
                    checked={isPinned}
                    onChange={(e) => setIsPinned(e.target.checked)}
                    className="rounded accent-[#163829] focus:ring-0"
                  />
                  <label htmlFor="pinNotice" className="text-[#111915] font-medium select-none cursor-pointer">
                    Pin to top of inbox
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full h-10 rounded-xl text-xs font-semibold text-white bg-[#163829] hover:bg-[#214E3A] flex items-center justify-center gap-2 cursor-pointer btn-tactile"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Notice</span>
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
