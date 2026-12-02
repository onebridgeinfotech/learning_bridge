import React from 'react';
import { useAuth } from '../context/AuthContext';
import { AnimatePresence, motion } from 'motion/react';
import { X, Bell, AlertTriangle, FileText, CheckCircle2, MessageSquare, ShieldAlert, CheckCheck, BookOpen } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationDrawer: React.FC<Props> = ({ isOpen, onClose }) => {
  const { notifications, currentUser, markAllNotificationsRead } = useAuth();

  const userNotifications = notifications.filter(n => {
    if (currentUser.role === 'admin') return true;
    if (currentUser.role === 'student') return n.userId === 'user-parent-01' || n.userId === currentUser.id;
    return n.userId === currentUser.id || (currentUser.role === 'parent' && n.userId === 'user-parent-01');
  });

  const getIcon = (type: string) => {
    switch (type) {
      case 'payment_recorded':
        return <CheckCircle2 className="w-4 h-4 text-[#163829]" />;
      case 'complaint_escalated':
        return <ShieldAlert className="w-4 h-4 text-rose-700" />;
      case 'complaint_reply':
        return <MessageSquare className="w-4 h-4 text-[#12291F]" />;
      case 'invoice_overdue':
        return <AlertTriangle className="w-4 h-4 text-amber-700" />;
      case 'remark_posted':
      case 'homework_posted':
        return <BookOpen className="w-4 h-4 text-[#163829]" />;
      default:
        return <FileText className="w-4 h-4 text-[#12291F]" />;
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex justify-end bg-[#12291F]/35 backdrop-blur-[2px]"
          onClick={onClose}
        >
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md h-full bg-white border-l border-[#E5E7E4] p-6 flex flex-col shadow-xl"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#E5E7E4]">
              <div className="flex items-center gap-2.5 text-left">
                <div className="p-2.5 rounded-xl bg-[#F1ECE3] text-[#163829] border border-[#DCD2C0]">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#111915]">Notifications</h2>
                  <p className="text-xs text-[#58635D]">Academic, matching, and fee alerts</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  onClick={markAllNotificationsRead}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#163829] hover:bg-[#F5F6F4] flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="w-3.5 h-3.5" />
                  <span>Read All</span>
                </button>
                <button
                  onClick={onClose}
                  aria-label="Close notifications"
                  className="p-1.5 rounded-lg text-[#58635D] hover:text-[#111915] hover:bg-[#F5F6F4] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-2.5 pr-1">
              {userNotifications.length === 0 ? (
                <div className="py-12 text-center text-[#58635D] text-sm">
                  No recent notifications
                </div>
              ) : (
                userNotifications.map(item => (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border transition-colors text-left ${
                      item.readAt
                        ? 'bg-[#F5F6F4] border-[#E5E7E4]'
                        : 'bg-white border-[#163829]/30 shadow-xs'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 p-2 rounded-lg bg-[#F1ECE3] border border-[#DCD2C0]">
                        {getIcon(item.type)}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs font-bold text-[#111915]">{item.title}</h4>
                          <span className="text-[11px] text-[#58635D] tabular-nums whitespace-nowrap">
                            {new Date(item.createdAt).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' })}
                          </span>
                        </div>
                        <p className="text-xs text-[#58635D] mt-1 leading-relaxed">{item.message}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-4 border-t border-[#E5E7E4] flex items-center justify-between text-xs text-[#58635D]">
              <span>Zero external SMS/WhatsApp cost</span>
              <span className="text-[#163829] font-bold">In-App Sync</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
