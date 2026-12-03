import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, CreateBusRoutePayload } from '../context/AuthContext';
import { BusAttendanceStatus, BusRoute, BusTripShift } from '../types';
import { getActiveBusRoster, getBusShiftSummary } from '../lib/domainLogic';
import { BusLiveMap } from '../components/BusLiveMap';
import {
  Bus,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  LogOut,
  Navigation,
  PhoneCall,
  Play,
  Plus,
  Power,
  Radio,
  Search,
  Square,
  Trash2,
  UserPlus
} from 'lucide-react';

const STATUS_BADGE: Record<BusAttendanceStatus, { label: string; className: string }> = {
  pending: { label: 'Waiting', className: 'bg-[#F5F6F4] text-[#525E58] border-[#E5E7E4]' },
  boarded: { label: 'On Bus', className: 'bg-[#163829] text-white border-[#163829]' },
  dropped: { label: 'Dropped Safely', className: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]' },
  absent: { label: 'Absent', className: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]' },
  left_early: { label: 'Left Early', className: 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]' }
};

const STOP_COORDINATE_PRESETS = [
  { label: 'Jubilee Hills Checkpost', lat: 17.4289, lng: 78.4126 },
  { label: 'Madhapur Image Hospital', lat: 17.4418, lng: 78.3915 },
  { label: 'Hitech City Cyber Towers', lat: 17.4504, lng: 78.3812 },
  { label: 'Banjara Hills Road No. 12', lat: 17.4121, lng: 78.4424 },
  { label: 'Kondapur RTA Office', lat: 17.4622, lng: 78.3568 },
  { label: 'Gachibowli Stadium', lat: 17.4401, lng: 78.3489 },
  { label: 'Campus Square School Gate', lat: 17.4342, lng: 78.4041 }
];

