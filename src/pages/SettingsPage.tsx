import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DEMO_USERS } from '../lib/mockData';
import { AppRole } from '../types';
import { 
  ShieldCheck, 
  RotateCcw, 
  Check, 
  Save,
  CheckCircle2,
  Users,
  Search,
  Activity,
  Building2,
  ArrowUpRight
} from 'lucide-react';

export const SettingsPage: React.FC = () => {
  const { 
    schoolSettings, 
    updateSchoolSettings, 
    permissions, 
    updatePermission, 
    noticeRules, 
    updateNoticeRule,
    auditLogs,
    students,
    facultyMatrix,
    notices,
    switchRole,
    resetDemoData 
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'permissions' | 'rules' | 'inspector' | 'audit' | 'branding'>('permissions');
  const [auditQuery, setAuditQuery] = useState('');
  const [name, setName] = useState(schoolSettings.schoolName);
  const [tagline, setTagline] = useState(schoolSettings.tagline);
  const [affiliationNo, setAffiliationNo] = useState(schoolSettings.affiliationNo);
  const [address, setAddress] = useState(schoolSettings.address);
  const [principalPhone, setPrincipalPhone] = useState(schoolSettings.principalPhone);
  const [feeOfficePhone, setFeeOfficePhone] = useState(schoolSettings.feeOfficePhone);
  const [savedBanner, setSavedBanner] = useState(false);

  const handleSaveBranding = (e: React.FormEvent) => {
    e.preventDefault();
    updateSchoolSettings({
      schoolName: name,
      tagline,
      affiliationNo,
      address,
      principalPhone,
      feeOfficePhone
    });
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const RESOURCES = [
    { key: 'students:view', res: 'students', act: 'view', label: 'View Student Records' },
    { key: 'students:write', res: 'students', act: 'write', label: 'Create / Edit Students' },
    { key: 'fees:manage', res: 'fees', act: 'manage', label: 'Manage Fee Structures' },
    { key: 'invoices:view', res: 'invoices', act: 'view', label: 'View Invoices & Balances' },
    { key: 'payments:record', res: 'payments', act: 'record', label: 'Record Fee Payments' },
    { key: 'notices:create', res: 'notices', act: 'create', label: 'Publish Notices' },
    { key: 'notices:view', res: 'notices', act: 'view', label: 'Read Notices' },
    { key: 'complaints:create', res: 'complaints', act: 'create', label: 'Raise Complaints' },
    { key: 'complaints:reply', res: 'complaints', act: 'reply', label: 'Reply to Complaints' },
    { key: 'bus:view', res: 'bus', act: 'view', label: 'View Bus Routes & Tracking' },
    { key: 'bus:manage', res: 'bus', act: 'manage', label: 'Add / Manage Bus Routes' },
    { key: 'bus_attendance:take', res: 'bus_attendance', act: 'take', label: 'Take Morning/Evening Bus Attendance' },
    { key: 'settings:write', res: 'settings', act: 'write', label: 'Modify System Settings' }
  ];

  const ROLES: AppRole[] = ['admin', 'hod', 'teacher', 'fee_dept', 'bus_staff', 'parent', 'student'];

  const filteredAuditLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(log =>
      log.actorName.toLowerCase().includes(q) ||
      log.action.toLowerCase().includes(q) ||
      log.resource.toLowerCase().includes(q) ||
      log.details.toLowerCase().includes(q)
    );
  }, [auditLogs, auditQuery]);

  const primaryStudentsCount = useMemo(() => students.filter(s => s.branch === 'Primary').length, [students]);
  const highStudentsCount = useMemo(() => students.filter(s => s.branch === 'High School').length, [students]);

  return (
    <div className="space-y-6 text-left">
      {/* Unboxed Architectural Title Row + Underline Tab Bar */}
      <div className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-[#F1ECE3]">
                Principal Settings
              </span>
              <span className="text-xs text-[#58635D] font-medium">
                Live school configuration across all roles
              </span>
            </div>
            <h1 className="text-2xl font-bold text-[#111915] tracking-tight">
              School Settings &amp; Permissions
            </h1>
            <p className="text-xs sm:text-sm text-[#58635D]">
              Decide what each role can access, who can message whom, browse all user accounts, and update school details.
            </p>
          </div>
        </div>

        {/* Full-Width 1px Underline Tab Bar */}
        <div className="border-b border-[#E5E7E4] flex items-center gap-6 overflow-x-auto">
          {[
            { id: 'permissions', label: 'Staff & Parent Permissions' },
            { id: 'rules', label: 'Message Rules' },
            { id: 'inspector', label: 'All Accounts' },
            { id: 'audit', label: `Activity Log (${auditLogs.length})` },
            { id: 'branding', label: 'School Info & Reset' }
          ].map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as any)}
                className={`relative pb-3 text-xs sm:text-[13px] whitespace-nowrap cursor-pointer transition-colors ${
                  active ? 'font-bold text-[#12291F]' : 'font-medium text-[#58635D] hover:text-[#111915]'
                }`}
              >
                {tab.label}
                {active && <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#163829] rounded-full" />}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'permissions' && (
        <div className="halden-surface p-6 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-bold text-[#111915] text-base">Who Can Use Each Feature</h2>
              <p className="text-xs text-[#58635D]">
                Click any cell to allow or hide that feature for a role. Updates take effect immediately.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-md text-xs font-semibold bg-[#DCFAE5] text-[#04250E] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#163829]" />
              <span>Live Protection On</span>
            </span>
          </div>

          <div className="overflow-x-auto border border-[#E5E7E4] rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="text-[#58635D] text-xs font-semibold border-b border-[#E5E7E4]">
                <tr>
                  <th className="py-3 px-4">Feature</th>
                  {ROLES.map(r => (
                    <th key={r} className="py-3 px-4 text-center capitalize">{r.replace('_', ' ')}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEEB]">
                {RESOURCES.map(item => (
                  <tr key={item.key} className="hover:bg-[#F5F6F4]/60">
                    <td className="py-3 px-4 font-semibold text-[#111915]">{item.label}</td>
                    {ROLES.map(role => {
                      const perm = permissions.find(p => p.role === role && p.resource === item.res && p.action === item.act);
                      const isAllowed = perm ? perm.allowed : false;
                      const isAdmin = role === 'admin';

                      return (
                        <td key={role} className="py-3 px-4 text-center">
                          <button
                            type="button"
                            disabled={isAdmin}
                            aria-label={`${item.label} for ${role}`}
                            onClick={() => updatePermission(role, item.res, item.act, !isAllowed)}
                            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors btn-tactile ${
                              isAdmin ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
                            } ${
                              isAllowed
                                ? 'bg-[#163829] text-white'
                                : 'bg-[#F5F6F4] text-[#58635D] border border-[#E5E7E4] hover:bg-[#F1ECE3]'
                            }`}
                          >
                            {isAllowed ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : '—'}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'rules' && (
        <div className="halden-surface p-6 rounded-2xl space-y-4">
          <div>
            <h2 className="font-bold text-[#111915] text-base">Who Can Message Whom</h2>
            <p className="text-xs text-[#58635D]">Choose which audiences each staff role can reach when writing a notice.</p>
          </div>

          <div className="overflow-x-auto border border-[#E5E7E4] rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="text-[#58635D] text-xs font-semibold border-b border-[#E5E7E4]">
                <tr>
                  <th className="py-3 px-4">Sender Role</th>
                  <th className="py-3 px-4">Recipient Group</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEEB]">
                {noticeRules.map((rule, idx) => (
                  <tr key={idx} className="hover:bg-[#F5F6F4]/60">
                    <td className="py-3 px-4 font-semibold capitalize text-[#111915]">{rule.senderRole.replace('_', ' ')}</td>
                    <td className="py-3 px-4 text-[#58635D] font-medium capitalize">{rule.audienceType.replace(/_/g, ' ')}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => updateNoticeRule(rule.senderRole, rule.audienceType, !rule.allowed)}
                        className={`px-3 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                          rule.allowed
                            ? 'bg-[#DCFAE5] text-[#04250E]'
                            : 'bg-[#FFEDEA] text-[#831C1E]'
                        }`}
                      >
                        {rule.allowed ? 'Allowed' : 'Blocked'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'inspector' && (
        <div className="space-y-6">
          {/* Unified 4-Column Wing Summary */}
          <section className="bg-white rounded-2xl border border-[#E5E7E4] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7E4]">
            <div className="p-5">
              <p className="text-xs font-semibold text-[#58635D]">Primary Wing (Classes 1–5)</p>
              <p className="text-2xl font-bold text-[#111915] mt-1.5 tabular-nums">{primaryStudentsCount} Students</p>
              <p className="text-xs text-[#58635D] mt-1">15 Sections • Mrs. Sunita Menon</p>
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold text-[#58635D]">High School (Classes 6–10)</p>
              <p className="text-2xl font-bold text-[#111915] mt-1.5 tabular-nums">{highStudentsCount} Students</p>
              <p className="text-xs text-[#58635D] mt-1">15 Sections • Dr. Anand Deshmukh</p>
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold text-[#58635D]">Class &amp; Subject Assignments</p>
              <p className="text-2xl font-bold text-[#163829] mt-1.5 tabular-nums">{facultyMatrix.length} Sections</p>
              <p className="text-xs text-[#58635D] mt-1">1 Class Teacher + 6 Subject Teachers each</p>
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold text-[#58635D]">Published Notices</p>
              <p className="text-2xl font-bold text-[#111915] mt-1.5 tabular-nums">{notices.length}</p>
              <p className="text-xs text-[#58635D] mt-1">Active across school &amp; classes</p>
            </div>
          </section>

          {/* All 7 Role Accounts Directory */}
          <div className="halden-surface p-6 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-bold text-[#111915] text-base flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#163829]" />
                  <span>All User Accounts (7 Sample Roles)</span>
                </h2>
                <p className="text-xs text-[#58635D]">
                  Preview what any role sees or switch directly to inspect their classes and permissions.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/faculty"
                  className="btn-tactile h-9 px-3.5 rounded-xl bg-white border border-[#E5E7E4] hover:bg-[#F1ECE3] text-[#111915] text-xs font-semibold flex items-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#163829]" />
                  <span>Classes &amp; Teachers</span>
                </Link>
                <Link
                  to="/notices"
                  className="btn-tactile h-9 px-3.5 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <span>Message Any Student</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7E4] text-xs font-semibold text-[#58635D]">
                    <th className="py-3 px-3">Account &amp; Role</th>
                    <th className="py-3 px-3">Access Scope</th>
                    <th className="py-3 px-3">Contact</th>
                    <th className="py-3 px-3">Features Enabled</th>
                    <th className="py-3 px-3 text-right">Preview</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEEEB]">
                  {Object.entries(DEMO_USERS).map(([key, user]) => {
                    const allowedCount = permissions.filter(p => p.role === user.role && p.allowed).length;
                    return (
                      <tr key={key} className="hover:bg-[#F5F6F4]/60">
                        <td className="py-3.5 px-3">
                          <p className="font-semibold text-[#111915]">{user.fullName}</p>
                          <span className="inline-flex mt-0.5 px-2 py-0.5 rounded bg-[#F1ECE3] border border-[#DCD2C0] text-[#6E5A44] text-[10px] font-bold uppercase">
                            {user.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-medium text-[#111915]">
                          {user.branch ? `${user.branch} Wing` : (user.assignedSections ? user.assignedSections.join(', ') : (user.childrenIds ? `${user.childrenIds.length} Children Linked` : 'Student Profile (Read-Only)'))}
                        </td>
                        <td className="py-3.5 px-3 tabular-nums">
                          <p className="font-medium text-[#163829]">{user.phone}</p>
                          <p className="text-[#58635D]">{user.email}</p>
                        </td>
                        <td className="py-3.5 px-3 tabular-nums font-semibold text-[#111915]">
                          {user.role === 'admin' ? 'All Features' : `${allowedCount} of 11 enabled`}
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => switchRole(user.role, key)}
                            className="btn-tactile px-3 py-1.5 rounded-lg bg-[#F5F6F4] border border-[#E5E7E4] hover:bg-[#163829] hover:text-white text-[#111915] font-semibold cursor-pointer"
                          >
                            Switch to Role
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'audit' && (
        <div className="halden-surface p-6 rounded-2xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-bold text-[#111915] text-base flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#163829]" />
                <span>School Activity Log</span>
              </h2>
              <p className="text-xs text-[#58635D]">
                Every fee payment, notice sent, admission check, complaint escalation, and permission change is logged here.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#58635D] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={auditQuery}
                onChange={e => setAuditQuery(e.target.value)}
                placeholder="Search person, action, or details..."
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-white border border-[#D1D5DB] focus:border-[#163829] outline-none text-xs text-[#111915]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5E7E4] text-xs font-semibold text-[#58635D]">
                  <th className="py-3 px-3">Date &amp; Time</th>
                  <th className="py-3 px-3">Person</th>
                  <th className="py-3 px-3">Action</th>
                  <th className="py-3 px-3">Area</th>
                  <th className="py-3 px-3">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEEB]">
                {filteredAuditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-[#F5F6F4]/60">
                    <td className="py-3 px-3 text-[#58635D] tabular-nums whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('en-IN', {
                        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                      })}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-semibold text-[#111915]">{log.actorName}</span>
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#F5F6F4] border border-[#E5E7E4] text-[#58635D] text-[10px] font-semibold uppercase">
                        {log.actorRole}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-[#F1ECE3] text-[#6E5A44] font-semibold text-[11px] uppercase">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-medium text-[#58635D] capitalize">
                      {log.resource}
                    </td>
                    <td className="py-3 px-3 text-[#111915]">
                      {log.details}
                    </td>
                  </tr>
                ))}
                {filteredAuditLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#58635D]">
                      No activity entries match your search.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Framed-Sheet Two-Column Settings Layout */}
      {activeTab === 'branding' && (
        <div className="space-y-8">
          {/* Row 1: School Identity & Helplines */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-1.5 pt-1">
              <h2 className="text-base font-bold text-[#111915]">School Details &amp; Helplines</h2>
              <p className="text-xs text-[#58635D] leading-relaxed">
                Changes here update the sidebar, printed fee PDF receipts, and parent helpline cards across every login.
              </p>
            </div>

            <div className="lg:col-span-8 halden-surface p-6 rounded-2xl space-y-4">
              {savedBanner && (
                <div className="p-3 rounded-xl bg-[#DCFAE5] border border-[#BBF7D0] text-[#04250E] text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#163829] shrink-0" />
                  <span>School details and helpline numbers saved.</span>
                </div>
              )}

              <form onSubmit={handleSaveBranding} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">School Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] focus:outline-none focus:border-[#163829] text-sm font-semibold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">Tagline / Motto</label>
                  <input
                    type="text"
                    value={tagline}
                    onChange={(e) => setTagline(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] focus:outline-none focus:border-[#163829]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#111915] font-semibold mb-1.5">Principal Helpline Number</label>
                    <input
                      type="text"
                      value={principalPhone}
                      onChange={(e) => setPrincipalPhone(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[#111915] font-semibold mb-1.5">Fee Office Number</label>
                    <input
                      type="text"
                      value={feeOfficePhone}
                      onChange={(e) => setFeeOfficePhone(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[#111915] font-semibold mb-1.5">Affiliation Code</label>
                    <input
                      type="text"
                      value={affiliationNo}
                      onChange={(e) => setAffiliationNo(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]"
                    />
                  </div>
                  <div>
                    <label className="block text-[#111915] font-semibold mb-1.5">Campus Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915]"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    className="btn-tactile h-10 px-5 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white font-semibold flex items-center gap-2 cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Details</span>
                  </button>
                </div>
              </form>
            </div>
          </div>

          <hr className="border-[#E5E7E4]" />

          {/* Row 2: Dedicated Destructive Section for Demo Reset */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-1.5 pt-1">
              <h2 className="text-base font-bold text-[#831C1E]">Reset Sample Data</h2>
              <p className="text-xs text-[#58635D] leading-relaxed">
                Start fresh before a demonstration by restoring the default students, fees, marks, and notices.
              </p>
            </div>

            <div className="lg:col-span-8 p-5 rounded-2xl bg-white border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs text-[#58635D]">
                <strong className="text-[#111915] block text-sm mb-0.5">Restore ClassBridge Demo Data</strong>
                Any new payments, notices, or admissions added in this browser session will be reset.
              </div>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Restore all sample students, fees, notices, and complaints to starting data?')) {
                    resetDemoData();
                  }
                }}
                className="btn-tactile h-10 px-4 rounded-xl text-xs font-semibold text-[#831C1E] bg-[#FFEDEA] hover:bg-rose-700 hover:text-white border border-rose-200 flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Demo Data</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
