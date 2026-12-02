import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DEMO_USERS } from '../lib/mockData';
import { AppRole } from '../types';
import { motion } from 'motion/react';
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
    { key: 'settings:write', res: 'settings', act: 'write', label: 'Modify System Settings' }
  ];

  const ROLES: AppRole[] = ['admin', 'hod', 'teacher', 'fee_dept', 'parent', 'student'];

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
      <div className="halden-graphite-panel p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-white">
              Main Administration
            </span>
            <span className="text-xs text-white/80 font-medium">Data-Driven Governance</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#FFFFFF] mt-1.5 tracking-tight">
            System Settings, Role Inspector &amp; Audit
          </h1>
          <p className="text-xs text-white/75 mt-1">
            Inspect every role account, notice rule, school structure, and live governance audit trail.
          </p>
        </div>

        <div className="flex flex-wrap items-center bg-black/35 rounded-xl p-1 border border-white/15 gap-1">
          {[
            { id: 'permissions', label: 'Permission Matrix' },
            { id: 'rules', label: 'Notice Rules' },
            { id: 'inspector', label: 'Role Inspector' },
            { id: 'audit', label: `Audit Log (${auditLogs.length})` },
            { id: 'branding', label: 'School Branding' }
          ].map(tab => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`relative px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  active ? 'text-white' : 'text-white/80 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="settingsTabPill"
                    transition={{ type: 'spring', stiffness: 360, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-[#163829]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'permissions' && (
        <div className="halden-surface p-6 rounded-2xl space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-extrabold text-[#12291F] text-base">Live Role-Based Access Control (All 6 Roles)</h2>
              <p className="text-xs text-[#58635D]">
                Toggle any permission cell below. Takes effect immediately with zero code changes.
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#163829]/10 text-[#163829] flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>RLS Active</span>
            </span>
          </div>

          <div className="overflow-x-auto border border-[#E5E7E4] rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F6F4]/60 text-[#58635D] uppercase text-[11px] font-bold border-b border-[#E5E7E4]">
                <tr>
                  <th className="py-3 px-4">Resource & Action</th>
                  {ROLES.map(r => (
                    <th key={r} className="py-3 px-4 text-center capitalize">{r.replace('_', ' ')}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7E4]/55">
                {RESOURCES.map(item => (
                  <tr key={item.key} className="hover:bg-[#F5F6F4]/40">
                    <td className="py-3 px-4 font-bold text-[#12291F]">{item.label}</td>
                    {ROLES.map(role => {
                      const perm = permissions.find(p => p.role === role && p.resource === item.res && p.action === item.act);
                      const isAllowed = perm ? perm.allowed : false;
                      const isAdmin = role === 'admin';

                      return (
                        <td key={role} className="py-3 px-4 text-center">
                          <motion.button
                            whileTap={isAdmin ? undefined : { scale: 0.92 }}
                            disabled={isAdmin}
                            onClick={() => updatePermission(role, item.res, item.act, !isAllowed)}
                            className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors ${
                              isAdmin ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'
                            } ${
                              isAllowed
                                ? 'bg-[#163829] text-white shadow-xs'
                                : 'bg-[#F5F6F4] text-[#58635D] border border-[#E5E7E4] hover:bg-[#E5E7E4]'
                            }`}
                          >
                            {isAllowed ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : '—'}
                          </motion.button>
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
            <h2 className="font-extrabold text-[#12291F] text-base">Notice Addressing Matrix</h2>
            <p className="text-xs text-[#58635D]">Controls which audiences each role can select when composing notices.</p>
          </div>

          <div className="overflow-x-auto border border-[#E5E7E4] rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F6F4]/60 text-[#58635D] uppercase text-[11px] font-bold border-b border-[#E5E7E4]">
                <tr>
                  <th className="py-3 px-4">Sender Role</th>
                  <th className="py-3 px-4">Audience Target</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7E4]/55">
                {noticeRules.map((rule, idx) => (
                  <tr key={idx} className="hover:bg-[#F5F6F4]/40">
                    <td className="py-3 px-4 font-bold capitalize text-[#12291F]">{rule.senderRole.replace('_', ' ')}</td>
                    <td className="py-3 px-4 text-[#58635D] font-semibold">{rule.audienceType}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => updateNoticeRule(rule.senderRole, rule.audienceType, !rule.allowed)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors border ${
                          rule.allowed
                            ? 'bg-[#163829]/10 text-[#163829] border-[#163829]/30'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {rule.allowed ? 'Authorized' : 'Restricted'}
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
          {/* School Wing Structure Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="halden-surface rounded-2xl p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#58635D]">Primary Wing (Classes 1–5)</p>
              <p className="text-2xl font-extrabold text-[#12291F] mt-1 tabular-nums">{primaryStudentsCount} Students</p>
              <p className="text-xs text-[#58635D] mt-1">15 Sections • HOD: Mrs. Sunita Menon</p>
            </div>
            <div className="halden-surface rounded-2xl p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#58635D]">High School (Classes 6–10)</p>
              <p className="text-2xl font-extrabold text-[#12291F] mt-1 tabular-nums">{highStudentsCount} Students</p>
              <p className="text-xs text-[#58635D] mt-1">15 Sections • HOD: Dr. Anand Deshmukh</p>
            </div>
            <div className="halden-surface rounded-2xl p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#58635D]">Faculty Subject Matrix</p>
              <p className="text-2xl font-extrabold text-[#163829] mt-1 tabular-nums">{facultyMatrix.length} Sections</p>
              <p className="text-xs text-[#58635D] mt-1">1 Class Teacher + 6 Subject Teachers each</p>
            </div>
            <div className="halden-surface rounded-2xl p-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#58635D]">Live Notice Stream</p>
              <p className="text-2xl font-extrabold text-[#12291F] mt-1 tabular-nums">{notices.length} Published</p>
              <p className="text-xs text-[#58635D] mt-1">Scoped across managements &amp; classes</p>
            </div>
          </div>

          {/* Interactive Role & Persona Inspector Table */}
          <div className="halden-surface p-6 rounded-2xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-[#12291F] text-base flex items-center gap-2">
                  <Users className="w-4 h-4 text-[#163829]" />
                  <span>School Role &amp; Management Inspector (All 7 Personas)</span>
                </h2>
                <p className="text-xs text-[#58635D]">
                  Inspect every role account, wing assignment, contact helpline, and jump directly into branch faculty or student direct connect.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/faculty"
                  className="btn-tactile px-3.5 py-2 rounded-xl bg-[#12291F] text-[#FFFFFF] text-xs font-bold flex items-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5 text-[#F1ECE3]" />
                  Open Faculty Matrix
                </Link>
                <Link
                  to="/notices"
                  className="btn-tactile px-3.5 py-2 rounded-xl bg-[#163829] text-white text-xs font-bold flex items-center gap-1.5"
                >
                  <span>Management Notice / Direct Connect</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#E5E7E4] text-[11px] font-bold uppercase tracking-wider text-[#58635D]">
                    <th className="py-3 px-3">Account &amp; Role</th>
                    <th className="py-3 px-3">Branch / Scope</th>
                    <th className="py-3 px-3">Contact Details</th>
                    <th className="py-3 px-3">Permissions</th>
                    <th className="py-3 px-3 text-right">Inspect View</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7E4]/70">
                  {Object.entries(DEMO_USERS).map(([key, user]) => {
                    const allowedCount = permissions.filter(p => p.role === user.role && p.allowed).length;
                    return (
                      <tr key={key} className="hover:bg-[#F5F6F4]/35">
                        <td className="py-3 px-3">
                          <p className="font-extrabold text-[#12291F]">{user.fullName}</p>
                          <span className="inline-flex mt-0.5 px-2 py-0.5 rounded bg-[#12291F] text-[#FFFFFF] text-[10px] font-bold uppercase">
                            {user.role.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-semibold text-[#12291F]">
                          {user.branch ? `${user.branch} Wing` : (user.assignedSections ? user.assignedSections.join(', ') : (user.childrenIds ? `${user.childrenIds.length} Wards Linked` : 'Individual Ward Portal'))}
                        </td>
                        <td className="py-3 px-3 tabular-nums">
                          <p className="font-semibold text-[#163829]">{user.phone}</p>
                          <p className="text-[#58635D]">{user.email}</p>
                        </td>
                        <td className="py-3 px-3 tabular-nums font-bold text-[#12291F]">
                          {user.role === 'admin' ? 'Full Access' : `${allowedCount} / 11 Active`}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => switchRole(user.role, key)}
                            className="btn-tactile px-3 py-1.5 rounded-lg bg-[#F5F6F4] hover:bg-[#163829] hover:text-white text-[#12291F] font-bold cursor-pointer"
                          >
                            Assume Role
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
              <h2 className="font-extrabold text-[#12291F] text-base flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#163829]" />
                <span>Live Governance &amp; Operations Audit Trail</span>
              </h2>
              <p className="text-xs text-[#58635D]">
                Every fee payment, notice broadcast, late-joiner record, complaint escalation, and RBAC toggle is recorded automatically.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 text-[#58635D] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={auditQuery}
                onChange={e => setAuditQuery(e.target.value)}
                placeholder="Search actor, action, resource..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E5E7E4] focus:border-[#163829] outline-none text-xs font-medium text-[#12291F]"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#E5E7E4] text-[11px] font-bold uppercase tracking-wider text-[#58635D]">
                  <th className="py-3 px-3">Timestamp</th>
                  <th className="py-3 px-3">Actor &amp; Role</th>
                  <th className="py-3 px-3">Action</th>
                  <th className="py-3 px-3">Resource</th>
                  <th className="py-3 px-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7E4]/70">
                {filteredAuditLogs.map(log => (
                  <tr key={log.id} className="hover:bg-[#F5F6F4]/35">
                    <td className="py-3 px-3 text-[#58635D] tabular-nums whitespace-nowrap">
                      {new Date(log.createdAt).toLocaleString('en-IN', {
                        day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
                      })}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-bold text-[#12291F]">{log.actorName}</span>
                      <span className="ml-1.5 px-1.5 py-0.5 rounded bg-[#F5F6F4] text-[#12291F] text-[10px] font-bold uppercase">
                        {log.actorRole}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="px-2 py-0.5 rounded bg-[#163829]/10 text-[#163829] font-extrabold text-[10px] uppercase">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-semibold text-[#58635D] uppercase text-[11px]">
                      {log.resource}
                    </td>
                    <td className="py-3 px-3 text-[#12291F]">
                      {log.details}
                    </td>
                  </tr>
                ))}
                {filteredAuditLogs.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-[#58635D]">
                      No audit events match your filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'branding' && (
        <div className="halden-surface p-6 rounded-2xl max-w-2xl space-y-4">
          <div>
            <h2 className="font-extrabold text-[#12291F] text-base">School Identity & Helpline Numbers</h2>
            <p className="text-xs text-[#58635D]">
              Updates school branding, receipts, and Principal/Fee Office mobile contacts live across every portal.
            </p>
          </div>

          {savedBanner && (
            <div className="p-3 rounded-xl bg-[#163829]/10 border border-[#163829]/30 text-[#12291F] text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#163829]" />
              <span>Branding and helpline contacts saved across all views.</span>
            </div>
          )}

          <form onSubmit={handleSaveBranding} className="space-y-4 text-xs">
            <div>
              <label className="block text-[#12291F] font-bold mb-1">School Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] focus:outline-none focus:border-[#163829] text-sm font-bold"
                required
              />
            </div>

            <div>
              <label className="block text-[#12291F] font-bold mb-1">Tagline / Motto</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] focus:outline-none focus:border-[#163829]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#12291F] font-bold mb-1">Principal Contact Mobile</label>
                <input
                  type="text"
                  value={principalPhone}
                  onChange={(e) => setPrincipalPhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] tabular-nums"
                />
              </div>
              <div>
                <label className="block text-[#12291F] font-bold mb-1">Fee Management Mobile</label>
                <input
                  type="text"
                  value={feeOfficePhone}
                  onChange={(e) => setFeeOfficePhone(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[#12291F] font-bold mb-1">Affiliation Code</label>
                <input
                  type="text"
                  value={affiliationNo}
                  onChange={(e) => setAffiliationNo(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F]"
                />
              </div>
              <div>
                <label className="block text-[#12291F] font-bold mb-1">Campus Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F]"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
              <motion.button
                whileTap={{ scale: 0.96 }}
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#163829] hover:bg-[#12291F] text-white font-bold flex items-center gap-2 shadow-md cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>Save Changes</span>
              </motion.button>

              <motion.button
                whileTap={{ scale: 0.96 }}
                type="button"
                onClick={() => {
                  if (window.confirm('Reset all demo data back to clean synthetic seed?')) {
                    resetDemoData();
                  }
                }}
                className="px-4 py-2 rounded-xl text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Demo State</span>
              </motion.button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
