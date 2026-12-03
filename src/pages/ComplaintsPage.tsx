import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Complaint } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShieldAlert, 
  Clock, 
  CheckCircle2, 
  Send, 
  PlusCircle, 
  X, 
  RotateCcw
} from 'lucide-react';

export const ComplaintsPage: React.FC = () => {
  const { 
    currentUser, 
    complaints, 
    createComplaint, 
    replyComplaint, 
    resolveComplaint, 
    escalateComplaint, 
    selectedChildId 
  } = useAuth();

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(complaints[0]?.id || null);
  const [replyText, setReplyText] = useState('');
  const [isNewModalOpen, setIsNewModalOpen] = useState(false);

  const [category, setCategory] = useState<Complaint['category']>('Academic');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [formError, setFormError] = useState('');

  const visibleComplaints = complaints.filter(c => {
    if (currentUser.role === 'admin') return true;
    if (currentUser.role === 'parent') return c.raisedBy === currentUser.id;
    if (currentUser.role === 'hod') return c.branch === currentUser.branch;
    if (currentUser.role === 'teacher') {
      return Boolean(currentUser.assignedSections?.includes(`${c.className}-${c.sectionName}`));
    }
    return false;
  });

  const activeComplaint = visibleComplaints.find(c => c.id === selectedTicketId) || visibleComplaints[0];

  const handleCreateComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) {
      setFormError('Please enter both subject and detailed description.');
      return;
    }

    createComplaint(selectedChildId, category, subject, message);
    setIsNewModalOpen(false);
    setSubject('');
    setMessage('');
    setFormError('');
  };

  const handleSendReply = () => {
    if (!replyText.trim() || !activeComplaint) return;
    replyComplaint(activeComplaint.id, replyText);
    setReplyText('');
  };

  const calculateDaysAwaiting = (awaitingSince: string) => {
    const diffMs = Date.now() - new Date(awaitingSince).getTime();
    return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
  };

  if (currentUser.role === 'student') {
    return (
      <div className="halden-limestone-panel rounded-2xl p-10 text-center max-w-xl mx-auto mt-8 space-y-2">
        <ShieldAlert className="w-8 h-8 text-[#163829] mx-auto" />
        <h2 className="text-lg font-bold text-[#12291F]">Parent Access Required</h2>
        <p className="text-xs text-[#6E5A44] leading-relaxed">
          Student Portal accounts are view-only. To submit or track formal Wing HOD complaints, switch to Parent Access from the top bar or dock.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 text-left">
      {/* Unboxed Architectural Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-[#F1ECE3]">
              Help &amp; Complaints
            </span>
            <span className="text-xs text-[#58635D] font-medium">
              Handled by Wing HOD • Escalates to Principal if unanswered for 3 days
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#111915] tracking-tight">
            {currentUser.role === 'parent' ? 'Complaints to Wing Head' : 'Parent Complaints & Support'}
          </h1>
          <p className="text-xs sm:text-sm text-[#58635D]">
            {currentUser.role === 'parent'
              ? 'Send concerns straight to your child’s Wing Head and track replies in one place.'
              : 'Reply quickly to resolve parent concerns before they automatically escalate to the Principal after 3 days.'}
          </p>
        </div>

        {currentUser.role === 'parent' && (
          <button
            type="button"
            onClick={() => setIsNewModalOpen(true)}
            className="btn-tactile h-10 px-4 rounded-xl text-xs font-semibold text-white bg-[#163829] hover:bg-[#214E3A] flex items-center gap-2 cursor-pointer shrink-0"
          >
            <PlusCircle className="w-4 h-4 text-[#F1ECE3]" />
            <span>Submit Complaint</span>
          </button>
        )}
      </div>

      {/* Two-Pane Helpdesk Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start min-h-[520px]">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-[#58635D] px-1 font-semibold">
            <span>Tickets ({visibleComplaints.length})</span>
            <span>Status</span>
          </div>

          <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
            {visibleComplaints.length === 0 ? (
              <div className="halden-surface p-8 rounded-2xl text-center text-[#58635D] text-xs">
                No complaints in your queue right now.
              </div>
            ) : (
              visibleComplaints.map(comp => {
                const isSelected = comp.id === activeComplaint?.id;
                const isEscalated = comp.status === 'escalated';
                const daysAwaiting = calculateDaysAwaiting(comp.awaitingSince);

                return (
                  <button
                    key={comp.id}
                    type="button"
                    onClick={() => setSelectedTicketId(comp.id)}
                    className={`w-full p-4 rounded-2xl border transition-colors text-left cursor-pointer ${
                      isSelected
                        ? 'bg-[#F1ECE3] border-[#163829]'
                        : 'bg-white border-[#E5E7E4] hover:bg-[#F5F6F4]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#111915] tabular-nums">#{comp.ticketNo}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase ${
                        isEscalated ? 'bg-[#FFEDEA] text-[#831C1E]' :
                        comp.status === 'replied' ? 'bg-white border border-[#DCD2C0] text-[#6E5A44]' :
                        comp.status === 'resolved' ? 'bg-[#DCFAE5] text-[#04250E]' : 'bg-[#FFFBEB] text-[#92400E]'
                      }`}>
                        {comp.status}
                      </span>
                    </div>

                    <h3 className="text-xs sm:text-sm font-bold text-[#111915] mt-1.5 line-clamp-1">{comp.subject}</h3>

                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#58635D]">
                      <span>{comp.studentName} ({comp.className}-{comp.sectionName})</span>
                      <span className="font-medium text-[#111915]">{comp.category}</span>
                    </div>

                    {comp.status === 'open' && (
                      <div className="mt-2.5 pt-2 border-t border-[#E5E7E4]/80 flex items-center justify-between text-[11px]">
                        <span className="text-[#163829] font-medium flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          <span>Waiting {daysAwaiting}d (3-day limit)</span>
                        </span>
                        {daysAwaiting >= 3 && <span className="text-[#831C1E] font-semibold">Escalation due</span>}
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7 halden-surface p-6 rounded-2xl flex flex-col justify-between min-h-[460px]">
          {activeComplaint ? (
            <>
              <div>
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E5E7E4] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs text-[#163829] font-bold tabular-nums">#{activeComplaint.ticketNo}</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F5F6F4] border border-[#E5E7E4] text-[11px] font-medium text-[#111915]">
                        {activeComplaint.category}
                      </span>
                      <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase ${
                        activeComplaint.status === 'escalated' ? 'bg-[#FFEDEA] text-[#831C1E]' :
                        activeComplaint.status === 'resolved' ? 'bg-[#DCFAE5] text-[#04250E]' : 'bg-[#FFFBEB] text-[#92400E]'
                      }`}>
                        {activeComplaint.status}
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-bold text-[#111915] mt-1.5">{activeComplaint.subject}</h2>
                    <p className="text-xs text-[#58635D] mt-0.5">
                      Child: <strong className="text-[#111915]">{activeComplaint.studentName}</strong> ({activeComplaint.className}-{activeComplaint.sectionName}) • Assigned to {activeComplaint.assignedToName}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {activeComplaint.status !== 'escalated' && activeComplaint.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => escalateComplaint(activeComplaint.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#831C1E] bg-[#FFEDEA] hover:bg-rose-700 hover:text-white transition-colors cursor-pointer flex items-center gap-1"
                        title="Send straight to Principal"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Escalate to Principal</span>
                      </button>
                    )}

                    {activeComplaint.status !== 'resolved' ? (
                      <button
                        type="button"
                        onClick={() => resolveComplaint(activeComplaint.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#111915] bg-[#F5F6F4] border border-[#E5E7E4] hover:bg-[#163829] hover:text-white transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Resolved</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => replyComplaint(activeComplaint.id, 'Parent reopened this ticket for follow-up.')}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#58635D] bg-[#F5F6F4] border border-[#E5E7E4] hover:bg-[#F1ECE3] transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reopen</span>
                      </button>
                    )}
                  </div>
                </div>

                {activeComplaint.status === 'escalated' && (
                  <div className="mt-4 p-3.5 rounded-xl bg-[#FFEDEA] border border-rose-200 flex items-center gap-2.5 text-xs text-[#831C1E]">
                    <ShieldAlert className="w-4 h-4 shrink-0" />
                    <div>
                      <strong className="block">Sent to Principal: Dr. V. R. Sharma</strong>
                      <span>Unanswered for over 3 days — prioritized at the Principal’s desk.</span>
                    </div>
                  </div>
                )}

                <div className="mt-4 space-y-3 max-h-[360px] overflow-y-auto pr-1">
                  {activeComplaint.messages.map(msg => {
                    const isParentMsg = msg.authorRole === 'parent';
                    return (
                      <div
                        key={msg.id}
                        className={`p-3.5 rounded-xl border text-xs leading-relaxed ${
                          isParentMsg
                            ? 'bg-[#F5F6F4] border-[#E5E7E4] ml-4'
                            : 'bg-[#F1ECE3]/70 border-[#DCD2C0] mr-4'
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold mb-1">
                          <span className={isParentMsg ? 'text-[#111915]' : 'text-[#163829]'}>
                            {msg.authorName}
                          </span>
                          <span className="text-[11px] text-[#58635D] tabular-nums">
                            {new Date(msg.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[#111915]">{msg.body}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5E7E4] mt-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a reply or update..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendReply()}
                    className="flex-1 h-10 px-3.5 rounded-xl text-xs bg-white border border-[#D1D5DB] text-[#111915] placeholder-[#58635D] focus:outline-none focus:border-[#163829]"
                  />
                  <button
                    type="button"
                    onClick={handleSendReply}
                    className="btn-tactile h-10 px-4 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="py-24 text-center text-[#58635D] text-sm">
              Choose a complaint from the list to read messages and reply.
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {isNewModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/40 p-4"
            onClick={() => setIsNewModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white p-6 rounded-2xl border border-[#E5E7E4] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <div>
                  <span className="text-xs font-semibold text-[#163829]">Direct to Wing Head</span>
                  <h3 className="text-base font-bold text-[#111915]">Submit a Complaint</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  aria-label="Close complaint form"
                  className="text-[#58635D] hover:text-[#111915] p-1.5 rounded-lg bg-[#F5F6F4] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateComplaint} className="space-y-3 text-xs">
                {formError && (
                  <div className="p-2.5 rounded-lg bg-[#FFEDEA] border border-rose-200 text-[#831C1E] font-semibold">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">Topic</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-medium focus:outline-none focus:border-[#163829]"
                  >
                    <option value="Academic">Classwork or Teacher Feedback</option>
                    <option value="Fees">Fee Receipt or Adjustment</option>
                    <option value="Transport">School Bus Route or Timing</option>
                    <option value="Safety">Campus Safety or Medical</option>
                    <option value="Facilities">Classroom or Lab Maintenance</option>
                    <option value="Discipline">Discipline or Attendance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">Subject</label>
                  <input
                    type="text"
                    placeholder="e.g. School Bus #14 pickup delay"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] focus:outline-none focus:border-[#163829]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">Details</label>
                  <textarea
                    rows={4}
                    placeholder="Describe what happened so the Wing Head can help..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full p-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] focus:outline-none focus:border-[#163829] resize-none"
                    required
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full h-10 rounded-xl text-xs font-semibold text-white bg-[#163829] hover:bg-[#214E3A] flex items-center justify-center gap-2 cursor-pointer btn-tactile"
                  >
                    <Send className="w-4 h-4" />
                    <span>Send Complaint to Wing Head</span>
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
