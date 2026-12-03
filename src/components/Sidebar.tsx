import React from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { AnimatePresence, motion } from 'motion/react';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  BellRing,
  MessageSquareWarning,
  Settings,
  BookOpenCheck,
  Building2,
  LogOut,
  School,
  X,
  Bus
} from 'lucide-react';

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen = false, onCloseMobile }) => {
  const navigate = useNavigate();
  const {
    currentUser,
    hasPermission,
    complaints,
    notices,
    isNoticeVisibleToMe,
    homework,
    selectedChildId,
    students,
    isStudentInScope,
    schoolSettings,
    busTrips,
    logout
  } = useAuth();
  const location = useLocation();
  const today = new Date().toISOString().split('T')[0];
  const liveBusesCount = busTrips.filter(t => t.tripDate === today && t.status === 'in_progress').length;

  const escalatedComplaintsCount = complaints.filter(c => {
    if (currentUser.role === 'hod') return c.status === 'escalated' && c.branch === currentUser.branch;
    return c.status === 'escalated';
  }).length;

  const unreadNoticesCount = notices.filter(n => isNoticeVisibleToMe(n) && !n.isReadByCurrentUser).length;

  const pendingHomeworkCount = homework.filter(hw => {
    if (currentUser.role !== 'parent' && currentUser.role !== 'student') return false;
    return !hw.completedByIds.includes(selectedChildId);
  }).length;

  const unlinkedLateJoinersCount = students.filter(s => !s.feeMatched && isStudentInScope(s)).length;

  const NAV_ITEMS =
    currentUser.role === 'bus_staff'
      ? [
          {
            to: '/bus',
            label: 'Bus Attendance & Trip',
            icon: <Bus className="w-4 h-4 shrink-0" />,
            badge: liveBusesCount > 0 ? 'LIVE' : null,
            visible: true
          }
        ]
      : [
          {
            to: '/',
            label: 'Overview',
            icon: <LayoutDashboard className="w-4 h-4 shrink-0" />,
            visible: true
          },
          {
            to: '/bus',
            label: 'Bus & Tracking',
            icon: <Bus className="w-4 h-4 shrink-0" />,
            badge: liveBusesCount > 0 ? `${liveBusesCount} Live` : null,
            visible: hasPermission('bus', 'view')
          },
          {
            to: '/academics',
            label: currentUser.role === 'teacher' ? 'Classwork & Marks' : 'Homework & Exams',
            icon: <BookOpenCheck className="w-4 h-4 shrink-0" />,
            badge: pendingHomeworkCount > 0 ? `${pendingHomeworkCount}` : null,
            visible: currentUser.role === 'student' || currentUser.role === 'parent' || currentUser.role === 'teacher' || currentUser.role === 'hod' || currentUser.role === 'admin'
          },
          {
            to: '/students',
            label: currentUser.role === 'parent' ? 'My Children' : (currentUser.role === 'student' ? 'My Profile' : 'Students & Admissions'),
            icon: <Users className="w-4 h-4 shrink-0" />,
            badge: (currentUser.role === 'teacher' || currentUser.role === 'fee_dept' || currentUser.role === 'admin') && unlinkedLateJoinersCount > 0
              ? `${unlinkedLateJoinersCount}`
              : null,
            visible: hasPermission('students', 'view')
          },
          {
            to: '/faculty',
            label: 'Classes & Teachers',
            icon: <Building2 className="w-4 h-4 shrink-0" />,
            badge: currentUser.role === 'hod' ? (currentUser.branch || 'Primary') : null,
            visible: currentUser.role === 'hod' || currentUser.role === 'admin'
          },
          {
            to: '/fees',
            label: currentUser.role === 'parent' || currentUser.role === 'student' ? 'Fees & Receipts' : 'Fee Collection',
            icon: <CreditCard className="w-4 h-4 shrink-0" />,
            visible: hasPermission('invoices', 'view') || currentUser.role === 'fee_dept'
          },
          {
            to: '/notices',
            label: 'Notices & Messages',
            icon: <BellRing className="w-4 h-4 shrink-0" />,
            badge: unreadNoticesCount > 0 ? `${unreadNoticesCount}` : null,
            visible: hasPermission('notices', 'view')
          },
          {
            to: '/complaints',
            label: 'Help & Complaints',
            icon: <MessageSquareWarning className="w-4 h-4 shrink-0" />,
            badge: (currentUser.role === 'admin' || currentUser.role === 'hod') && escalatedComplaintsCount > 0 ? `${escalatedComplaintsCount}` : null,
            visible: hasPermission('complaints', 'view')
          },
          {
            to: '/settings',
            label: 'School Settings',
            icon: <Settings className="w-4 h-4 shrink-0" />,
            visible: currentUser.role === 'admin'
          }
        ];

  const roleScopeTitle = () => {
    if (currentUser.role === 'admin') return 'Main Administrator';
    if (currentUser.role === 'hod') return `${currentUser.branch} Wing Head`;
    if (currentUser.role === 'teacher') return `Class Teacher • ${currentUser.classTeacherSection}`;
    if (currentUser.role === 'fee_dept') return 'Fee Accounts Desk';
    if (currentUser.role === 'bus_staff') return 'Bus Driver & Attendant';
    if (currentUser.role === 'parent') return 'Parent Companion';
    return 'Student • Read-Only';
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col justify-between h-full">
      <div className="space-y-6">
        {/* Top School Monogram (Desktop Sidebar Anchor) */}
        <div className="hidden md:flex items-center gap-3 px-1">
          <div className="w-9 h-9 rounded-xl bg-[#F1ECE3] text-[#12291F] flex items-center justify-center shrink-0">
            <School className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="font-bold text-sm text-white block truncate leading-tight">
              {schoolSettings.schoolName}
            </span>
            <span className="text-[11px] text-[#D7CEBE] block truncate mt-0.5 tabular-nums">
              {schoolSettings.academicYear} • CBSE
            </span>
          </div>
        </div>

        {/* Navigation Links on Deep Pine Rail */}
        <nav aria-label="Workspace Sections" className="space-y-1 text-left">
          <span className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9EB2A7] block mb-2">
            Workspace
          </span>
          {NAV_ITEMS.filter(item => item.visible).map(item => {
            const isActive = location.pathname === item.to;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onCloseMobile}
                className={`flex items-center justify-between min-h-[42px] px-3 py-2 rounded-xl text-[13px] transition-colors ${
                  isActive
                    ? 'bg-[#F1ECE3] text-[#12291F] font-bold shadow-xs'
                    : 'text-[#DCE3DF] hover:bg-white/[0.08] hover:text-white font-medium'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className={isActive ? 'text-[#163829]' : 'text-[#C6B8A3]'}>{item.icon}</span>
                  <span className="truncate">{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums shrink-0 ${
                    isActive
                      ? 'bg-[#163829] text-[#F1ECE3]'
                      : 'bg-white/12 text-[#E6DEC8]'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      {/* Bottom Signed-In Profile Card & Sign Out */}
      <div className="pt-4 border-t border-white/10 space-y-2.5">
        <div className="rounded-xl bg-white/[0.07] border border-white/10 px-3 py-2.5 text-left">
          <p className="text-xs font-bold text-white truncate">{currentUser.fullName}</p>
          <p className="text-[11px] text-[#D7CEBE] truncate mt-0.5">{roleScopeTitle()}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            logout();
            navigate('/login');
          }}
          className="w-full min-h-[40px] px-3 rounded-xl text-xs font-semibold text-[#E6DEC8] hover:text-white hover:bg-white/10 flex items-center gap-2.5 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-[#C6B8A3]" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="w-64 bg-[#12291F] hidden md:flex flex-col p-4 min-h-screen shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 md:hidden flex bg-black/45 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-72 h-full bg-[#12291F] p-5 flex flex-col justify-between shadow-2xl"
            >
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-white/10">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#F1ECE3] text-[#12291F] flex items-center justify-center">
                    <School className="w-4 h-4" />
                  </div>
                  <span className="font-bold text-sm text-white">{schoolSettings.schoolName}</span>
                </div>
                <button
                  onClick={onCloseMobile}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-[#DCE3DF] hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto">
                {renderSidebarContent()}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