export const BusPage: React.FC = () => {
  const {
    currentUser,
    students,
    invoices,
    busRoutes,
    busAssignments,
    busTrips,
    busAttendance,
    selectedChildId,
    setSelectedChildId,
    isStudentInScope,
    addBusRoute,
    updateBusRoute,
    assignStudentToBus,
    toggleStudentBusFacility,
    startBusTrip,
    updateBusLivePosition,
    completeBusTrip,
    markBusAttendance,
    bulkMarkStopDropped,
    markStudentLeftEarly
  } = useAuth();

  const today = new Date().toISOString().split('T')[0];
  const role = currentUser.role;
  const isFamily = role === 'parent' || role === 'student';
  const isBusStaff = role === 'bus_staff';
  const isAdmin = role === 'admin';
  const isTeacherOrHod = role === 'teacher' || role === 'hod';

  const defaultTab = isBusStaff
    ? 'attendance'
    : isFamily
    ? 'my-bus'
    : isAdmin
    ? 'fleet'
    : isTeacherOrHod
    ? 'left-early'
    : 'routes';

  const [activeTab, setActiveTab] = useState<string>(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [role]);

  useEffect(() => {
    setConfirmOptOutOpen(false);
    setOptOutReason('');
  }, [selectedChildId]);

  // Shared UI states
  const [copiedPhone, setCopiedPhone] = useState<string | null>(null);
  const [routeSearch, setRouteSearch] = useState('');
  const [previewRouteId, setPreviewRouteId] = useState<string>(busRoutes[0]?.id || 'bus-14');

  // Bus Staff / Admin attendance workspace states
  const [selectedBusId, setSelectedBusId] = useState<string>(currentUser.assignedBusId || busRoutes[0]?.id || 'bus-14');
  const [selectedShift, setSelectedShift] = useState<BusTripShift>('evening');
  const [statusFilter, setStatusFilter] = useState<'all' | BusAttendanceStatus>('all');
  const [stopFilter, setStopFilter] = useState<string>('all');
  const [riderSearch, setRiderSearch] = useState('');
  const [showAddRiderPanel, setShowAddRiderPanel] = useState(false);
  const [addRiderSearch, setAddRiderSearch] = useState('');
  const [addRiderStopId, setAddRiderStopId] = useState<string>('');
  const [riderAddedBanner, setRiderAddedBanner] = useState<string | null>(null);

  // Live Phone GPS + Wake Lock + Demo Simulation
  const [gpsSharingActive, setGpsSharingActive] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [simulatingTripId, setSimulatingTripId] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const simStepRef = useRef<number>(0);

  // Parent Opt-Out / Opt-In controls
  const [confirmOptOutOpen, setConfirmOptOutOpen] = useState(false);
  const [optOutReason, setOptOutReason] = useState('');
  const [reEnableBusId, setReEnableBusId] = useState<string>(busRoutes[0]?.id || 'bus-14');
  const [reEnableStopId, setReEnableStopId] = useState<string>(busRoutes[0]?.stops[0]?.id || '');

  // Teacher Left Early controls
  const [earlySearch, setEarlySearch] = useState('');
  const [earlyTargetId, setEarlyTargetId] = useState<string | null>(null);
  const [earlyNote, setEarlyNote] = useState('Picked up early by guardian');

  // Admin Roster & New Route Builder
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterFilterBus, setRosterFilterBus] = useState<'all' | 'non_bus' | string>('all');
  const [showAddRouteForm, setShowAddRouteForm] = useState(false);
  const [newBusNumber, setNewBusNumber] = useState('');
  const [newRegNo, setNewRegNo] = useState('');
  const [newRouteName, setNewRouteName] = useState('');
  const [newCapacity, setNewCapacity] = useState(40);
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('');
  const [newAttendantName, setNewAttendantName] = useState('');
  const [newAttendantPhone, setNewAttendantPhone] = useState('');
  const [newAnnualFee, setNewAnnualFee] = useState(18000);
  const [newStops, setNewStops] = useState<
    Array<{ stopName: string; pickupTime: string; dropTime: string; lat: number; lng: number }>
  >([
    { stopName: 'Miyapur X Roads', pickupTime: '07:15 AM', dropTime: '04:40 PM', lat: 17.4968, lng: 78.3614 },
    { stopName: 'Kukatpally JNTU', pickupTime: '07:32 AM', dropTime: '04:22 PM', lat: 17.4933, lng: 78.3914 },
    { stopName: 'Campus Square School Gate', pickupTime: '08:10 AM', dropTime: '03:45 PM', lat: 17.4342, lng: 78.4041 }
  ]);
  const [routeCreateBanner, setRouteCreateBanner] = useState<string | null>(null);

  const handleCopyPhone = (key: string, phone: string) => {
    navigator.clipboard?.writeText(phone).catch(() => undefined);
    setCopiedPhone(key);
    setTimeout(() => setCopiedPhone(null), 1800);
  };

  // Cleanup GPS watch & Wake Lock on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      wakeLockRef.current?.release().catch(() => undefined);
    };
  }, []);

  // Demo Route Movement Simulation loop (for desktop demo testing)
  useEffect(() => {
    if (!simulatingTripId) return;
    const trip = busTrips.find(t => t.id === simulatingTripId);
    const route = trip ? busRoutes.find(r => r.id === trip.busId) : undefined;
    if (!trip || trip.status !== 'in_progress' || !route || route.stops.length < 2) {
      setSimulatingTripId(null);
      return;
    }

    const orderedStops = trip.shift === 'morning' ? route.stops : [...route.stops].reverse();
    const timer = window.setInterval(() => {
      const totalSegments = orderedStops.length - 1;
      const step = simStepRef.current;
      const segIdx = Math.floor(step / 4) % totalSegments;
      const t = (step % 4) / 4;
      const fromStop = orderedStops[segIdx];
      const toStop = orderedStops[segIdx + 1];
      const lat = fromStop.lat + (toStop.lat - fromStop.lat) * t;
      const lng = fromStop.lng + (toStop.lng - fromStop.lng) * t;
      updateBusLivePosition(trip.id, lat, lng, 26 + (step % 7), 120);
      simStepRef.current = step + 1;
    }, 2500);

    return () => window.clearInterval(timer);
  }, [simulatingTripId, busTrips, busRoutes]);

  const stopPhoneGps = () => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    wakeLockRef.current?.release().catch(() => undefined);
    wakeLockRef.current = null;
    setGpsSharingActive(false);
  };

  const startPhoneGpsForTrip = async (tripId: string) => {
    setGpsError(null);
    if (!navigator.geolocation) {
      setGpsError('Browser geolocation is unavailable on this device. Use Demo Simulate Movement instead.');
      return;
    }

    try {
      const navWithWakeLock = navigator as Navigator & {
        wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
      };
      if (navWithWakeLock.wakeLock) {
        wakeLockRef.current = await navWithWakeLock.wakeLock.request('screen');
      }
    } catch {
      // Screen Wake Lock is progressive enhancement; GPS continues without it
    }

    const id = navigator.geolocation.watchPosition(
      pos => {
        const speedKmh = pos.coords.speed ? Math.round(pos.coords.speed * 3.6) : 24;
        updateBusLivePosition(
          tripId,
          pos.coords.latitude,
          pos.coords.longitude,
          speedKmh,
          pos.coords.heading ?? undefined
        );
      },
      err => {
        setGpsError(`GPS permission/signal issue (${err.message}). Keep screen open or use Simulate Movement.`);
        stopPhoneGps();
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
    watchIdRef.current = id;
    setGpsSharingActive(true);
  };

  // Active Bus & Attendance data for Bus Staff / Admin checklist
  const activeBus = useMemo(
    () => busRoutes.find(b => b.id === (isBusStaff ? currentUser.assignedBusId || 'bus-14' : selectedBusId)) || busRoutes[0],
    [busRoutes, isBusStaff, currentUser.assignedBusId, selectedBusId]
  );

  useEffect(() => {
    if (activeBus?.stops[0]?.id) {
      setAddRiderStopId(prev =>
        activeBus.stops.some(st => st.id === prev) ? prev : activeBus.stops[0].id
      );
    }
  }, [activeBus]);

  const candidateRiders = useMemo(() => {
    if (!activeBus) return [];
    const q = addRiderSearch.trim().toLowerCase();
    const assignByStudent = new Map(busAssignments.map(a => [a.studentId, a]));
    return students
      .filter(stu => {
        const assign = assignByStudent.get(stu.id);
        const alreadyOnThisBus = Boolean(assign?.usesBus && assign.busId === activeBus.id);
        if (alreadyOnThisBus) return false;
        if (!q) return !assign?.usesBus;
        return (
          stu.fullName.toLowerCase().includes(q) ||
          stu.admissionNo.toLowerCase().includes(q) ||
          `${stu.className}-${stu.sectionName}`.toLowerCase().includes(q)
        );
      })
      .slice(0, 8);
  }, [students, busAssignments, activeBus, addRiderSearch]);

  const activeTrip = useMemo(
    () => busTrips.find(t => t.busId === activeBus?.id && t.tripDate === today && t.shift === selectedShift),
    [busTrips, activeBus, today, selectedShift]
  );

  const activeBusRoster = useMemo(
    () => (activeBus ? getActiveBusRoster(students, busAssignments, activeBus.id) : []),
    [students, busAssignments, activeBus]
  );

  const activeBusSummary = useMemo(
    () =>
      getBusShiftSummary(
        activeBusRoster.map(r => r.student.id),
        busAttendance,
        today,
        selectedShift
      ),
    [activeBusRoster, busAttendance, today, selectedShift]
  );

  const attendanceByStudent = useMemo(() => {
    const map = new Map<string, (typeof busAttendance)[number]>();
    for (const r of busAttendance) {
      if (r.attDate === today && r.shift === selectedShift) {
        map.set(r.studentId, r);
      }
    }
    return map;
  }, [busAttendance, today, selectedShift]);

  const stopById = useMemo(() => {
    const map = new Map<string, BusRoute['stops'][number]>();
    for (const route of busRoutes) {
      for (const st of route.stops) {
        map.set(st.id, st);
      }
    }
    return map;
  }, [busRoutes]);

  const filteredBusChecklist = useMemo(() => {
    const q = riderSearch.trim().toLowerCase();
    return activeBusRoster
      .filter(({ student, assignment }) => {
        const rec = attendanceByStudent.get(student.id);
        const status: BusAttendanceStatus = rec?.status ?? 'pending';
        if (statusFilter !== 'all' && status !== statusFilter) return false;
        if (stopFilter !== 'all' && assignment.stopId !== stopFilter) return false;
        if (q) {
          const stopName = assignment.stopId ? stopById.get(assignment.stopId)?.stopName.toLowerCase() || '' : '';
          return (
            student.fullName.toLowerCase().includes(q) ||
            student.admissionNo.toLowerCase().includes(q) ||
            `${student.className}-${student.sectionName}`.toLowerCase().includes(q) ||
            stopName.includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        const orderA = a.assignment.stopId ? stopById.get(a.assignment.stopId)?.stopOrder ?? 99 : 99;
        const orderB = b.assignment.stopId ? stopById.get(b.assignment.stopId)?.stopOrder ?? 99 : 99;
        return orderA - orderB || a.student.fullName.localeCompare(b.student.fullName);
      });
  }, [activeBusRoster, attendanceByStudent, statusFilter, stopFilter, riderSearch, stopById]);

  // Parent / Student active child context
  const parentChildren = useMemo(
    () => students.filter(s => currentUser.childrenIds?.includes(s.id)),
    [students, currentUser.childrenIds]
  );

  const activeChild = useMemo(() => {
    const targetId = role === 'student' ? currentUser.linkedStudentId : selectedChildId;
    return students.find(s => s.id === targetId) || parentChildren[0] || students[0];
  }, [students, role, currentUser.linkedStudentId, selectedChildId, parentChildren]);

  const childAssignment = useMemo(
    () => busAssignments.find(a => a.studentId === activeChild?.id),
    [busAssignments, activeChild]
  );

  const childBus = useMemo(
    () => (childAssignment?.busId ? busRoutes.find(b => b.id === childAssignment.busId) : undefined),
    [busRoutes, childAssignment]
  );

  const childStop = useMemo(
    () => (childAssignment?.stopId ? stopById.get(childAssignment.stopId) : undefined),
    [stopById, childAssignment]
  );

  const childTripsToday = useMemo(
    () => (childBus ? busTrips.filter(t => t.busId === childBus.id && t.tripDate === today) : []),
    [busTrips, childBus, today]
  );

  const childLiveOrLatestTrip = useMemo(
    () =>
      childTripsToday.find(t => t.status === 'in_progress') ||
      childTripsToday.find(t => t.shift === 'evening') ||
      childTripsToday.find(t => t.shift === 'morning'),
    [childTripsToday]
  );

  const childMorningAtt = useMemo(
    () => busAttendance.find(a => a.studentId === activeChild?.id && a.attDate === today && a.shift === 'morning'),
    [busAttendance, activeChild, today]
  );

  const childEveningAtt = useMemo(
    () => busAttendance.find(a => a.studentId === activeChild?.id && a.attDate === today && a.shift === 'evening'),
    [busAttendance, activeChild, today]
  );

  const childInvoice = useMemo(
    () => invoices.find(i => i.studentId === activeChild?.id),
    [invoices, activeChild]
  );

  // Route directory filter
  const filteredRoutes = useMemo(() => {
    const q = routeSearch.trim().toLowerCase();
    if (!q) return busRoutes;
    return busRoutes.filter(
      r =>
        r.busNumber.toLowerCase().includes(q) ||
        r.routeName.toLowerCase().includes(q) ||
        r.driverName.toLowerCase().includes(q) ||
        r.stops.some(st => st.stopName.toLowerCase().includes(q))
    );
  }, [busRoutes, routeSearch]);

  const handleCreateBusRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBusNumber.trim() || !newRouteName.trim() || !newDriverName.trim() || !newDriverPhone.trim()) {
      return;
    }
    const payload: CreateBusRoutePayload = {
      busNumber: newBusNumber,
      registrationNo: newRegNo || `TS-09-UB-${Math.floor(1000 + Math.random() * 8999)}`,
      routeName: newRouteName,
      capacity: newCapacity,
      driverName: newDriverName,
      driverPhone: newDriverPhone,
      attendantName: newAttendantName || newDriverName,
      attendantPhone: newAttendantPhone || newDriverPhone,
      annualFee: newAnnualFee,
      stops: newStops.filter(s => s.stopName.trim().length > 0)
    };
    const created = addBusRoute(payload);
    setPreviewRouteId(created.id);
    setSelectedBusId(created.id);
    setRouteCreateBanner(`Added ${created.busNumber} (${created.routeName}) — now visible across all roles.`);
    setShowAddRouteForm(false);
    setNewBusNumber('');
    setNewRegNo('');
    setNewRouteName('');
    setNewDriverName('');
    setNewDriverPhone('');
    setNewAttendantName('');
    setNewAttendantPhone('');
    setTimeout(() => setRouteCreateBanner(null), 5000);
  };

  // Tabs definition per role
  const tabs: Array<{ id: string; label: string }> = isBusStaff
    ? [
        { id: 'attendance', label: 'Bus Attendance & Trip' },
        { id: 'routes', label: 'All Bus Routes' }
      ]
    : isFamily
    ? [
        { id: 'my-bus', label: 'Live Bus & Child Status' },
        { id: 'routes', label: 'All Bus Routes' }
      ]
    : isAdmin
    ? [
        { id: 'fleet', label: 'Live Fleet & Attendance' },
        { id: 'routes', label: 'All Bus Routes & Add Route' },
        { id: 'roster', label: 'Student Bus Roster' }
      ]
    : isTeacherOrHod
    ? [
        { id: 'left-early', label: 'Left Early & Class Riders' },
        { id: 'routes', label: 'All Bus Routes' }
      ]
    : [
        { id: 'fee-sync', label: 'Transport Fee Summary' },
        { id: 'routes', label: 'All Bus Routes' }
      ];

  const renderChildHeadline = () => {
    if (!childAssignment?.usesBus || !childBus) {
      return {
        tone: 'bg-[#F5F6F4] border-[#E5E7E4] text-[#111915]',
        badge: 'Bus Facility Turned Off',
        headline: `${activeChild.fullName} is opted out of school bus transport`,
        detail: 'Transport fee has been deducted/excluded from the active fee account.'
      };
    }

    if (childEveningAtt?.status === 'left_early') {
      return {
        tone: 'bg-[#FFFBEB] border-[#FDE68A] text-[#78350F]',
        badge: 'Left School Early',
        headline: `${activeChild.fullName} left school early today`,
        detail: `${childEveningAtt.note || 'Early departure recorded'} • Evening bus pickup automatically skipped.`
      };
    }

    const liveTrip = childTripsToday.find(t => t.status === 'in_progress');
    if (liveTrip) {
      const activeAtt = liveTrip.shift === 'morning' ? childMorningAtt : childEveningAtt;
      if (activeAtt?.status === 'boarded') {
        return {
          tone: 'bg-[#12291F] border-[#214E3A] text-white',
          badge: `${childBus.busNumber} • On Board Now`,
          headline: `${activeChild.fullName} is currently on ${childBus.busNumber}`,
          detail: `${liveTrip.shift === 'morning' ? 'Morning pickup' : 'Evening drop'} in progress toward ${
            liveTrip.shift === 'morning' ? 'Campus Square School Gate' : childStop?.stopName || 'assigned stop'
          }.`
        };
      }
      if (activeAtt?.status === 'dropped') {
        return {
          tone: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]',
          badge: 'Dropped Safely',
          headline: `${activeChild.fullName} was dropped safely`,
          detail: `${childBus.busNumber} completed drop at ${childStop?.stopName || 'stop'}.`
        };
      }
      if (activeAtt?.status === 'absent') {
        return {
          tone: 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]',
          badge: 'Marked Absent on Bus',
          headline: `${activeChild.fullName} did not board ${childBus.busNumber}`,
          detail: `Marked absent for today's ${liveTrip.shift} trip by ${activeAtt.markedByName}.`
        };
      }
      return {
        tone: 'bg-[#163829] border-[#214E3A] text-white',
        badge: `${childBus.busNumber} • Trip Started`,
        headline: `${childBus.busNumber} is en route (${liveTrip.shift === 'morning' ? 'Morning Pickup' : 'Evening Drop'})`,
        detail: `Waiting for boarding at ${childStop?.stopName || 'assigned stop'} (${
          liveTrip.shift === 'morning' ? childStop?.pickupTime : childStop?.dropTime
        }).`
      };
    }

    if (childEveningAtt?.status === 'dropped') {
      return {
        tone: 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]',
        badge: 'Evening Drop Completed',
        headline: `${activeChild.fullName} reached ${childStop?.stopName || 'home stop'} safely`,
        detail: `${childBus.busNumber} completed today's evening drop.`
      };
    }

    return {
      tone: 'bg-white border-[#E5E7E4] text-[#111915]',
      badge: `${childBus.busNumber} • Scheduled`,
      headline: `${childBus.busNumber} has not started the active trip yet`,
      detail: `Pickup: ${childStop?.pickupTime || '07:40 AM'} • Drop: ${childStop?.dropTime || '04:15 PM'} at ${
        childStop?.stopName || 'Assigned Stop'
      }.`
    };
  };

  return (
    <div className="space-y-6 text-left">
      {/* Header + Tabs */}
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-[#F1ECE3]">
                {isBusStaff
                  ? `${activeBus?.busNumber || 'BUS'} Attendant Desk`
                  : isFamily
                  ? 'Transport & Live Bus'
                  : 'Fleet & Bus Management'}
              </span>
              <span className="text-xs text-[#525E58] font-medium">
                {isBusStaff
                  ? 'Morning pickup, evening drop, absent & left-early checklist'
                  : 'Free-tier live tracking, route directory & attendance'}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#111915] tracking-tight">
              {isBusStaff ? `${activeBus?.routeName || 'School Bus Attendance'}` : 'School Bus & Live Tracking'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Parent Multi-Child Switcher */}
            {role === 'parent' && parentChildren.length > 1 && (
              <div className="inline-flex items-center p-1 rounded-xl bg-white border border-[#E5E7E4]">
                {parentChildren.map(child => {
                  const selected = child.id === activeChild.id;
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() => setSelectedChildId(child.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        selected ? 'bg-[#163829] text-white' : 'text-[#525E58] hover:text-[#111915]'
                      }`}
                    >
                      {child.fullName.split(' ')[0]} ({child.className}-{child.sectionName})
                    </button>
                  );
                })}
              </div>
            )}

            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('routes');
                  setShowAddRouteForm(true);
                }}
                className="h-10 px-4 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer btn-tactile"
              >
                <Plus className="w-4 h-4" />
                Add New Bus Route
              </button>
            )}
          </div>
        </div>

        {/* Clean Underline Tab Bar */}
        <div className="flex items-center gap-1 border-b border-[#E5E7E4] overflow-x-auto">
          {tabs.map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#163829] text-[#111915]'
                    : 'border-transparent text-[#525E58] hover:text-[#111915]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {routeCreateBanner && (
        <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] px-4 py-3 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{routeCreateBanner}</span>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB: PARENT & STUDENT — LIVE BUS & CHILD STATUS                       */}
      {/* ===================================================================== */}
      {activeTab === 'my-bus' && isFamily && (
        <div className="space-y-6">
          {(() => {
            const statusBanner = renderChildHeadline();
            return (
              <div className={`rounded-2xl border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${statusBanner.tone}`}>
                <div className="space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/15 border border-current/20">
                    <Bus className="w-3.5 h-3.5" />
                    {statusBanner.badge}
                  </span>
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight">{statusBanner.headline}</h2>
                  <p className="text-xs opacity-85">{statusBanner.detail}</p>
                </div>
                {childBus && childAssignment?.usesBus && (
                  <a
                    href={`tel:${childBus.driverPhone.replace(/\s+/g, '')}`}
                    className="h-10 px-4 rounded-xl bg-[#F1ECE3] text-[#12291F] hover:bg-white text-xs font-bold inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
                  >
                    <PhoneCall className="w-4 h-4" />
                    Call Driver ({childBus.driverPhone})
                  </a>
                )}
              </div>
            );
          })()}

          {!childAssignment?.usesBus || !childBus ? (
            <div className="halden-surface rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-[#111915]">Bus Facility is Currently Off</h3>
                  <p className="text-xs text-[#525E58] mt-1">
                    {activeChild.fullName} is not included in daily morning/evening bus attendance checklists, and the transport fee is excluded.
                  </p>
                </div>
                <span className="px-3 py-1.5 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] text-xs font-bold text-[#525E58] tabular-nums">
                  Transport Fee: ₹0
                </span>
              </div>

              {role === 'parent' && (
                <div className="pt-4 border-t border-[#E5E7E4] space-y-3">
                  <p className="text-xs font-semibold text-[#111915]">Need school transport again? Select a route & stop to opt in:</p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      aria-label="Select bus route"
                      value={reEnableBusId}
                      onChange={e => {
                        const nextBusId = e.target.value;
                        setReEnableBusId(nextBusId);
                        const route = busRoutes.find(r => r.id === nextBusId);
                        setReEnableStopId(route?.stops[0]?.id || '');
                      }}
                      className="h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs font-medium text-[#111915]"
                    >
                      {busRoutes.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.busNumber} — {r.routeName}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Select boarding stop"
                      value={reEnableStopId}
                      onChange={e => setReEnableStopId(e.target.value)}
                      className="h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs font-medium text-[#111915]"
                    >
                      {(busRoutes.find(r => r.id === reEnableBusId)?.stops || [])
                        .slice(0, -1)
                        .map(st => (
                          <option key={st.id} value={st.id}>
                            {st.stopName} ({st.pickupTime})
                          </option>
                        ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => toggleStudentBusFacility(activeChild.id, true, undefined, reEnableBusId, reEnableStopId)}
                      className="h-10 px-4 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer btn-tactile"
                    >
                      <Power className="w-4 h-4" />
                      Turn On Bus Facility
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Map + Stop Sequence */}
              <div className="lg:col-span-7 space-y-4">
                <BusLiveMap
                  route={childBus}
                  trip={childLiveOrLatestTrip}
                  highlightStopId={childStop?.id}
                  heightClass="h-[340px] sm:h-[400px]"
                />

                <div className="halden-surface rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111915]">Route Stops & Timings ({childBus.busNumber})</h3>
                    <span className="text-[11px] font-medium text-[#525E58] tabular-nums">
                      {childLiveOrLatestTrip?.lastPingAt
                        ? `Last GPS ping: ${new Date(childLiveOrLatestTrip.lastPingAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                        : 'Scheduled timings'}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {childBus.stops.map(stop => {
                      const isMine = stop.id === childStop?.id;
                      return (
                        <div
                          key={stop.id}
                          className={`flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-xs ${
                            isMine ? 'bg-[#FFFBEB] border-[#FDE68A]' : 'bg-[#F5F6F4] border-[#E5E7E4]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 ${
                                isMine ? 'bg-[#B45309] text-white' : 'bg-[#12291F] text-white'
                              }`}
                            >
                              {stop.stopOrder}
                            </span>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#111915] truncate">
                                {stop.stopName}
                                {isMine && <span className="ml-2 text-[10px] font-bold text-[#B45309]">(Your Stop)</span>}
                              </p>
                            </div>
                          </div>
                          <div className="text-right text-[11px] text-[#525E58] tabular-nums shrink-0">
                            <span className="font-semibold text-[#111915]">AM {stop.pickupTime}</span>
                            <span className="mx-1.5 text-[#D1D5DB]">|</span>
                            <span>PM {stop.dropTime}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right Details Rail */}
              <div className="lg:col-span-5 space-y-4">
                {/* Today's Child Bus Attendance */}
                <div className="halden-surface rounded-2xl p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111915]">Today&apos;s Bus Attendance</h3>
                    <span className="text-[11px] font-medium text-[#525E58] tabular-nums">{today}</span>
                  </div>

                  <div className="space-y-3">
                    {[
                      { label: 'Morning Pickup (Home → School)', rec: childMorningAtt, time: childStop?.pickupTime || '07:42 AM' },
                      { label: 'Evening Drop (School → Home)', rec: childEveningAtt, time: childStop?.dropTime || '04:12 PM' }
                    ].map(slot => {
                      const status = slot.rec?.status || 'pending';
                      const badge = STATUS_BADGE[status];
                      return (
                        <div key={slot.label} className="p-3.5 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-[#111915]">{slot.label}</p>
                            <p className="text-[11px] text-[#525E58] tabular-nums">
                              Scheduled {slot.time}
                              {slot.rec?.note ? ` • ${slot.rec.note}` : ''}
                            </p>
                            {slot.rec?.markedByName && (
                              <p className="text-[10px] text-[#525E58]">Updated by {slot.rec.markedByName}</p>
                            )}
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border shrink-0 ${badge.className}`}>
                            {badge.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bus Driver & Vehicle Info */}
                <div className="halden-surface rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-bold text-[#111915]">Bus & Driver Details</h3>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4]">
                      <p className="text-[11px] text-[#525E58]">Bus & Plate</p>
                      <p className="font-bold text-[#111915] mt-0.5">{childBus.busNumber}</p>
                      <p className="text-[11px] text-[#525E58] tabular-nums">{childBus.registrationNo}</p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4]">
                      <p className="text-[11px] text-[#525E58]">Assigned Stop</p>
                      <p className="font-bold text-[#111915] mt-0.5 truncate">{childStop?.stopName || 'Main Gate'}</p>
                      <p className="text-[11px] text-[#525E58] tabular-nums">{childStop?.pickupTime || '07:42 AM'}</p>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-xl bg-[#F1ECE3] border border-[#DCD2C0] flex items-center justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-semibold text-[#6E5A44]">Driver Contact</p>
                      <p className="text-sm font-bold text-[#12291F]">{childBus.driverName}</p>
                      <p className="text-xs font-semibold text-[#163829] tabular-nums">{childBus.driverPhone}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleCopyPhone('driver', childBus.driverPhone)}
                        className="h-9 px-3 rounded-xl bg-white border border-[#DCD2C0] text-[#12291F] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedPhone === 'driver' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedPhone === 'driver' ? 'Copied' : 'Copy'}
                      </button>
                      <a
                        href={`tel:${childBus.driverPhone.replace(/\s+/g, '')}`}
                        className="h-9 px-3 rounded-xl bg-[#163829] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        Call
                      </a>
                    </div>
                  </div>

                  <div className="text-xs text-[#525E58] flex items-center justify-between pt-1">
                    <span>Bus Attendant: <strong className="text-[#111915]">{childBus.attendantName}</strong></span>
                    <span className="tabular-nums">{childBus.attendantPhone}</span>
                  </div>
                </div>

                {/* Bus Fee Card */}
                <div className="halden-surface rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#111915] inline-flex items-center gap-2">
                      <CreditCard className="w-4 h-4 text-[#163829]" />
                      Bus Fee Status
                    </h3>
                    <span className="text-sm font-bold text-[#111915] tabular-nums">
                      ₹{(childInvoice?.transportFeeAmount ?? childBus.annualFee).toLocaleString('en-IN')}/yr
                    </span>
                  </div>
                  <p className="text-xs text-[#525E58]">
                    Included under <strong>Annual Transport Facility</strong> in invoice{' '}
                    <span className="font-semibold text-[#111915] tabular-nums">{childInvoice?.invoiceNo || 'Active'}</span>{' '}
                    (Balance: ₹{(childInvoice?.balanceAmount ?? 0).toLocaleString('en-IN')}).
                  </p>
                  <Link
                    to="/fees"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#163829] hover:underline"
                  >
                    Open Fees &amp; Receipts →
                  </Link>
                </div>

                {/* Parent Opt-Out Control */}
                {role === 'parent' && (
                  <div className="halden-surface rounded-2xl p-5 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <h3 className="text-sm font-bold text-[#111915]">Do not need the school bus?</h3>
                        <p className="text-xs text-[#525E58] mt-0.5">
                          Turn off bus facility to stop pickup/drop attendance and adjust transport charges.
                        </p>
                      </div>
                      {!confirmOptOutOpen && (
                        <button
                          type="button"
                          onClick={() => setConfirmOptOutOpen(true)}
                          className="h-9 px-3.5 rounded-xl border border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] text-xs font-bold shrink-0 cursor-pointer hover:bg-[#FEE2E2]"
                        >
                          Turn Off Bus
                        </button>
                      )}
                    </div>

                    {confirmOptOutOpen && (
                      <div className="pt-3 border-t border-[#E5E7E4] space-y-3">
                        <input
                          type="text"
                          value={optOutReason}
                          onChange={e => setOptOutReason(e.target.value)}
                          placeholder="Reason (e.g., Own family car pickup)"
                          className="w-full h-9 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs text-[#111915]"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              toggleStudentBusFacility(activeChild.id, false, optOutReason || 'Parent turned off bus facility');
                              setConfirmOptOutOpen(false);
                              setOptOutReason('');
                            }}
                            className="h-9 px-4 rounded-xl bg-[#991B1B] hover:bg-[#7F1D1D] text-white text-xs font-bold cursor-pointer"
                          >
                            Confirm Turn Off
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmOptOutOpen(false)}
                            className="h-9 px-3 rounded-xl border border-[#E5E7E4] text-xs font-semibold text-[#525E58] cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB: BUS STAFF ATTENDANCE OR ADMIN LIVE FLEET                         */}
      {/* ===================================================================== */}
      {((activeTab === 'attendance' && isBusStaff) || (activeTab === 'fleet' && isAdmin)) && activeBus && (
        <div className="space-y-6">
          {/* Admin Bus Selector + Multi-Bus Fleet Map */}
          {isAdmin && (
            <div className="space-y-4">
              <BusLiveMap
                allRoutes={busRoutes}
                allTrips={busTrips.filter(t => t.tripDate === today)}
                heightClass="h-[300px]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {busRoutes.map(r => {
                  const rTrip = busTrips.find(t => t.busId === r.id && t.tripDate === today && t.shift === selectedShift);
                  const rCount = getActiveBusRoster(students, busAssignments, r.id).length;
                  const selected = r.id === activeBus.id;
                  return (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        setSelectedBusId(r.id);
                        setStopFilter('all');
                      }}
                      className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer ${
                        selected
                          ? 'bg-[#12291F] text-white border-[#214E3A]'
                          : 'bg-white text-[#111915] border-[#E5E7E4] hover:border-[#C7D0CA]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold">{r.busNumber}</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            rTrip?.status === 'in_progress'
                              ? 'bg-[#4ADE80]/20 text-[#86EFAC]'
                              : selected
                              ? 'bg-white/10 text-[#E6DEC8]'
                              : 'bg-[#F5F6F4] text-[#525E58]'
                          }`}
                        >
                          {rTrip?.status === 'in_progress' ? 'LIVE' : rTrip?.status || 'Scheduled'}
                        </span>
                      </div>
                      <p className={`text-xs font-semibold mt-1.5 truncate ${selected ? 'text-[#F1ECE3]' : 'text-[#111915]'}`}>
                        {r.routeName}
                      </p>
                      <p className={`text-[11px] mt-1 tabular-nums ${selected ? 'text-[#DCE3DF]' : 'text-[#525E58]'}`}>
                        {rCount} riders • {r.driverName}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Trip Control Bar */}
          <div className="halden-surface rounded-2xl p-5 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-bold text-[#111915]">
                    {activeBus.busNumber} • {selectedShift === 'morning' ? 'Morning Pickup' : 'Evening Drop'}
                  </h2>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      activeTrip?.status === 'in_progress'
                        ? 'bg-[#163829] text-white'
                        : activeTrip?.status === 'completed'
                        ? 'bg-[#ECFDF5] text-[#065F46]'
                        : 'bg-[#F5F6F4] text-[#525E58]'
                    }`}
                  >
                    {activeTrip?.status === 'in_progress'
                      ? 'Trip Live'
                      : activeTrip?.status === 'completed'
                      ? 'Completed Today'
                      : 'Not Started'}
                  </span>
                </div>
                <p className="text-xs text-[#525E58]">
                  Driver: {activeBus.driverName} ({activeBus.driverPhone}) • Attendant: {activeBus.attendantName}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Morning / Evening Shift Switch */}
                <div className="inline-flex p-1 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4]">
                  {(['morning', 'evening'] as BusTripShift[]).map(shift => (
                    <button
                      key={shift}
                      type="button"
                      onClick={() => setSelectedShift(shift)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                        selectedShift === shift ? 'bg-[#163829] text-white' : 'text-[#525E58] hover:text-[#111915]'
                      }`}
                    >
                      {shift === 'morning' ? 'Morning Pickup' : 'Evening Drop'}
                    </button>
                  ))}
                </div>

                {activeTrip?.status !== 'in_progress' ? (
                  <button
                    type="button"
                    onClick={() => {
                      const started = startBusTrip(activeBus.id, selectedShift);
                      if (isBusStaff) {
                        setSimulatingTripId(started.id);
                      }
                    }}
                    className="h-10 px-4 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-bold inline-flex items-center gap-2 cursor-pointer btn-tactile"
                  >
                    <Play className="w-4 h-4" />
                    Start {selectedShift === 'morning' ? 'Morning Pickup' : 'Evening Drop'}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        gpsSharingActive ? stopPhoneGps() : startPhoneGpsForTrip(activeTrip.id)
                      }
                      className={`h-10 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                        gpsSharingActive
                          ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#065F46]'
                          : 'bg-white border-[#D1D5DB] text-[#111915]'
                      }`}
                    >
                      <Radio className="w-3.5 h-3.5" />
                      {gpsSharingActive ? 'Phone GPS Live' : 'Share Phone GPS'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setSimulatingTripId(prev => (prev === activeTrip.id ? null : activeTrip.id))
                      }
                      className={`h-10 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer ${
                        simulatingTripId === activeTrip.id
                          ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'
                          : 'bg-white border-[#D1D5DB] text-[#111915]'
                      }`}
                    >
                      <Navigation className="w-3.5 h-3.5" />
                      {simulatingTripId === activeTrip.id ? 'Stop Demo Sim' : 'Simulate Movement'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        stopPhoneGps();
                        setSimulatingTripId(null);
                        completeBusTrip(activeTrip.id);
                      }}
                      className="h-10 px-4 rounded-xl bg-[#12291F] hover:bg-[#163829] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5" />
                      End Trip
                    </button>
                  </>
                )}
              </div>
            </div>

            {gpsError && (
              <div className="rounded-xl bg-[#FFFBEB] border border-[#FDE68A] px-3.5 py-2.5 text-xs text-[#92400E]">
                {gpsError}
              </div>
            )}

            {/* Clarity Counters */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
              {[
                { label: 'Total Riders', value: activeBusSummary.total, filter: 'all' as const, highlight: 'bg-[#F5F6F4] text-[#111915]' },
                { label: 'On Bus Now', value: activeBusSummary.onBusCount, filter: 'boarded' as const, highlight: 'bg-[#163829] text-white' },
                { label: 'Waiting', value: activeBusSummary.pending, filter: 'pending' as const, highlight: 'bg-[#F5F6F4] text-[#111915]' },
                { label: 'Dropped', value: activeBusSummary.dropped, filter: 'dropped' as const, highlight: 'bg-[#ECFDF5] text-[#065F46]' },
                { label: 'Absent', value: activeBusSummary.absent, filter: 'absent' as const, highlight: 'bg-[#FEF2F2] text-[#991B1B]' },
                { label: 'Left Early', value: activeBusSummary.leftEarly, filter: 'left_early' as const, highlight: 'bg-[#FFFBEB] text-[#92400E]' }
              ].map(card => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => setStatusFilter(card.filter)}
                  className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${card.highlight} ${
                    statusFilter === card.filter ? 'ring-2 ring-[#163829]' : 'border-[#E5E7E4]'
                  }`}
                >
                  <p className="text-[11px] font-semibold opacity-80">{card.label}</p>
                  <p className="text-xl font-bold tabular-nums mt-0.5">{card.value}</p>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Student Checklist */}
            <div className="lg:col-span-8 halden-surface rounded-2xl p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#525E58] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={riderSearch}
                    onChange={e => setRiderSearch(e.target.value)}
                    placeholder="Search student name, admission no., class, or stop..."
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] text-xs text-[#111915]"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Filter by bus stop"
                    value={stopFilter}
                    onChange={e => setStopFilter(e.target.value)}
                    className="h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs font-medium text-[#111915]"
                  >
                    <option value="all">All Stops</option>
                    {activeBus.stops.slice(0, -1).map(st => (
                      <option key={st.id} value={st.id}>
                        {st.stopOrder}. {st.stopName}
                      </option>
                    ))}
                  </select>

                  {stopFilter !== 'all' && selectedShift === 'evening' && (
                    <button
                      type="button"
                      onClick={() => bulkMarkStopDropped(activeBus.id, stopFilter, 'evening')}
                      className="h-10 px-3 rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] text-xs font-bold whitespace-nowrap cursor-pointer"
                    >
                      Drop Stop Riders
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowAddRiderPanel(v => !v)}
                    className={`h-10 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                      showAddRiderPanel
                        ? 'bg-[#12291F] text-white'
                        : 'bg-[#163829] hover:bg-[#214E3A] text-white'
                    }`}
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>{showAddRiderPanel ? 'Close Add Rider' : 'Add Rider'}</span>
                  </button>
                </div>
              </div>

              {riderAddedBanner && (
                <div className="rounded-xl bg-[#ECFDF5] border border-[#A7F3D0] text-[#065F46] px-3.5 py-2.5 text-xs font-semibold flex items-center justify-between gap-2">
                  <span>{riderAddedBanner}</span>
                  <button
                    type="button"
                    onClick={() => setRiderAddedBanner(null)}
                    className="text-[11px] underline cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {showAddRiderPanel && (
                <div className="p-4 rounded-xl bg-[#F1ECE3] border border-[#DCD2C0] space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-[#12291F]">
                        Add Daily Rider to {activeBus.busNumber}
                      </h3>
                      <p className="text-[11px] text-[#6E5A44]">
                        Search any student by name, class, or admission ID, pick their stop, and add them to morning &amp; evening checklists.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-[#525E58] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={addRiderSearch}
                        onChange={e => setAddRiderSearch(e.target.value)}
                        placeholder="Search student name, admission no., or class..."
                        className="w-full h-9 pl-8 pr-3 rounded-xl bg-white border border-[#DCD2C0] text-xs text-[#111915]"
                      />
                    </div>
                    <select
                      aria-label="Boarding stop for new rider"
                      value={addRiderStopId}
                      onChange={e => setAddRiderStopId(e.target.value)}
                      className="h-9 px-3 rounded-xl bg-white border border-[#DCD2C0] text-xs font-medium text-[#111915]"
                    >
                      {activeBus.stops.slice(0, -1).map(st => (
                        <option key={st.id} value={st.id}>
                          Stop: {st.stopName} ({st.pickupTime})
                        </option>
                      ))}
                    </select>
                  </div>

                  {candidateRiders.length === 0 ? (
                    <p className="text-xs text-[#6E5A44] py-2">
                      No matching students found outside {activeBus.busNumber}. New students must be admitted by Fee Dept / Admin first.
                    </p>
                  ) : (
                    <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                      {candidateRiders.map(stu => {
                        const existingAssign = busAssignments.find(a => a.studentId === stu.id);
                        const prevBus = existingAssign?.usesBus && existingAssign.busId
                          ? busRoutes.find(b => b.id === existingAssign.busId)
                          : undefined;
                        return (
                          <div
                            key={stu.id}
                            className="p-2.5 rounded-xl bg-white border border-[#DCD2C0] flex items-center justify-between gap-2 text-xs"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="font-bold text-[#111915]">{stu.fullName}</span>
                                <span className="px-1.5 py-0.5 rounded bg-[#F5F6F4] text-[10px] font-semibold text-[#525E58]">
                                  {stu.className}-{stu.sectionName}
                                </span>
                                <span className="text-[10px] text-[#525E58] tabular-nums">{stu.admissionNo}</span>
                              </div>
                              <p className="text-[11px] text-[#525E58] mt-0.5">
                                {prevBus ? `Currently on ${prevBus.busNumber}` : 'Currently Non-Bus (Transport fee will sync)'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const targetStop = addRiderStopId || activeBus.stops[0]?.id || null;
                                const stopLabel = activeBus.stops.find(s => s.id === targetStop)?.stopName || 'Assigned Stop';
                                assignStudentToBus(stu.id, activeBus.id, targetStop);
                                setRiderAddedBanner(
                                  `Added ${stu.fullName} (${stu.className}-${stu.sectionName}) to ${activeBus.busNumber} at ${stopLabel}.`
                                );
                              }}
                              className="h-8 px-3 rounded-lg bg-[#163829] hover:bg-[#214E3A] text-white text-[11px] font-bold shrink-0 cursor-pointer"
                            >
                              + Add to {activeBus.busNumber}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {filteredBusChecklist.length === 0 ? (
                <div className="p-8 rounded-xl bg-[#F5F6F4] text-center text-xs text-[#525E58]">
                  No riders match the current filter on {activeBus.busNumber}.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredBusChecklist.map(({ student, assignment }) => {
                    const rec = attendanceByStudent.get(student.id);
                    const status: BusAttendanceStatus = rec?.status ?? 'pending';
                    const badge = STATUS_BADGE[status];
                    const stop = assignment.stopId ? stopById.get(assignment.stopId) : undefined;

                    return (
                      <div
                        key={student.id}
                        className="p-3.5 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] flex flex-col md:flex-row md:items-center justify-between gap-3"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#111915]">{student.fullName}</span>
                            <span className="px-2 py-0.5 rounded-md bg-white border border-[#E5E7E4] text-[11px] font-semibold text-[#525E58]">
                              {student.className}-{student.sectionName}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${badge.className}`}>
                              {badge.label}
                            </span>
                          </div>
                          <p className="text-xs text-[#525E58]">
                            Stop: <strong className="text-[#111915]">{stop?.stopName || 'Assigned Stop'}</strong> (
                            {selectedShift === 'morning' ? stop?.pickupTime : stop?.dropTime}) • Parent:{' '}
                            <a href={`tel:${student.parentPhone.replace(/\s+/g, '')}`} className="text-[#163829] font-semibold underline">
                              {student.parentPhone}
                            </a>
                          </p>
                          {rec?.note && (
                            <p className="text-[11px] font-medium text-[#92400E]">{rec.note}</p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => markBusAttendance(student.id, selectedShift, 'boarded')}
                            className={`h-9 px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                              status === 'boarded'
                                ? 'bg-[#163829] text-white'
                                : 'bg-white border border-[#D1D5DB] text-[#111915] hover:bg-[#163829]/10'
                            }`}
                          >
                            Boarded
                          </button>

                          <button
                            type="button"
                            onClick={() => markBusAttendance(student.id, selectedShift, 'dropped')}
                            className={`h-9 px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                              status === 'dropped'
                                ? 'bg-[#065F46] text-white'
                                : 'bg-white border border-[#D1D5DB] text-[#111915] hover:bg-[#ECFDF5]'
                            }`}
                          >
                            {selectedShift === 'morning' ? 'At School' : 'Dropped'}
                          </button>

                          <button
                            type="button"
                            onClick={() => markBusAttendance(student.id, selectedShift, 'absent', 'Absent for trip')}
                            className={`h-9 px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                              status === 'absent'
                                ? 'bg-[#991B1B] text-white'
                                : 'bg-white border border-[#D1D5DB] text-[#991B1B] hover:bg-[#FEF2F2]'
                            }`}
                          >
                            Absent
                          </button>

                          {selectedShift === 'evening' && (
                            <button
                              type="button"
                              onClick={() =>
                                markStudentLeftEarly(student.id, 'Marked Left Early by Bus Desk before departure')
                              }
                              className={`h-9 px-3 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
                                status === 'left_early'
                                  ? 'bg-[#B45309] text-white'
                                  : 'bg-white border border-[#FDE68A] text-[#92400E] hover:bg-[#FFFBEB]'
                              }`}
                            >
                              Left Early
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Single-Bus Live Map Side Panel */}
            <div className="lg:col-span-4 space-y-4">
              <BusLiveMap route={activeBus} trip={activeTrip} heightClass="h-[320px]" />
              <div className="halden-surface rounded-2xl p-4 space-y-2 text-xs text-[#525E58]">
                <p className="font-bold text-[#111915]">Free-Tier GPS Mode</p>
                <p>
                  On the bus phone, tap <strong>Share Phone GPS</strong> and keep this screen open while driving. On desktop demos, use <strong>Simulate Movement</strong> to preview live parent map updates.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB: ALL BUS ROUTES DIRECTORY (VISIBLE TO EVERYONE + ADMIN BUILDER)   */}
      {/* ===================================================================== */}
      {activeTab === 'routes' && (
        <div className="space-y-6">
          {/* Admin Route Builder Form */}
          {isAdmin && showAddRouteForm && (
            <form onSubmit={handleCreateBusRoute} className="halden-surface rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111915]">Add New Bus Route</h2>
                <button
                  type="button"
                  onClick={() => setShowAddRouteForm(false)}
                  className="text-xs font-semibold text-[#525E58] hover:text-[#111915] cursor-pointer"
                >
                  Close
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-[#111915] mb-1">Bus Number *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. BUS-22"
                    value={newBusNumber}
                    onChange={e => setNewBusNumber(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1">Registration No.</label>
                  <input
                    type="text"
                    placeholder="e.g. TS-09-UB-6622"
                    value={newRegNo}
                    onChange={e => setNewRegNo(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-semibold text-[#111915] mb-1">Route Name *</label>
                  <input
                    required
                    type="text"
                    placeholder="e.g. Route 22 • Miyapur – Kukatpally"
                    value={newRouteName}
                    onChange={e => setNewRouteName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1">Driver Name *</label>
                  <input
                    required
                    type="text"
                    placeholder="Driver full name"
                    value={newDriverName}
                    onChange={e => setNewDriverName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1">Driver Phone *</label>
                  <input
                    required
                    type="tel"
                    placeholder="+91 98490 77222"
                    value={newDriverPhone}
                    onChange={e => setNewDriverPhone(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB]"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#111915] mb-1">Attendant Name</label>
                  <input
                    type="text"
                    placeholder="Bus attendant name"
                    value={newAttendantName}
                    onChange={e => setNewAttendantName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block font-semibold text-[#111915] mb-1">Capacity</label>
                    <input
                      type="number"
                      min={10}
                      max={70}
                      value={newCapacity}
                      onChange={e => setNewCapacity(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#111915] mb-1">Fee (₹/yr)</label>
                    <input
                      type="number"
                      min={0}
                      value={newAnnualFee}
                      onChange={e => setNewAnnualFee(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2.5 pt-2 border-t border-[#E5E7E4]">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#111915]">Ordered Stops &amp; Timings</span>
                  <button
                    type="button"
                    onClick={() =>
                      setNewStops(prev => [
                        ...prev,
                        { stopName: '', pickupTime: '07:45 AM', dropTime: '04:10 PM', lat: 17.435, lng: 78.402 }
                      ])
                    }
                    className="h-8 px-3 rounded-lg bg-[#F5F6F4] border border-[#E5E7E4] text-xs font-semibold text-[#163829] cursor-pointer"
                  >
                    + Add Stop
                  </button>
                </div>

                {newStops.map((st, idx) => (
                  <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs">
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        placeholder={`Stop ${idx + 1} name`}
                        value={st.stopName}
                        onChange={e =>
                          setNewStops(prev =>
                            prev.map((item, i) => (i === idx ? { ...item, stopName: e.target.value } : item))
                          )
                        }
                        className="w-full h-9 px-3 rounded-xl bg-white border border-[#D1D5DB]"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder="07:30 AM"
                        value={st.pickupTime}
                        onChange={e =>
                          setNewStops(prev =>
                            prev.map((item, i) => (i === idx ? { ...item, pickupTime: e.target.value } : item))
                          )
                        }
                        className="w-full h-9 px-2.5 rounded-xl bg-white border border-[#D1D5DB] tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        placeholder="04:20 PM"
                        value={st.dropTime}
                        onChange={e =>
                          setNewStops(prev =>
                            prev.map((item, i) => (i === idx ? { ...item, dropTime: e.target.value } : item))
                          )
                        }
                        className="w-full h-9 px-2.5 rounded-xl bg-white border border-[#D1D5DB] tabular-nums"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <select
                        aria-label={`Location preset for stop ${idx + 1}`}
                        onChange={e => {
                          const preset = STOP_COORDINATE_PRESETS.find(p => p.label === e.target.value);
                          if (!preset) return;
                          setNewStops(prev =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, lat: preset.lat, lng: preset.lng, stopName: item.stopName || preset.label } : item
                            )
                          );
                        }}
                        className="w-full h-9 px-2.5 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4]"
                      >
                        <option value="">Pin Location Preset...</option>
                        {STOP_COORDINATE_PRESETS.map(p => (
                          <option key={p.label} value={p.label}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      {newStops.length > 2 && (
                        <button
                          type="button"
                          onClick={() => setNewStops(prev => prev.filter((_, i) => i !== idx))}
                          aria-label="Remove stop"
                          className="p-2 text-[#991B1B] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-bold cursor-pointer btn-tactile"
                >
                  Save &amp; Publish Bus Route
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#525E58] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={routeSearch}
                    onChange={e => setRouteSearch(e.target.value)}
                    placeholder="Search any bus number, area, stop, or driver..."
                    className="w-full h-10 pl-9 pr-3 rounded-xl bg-white border border-[#E5E7E4] text-xs text-[#111915]"
                  />
                </div>
                {isAdmin && !showAddRouteForm && (
                  <button
                    type="button"
                    onClick={() => setShowAddRouteForm(true)}
                    className="h-10 px-4 rounded-xl bg-[#163829] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Add Route
                  </button>
                )}
              </div>

              <div className="space-y-3">
                {filteredRoutes.map(r => {
                  const activeRiders = getActiveBusRoster(students, busAssignments, r.id).length;
                  const liveTrip = busTrips.find(
                    t => t.busId === r.id && t.tripDate === today && t.status === 'in_progress'
                  );
                  const isPreview = previewRouteId === r.id;

                  return (
                    <div
                      key={r.id}
                      className={`halden-surface rounded-2xl p-5 space-y-3 transition-colors ${
                        isPreview ? 'border-[#163829]' : ''
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-lg bg-[#12291F] text-white text-xs font-bold">
                              {r.busNumber}
                            </span>
                            <span className="text-xs text-[#525E58] tabular-nums">{r.registrationNo}</span>
                            {liveTrip && (
                              <span className="px-2.5 py-0.5 rounded-full bg-[#163829] text-white text-[11px] font-bold inline-flex items-center gap-1">
                                <Radio className="w-3 h-3" />
                                Live {liveTrip.shift}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-bold text-[#111915]">{r.routeName}</h3>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewRouteId(r.id)}
                            className={`h-9 px-3 rounded-xl text-xs font-semibold cursor-pointer ${
                              isPreview
                                ? 'bg-[#163829] text-white'
                                : 'bg-[#F5F6F4] border border-[#E5E7E4] text-[#111915]'
                            }`}
                          >
                            {isPreview ? 'Showing on Map' : 'View on Map'}
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => updateBusRoute(r.id, { active: !r.active })}
                              className="h-9 px-3 rounded-xl border border-[#E5E7E4] text-xs font-semibold text-[#525E58] cursor-pointer"
                            >
                              {r.active ? 'Active' : 'Paused'}
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 text-xs text-[#525E58]">
                        <span>
                          Driver: <strong className="text-[#111915]">{r.driverName}</strong> ({r.driverPhone})
                        </span>
                        <span>
                          Seats: <strong className="text-[#111915] tabular-nums">{activeRiders}/{r.capacity}</strong>
                        </span>
                        <span>
                          Annual Fee: <strong className="text-[#111915] tabular-nums">₹{r.annualFee.toLocaleString('en-IN')}</strong>
                        </span>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        {r.stops.map(st => (
                          <span
                            key={st.id}
                            className="px-2.5 py-1 rounded-lg bg-[#F5F6F4] border border-[#E5E7E4] text-[11px] text-[#111915] tabular-nums"
                          >
                            <strong>{st.stopOrder}.</strong> {st.stopName} ({st.pickupTime} / {st.dropTime})
                          </span>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 lg:sticky lg:top-20 space-y-3">
              {(() => {
                const routeObj = busRoutes.find(b => b.id === previewRouteId) || busRoutes[0];
                const routeTrip = routeObj
                  ? busTrips.find(t => t.busId === routeObj.id && t.tripDate === today && t.status === 'in_progress') ||
                    busTrips.find(t => t.busId === routeObj.id && t.tripDate === today)
                  : undefined;
                return (
                  <>
                    <BusLiveMap route={routeObj} trip={routeTrip} heightClass="h-[360px]" />
                    <div className="halden-surface rounded-2xl p-4 text-xs text-[#525E58]">
                      Showing route map and stops for <strong className="text-[#111915]">{routeObj?.busNumber}</strong>. All school roles can inspect routes, stop timings, and driver contacts here.
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB: TEACHER / HOD — MARK LEFT EARLY (SYNCED TO ALL ROLES)            */}
      {/* ===================================================================== */}
      {activeTab === 'left-early' && isTeacherOrHod && (
        <div className="space-y-4">
          <div className="halden-surface rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-[#111915]">Mark Student Left Early</h2>
              <p className="text-xs text-[#525E58] mt-0.5">
                When a student leaves school early, marking them here automatically syncs to the Bus Driver/Attendant&apos;s Evening Drop checklist, Parent Portal, and Admin view.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#525E58] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={earlySearch}
                onChange={e => setEarlySearch(e.target.value)}
                placeholder="Search your class students..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] text-xs text-[#111915]"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            {students
              .filter(isStudentInScope)
              .filter(s => {
                const q = earlySearch.trim().toLowerCase();
                if (!q) return true;
                return (
                  s.fullName.toLowerCase().includes(q) ||
                  s.admissionNo.toLowerCase().includes(q) ||
                  `${s.className}-${s.sectionName}`.toLowerCase().includes(q)
                );
              })
              .slice(0, 40)
              .map(stu => {
                const assign = busAssignments.find(a => a.studentId === stu.id);
                const stuBus = assign?.busId ? busRoutes.find(b => b.id === assign.busId) : undefined;
                const evAtt = busAttendance.find(
                  a => a.studentId === stu.id && a.attDate === today && a.shift === 'evening'
                );
                const isEarly = evAtt?.status === 'left_early';

                return (
                  <div
                    key={stu.id}
                    className="halden-surface rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-[#111915]">{stu.fullName}</span>
                        <span className="px-2 py-0.5 rounded-md bg-[#F5F6F4] border border-[#E5E7E4] text-[11px] font-semibold text-[#525E58]">
                          {stu.className}-{stu.sectionName}
                        </span>
                        {assign?.usesBus && stuBus ? (
                          <span className="px-2 py-0.5 rounded-full bg-[#F1ECE3] text-[#6E5A44] text-[11px] font-bold">
                            {stuBus.busNumber} Rider
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-[#F5F6F4] text-[#525E58] text-[11px] font-medium">
                            Private / Non-Bus
                          </span>
                        )}
                        {isEarly && (
                          <span className="px-2.5 py-0.5 rounded-full bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[11px] font-bold">
                            Left Early • Synced
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#525E58]">
                        {isEarly && evAtt?.note ? evAtt.note : `Parent: ${stu.parentName} (${stu.parentPhone})`}
                      </p>
                    </div>

                    {earlyTargetId === stu.id ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={earlyNote}
                          onChange={e => setEarlyNote(e.target.value)}
                          placeholder="Reason / pickup time"
                          className="h-9 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            markStudentLeftEarly(stu.id, earlyNote);
                            setEarlyTargetId(null);
                          }}
                          className="h-9 px-3 rounded-xl bg-[#B45309] text-white text-xs font-bold cursor-pointer"
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setEarlyTargetId(null)}
                          className="h-9 px-2.5 rounded-xl border border-[#E5E7E4] text-xs text-[#525E58] cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isEarly}
                        onClick={() => setEarlyTargetId(stu.id)}
                        className={`h-9 px-3.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
                          isEarly
                            ? 'bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] opacity-75 cursor-default'
                            : 'bg-white border border-[#D1D5DB] text-[#111915] hover:border-[#B45309] hover:text-[#92400E]'
                        }`}
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        {isEarly ? 'Marked Left Early' : 'Mark Left Early'}
                      </button>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* TAB: ADMIN STUDENT BUS ROSTER                                         */}
      {/* ===================================================================== */}
      {activeTab === 'roster' && isAdmin && (
        <div className="halden-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#525E58] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={rosterSearch}
                onChange={e => setRosterSearch(e.target.value)}
                placeholder="Search student or admission number..."
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] text-xs text-[#111915]"
              />
            </div>
            <select
              aria-label="Filter roster by bus"
              value={rosterFilterBus}
              onChange={e => setRosterFilterBus(e.target.value)}
              className="h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-xs font-medium text-[#111915]"
            >
              <option value="all">All Students</option>
              <option value="non_bus">Opted Out / Non-Bus</option>
              {busRoutes.map(r => (
                <option key={r.id} value={r.id}>
                  {r.busNumber} Riders
                </option>
              ))}
            </select>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E7E4] text-[#525E58]">
                  <th className="py-2.5 pr-3 font-semibold">Student</th>
                  <th className="py-2.5 pr-3 font-semibold">Class</th>
                  <th className="py-2.5 pr-3 font-semibold">Bus Facility</th>
                  <th className="py-2.5 pr-3 font-semibold">Assigned Route</th>
                  <th className="py-2.5 font-semibold">Assign Stop</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEEB]">
                {students
                  .filter(s => {
                    const q = rosterSearch.trim().toLowerCase();
                    if (q && !s.fullName.toLowerCase().includes(q) && !s.admissionNo.toLowerCase().includes(q)) {
                      return false;
                    }
                    const assign = busAssignments.find(a => a.studentId === s.id);
                    if (rosterFilterBus === 'non_bus') return !assign?.usesBus;
                    if (rosterFilterBus !== 'all') return assign?.usesBus && assign.busId === rosterFilterBus;
                    return true;
                  })
                  .slice(0, 40)
                  .map(stu => {
                    const assign = busAssignments.find(a => a.studentId === stu.id);
                    const assignedRoute = assign?.busId ? busRoutes.find(r => r.id === assign.busId) : undefined;
                    return (
                      <tr key={stu.id} className="hover:bg-[#F5F6F4]/60">
                        <td className="py-2.5 pr-3">
                          <p className="font-bold text-[#111915]">{stu.fullName}</p>
                          <p className="text-[11px] text-[#525E58] tabular-nums">{stu.admissionNo}</p>
                        </td>
                        <td className="py-2.5 pr-3 font-medium text-[#111915]">
                          {stu.className}-{stu.sectionName}
                        </td>
                        <td className="py-2.5 pr-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                              assign?.usesBus
                                ? 'bg-[#ECFDF5] text-[#065F46]'
                                : 'bg-[#F5F6F4] text-[#525E58]'
                            }`}
                          >
                            {assign?.usesBus ? 'Bus Active' : 'Opted Out (₹0)'}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3">
                          <select
                            aria-label={`Assign bus for ${stu.fullName}`}
                            value={assign?.usesBus && assign.busId ? assign.busId : ''}
                            onChange={e => {
                              const nextBus = e.target.value || null;
                              const firstStop = nextBus
                                ? busRoutes.find(r => r.id === nextBus)?.stops[0]?.id || null
                                : null;
                              assignStudentToBus(stu.id, nextBus, firstStop);
                            }}
                            className="h-8 px-2.5 rounded-lg bg-white border border-[#D1D5DB] text-xs"
                          >
                            <option value="">No Bus (Deduct Fee)</option>
                            {busRoutes.map(r => (
                              <option key={r.id} value={r.id}>
                                {r.busNumber}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-2.5">
                          {assignedRoute && assign?.usesBus ? (
                            <select
                              aria-label={`Assign stop for ${stu.fullName}`}
                              value={assign.stopId || ''}
                              onChange={e => assignStudentToBus(stu.id, assignedRoute.id, e.target.value)}
                              className="h-8 px-2.5 rounded-lg bg-white border border-[#D1D5DB] text-xs"
                            >
                              {assignedRoute.stops.slice(0, -1).map(st => (
                                <option key={st.id} value={st.id}>
                                  {st.stopName}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-[#525E58]">—</span>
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

      {/* ===================================================================== */}
      {/* TAB: FEE DEPT TRANSPORT SUMMARY                                       */}
      {/* ===================================================================== */}
      {activeTab === 'fee-sync' && role === 'fee_dept' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="halden-surface rounded-2xl p-5">
            <p className="text-xs font-semibold text-[#525E58]">Active Bus Riders</p>
            <p className="text-2xl font-bold text-[#111915] tabular-nums mt-1">
              {busAssignments.filter(a => a.usesBus).length}
            </p>
            <p className="text-xs text-[#525E58] mt-1">Includes Annual Transport Facility in invoice total.</p>
          </div>
          <div className="halden-surface rounded-2xl p-5">
            <p className="text-xs font-semibold text-[#525E58]">Opted-Out Students</p>
            <p className="text-2xl font-bold text-[#163829] tabular-nums mt-1">
              {busAssignments.filter(a => !a.usesBus).length}
            </p>
            <p className="text-xs text-[#525E58] mt-1">Transport fee automatically deducted at joining or opt-out.</p>
          </div>
          <div className="halden-surface rounded-2xl p-5 flex flex-col justify-between">
            <div>
              <p className="text-xs font-semibold text-[#525E58]">Fee Ledger Sync</p>
              <p className="text-xs text-[#111915] mt-1">
                Review transport concessions, invoices, and collect fee installments in Fees &amp; Ledger.
              </p>
            </div>
            <Link to="/fees" className="text-xs font-bold text-[#163829] hover:underline mt-3 inline-block">
              Open Fee Collection →
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
