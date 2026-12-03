import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { AppRole } from '../types';
import { AnimatePresence, motion } from 'motion/react';
import {
  RotateCcw,
  GraduationCap,
  Users,
  BookOpen,
  CreditCard,
  HeartHandshake,
  Backpack,
  ChevronUp,
  X,
  Bus
} from 'lucide-react';

export const RoleSwitcherDock: React.FC = () => {
  const { currentUser, switchRole, resetDemoData } = useAuth();
  const [open, setOpen] = useState(false);

  const ROLES: Array<{
    role: AppRole;
    subKey?: string;
    label: string;
    subLabel: string;
    icon: React.ReactNode;
  }> = [
    {
      role: 'student',
      label: 'Student',
      subLabel: 'Aarav Sharma (Read-Only)',
      icon: <Backpack className="w-3.5 h-3.5" />
    },
    {
      role: 'parent',
      label: 'Parent',
      subLabel: 'Rakesh Sharma (2 Wards)',
      icon: <HeartHandshake className="w-3.5 h-3.5" />
    },
    {
      role: 'teacher',
      label: 'Teacher',
      subLabel: 'Rajesh Kulkarni (5-A)',
      icon: <BookOpen className="w-3.5 h-3.5" />
    },
    {
      role: 'fee_dept',
      label: 'Fee Dept',
      subLabel: 'Vikramaditya Patel',
      icon: <CreditCard className="w-3.5 h-3.5" />
    },
    {
      role: 'bus_staff',
      label: 'Bus Staff',
      subLabel: 'Venkatesh (BUS-14)',
      icon: <Bus className="w-3.5 h-3.5" />
    },
    {
      role: 'hod',
      subKey: 'hod',
      label: 'HOD 1–5',
      subLabel: 'Primary Wing',
      icon: <Users className="w-3.5 h-3.5" />
    },
    {
      role: 'hod',
      subKey: 'hod_high',
      label: 'HOD 6–10',
      subLabel: 'High School Wing',
      icon: <Users className="w-3.5 h-3.5" />
    },
    {
      role: 'admin',
      label: 'Admin',
      subLabel: 'Principal Dr. Sharma',
      icon: <GraduationCap className="w-3.5 h-3.5" />
    }
  ];

  const isCurrentActive = (r: AppRole, subKey?: string) => {
    if (r === 'hod') {
      if (subKey === 'hod_high') return currentUser.role === 'hod' && currentUser.branch === 'High School';
      return currentUser.role === 'hod' && currentUser.branch === 'Primary';
    }
    return currentUser.role === r;
  };

  const activeItem = ROLES.find(r => isCurrentActive(r.role, r.subKey)) || ROLES[1];

  return (
    <aside aria-label="Demo Role Switcher" className="fixed bottom-4 right-4 z-40">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.15 }}
            className="mb-2 w-64 rounded-2xl bg-[#12291F] text-white border border-[#E6DEC8]/20 shadow-2xl p-2 space-y-1"
          >
            <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-white/10">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#D7CEBE]">
                Switch Demo Role
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="text-white/70 hover:text-white cursor-pointer"
                aria-label="Close role switcher"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {ROLES.map(item => {
              const active = isCurrentActive(item.role, item.subKey);
              return (
                <button
                  key={`${item.role}-${item.subKey || ''}`}
                  type="button"
                  onClick={() => {
                    switchRole(item.role, item.subKey);
                    setOpen(false);
                  }}
                  className={`w-full px-2.5 py-2 rounded-xl text-left flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F1ECE3] text-[#12291F]'
                      : 'text-white/85 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className={active ? 'text-[#163829]' : 'text-[#C6B8A3]'}>{item.icon}</span>
                    <div className="min-w-0">
                      <span className="text-xs font-bold block">{item.label}</span>
                      <span className={`text-[10px] block truncate ${active ? 'text-[#6E5A44]' : 'text-white/60'}`}>
                        {item.subLabel}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}

            <div className="pt-1 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Reset all demo data back to clean synthetic seed?')) {
                    resetDemoData();
                    setOpen(false);
                  }
                }}
                className="w-full px-2.5 py-2 rounded-xl text-xs font-semibold text-[#E6DEC8] hover:bg-white/10 flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Seed Data</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        className="halden-dock px-3.5 py-2 rounded-full text-xs font-semibold text-white flex items-center gap-2 cursor-pointer btn-tactile"
      >
        <span className="text-[#E6DEC8]">{activeItem.icon}</span>
        <span>Role: {activeItem.label}</span>
        <ChevronUp className={`w-3.5 h-3.5 text-[#C6B8A3] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
    </aside>
  );
};
