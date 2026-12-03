import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useTransform
} from 'motion/react';
import { useAuth } from '../context/AuthContext';
import { AppRole } from '../types';
import {
  ArrowRight,
  ArrowUpRight,
  Backpack,
  BookOpen,
  Building2,
  Bus,
  Calendar,
  CheckCircle2,
  CreditCard,
  Eye,
  EyeOff,
  GraduationCap,
  HeartHandshake,
  Lock,
  Mail,
  MapPin,
  Menu,
  Pause,
  PhoneCall,
  Play,
  School,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
  X
} from 'lucide-react';

type PortalGroup = 'family' | 'teacher' | 'fee_dept' | 'bus_staff' | 'leadership';

interface HighlightItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  description: string;
  image: string;
  spanClass: string;
  roleTarget: AppRole;
  roleSubKey?: string;
  roleLabel: string;
  bullets: string[];
}

const GROUP_CONFIG: Record<
  PortalGroup,
  {
    label: string;
    placeholder: string;
    sampleId: string;
    hint: string;
  }
> = {
  family: {
    label: 'Family',
    placeholder: 'Admission No. (DPA-2026-0501) or Mobile',
    sampleId: 'DPA-2026-0501',
    hint: 'Use Admission ID, Parent Email, or Registered Phone'
  },
  teacher: {
    label: 'Teacher',
    placeholder: 'teacher.rajesh@dpa.edu.in',
    sampleId: 'teacher.rajesh@dpa.edu.in',
    hint: 'Class & Subject Faculty Account (Primary / High)'
  },
  fee_dept: {
    label: 'Fee Dept',
    placeholder: 'fees@dpa.edu.in',
    sampleId: 'fees@dpa.edu.in',
    hint: 'Accounts, Late Joiner Master & Analytics Access'
  },
  bus_staff: {
    label: 'Bus Staff',
    placeholder: 'bus14@dpa.edu.in',
    sampleId: 'bus14@dpa.edu.in',
    hint: 'Bus Driver & Attendant Pickup / Drop Attendance Desk'
  },
  leadership: {
    label: 'Admin / HOD',
    placeholder: 'principal@dpa.edu.in',
    sampleId: 'principal@dpa.edu.in',
    hint: 'Wing Head of Department or Main Principal Access'
  }
};

