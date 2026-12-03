import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Bell, School, ShieldCheck, Menu, Backpack, HeartHandshake, LogOut } from 'lucide-react';
import { NotificationDrawer } from './NotificationDrawer';

interface NavbarProps {
  onToggleMobileMenu?: () => void;
}

const ROUTE_TITLES: Record<string, string> = {
  '/': 'Overview',
  '/bus': 'Bus & Live Tracking',
  '/academics': 'Homework, Exams & Marks',
  '/students': 'Students & Admissions',
  '/faculty': 'Classes & Teachers',
  '/fees': 'Fees & Receipts',
  '/notices': 'Notices & Messages',
  '/complaints': 'Help & Complaints',
  '/settings': 'School Settings'
};

export const Navbar: React.FC<NavbarProps> = ({ onToggleMobileMenu }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    currentUser,
    switchRole,
    logout,
    schoolSettings,
    notifications,
    selectedChildId,
    setSelectedChildId,
    students
  } = useAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const userNotifications = notifications.filter(n => {
    if (currentUser.role === 'admin') return true;
    if (currentUser.role === 'student') return n.userId === 'user-parent-01' || n.userId === currentUser.id;
    return n.userId === currentUser.id || (currentUser.role === 'parent' && n.userId === 'user-parent-01');
  });
  const unreadCount = userNotifications.filter(n => !n.readAt).length;
  const parentChildren = students.filter(s => currentUser.childrenIds?.includes(s.id));
  const currentTitle =
    location.pathname === '/' && currentUser.role === 'bus_staff'
      ? 'Bus Attendance & Trip'
      : location.pathname === '/students' && currentUser.role === 'parent'
      ? 'My Children'
      : location.pathname === '/students' && currentUser.role === 'student'
      ? 'My Profile'
      : ROUTE_TITLES[location.pathname] || 'Portal';

  return (
    <>
      <header className="sticky top-0 z-30 w-full h-16 bg-white border-b border-[#E5E7E4] px-4 lg:px-8 flex items-center justify-between gap-3">
        {/* Left: Mobile Menu + Breadcrumb Page Title */}
        <div className="flex items-center gap-3 min-w-0">
          {onToggleMobileMenu && (
            <button
              onClick={onToggleMobileMenu}
              className="md:hidden min-w-[40px] min-h-[40px] rounded-xl text-[#12291F] bg-[#F5F6F4] hover:bg-[#F1ECE3] border border-[#E5E7E4] flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <div className="md:hidden w-8 h-8 rounded-lg bg-[#163829] flex items-center justify-center text-[#F1ECE3] shrink-0">
            <School className="w-4 h-4" />
          </div>

          <div className="text-left min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-[#111915] truncate tracking-tight">
              {currentTitle}
            </h2>
            <p className="text-[11px] text-[#58635D] hidden sm:block truncate">
              {schoolSettings.affiliationNo}
            </p>
          </div>
        </div>

        {/* Right: Clean Ward Selector, Portal Toggle, Alerts, Profile */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {currentUser.role === 'parent' && parentChildren.length > 0 && (
            <div className="flex items-center bg-[#F1ECE3] rounded-xl p-1 border border-[#DCD2C0]">
              <span className="text-[11px] font-semibold text-[#6E5A44] px-2 hidden lg:inline">
                Child:
              </span>
              <div className="flex items-center gap-1">
                {parentChildren.map(child => {
                  const isSelected = child.id === selectedChildId;
                  return (
                    <button
                      key={child.id}
                      onClick={() => setSelectedChildId(child.id)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1 ${
                        isSelected
                          ? 'bg-[#163829] text-white'
                          : 'text-[#6E5A44] hover:text-[#12291F] hover:bg-white/70'
                      }`}
                    >
                      <span>{child.fullName.split(' ')[0]}</span>
                      <span className="text-[10px] opacity-80 hidden md:inline">
                        {child.className}-{child.sectionName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(currentUser.role === 'parent' || currentUser.role === 'student') && (
            <button
              onClick={() => switchRole(currentUser.role === 'parent' ? 'student' : 'parent')}
              className="hidden md:flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold border border-[#E5E7E4] bg-[#F5F6F4] text-[#111915] hover:bg-[#F1ECE3] hover:border-[#DCD2C0] transition-colors cursor-pointer btn-tactile"
              title="Toggle between Student Portal (Read-Only) and Parent Access"
            >
              {currentUser.role === 'student' ? (
                <>
                  <HeartHandshake className="w-3.5 h-3.5 text-[#163829]" />
                  <span>Parent View</span>
                </>
              ) : (
                <>
                  <Backpack className="w-3.5 h-3.5 text-[#163829]" />
                  <span>Student View</span>
                </>
              )}
            </button>
          )}

          <button
            onClick={() => setDrawerOpen(true)}
            className="relative min-w-[40px] min-h-[40px] rounded-xl text-[#111915] bg-[#F5F6F4] hover:bg-[#F1ECE3] border border-[#E5E7E4] flex items-center justify-center transition-colors cursor-pointer btn-tactile"
            title="In-App Notifications"
            aria-label="Open Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#163829] text-[#F1ECE3] text-[10px] font-bold flex items-center justify-center border-2 border-white tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          <div className="flex items-center gap-2 pl-1.5 py-1 pr-2.5 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4]">
            <div className="w-7 h-7 rounded-lg bg-[#163829] text-[#F1ECE3] flex items-center justify-center font-bold text-[11px]">
              {currentUser.fullName.split(' ').map(n => n[0]).join('').slice(0, 2)}
            </div>
            <div className="hidden sm:block text-left leading-tight">
              <div className="text-xs font-bold text-[#111915] flex items-center gap-1">
                <span>{currentUser.fullName}</span>
                {currentUser.isPrincipal && (
                  <span title="Principal Authority">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#163829]" />
                  </span>
                )}
              </div>
              <div className="text-[10px] text-[#58635D] font-medium capitalize">
                {currentUser.role === 'admin'
                  ? 'Principal • Admin'
                  : currentUser.role === 'student'
                  ? 'Student (Read-Only)'
                  : currentUser.role.replace('_', ' ')}
              </div>
            </div>
          </div>

          <button
            onClick={() => {
              logout();
              navigate('/login');
            }}
            className="hidden sm:flex min-w-[40px] min-h-[40px] rounded-xl text-[#58635D] bg-[#F5F6F4] hover:bg-[#163829] hover:text-white border border-[#E5E7E4] items-center justify-center transition-colors cursor-pointer btn-tactile"
            title="Sign Out to Login Doorway"
            aria-label="Sign Out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <NotificationDrawer isOpen={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
};
