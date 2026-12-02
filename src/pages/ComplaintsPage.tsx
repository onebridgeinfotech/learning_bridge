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
      <div className="halden-graphite-panel p-6 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-white">
              Helpdesk & SLA
            </span>
            <span className="text-xs text-white/80 font-medium">Routed to Wing HOD • 3-Day Escalation</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#FFFFFF] mt-1.5 tracking-tight">
            {currentUser.role === 'parent' ? 'Complaints to Wing HOD' : 'Complaints & Auto-Escalation Desk'}
          </h1>
          <p className="text-xs text-white/75 mt-1">
            Parent complaints go straight to the branch HOD. Unanswered tickets over 3 days auto-escalate to the Principal.
          </p>
        </div>

        {currentUser.role === 'parent' && (
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={() => setIsNewModalOpen(true)}
            className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#163829] hover:bg-[#214E3A] shadow-md flex items-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Report Complaint to HOD</span>
          </motion.button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[540px]">
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-[#58635D] px-1 font-bold uppercase tracking-wider">
            <span>Scoped Queue ({visibleComplaints.length})</span>
            <span>Status</span>
          </div>

          <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
            {visibleComplaints.length === 0 ? (
              <div className="halden-surface p-8 rounded-2xl text-center text-[#58635D] text-xs">
                No complaints in this branch/section queue.
              </div>
            ) : (
              visibleComplaints.map(comp => {
                const isSelected = comp.id === activeComplaint?.id;
                const isEscalated = comp.status === 'escalated';
                const daysAwaiting = calculateDaysAwaiting(comp.awaitingSince);

                return (
                  <div
                    key={comp.id}
                    onClick={() => setSelectedTicketId(comp.id)}
                    className={`p-4 rounded-2xl border transition-colors text-left cursor-pointer ${
                      isSelected
                        ? 'bg-white border-[#163829] shadow-sm'
                        : 'bg-[#FFFFFF] border-[#E5E7E4] hover:border-[#12291F]'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#12291F] tabular-nums">#{comp.ticketNo}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        isEscalated ? 'bg-rose-700 text-white' :
                        comp.status === 'replied' ? 'bg-[#163829]/10 text-[#163829]' :
                        comp.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-[#12291F] text-white'
                      }`}>
                        {comp.status}
                      </span>
                    </div>

                    <h3 className="text-xs font-extrabold text-[#12291F] mt-1.5 line-clamp-1">{comp.subject}</h3>

                    <div className="mt-2 flex items-center justify-between text-[11px] text-[#58635D]">
                      <span>{comp.studentName} ({comp.className}-{comp.sectionName})</span>
                      <span className="font-semibold text-[#12291F]">{comp.category}</span>
                    </div>

                    {comp.status === 'open' && (
                      <div className="mt-2.5 pt-2 border-t border-[#E5E7E4] flex items-center justify-between text-[10px]">
                        <span className="text-[#163829] font-bold flex items-center gap-1 tabular-nums">
                          <Clock className="w-3 h-3" />
                          <span>Awaiting reply: {daysAwaiting}d / 3d SLA</span>
                        </span>
                        {daysAwaiting >= 3 && <span className="text-rose-700 font-bold">Escalation due</span>}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7 halden-surface p-6 rounded-2xl flex flex-col justify-between">
          {activeComplaint ? (
            <>
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7E4] pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#163829] font-bold tabular-nums">#{activeComplaint.ticketNo}</span>
                      <span className="px-2 py-0.5 rounded bg-[#F5F6F4] text-[10px] font-bold text-[#12291F]">
                        {activeComplaint.category}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        activeComplaint.status === 'escalated' ? 'bg-rose-700 text-white' :
                        activeComplaint.status === 'resolved' ? 'bg-emerald-100 text-emerald-800' : 'bg-[#12291F] text-white'
                      }`}>
                        {activeComplaint.status}
                      </span>
                    </div>
                    <h2 className="text-base font-extrabold text-[#12291F] mt-1.5">{activeComplaint.subject}</h2>
                    <p className="text-xs text-[#58635D] mt-0.5">
                      Ward: <strong>{activeComplaint.studentName}</strong> ({activeComplaint.className}-{activeComplaint.sectionName}) • Assigned: {activeComplaint.assignedToName}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    {activeComplaint.status !== 'escalated' && activeComplaint.status !== 'resolved' && (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        onClick={() => escalateComplaint(activeComplaint.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-700 hover:text-white border border-rose-200 transition-colors cursor-pointer flex items-center gap-1"
                        title="Simulate 3-Day SLA Escalation"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        <span>Escalate</span>
                      </motion.button>
                    )}

                    {activeComplaint.status !== 'resolved' ? (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        onClick={() => resolveComplaint(activeComplaint.id)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#12291F] bg-[#F5F6F4] hover:bg-[#163829] hover:text-white transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Resolve</span>
                      </motion.button>
                    ) : (
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        onClick={() => replyComplaint(activeComplaint.id, 'Parent reopened this ticket for follow-up.')}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#58635D] bg-[#F5F6F4] hover:bg-[#E5E7E4] transition-colors cursor-pointer flex items-center gap-1"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reopen</span>
                      </motion.button>
                    )}
                  </div>
                </div>

                {activeComplaint.status === 'escalated' && (
                  <div className="mt-3 p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2.5 text-xs text-rose-900">
                    <ShieldAlert className="w-5 h-5 shrink-0 text-rose-700" />
                    <div>
                      <strong className="block">Escalated to Principal: Dr. V. R. Sharma</strong>
                      <span>Exceeded 3-day SLA without staff reply. Prioritized on Principal&apos;s desk.</span>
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
                            ? 'bg-[#F5F6F4]/60 border-[#E5E7E4] ml-4'
                            : 'bg-[#163829]/5 border-[#163829]/25 mr-4'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold mb-1">
                          <span className={isParentMsg ? 'text-[#12291F]' : 'text-[#163829]'}>
                            {msg.authorName}
                          </span>
                          <span className="text-[10px] text-[#58635D] tabular-nums">
                            {new Date(msg.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[#12291F]">{msg.body}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5E7E4] mt-4">
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Type response or parent follow-up..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendReply()}
                    className="flex-1 px-3 py-2.5 rounded-xl text-xs bg-[#F5F6F4]/60 border border-[#E5E7E4] text-[#12291F] placeholder-[#58635D] focus:outline-none focus:border-[#163829] focus:bg-white"
                  />
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={handleSendReply}
                    className="px-4 py-2.5 rounded-xl bg-[#163829] hover:bg-[#12291F] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </motion.button>
                </div>
              </div>
            </>
          ) : (
            <div className="py-24 text-center text-[#58635D] text-sm">
              Select a ticket from the queue to inspect correspondence.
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/45 backdrop-blur-sm p-4"
            onClick={() => setIsNewModalOpen(false)}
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
                    Routed Directly to Wing HOD
                  </span>
                  <h3 className="text-base font-extrabold text-[#12291F]">Report Parent Complaint</h3>
                </div>
                <button
                  onClick={() => setIsNewModalOpen(false)}
                  className="text-[#58635D] hover:text-[#12291F] p-1.5 rounded-lg bg-[#F5F6F4] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateComplaint} className="space-y-3 text-xs">
                {formError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                    {formError}
                  </div>
                )}

                <div>
                  <label className="block text-[#12291F] font-bold mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold focus:outline-none focus:border-[#163829]"
                  >
                    <option value="Academic">Academic / Subject Progress</option>
                    <option value="Fees">Fee Adjustment & Concessions</option>
                    <option value="Transport">School Bus Route & Timing</option>
                    <option value="Safety">Campus Safety & Medical</option>
                    <option value="Facilities">Classroom & Lab Facilities</option>
                    <option value="Discipline">Discipline & Attendance</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#12291F] font-bold mb-1">Subject</label>
                  <input
                    type="text"
                    placeholder="e.g. Bus #14 delay or Classroom fan repair"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] focus:outline-none focus:border-[#163829]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[#12291F] font-bold mb-1">Details</label>
                  <textarea
                    rows={4}
                    placeholder="Provide clear details for the Wing HOD..."
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] focus:outline-none focus:border-[#163829] resize-none"
                    required
                  />
                </div>

                <div className="pt-2">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="submit"
                    className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-[#163829] hover:bg-[#12291F] shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                    <span>Submit Complaint to Branch HOD</span>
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