const QUICK_PERSONAS: Array<{
  role: AppRole;
  subKey?: string;
  label: string;
  subtitle: string;
  icon: React.ReactNode;
}> = [
  { role: 'student', label: 'Student', subtitle: 'Class 5-A Read-Only', icon: <Backpack className="w-3.5 h-3.5" /> },
  { role: 'parent', label: 'Parent', subtitle: '2 Wards Linked', icon: <HeartHandshake className="w-3.5 h-3.5" /> },
  { role: 'teacher', label: 'Teacher', subtitle: 'Class 5-A / 5-B / 6-A', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { role: 'fee_dept', label: 'Fee Dept', subtitle: 'Ledger & Bulk Dues', icon: <CreditCard className="w-3.5 h-3.5" /> },
  { role: 'bus_staff', label: 'Bus Staff', subtitle: 'BUS-14 Attendance', icon: <Bus className="w-3.5 h-3.5" /> },
  { role: 'hod', subKey: 'hod', label: 'HOD 1–5', subtitle: 'Primary Wing', icon: <Users className="w-3.5 h-3.5" /> },
  { role: 'hod', subKey: 'hod_high', label: 'HOD 6–10', subtitle: 'High School', icon: <Building2 className="w-3.5 h-3.5" /> },
  { role: 'admin', label: 'Principal', subtitle: 'Full Control', icon: <GraduationCap className="w-3.5 h-3.5" /> }
];

const CAMPUS_ACCORDION_ITEMS = [
  {
    id: 'courtyard',
    index: '01',
    wing: 'Campus Architecture',
    title: 'Modern K–10 Academic Wings',
    summary: 'Sunlit concrete-and-timber learning blocks separating Primary (Grades 1–5) and High School (Grades 6–10) cleanly under wing HODs.',
    image: '/images/campus-hero.jpg'
  },
  {
    id: 'primary',
    index: '02',
    wing: 'Primary Classes 1–5',
    title: 'Foundational Smart Classrooms',
    summary: 'Daily homework tracking, warm reading corners, and real-time classroom remarks synced instantaneously to parents.',
    image: '/images/campus-classroom.jpg'
  },
  {
    id: 'stem',
    index: '03',
    wing: 'High School 6–10',
    title: 'STEM & Robotics Laboratories',
    summary: 'Dedicated physics, chemistry, and computer labs tracked by 6 specialist subject teachers per section.',
    image: '/images/campus-stem-lab.jpg'
  },
  {
    id: 'athletics',
    index: '04',
    wing: 'Sports & Assembly',
    title: 'Athletics Track & Emerald Courts',
    summary: 'Whole-school annual sports meet coordination, bus schedules, and special class notices targeted to exact sections.',
    image: '/images/campus-athletics.jpg'
  },
  {
    id: 'library',
    index: '05',
    wing: 'Library & Prep',
    title: 'Reading Commons & Exam Desk',
    summary: 'Upcoming unit exam schedules, term report consolidations, and automated immediate action alerts for early intervention.',
    image: '/images/campus-library.jpg'
  }
];

const SCHOOL_HIGHLIGHTS: HighlightItem[] = [
  {
    id: 'family-portal',
    tag: 'Parent & Student',
    title: 'Unified Student & Family View',
    subtitle: 'Remaining fee dues, daily homework, exam schedule & direct helpline.',
    description:
      'Parents manage multiple wards across Classes 1–10 while Students access a dedicated read-only Student Portal. Track pending dues, last clearance dates, upcoming exam rooms, and reach the Class Teacher, Fee Office, HOD, or Principal in one tap.',
    image: '/images/campus-classroom.jpg',
    spanClass: 'md:col-span-7',
    roleTarget: 'parent',
    roleLabel: 'Enter Parent Portal',
    bullets: [
      'Multi-ward toggle (Class 5-A Primary & Class 8-B High School)',
      'Instant teacher remark feed & homework completion checklist',
      'Direct HOD complaint routing with 3-day SLA tracking'
    ]
  },
  {
    id: 'fee-sync',
    tag: 'Accounts & Onboarding',
    title: 'Zero-Fee Ledger & Teacher Sync',
    subtitle: '5-point student matching & instant PDF payment receipts.',
    description:
      'Fee Management enrolls late joiners with exact proration and concessions. When Class Teachers enter matching admission details, student fees auto-fetch automatically—plus bulk reminders notify both Parents and Teachers together.',
    image: '/images/campus-stem-lab.jpg',
    spanClass: 'md:col-span-5',
    roleTarget: 'fee_dept',
    roleLabel: 'Enter Fee Management',
    bullets: [
      'Browser jsPDF receipts (₹0 serverless or gateway fees)',
      'Simultaneous bulk overdue broadcast to Parents + Class Teachers',
      'Class 1–10 collection ratio analytics & urgent defaulter counts'
    ]
  },
  {
    id: 'hod-matrix',
    tag: 'Wing Governance',
    title: 'Strict Branch HOD Matrix',
    subtitle: '1 Class Teacher + 6 Subject Teachers mapped across every section.',
    description:
      'Primary HODs only inspect Grades 1–5 while High School HODs only govern Grades 6–10. Drill into any section to view its Class Teacher, all 6 subject teachers, enrolled students, and send separate Parents-only vs Teachers-only class notices.',
    image: '/images/campus-hero.jpg',
    spanClass: 'md:col-span-5',
    roleTarget: 'hod',
    roleSubKey: 'hod_high',
    roleLabel: 'Enter HOD 6–10 Matrix',
    bullets: [
      'Zero cross-wing data leakage enforced in logic & Postgres RLS',
      '30 pre-mapped class sections across Grades 1–10 (Sections A, B, C)',
      'Separate isolated Parent vs Staff notice channels per class'
    ]
  },
  {
    id: 'principal-command',
    tag: 'Principal & Athletics',
    title: 'Executive Oversight & Direct Connect',
    subtitle: 'Management broadcasts, live audit log & any-section student reach.',
    description:
      'The Main Administrator inspects every role, edits permissions live, broadcasts to specific managements or HODs, reviews auto-escalated SLA tickets, and connects directly with any student across any section.',
    image: '/images/campus-athletics.jpg',
    spanClass: 'md:col-span-7',
    roleTarget: 'admin',
    roleLabel: 'Enter Principal Console',
    bullets: [
      'Live 6-role RBAC permission & notice-rule configuration matrix',
      'Cascaded Class -> Section -> Student Direct Connect selector',
      'Searchable real-time operational audit log across all transactions'
    ]
  }
];

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const {
    schoolSettings,
    students,
    facultyMatrix,
    motionEnabled,
    setMotionEnabled,
    loginDemoRole,
    loginWithCredentials
  } = useAuth();

  // Sign-In Form State
  const [portalGroup, setPortalGroup] = useState<PortalGroup>('family');
  const [familyRole, setFamilyRole] = useState<'parent' | 'student'>('parent');
  const [leadershipRole, setLeadershipRole] = useState<'admin' | 'hod' | 'hod_high'>('admin');
  const [identifier, setIdentifier] = useState('DPA-2026-0501');
  const [passcode, setPasscode] = useState('2026');
  const [showPasscode, setShowPasscode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Showcase Interactive State
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeAccordion, setActiveAccordion] = useState<string>('courtyard');
  const [selectedHighlight, setSelectedHighlight] = useState<HighlightItem | null>(null);
  const [isSignInModalOpen, setIsSignInModalOpen] = useState(false);
  const [inquirySent, setInquirySent] = useState(false);
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryContact, setInquiryContact] = useState('');
  const [inquiryNote, setInquiryNote] = useState('');

  // OUTBOX Scroll Refs & Transforms
  const heroContainerRef = useRef<HTMLDivElement | null>(null);
  const stackContainerRef = useRef<HTMLDivElement | null>(null);

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, 'change', (latest) => {
    setIsScrolled(latest > 50);
  });

  const { scrollYProgress: heroProgress } = useScroll({
    target: heroContainerRef,
    offset: ['start start', 'end start']
  });

  const heroImageY = useTransform(heroProgress, [0, 1], ['0%', '18%']);
  const heroScale = useTransform(heroProgress, [0.45, 1], [1, 0.91]);
  const heroRadius = useTransform(heroProgress, [0.45, 1], [0, 44]);
  const heroOpacity = useTransform(heroProgress, [0.7, 1], [1, 0.15]);
  const ringScale1 = useTransform(heroProgress, [0, 0.9], [0.85, 2.2]);
  const ringScale2 = useTransform(heroProgress, [0.1, 0.9], [0.65, 1.85]);

  const { scrollYProgress: stackProgress } = useScroll({
    target: stackContainerRef,
    offset: ['start start', 'end end']
  });
  // Solid opaque deck progression: cards start fully below the clipped deck (520px) and
  // settle cleanly onto 64px indexed tab offsets without semi-transparent ghosting.
  const card1Scale = useTransform(stackProgress, [0.12, 0.45], [1, 0.975]);
  const card2Y = useTransform(stackProgress, [0.12, 0.45], [520, 0]);
  const card2Scale = useTransform(stackProgress, [0.52, 0.85], [1, 0.985]);
  const card3Y = useTransform(stackProgress, [0.52, 0.85], [520, 0]);

  const scrollToStackCard = (index: 0 | 1 | 2) => {
    const el = stackContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const docTop = rect.top + window.scrollY;
    const scrollable = Math.max(0, el.offsetHeight - window.innerHeight);
    const ratios: Record<0 | 1 | 2, number> = { 0: 0.02, 1: 0.48, 2: 0.92 };
    window.scrollTo({
      top: docTop + scrollable * ratios[index],
      behavior: 'smooth'
    });
  };

  useEffect(() => {
    setIdentifier(GROUP_CONFIG[portalGroup].sampleId);
    setErrorMsg(null);
  }, [portalGroup]);

  const handleSubmitLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const subRole = portalGroup === 'family' ? familyRole : leadershipRole;
    const res = loginWithCredentials(portalGroup, identifier, passcode, subRole);
    if (!res.ok) {
      setErrorMsg(res.error || 'Unable to verify credentials.');
      return;
    }
    setIsSignInModalOpen(false);
    navigate('/', { replace: true });
  };

  const handleQuickEnter = (role: AppRole, subKey?: string) => {
    loginDemoRole(role, subKey);
    setIsSignInModalOpen(false);
    navigate('/', { replace: true });
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setInquirySent(true);
    setInquiryName('');
    setInquiryContact('');
    setInquiryNote('');
    setTimeout(() => setInquirySent(false), 4500);
  };

  const renderAuthCardBody = () => (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3 pb-4 border-b border-gray-200">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1A4F36] text-[#FFC857] text-[10px] font-bold uppercase tracking-wider">
            <Lock className="w-3 h-3" />
            Portal Sign-In
          </span>
          <h3 className="text-xl font-bold text-[#111827] tracking-tight mt-2">
            Enter {schoolSettings.schoolName}
          </h3>
          <p className="text-xs text-[#4B5563] mt-0.5">{GROUP_CONFIG[portalGroup].hint}</p>
        </div>
        <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F3F6F4] border border-[#DCE3DF] text-[10px] font-bold text-[#1A4F36]">
          <ShieldCheck className="w-3.5 h-3.5" />
          RLS Protected
        </span>
      </div>

      {/* 5-Group Segmented Spring Pill */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-1 p-1 rounded-2xl bg-[#F3F6F4] border border-[#DCE3DF]">
        {(['family', 'teacher', 'fee_dept', 'bus_staff', 'leadership'] as PortalGroup[]).map((group) => {
          const active = portalGroup === group;
          return (
            <button
              key={group}
              type="button"
              onClick={() => setPortalGroup(group)}
              className={`relative min-h-[40px] px-2 py-2 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                active ? 'text-white' : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {active && (
                <motion.span
                  layoutId="loginGroupTabPill"
                  transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                  className="absolute inset-0 rounded-xl bg-[#0A1A14] shadow-xs"
                />
              )}
              <span className="relative z-10">{GROUP_CONFIG[group].label}</span>
            </button>
          );
        })}
      </div>

      {portalGroup === 'family' && (
        <div className="flex items-center justify-between p-1.5 rounded-xl bg-[#F9FAFB] border border-gray-200 text-xs">
          <span className="px-2 font-semibold text-[#4B5563]">Access As:</span>
          <div className="flex gap-1">
            {[
              { id: 'parent', label: 'Parent Access' },
              { id: 'student', label: 'Student (Read-Only)' }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFamilyRole(opt.id as 'parent' | 'student')}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  familyRole === opt.id
                    ? 'bg-[#1A4F36] text-white'
                    : 'text-[#111827] hover:bg-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {portalGroup === 'leadership' && (
        <div className="flex flex-wrap items-center justify-between gap-2 p-1.5 rounded-xl bg-[#F9FAFB] border border-gray-200 text-xs">
          <span className="px-2 font-semibold text-[#4B5563]">Wing / Seat:</span>
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'admin', label: 'Principal' },
              { id: 'hod', label: 'HOD 1–5' },
              { id: 'hod_high', label: 'HOD 6–10' }
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setLeadershipRole(opt.id as 'admin' | 'hod' | 'hod_high')}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  leadershipRole === opt.id
                    ? 'bg-[#1A4F36] text-white'
                    : 'text-[#111827] hover:bg-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmitLogin} className="space-y-3.5 text-xs">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
            {errorMsg}
          </div>
        )}

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="portal-id" className="font-bold text-[#111827]">
              {portalGroup === 'family' ? 'Admission No., Email or Mobile' : 'School Email / Staff ID'}
            </label>
            <button
              type="button"
              onClick={() => {
                setIdentifier(GROUP_CONFIG[portalGroup].sampleId);
                setPasscode('2026');
                setErrorMsg(null);
              }}
              className="text-[11px] font-bold text-[#1A4F36] hover:underline cursor-pointer"
            >
              Fill Demo ID
            </button>
          </div>
          <input
            id="portal-id"
            type="text"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder={GROUP_CONFIG[portalGroup].placeholder}
            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-white border border-gray-300 focus:border-[#1A4F36] focus:ring-2 focus:ring-[#1A4F36]/15 outline-none text-sm font-semibold text-[#111827]"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="portal-pin" className="font-bold text-[#111827]">
              Passcode / PIN
            </label>
            <span className="text-[11px] font-medium text-[#4B5563]">Demo PIN: 2026</span>
          </div>
          <div className="relative">
            <input
              id="portal-pin"
              type={showPasscode ? 'text' : 'password'}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode"
              className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded-xl bg-white border border-gray-300 focus:border-[#1A4F36] focus:ring-2 focus:ring-[#1A4F36]/15 outline-none text-sm font-semibold text-[#111827] tabular-nums"
            />
            <button
              type="button"
              onClick={() => setShowPasscode((v) => !v)}
              aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 rounded-lg flex items-center justify-center text-[#4B5563] hover:text-[#111827] cursor-pointer"
            >
              {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <motion.button
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          type="submit"
          className="group w-full min-h-[48px] rounded-full bg-[#1A4F36] hover:bg-[#226244] text-white pl-6 pr-2 py-2 text-xs sm:text-sm font-bold flex items-center justify-between transition-colors shadow-lg shadow-[#1A4F36]/20 cursor-pointer"
        >
          <span>
            Enter {portalGroup === 'family' ? (familyRole === 'student' ? 'Student Portal' : 'Parent Portal') : GROUP_CONFIG[portalGroup].label} Desk
          </span>
          <span className="w-9 h-9 rounded-full bg-[#FFC857] text-[#0A1A14] flex items-center justify-center transition-transform duration-300 group-hover:translate-x-0.5">
            <ArrowRight className="w-4 h-4" />
          </span>
        </motion.button>
      </form>

      {/* Instant 7-Persona Sandbox Launchpad */}
      <div className="pt-3 border-t border-gray-200 space-y-2.5">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-[#4B5563]">
          <span className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#1A4F36]" />
            Quick 1-Click Role Sandbox
          </span>
          <span>All 8 Roles</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {QUICK_PERSONAS.map((p) => (
            <motion.button
              key={`${p.role}-${p.subKey || ''}`}
              whileTap={{ scale: 0.97 }}
              type="button"
              onClick={() => handleQuickEnter(p.role, p.subKey)}
              className="min-h-[44px] px-2.5 py-2 rounded-xl bg-[#F3F6F4] hover:bg-[#0A1A14] border border-[#DCE3DF] hover:border-[#0A1A14] text-left transition-colors cursor-pointer group"
            >
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#111827] group-hover:text-white">
                <span className="text-[#1A4F36] group-hover:text-[#FFC857]">{p.icon}</span>
                <span>{p.label}</span>
              </div>
              <span className="block text-[10px] text-[#4B5563] group-hover:text-white/75 truncate mt-0.5">
                {p.subtitle}
              </span>
            </motion.button>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen w-full bg-[#0A1A14] text-[#111827] relative selection:bg-[#1A4F36] selection:text-white">
      {/* Global Subtle Fixed Technical Grid Overlay */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.4) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.4) 1px, transparent 1px)',
          backgroundSize: '72px 72px'
        }}
      />

      {/* ===================================================================== */}
      {/* 1. OUTBOX + WANDERLY FLOATING LIQUID GLASS NAVBAR                      */}
      {/* ===================================================================== */}
      <nav
        aria-label="Primary School Navigation"
        className={`fixed top-4 md:top-6 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] md:w-[calc(100%-3rem)] max-w-7xl z-50 rounded-full px-4 sm:px-6 transition-all duration-300 flex items-center ${
          isScrolled
            ? 'py-3 bg-[#0A1A14]/82 backdrop-blur-xl border border-white/20 shadow-2xl'
            : 'py-4 bg-black/25 backdrop-blur-md border border-white/15 shadow-lg'
        }`}
      >
        <a href="#top" className="mr-auto flex items-center gap-2.5 group">
          <div className="w-9 h-9 rounded-full bg-[#1A4F36] text-[#FFC857] flex items-center justify-center border border-white/20">
            <School className="w-4 h-4" />
          </div>
          <div className="leading-none">
            <span className="text-lg md:text-xl font-black tracking-tight text-white">
              CLASSBRIDGE<span className="text-white/65 font-semibold ml-1 hidden sm:inline">SCHOOL</span>
            </span>
            <span className="block text-[9px] uppercase tracking-[0.22em] text-[#FFC857] font-semibold mt-0.5">
              {schoolSettings.schoolName}
            </span>
          </div>
        </a>

        {/* Desktop Links with Animated Underline */}
        <div className="hidden lg:flex items-center gap-7 mr-7 text-xs font-semibold uppercase tracking-widest text-white/85">
          {[
            { href: '#overview', label: 'Pillars' },
            { href: '#login-desk', label: 'Portals' },
            { href: '#roles-stack', label: 'Workflows' },
            { href: '#campus-life', label: 'Campus' },
            { href: '#highlights', label: 'Modules' },
            { href: '#contact', label: 'Helpline' }
          ].map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="relative py-1 hover:text-white transition-colors group"
            >
              <span>{item.label}</span>
              <span className="absolute left-0 -bottom-0.5 h-[2px] w-0 bg-[#FFC857] transition-all duration-300 group-hover:w-full" />
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setMotionEnabled(!motionEnabled)}
            title="Toggle Scroll & UI Motion"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-[10px] font-bold uppercase tracking-wider text-white/90 cursor-pointer"
          >
            {motionEnabled ? <Pause className="w-3 h-3 text-[#FFC857]" /> : <Play className="w-3 h-3 text-white" />}
            <span>{motionEnabled ? 'Motion' : 'Paused'}</span>
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            type="button"
            onClick={() => setIsSignInModalOpen(true)}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#1A4F36] hover:bg-[#226244] text-white text-xs font-bold border border-white/20 cursor-pointer transition-colors"
          >
            <span>Sign In</span>
            <ArrowRight className="w-3.5 h-3.5 text-[#FFC857]" />
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Open Navigation Menu"
            className="lg:hidden min-w-[42px] min-h-[42px] rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </nav>

      {/* OUTBOX Full-Screen Mobile Drawer Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ y: '-100%', opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: '-100%', opacity: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-50 bg-[#0A1A14]/98 backdrop-blur-2xl p-6 flex flex-col justify-between lg:hidden"
          >
            <div className="flex items-center justify-between">
              <span className="text-lg font-black text-white">CLASSBRIDGE</span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="w-11 h-11 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex flex-col gap-4 my-auto">
              {[
                { href: '#login-desk', label: 'Portal Sign-In' },
                { href: '#roles-stack', label: 'All 7 Roles' },
                { href: '#campus-life', label: 'Campus Wings' },
                { href: '#highlights', label: 'School Modules' },
                { href: '#contact', label: 'Helplines' }
              ].map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-3xl sm:text-5xl font-bold text-white hover:text-[#FFC857] hover:translate-x-2 transition-all"
                >
                  {link.label}
                </a>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsSignInModalOpen(true);
              }}
              className="w-full min-h-[48px] rounded-full bg-[#1A4F36] text-white font-bold text-sm flex items-center justify-center gap-2"
            >
              <span>Open Sign-In Portal</span>
              <ArrowRight className="w-4 h-4 text-[#FFC857]" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* 2. SCROLL-DRIVEN HERO PARALLAX & SCALING VIEWPORT (OUTBOX + WANDERLY) */}
      {/* ===================================================================== */}
      <section id="top" ref={heroContainerRef} className="relative h-[160vh] bg-[#0A1A14]">
        <motion.div
          style={motionEnabled ? { scale: heroScale, borderRadius: heroRadius, opacity: heroOpacity } : undefined}
          className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center bg-[#0A1A14]"
        >
          {/* Parallax School Campus Photography */}
          <motion.div
            style={motionEnabled ? { y: heroImageY } : undefined}
            className="pointer-events-none absolute inset-0"
          >
            <img
              src="/images/campus-hero.jpg"
              alt="Delhi Public Academy modern sunlit campus courtyard and library gallery"
              className="w-full h-[118%] object-cover object-center"
            />
          </motion.div>

          {/* Layered Deep Forest Contrast Gradients */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#0A1A14]/92 via-[#0A1A14]/65 to-[#0A1A14]/82" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1A14] via-transparent to-[#0A1A14]/70" />

          {/* Concentric Scaling Geometric Circles (OUTBOX Inspired Ambient Depth) */}
          <motion.div
            aria-hidden
            style={motionEnabled ? { scale: ringScale1 } : undefined}
            className="pointer-events-none absolute w-[46vmin] h-[46vmin] rounded-full border border-[#FFC857]/20 will-change-transform"
          />
          <motion.div
            aria-hidden
            style={motionEnabled ? { scale: ringScale2 } : undefined}
            className="pointer-events-none absolute w-[68vmin] h-[68vmin] rounded-full bg-[#1A4F36]/20 border border-white/10 will-change-transform"
          />

          {/* Centered Editorial School Typography */}
          <div className="relative z-10 max-w-4xl mx-auto px-6 text-center mt-8">
            <motion.div
              initial={motionEnabled ? { opacity: 0, y: 18 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full glass-card text-[#FFC857] text-xs font-semibold uppercase tracking-widest mb-6"
            >
              <GraduationCap className="w-4 h-4" />
              <span>{schoolSettings.schoolName} • CBSE Grades 1–10</span>
            </motion.div>

            <motion.h1
              initial={motionEnabled ? { opacity: 0, y: 26 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="text-4xl sm:text-6xl lg:text-[84px] font-bold tracking-tight leading-[1.05] text-white"
            >
              Journey Beyond
              <br />
              Ordinary <span className="text-[#FFC857]">Schooling.</span>
            </motion.h1>

            <motion.p
              initial={motionEnabled ? { opacity: 0, y: 20 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="mt-6 text-base sm:text-lg lg:text-xl font-light leading-relaxed text-white/80 max-w-2xl mx-auto"
            >
              One connected K–10 operating portal unifying Student Diaries, Parent Helplines, Class Teachers, Fee Ledgers, Branch HODs, and the Principal&apos;s Office.
            </motion.p>

            {/* Primary Emerald CTA + Liquid Glass CTA */}
            <motion.div
              initial={motionEnabled ? { opacity: 0, y: 20 } : false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.85, delay: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              <motion.a
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                href="#login-desk"
                className="w-full sm:w-auto px-8 py-4 rounded-full bg-[#1A4F36] hover:bg-[#226244] text-white font-bold text-sm flex items-center justify-center gap-2.5 shadow-xl shadow-black/40 border border-white/15 transition-colors group"
              >
                <span>Access Role Portal</span>
                <ArrowRight className="w-4 h-4 text-[#FFC857] transition-transform duration-300 group-hover:translate-x-1" />
              </motion.a>

              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                type="button"
                onClick={() => handleQuickEnter('parent')}
                className="w-full sm:w-auto px-7 py-4 rounded-full glass-card hover:bg-white/20 text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-colors cursor-pointer"
              >
                <HeartHandshake className="w-4 h-4 text-[#FFC857]" />
                <span>Quick Demo: Parent Portal</span>
              </motion.button>
            </motion.div>
          </div>
        </motion.div>
      </section>

      {/* ===================================================================== */}
      {/* 3. WANDERLY GLASSMORPHIC 4-PILLAR FEATURE STRIP (#0A1A14)             */}
      {/* ===================================================================== */}
      <section id="overview" className="relative z-20 bg-[#0A1A14] px-4 sm:px-6 lg:px-10 -mt-20 pb-20">
        <div className="max-w-7xl mx-auto">
          <div className="glass-card rounded-[28px] p-6 sm:p-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: <BookOpen className="w-5 h-5 text-[#FFC857]" />,
                title: 'Homework & Exam Desk',
                desc: 'Daily assignments, syllabus dates & term report cards live per class.'
              },
              {
                icon: <CreditCard className="w-5 h-5 text-[#FFC857]" />,
                title: 'Zero-Fee Receipts',
                desc: 'Manual UPI/Cash/Bank modes with instant browser jsPDF fee acknowledgments.'
              },
              {
                icon: <ShieldCheck className="w-5 h-5 text-[#FFC857]" />,
                title: 'Fee-to-Teacher Match',
                desc: '5-point student record verification fetching live late-joiner fee dues.'
              },
              {
                icon: <PhoneCall className="w-5 h-5 text-[#FFC857]" />,
                title: 'Direct HOD & 3-Day SLA',
                desc: 'Parents connect straight to wing HODs; stale tickets escalate to Principal.'
              }
            ].map((item) => (
              <motion.div
                key={item.title}
                whileHover={motionEnabled ? { y: -5 } : undefined}
                transition={{ duration: 0.25 }}
                className="space-y-3 text-left"
              >
                <div className="w-12 h-12 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
                  {item.icon}
                </div>
                <h2 className="text-base font-bold text-white">{item.title}</h2>
                <p className="text-sm text-white/70 leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 4. PORTAL LOGIN DESK & WANDERLY GLASS PHOTO SHOWCASE (#FAFAFA)        */}
      {/* ===================================================================== */}
      <section id="login-desk" className="relative z-20 bg-[#FAFAFA] py-20 lg:py-24 px-4 sm:px-6 lg:px-10">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={motionEnabled ? { opacity: 0, y: 20 } : false}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-80px' }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl mb-12"
          >
            <span className="text-xs font-semibold uppercase tracking-widest text-[#1A4F36]">
              Role-Based Workspace Entry
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#111827] mt-2">
              Sign in or test all 7 school roles.
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Image Column with Floating Glassmorphic Badge */}
            <motion.div
              initial={motionEnabled ? { opacity: 0, y: 24 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 relative rounded-[32px] overflow-hidden min-h-[460px] lg:min-h-[600px] shadow-xl group"
            >
              <img
                src="/images/campus-classroom.jpg"
                alt="Primary classroom and reading nook"
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1A14]/90 via-[#0A1A14]/25 to-transparent" />

              {/* Floating Liquid Glass Info Card (Wanderly Experiences Style) */}
              <div className="absolute bottom-6 left-6 right-6 glass-card rounded-2xl p-5 sm:p-6 text-white space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#1A4F36] border border-[#FFC857]/40 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-[#FFC857]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base">Live Campus Synchronization</h3>
                      <p className="text-xs text-white/75">Zero external gateway or telecom spend</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#FFC857] text-[#0A1A14] text-[10px] font-extrabold uppercase">
                    2026–27
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/15 text-xs">
                  <div>
                    <span className="block text-white/60 text-[10px] uppercase">Enrolled</span>
                    <span className="font-extrabold text-lg tabular-nums">{students.length}</span>
                  </div>
                  <div>
                    <span className="block text-white/60 text-[10px] uppercase">Sections</span>
                    <span className="font-extrabold text-lg tabular-nums">{facultyMatrix.length}</span>
                  </div>
                  <div>
                    <span className="block text-white/60 text-[10px] uppercase">Cost/Yr</span>
                    <span className="font-extrabold text-lg text-[#FFC857] tabular-nums">₹0</span>
                  </div>
                </div>
              </div>
            </motion.div>

            {/* Right Sign-In Sheet */}
            <motion.div
              initial={motionEnabled ? { opacity: 0, y: 24 } : false}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 0.75, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 bg-white rounded-[32px] border border-gray-200 shadow-2xl p-6 sm:p-8 flex flex-col justify-between"
            >
              {renderAuthCardBody()}

              <div className="mt-5 pt-4 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#4B5563]">
                <a href={`tel:${schoolSettings.principalPhone}`} className="inline-flex items-center gap-1.5 font-bold text-[#1A4F36] hover:underline tabular-nums">
                  <PhoneCall className="w-3.5 h-3.5" />
                  <span>Principal Helpdesk: {schoolSettings.principalPhone}</span>
                </a>
                <a href={`tel:${schoolSettings.feeOfficePhone}`} className="font-semibold hover:text-[#111827] tabular-nums">
                  Fee Office: {schoolSettings.feeOfficePhone}
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 5. 3D SCROLL STACKING CARDS (3 CRYSTAL-CLEAR ROLE PILLARS)            */}
      {/* ===================================================================== */}
      <section
        id="roles-stack"
        ref={stackContainerRef}
        className="relative z-20 bg-white py-20 lg:py-28 px-4 sm:px-6 lg:px-10 border-y border-gray-200"
      >
        <div className="max-w-7xl mx-auto">
          <div className={`grid grid-cols-1 lg:grid-cols-12 gap-10 items-start ${motionEnabled ? 'lg:min-h-[210vh]' : ''}`}>
            {/* Sticky Editorial Summary Column */}
            <div className={`lg:col-span-5 space-y-5 ${motionEnabled ? 'lg:sticky lg:top-32' : ''}`}>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#163829]">
                Role Architecture
              </span>
              <h2 className="text-4xl sm:text-5xl font-bold tracking-tight leading-tight text-[#111915]">
                Every stakeholder on one synchronized rhythm.
              </h2>
              <p className="text-base sm:text-lg text-[#58635D] leading-relaxed">
                From morning homework checks in Class 5 to wing-isolated audits in High School, information flows cleanly without leaks or manual rework.
              </p>

              <ul className="space-y-3 pt-2 text-sm font-medium text-[#111915]">
                {[
                  'Read-only Student Portal paired with full Parent control',
                  '5-field Teacher <-> Fee Dept matching before activation',
                  'Simultaneous Parent + Class Teacher overdue fee notifications'
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-3">
                    <span className="w-5 h-5 rounded-full bg-[#163829] text-[#F1ECE3] flex items-center justify-center shrink-0 mt-0.5 text-xs">
                      ✓
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>

              {motionEnabled && (
                <div className="hidden lg:flex flex-wrap items-center gap-2 pt-3">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-[#58635D] mr-1">
                    Inspect Card:
                  </span>
                  {[
                    { idx: 0 as const, label: '01 Student & Parent' },
                    { idx: 1 as const, label: '02 Teachers & Fee' },
                    { idx: 2 as const, label: '03 HOD & Principal' }
                  ].map((item) => (
                    <button
                      key={item.idx}
                      type="button"
                      onClick={() => scrollToStackCard(item.idx)}
                      className="px-3 py-1.5 rounded-full bg-[#F1ECE3] hover:bg-[#E6DEC8] border border-[#DCD2C0] text-xs font-bold text-[#12291F] transition-colors cursor-pointer"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Right Interactive Single Sticky Deck Container (100% solid opaque cards, 64px indexed headers) */}
            <div className={`lg:col-span-7 ${motionEnabled ? 'lg:sticky lg:top-32' : ''}`}>
              <div className={`space-y-6 ${motionEnabled ? 'lg:space-y-0 lg:relative lg:h-[490px] lg:overflow-hidden rounded-[28px]' : ''}`}>
                {/* Card 1 */}
                <motion.div
                  style={motionEnabled ? { scale: card1Scale } : undefined}
                  className={`${motionEnabled ? 'max-lg:[transform:none!important] lg:absolute lg:inset-x-0 lg:top-0 lg:h-[350px] z-10' : ''} isolate rounded-[28px] bg-[#12291F] text-white min-h-[300px] relative overflow-hidden shadow-2xl flex flex-col border border-[#244A39] will-change-transform`}
                >
                  <img
                    src="/images/campus-classroom.jpg"
                    alt=""
                    aria-hidden
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-15"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#12291F]/90 via-[#12291F]/88 to-[#12291F]/96"
                  />
                  {/* Exposed 64px Indexed Folder Header */}
                  <button
                    type="button"
                    onClick={() => motionEnabled && scrollToStackCard(0)}
                    className="relative z-10 h-[64px] px-7 sm:px-9 flex items-center justify-between border-b border-white/10 text-left w-full hover:bg-white/[0.04] transition-colors cursor-pointer shrink-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="px-3 py-1 rounded-full bg-[#F1ECE3] text-[#12291F] text-xs font-bold shrink-0">
                        01 / Student &amp; Parent
                      </span>
                      <span className="hidden sm:inline text-xs font-medium text-white/75 truncate">
                        Home Desk &amp; Family Oversight
                      </span>
                    </div>
                    <HeartHandshake className="w-5 h-5 text-[#E6DEC8] shrink-0" />
                  </button>

                  <div className="relative z-10 flex-1 px-7 sm:px-9 py-6 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <h3 className="text-2xl sm:text-[26px] font-bold tracking-tight text-white">
                        Student Desk &amp; Parent Control
                      </h3>
                      <ul className="space-y-1.5 text-sm text-white/90">
                        <li className="flex items-start gap-2">
                          <span className="text-[#E6DEC8] font-bold">•</span>
                          <span>Live homework tracking, exam dates &amp; teacher remarks</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-[#E6DEC8] font-bold">•</span>
                          <span>Exact remaining tuition due, payment deadline &amp; PDF receipts</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-[#E6DEC8] font-bold">•</span>
                          <span>One-tap school helplines &amp; formal HOD complaint desk</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQuickEnter('parent')}
                      className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F1ECE3] hover:text-white hover:underline w-fit cursor-pointer"
                    >
                      <span>Launch Parent View</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>

                {/* Card 2 */}
                <motion.div
                  style={motionEnabled ? { y: card2Y, scale: card2Scale } : undefined}
                  className={`${motionEnabled ? 'max-lg:[transform:none!important] lg:absolute lg:inset-x-0 lg:top-[64px] lg:h-[350px] z-20' : ''} isolate rounded-[28px] bg-[#163829] text-white min-h-[300px] relative overflow-hidden shadow-2xl flex flex-col border border-[#2C5C45] will-change-transform`}
                >
                  <img
                    src="/images/campus-stem-lab.jpg"
                    alt=""
                    aria-hidden
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-15"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#163829]/92 via-[#163829]/90 to-[#12291F]/96"
                  />
                  {/* Exposed 64px Indexed Folder Header */}
                  <button
                    type="button"
                    onClick={() => motionEnabled && scrollToStackCard(1)}
                    className="relative z-10 h-[64px] px-7 sm:px-9 flex items-center justify-between border-b border-white/12 text-left w-full hover:bg-white/[0.04] transition-colors cursor-pointer shrink-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="px-3 py-1 rounded-full bg-[#F1ECE3] text-[#12291F] text-xs font-bold shrink-0">
                        02 / Teachers &amp; Fee Dept
                      </span>
                      <span className="hidden sm:inline text-xs font-medium text-white/75 truncate">
                        Onboarding Match, Marks &amp; Dues
                      </span>
                    </div>
                    <CreditCard className="w-5 h-5 text-[#E6DEC8] shrink-0" />
                  </button>

                  <div className="relative z-10 flex-1 px-7 sm:px-9 py-6 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <h3 className="text-2xl sm:text-[26px] font-bold tracking-tight text-white">
                        Teacher Match, Marks &amp; Fee Sync
                      </h3>
                      <ul className="space-y-1.5 text-sm text-white/90">
                        <li className="flex items-start gap-2">
                          <span className="text-[#E6DEC8] font-bold">•</span>
                          <span>5-field Fee Dept &amp; Class Teacher match for late joiners</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-[#E6DEC8] font-bold">•</span>
                          <span>Publish subject marks &amp; flag students needing attention</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-[#E6DEC8] font-bold">•</span>
                          <span>Dispatch dual overdue fee alerts to Parents &amp; Class Teachers</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQuickEnter('teacher')}
                      className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F1ECE3] hover:text-white hover:underline w-fit cursor-pointer"
                    >
                      <span>Launch Teacher Desk</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>

                {/* Card 3 */}
                <motion.div
                  style={motionEnabled ? { y: card3Y } : undefined}
                  className={`${motionEnabled ? 'max-lg:[transform:none!important] lg:absolute lg:inset-x-0 lg:top-[128px] lg:h-[350px] z-30' : ''} isolate rounded-[28px] bg-[#1F2D27] text-white min-h-[300px] relative overflow-hidden shadow-2xl flex flex-col border border-[#344A40] will-change-transform`}
                >
                  <img
                    src="/images/campus-hero.jpg"
                    alt=""
                    aria-hidden
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-15"
                  />
                  <div
                    aria-hidden
                    className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#1F2D27]/92 via-[#1F2D27]/90 to-[#141E1A]/96"
                  />
                  {/* Exposed 64px Indexed Folder Header */}
                  <button
                    type="button"
                    onClick={() => motionEnabled && scrollToStackCard(2)}
                    className="relative z-10 h-[64px] px-7 sm:px-9 flex items-center justify-between border-b border-white/12 text-left w-full hover:bg-white/[0.04] transition-colors cursor-pointer shrink-0"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="px-3 py-1 rounded-full bg-[#F1ECE3] text-[#12291F] text-xs font-bold shrink-0">
                        03 / Wing HOD &amp; Principal
                      </span>
                      <span className="hidden sm:inline text-xs font-medium text-white/75 truncate">
                        Branch Matrix &amp; Admin Governance
                      </span>
                    </div>
                    <ShieldCheck className="w-5 h-5 text-[#E6DEC8] shrink-0" />
                  </button>

                  <div className="relative z-10 flex-1 px-7 sm:px-9 py-6 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      <h3 className="text-2xl sm:text-[26px] font-bold tracking-tight text-white">
                        Wing Isolation &amp; Principal Controls
                      </h3>
                      <ul className="space-y-1.5 text-sm text-white/90">
                        <li className="flex items-start gap-2">
                          <span className="text-[#E6DEC8] font-bold">•</span>
                          <span>Inspect 6 subject teachers &amp; class teacher per branch section</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-[#E6DEC8] font-bold">•</span>
                          <span>Configure live RBAC permission toggles &amp; class notice rules</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <span className="text-[#E6DEC8] font-bold">•</span>
                          <span>Resolve parent complaints &amp; message any student directly</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQuickEnter('admin')}
                      className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F1ECE3] hover:text-white hover:underline w-fit cursor-pointer"
                    >
                      <span>Launch Principal View</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </motion.div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 6. OUTBOX INTERACTIVE EXPANDING ACCORDION (5 CAMPUS PILLARS)          */}
      {/* ===================================================================== */}
      <section id="campus-life" className="relative z-20 bg-[#0A1A14] py-20 lg:py-24 px-4 sm:px-6 lg:px-10 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#FFC857]">
                Campus Life &amp; Infrastructure
              </span>
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mt-2">
                Explore every wing visually.
              </h2>
            </div>
            <p className="text-sm text-white/65 max-w-md">
              Hover or tap any panel across Primary, High School STEM, Athletics, and Study Commons to inspect how ClassBridge structures school operations.
            </p>
          </div>

          <div className="flex flex-col md:flex-row gap-3 md:h-[500px]">
            {CAMPUS_ACCORDION_ITEMS.map((item) => {
              const isExpanded = activeAccordion === item.id;
              return (
                <div
                  key={item.id}
                  onMouseEnter={() => setActiveAccordion(item.id)}
                  onClick={() => setActiveAccordion(item.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') setActiveAccordion(item.id);
                  }}
                  className={`relative rounded-[24px] overflow-hidden cursor-pointer border transition-all duration-700 ease-[cubic-bezier(0.25,1,0.5,1)] ${
                    isExpanded
                      ? 'min-h-[300px] md:min-h-0 md:flex-[4.5] border-[#FFC857]/40'
                      : 'min-h-[76px] md:min-h-0 md:min-w-[78px] md:flex-[1] border-white/15 hover:border-white/35'
                  }`}
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-700 ${
                      isExpanded ? 'opacity-100 scale-100 blur-none' : 'opacity-40 scale-105 blur-[2px]'
                    }`}
                  />
                  <div
                    className={`pointer-events-none absolute inset-0 transition-opacity duration-500 ${
                      isExpanded
                        ? 'bg-gradient-to-t from-[#0A1A14]/95 via-[#0A1A14]/35 to-transparent'
                        : 'bg-[#0A1A14]/72'
                    }`}
                  />

                  {isExpanded ? (
                    <div className="relative z-10 h-full flex flex-col justify-end p-5 sm:p-7">
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/45 backdrop-blur-md border border-white/20 text-[11px] font-bold uppercase tracking-wider text-[#FFC857] whitespace-nowrap">
                          {item.index} • {item.wing}
                        </span>
                      </div>
                      <h3 className="font-bold text-white mt-3 text-xl sm:text-2xl lg:text-3xl leading-tight">
                        {item.title}
                      </h3>
                      <p className="mt-2 text-xs sm:text-sm text-white/80 max-w-lg leading-relaxed">
                        {item.summary}
                      </p>
                    </div>
                  ) : (
                    <>
                      {/* Mobile Collapsed Bar */}
                      <div className="relative z-10 h-full flex md:hidden items-center justify-between px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="text-xs font-extrabold text-[#FFC857] tabular-nums tracking-widest">
                            {item.index}
                          </span>
                          <span className="text-sm font-bold text-white">{item.title}</span>
                        </div>
                        <span className="text-[10px] uppercase tracking-wider text-white/70 font-semibold">
                          {item.wing}
                        </span>
                      </div>

                      {/* Desktop Collapsed Vertical Strip (Zero clipping, zero squished badges) */}
                      <div className="relative z-10 hidden md:flex flex-col items-center justify-between h-full py-6 px-2">
                        <span className="text-xs font-extrabold text-[#FFC857] tabular-nums tracking-widest">
                          {item.index}
                        </span>
                        <div className="flex-1 flex items-center justify-center overflow-hidden">
                          <span className="-rotate-90 whitespace-nowrap text-xs font-bold uppercase tracking-[0.2em] text-white/85">
                            {item.wing}
                          </span>
                        </div>
                        <span className="w-1.5 h-1.5 rounded-full bg-white/40" />
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 7. WANDERLY BENTO GRID + SPRING DETAIL MODAL (#FFFFFF)                */}
      {/* ===================================================================== */}
      <section id="highlights" className="relative z-20 bg-white py-20 lg:py-24 px-4 sm:px-6 lg:px-10">
        <div className="max-w-7xl mx-auto">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-semibold uppercase tracking-widest text-[#1A4F36]">
              Deep Portal Inspection
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#111827] mt-2">
              Click any module to preview &amp; launch.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 auto-rows-[280px] gap-5">
            {SCHOOL_HIGHLIGHTS.map((card) => (
              <motion.div
                key={card.id}
                whileHover={motionEnabled ? { y: -4 } : undefined}
                onClick={() => setSelectedHighlight(card)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') setSelectedHighlight(card);
                }}
                className={`${card.spanClass} group relative rounded-[24px] overflow-hidden cursor-pointer border border-gray-200 shadow-sm`}
              >
                <img
                  src={card.image}
                  alt={card.title}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1A14]/92 via-[#0A1A14]/40 to-black/15 group-hover:from-[#0A1A14]/95 transition-colors" />

                <div className="absolute inset-x-0 bottom-0 p-6 text-white transition-transform duration-300 group-hover:-translate-y-1">
                  <span className="inline-block px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[10px] font-bold uppercase tracking-wider text-[#FFC857] mb-2">
                    {card.tag}
                  </span>
                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <h3 className="text-xl sm:text-2xl font-bold tracking-tight">{card.title}</h3>
                      <p className="text-xs sm:text-sm text-white/80 mt-1 line-clamp-2">{card.subtitle}</p>
                    </div>
                    <span className="w-10 h-10 rounded-full bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center shrink-0 group-hover:bg-[#1A4F36] transition-colors">
                      <ArrowUpRight className="w-4 h-4 text-[#FFC857]" />
                    </span>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 8. SCHOOL HELPLINE & ADMISSIONS INQUIRY DESK (#FAFAFA)                */}
      {/* ===================================================================== */}
      <section id="contact" className="relative z-20 bg-[#FAFAFA] py-20 lg:py-24 px-4 sm:px-6 lg:px-10 border-t border-gray-200">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 space-y-6">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-[#1A4F36]">
                School Helpdesk &amp; Contacts
              </span>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827] mt-2">
                Direct communication lines built in.
              </h2>
              <p className="text-sm sm:text-base text-[#4B5563] mt-3 leading-relaxed">
                Parents never hunt for contacts—Principal, Wing HOD, Fee Management Office, and Class Teacher numbers live inside every student card.
              </p>
            </div>

            <div className="space-y-3 text-sm">
              <a
                href={`tel:${schoolSettings.principalPhone}`}
                className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-gray-200 hover:border-[#1A4F36] transition-colors group"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F3F6F4] text-[#1A4F36] group-hover:bg-[#1A4F36] group-hover:text-white flex items-center justify-center transition-colors">
                  <PhoneCall className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-[11px] font-bold uppercase text-[#4B5563]">Principal Office</span>
                  <span className="font-bold text-[#111827] tabular-nums">{schoolSettings.principalPhone}</span>
                </div>
              </a>

              <a
                href={`mailto:${schoolSettings.email}`}
                className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-gray-200 hover:border-[#1A4F36] transition-colors group"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F3F6F4] text-[#1A4F36] group-hover:bg-[#1A4F36] group-hover:text-white flex items-center justify-center transition-colors">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-[11px] font-bold uppercase text-[#4B5563]">Official Email</span>
                  <span className="font-bold text-[#111827]">{schoolSettings.email}</span>
                </div>
              </a>

              <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-white border border-gray-200">
                <div className="w-10 h-10 rounded-xl bg-[#F3F6F4] text-[#1A4F36] flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <span className="block text-[11px] font-bold uppercase text-[#4B5563]">Campus Address</span>
                  <span className="font-semibold text-[#111827] text-xs sm:text-sm">{schoolSettings.address}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white rounded-[28px] border border-gray-200 shadow-2xl p-6 sm:p-8">
            <h3 className="text-xl font-bold text-[#111827]">Admissions &amp; Campus Demo Request</h3>
            <p className="text-xs text-[#4B5563] mt-1">
              Test local inquiry handling right from the portal doorway.
            </p>

            {inquirySent && (
              <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                <span>Request recorded locally! Or jump straight into any live demo persona above.</span>
              </div>
            )}

            <form onSubmit={handleInquirySubmit} className="mt-5 space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-bold text-[#111827] mb-1.5">Parent / Administrator Name</label>
                  <input
                    type="text"
                    required
                    value={inquiryName}
                    onChange={(e) => setInquiryName(e.target.value)}
                    placeholder="e.g. Rakesh Sharma"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F9FAFB] border border-gray-200 focus:border-[#1A4F36] outline-none text-sm"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[#111827] mb-1.5">Mobile / Email</label>
                  <input
                    type="text"
                    required
                    value={inquiryContact}
                    onChange={(e) => setInquiryContact(e.target.value)}
                    placeholder="+91 98490 11223"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#F9FAFB] border border-gray-200 focus:border-[#1A4F36] outline-none text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block font-bold text-[#111827] mb-1.5">Message / Wing Inquiry</label>
                <textarea
                  rows={3}
                  required
                  value={inquiryNote}
                  onChange={(e) => setInquiryNote(e.target.value)}
                  placeholder="Looking for Class 5 admissions or School Portal rollout..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#F9FAFB] border border-gray-200 focus:border-[#1A4F36] outline-none text-sm"
                />
              </div>
              <motion.button
                whileHover={{ scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                type="submit"
                className="w-full sm:w-auto px-7 min-h-[46px] rounded-full bg-[#1A4F36] hover:bg-[#226244] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Send className="w-3.5 h-3.5 text-[#FFC857]" />
                <span>Send School Inquiry</span>
              </motion.button>
            </form>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* 9. DEEP FOREST FOOTER WITH KNOCKOUT DISPLAY BRANDING (#0A1A14)        */}
      {/* ===================================================================== */}
      <footer className="relative z-20 bg-[#0A1A14] text-white pt-16 pb-10 px-4 sm:px-6 lg:px-10 overflow-hidden">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 text-xs">
            <div className="md:col-span-2 space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#1A4F36] text-[#FFC857] flex items-center justify-center">
                  <School className="w-4 h-4" />
                </div>
                <span className="font-black text-lg tracking-tight">{schoolSettings.schoolName}</span>
              </div>
              <p className="text-white/65 max-w-md leading-relaxed">
                {schoolSettings.tagline} — Powered by ClassBridge K–10 Operating System on 100% Free-Tier Cloud &amp; Postgres RLS Architecture.
              </p>
            </div>

            <div className="space-y-2">
              <span className="font-bold uppercase tracking-widest text-[#FFC857] block mb-2">Role Entry</span>
              <button type="button" onClick={() => handleQuickEnter('student')} className="block text-white/75 hover:text-white cursor-pointer">Student Portal</button>
              <button type="button" onClick={() => handleQuickEnter('parent')} className="block text-white/75 hover:text-white cursor-pointer">Parent Portal</button>
              <button type="button" onClick={() => handleQuickEnter('teacher')} className="block text-white/75 hover:text-white cursor-pointer">Teacher Portal</button>
              <button type="button" onClick={() => handleQuickEnter('fee_dept')} className="block text-white/75 hover:text-white cursor-pointer">Fee Management</button>
            </div>

            <div className="space-y-2">
              <span className="font-bold uppercase tracking-widest text-[#FFC857] block mb-2">Governance</span>
              <button type="button" onClick={() => handleQuickEnter('hod', 'hod')} className="block text-white/75 hover:text-white cursor-pointer">Primary HOD (1–5)</button>
              <button type="button" onClick={() => handleQuickEnter('hod', 'hod_high')} className="block text-white/75 hover:text-white cursor-pointer">High School HOD (6–10)</button>
              <button type="button" onClick={() => handleQuickEnter('admin')} className="block text-white/75 hover:text-white cursor-pointer">Principal Console</button>
            </div>
          </div>

          {/* Giant Knockout Wordmark (OUTBOX Style Footer Signature) */}
          <div className="relative py-6 border-y border-white/10 text-center select-none overflow-hidden">
            <span className="block text-[10.5vw] lg:text-[8.5vw] font-black tracking-tighter leading-none text-white/95 hover:text-[#FFC857] transition-colors duration-500">
              CLASSBRIDGE.
            </span>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-white/55">
            <span>{schoolSettings.affiliationNo} • Academic Year {schoolSettings.academicYear}</span>
            <span>Zero Gateway Fees • Zero SMS Fees • Supabase RLS Ready</span>
          </div>
        </div>
      </footer>

      {/* ===================================================================== */}
      {/* MODAL A: SPRING SIGN-IN QUICK OVERLAY (FROM NAVBAR "SIGN IN")         */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {isSignInModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSignInModalOpen(false)}
            className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 12 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white text-[#111827] rounded-[28px] border border-gray-200 shadow-2xl p-6 sm:p-7 relative"
            >
              <button
                type="button"
                onClick={() => setIsSignInModalOpen(false)}
                aria-label="Close Sign-In Modal"
                className="absolute right-4 top-4 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-[#111827] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
              {renderAuthCardBody()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ===================================================================== */}
      {/* MODAL B: WANDERLY SPRING SPLIT 50/50 BENTO DETAIL MODAL               */}
      {/* ===================================================================== */}
      <AnimatePresence>
        {selectedHighlight && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedHighlight(null)}
            className="fixed inset-0 z-[60] bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.94, opacity: 0, y: 16 }}
              transition={{ type: 'spring', stiffness: 300, damping: 25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl bg-white text-[#111827] rounded-[28px] overflow-hidden shadow-2xl grid grid-cols-1 md:grid-cols-2"
            >
              <div className="h-60 md:h-auto relative">
                <img
                  src={selectedHighlight.image}
                  alt={selectedHighlight.title}
                  className="w-full h-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A1A14]/70 to-transparent" />
                <span className="absolute bottom-4 left-4 px-3 py-1 rounded-full bg-[#FFC857] text-[#0A1A14] text-[10px] font-extrabold uppercase tracking-wider">
                  {selectedHighlight.tag}
                </span>
              </div>

              <div className="p-6 sm:p-8 flex flex-col justify-between space-y-5 relative">
                <button
                  type="button"
                  onClick={() => setSelectedHighlight(null)}
                  aria-label="Close Highlight Details"
                  className="absolute right-4 top-4 w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 flex items-center justify-center text-[#111827] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>

                <div className="space-y-3 pr-6">
                  <span className="text-[11px] font-bold uppercase tracking-widest text-[#1A4F36]">
                    ClassBridge Module Spec
                  </span>
                  <h3 className="text-2xl font-bold text-[#111827] leading-tight">
                    {selectedHighlight.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
                    {selectedHighlight.description}
                  </p>
                  <ul className="space-y-2 pt-2 text-xs font-medium text-[#111827]">
                    {selectedHighlight.bullets.map((b) => (
                      <li key={b} className="flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-[#1A4F36] shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  type="button"
                  onClick={() => handleQuickEnter(selectedHighlight.roleTarget, selectedHighlight.roleSubKey)}
                  className="w-full min-h-[46px] rounded-full bg-[#1A4F36] hover:bg-[#226244] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <span>{selectedHighlight.roleLabel}</span>
                  <ArrowRight className="w-4 h-4 text-[#FFC857]" />
                </motion.button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
