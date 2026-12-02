import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Invoice, Payment } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Download, 
  CheckCircle2, 
  X, 
  Search,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  Send,
  AlertTriangle,
  Users,
  Wallet
} from 'lucide-react';
import { jsPDF } from 'jspdf';

export const FeesPage: React.FC = () => {
  const { 
    currentUser, 
    students,
    invoices, 
    payments, 
    feeStructures, 
    recordPayment, 
    sendBulkFeeNotice,
    schoolSettings, 
    selectedChildId,
    isStudentInScope
  } = useAuth();

  const [activeTab, setActiveTab] = useState<'invoices' | 'analytics' | 'structures' | 'payments'>('invoices');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'overdue' | 'partial' | 'due' | 'paid'>('all');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 25;

  // Bulk Selection State (Slice 3)
  const [selectedInvoiceIds, setSelectedInvoiceIds] = useState<string[]>([]);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkTitle, setBulkTitle] = useState('Urgent: Pending Fee Clearance Reminder');
  const [bulkMessage, setBulkMessage] = useState('Your ward\'s tuition fee installment is pending/overdue. Please clear dues at the Fee Office or via UPI/Bank Transfer and share the UTR reference.');
  const [bulkConfirmation, setBulkConfirmation] = useState<string | null>(null);

  // Payment Recording Modal State
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [recordTargetInvoice, setRecordTargetInvoice] = useState<Invoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<number>(0);
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Cheque' | 'Bank Transfer'>('UPI');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [recordError, setRecordError] = useState('');

  const isFamilyView = currentUser.role === 'parent' || currentUser.role === 'student';
  const canManageFees = currentUser.role === 'fee_dept' || currentUser.role === 'admin';
  const activeWardId = currentUser.role === 'student' ? currentUser.linkedStudentId : selectedChildId;
  const scopedStudentIds = new Set(students.filter(isStudentInScope).map(s => s.id));

  const scopedInvoicesAll = invoices.filter(inv => 
    isFamilyView ? inv.studentId === activeWardId : scopedStudentIds.has(inv.studentId)
  );

  const visibleInvoices = scopedInvoicesAll.filter(inv => {
    const matchesStatus = statusFilter === 'all' || inv.status === statusFilter;
    const matchesSearch =
      inv.studentName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inv.admissionNo.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const visiblePayments = payments.filter(pay => 
    isFamilyView ? pay.studentId === activeWardId : scopedStudentIds.has(pay.studentId)
  );

  useEffect(() => {
    setPage(1);
    setSelectedInvoiceIds([]);
  }, [searchQuery, statusFilter, currentUser, activeTab]);

  const totalPages = Math.max(1, Math.ceil(visibleInvoices.length / PAGE_SIZE));
  const paginatedInvoices = visibleInvoices.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  // Analytics Calculations (Slice 3)
  const totalDeposited = visiblePayments.reduce((sum, p) => sum + p.amount, 0);
  const totalExpected = scopedInvoicesAll.reduce((sum, i) => sum + (i.total - i.concession), 0);
  const paidCount = scopedInvoicesAll.filter(i => i.status === 'paid').length;
  const pendingCount = scopedInvoicesAll.filter(i => i.status !== 'paid').length;
  const urgentFeeCount = scopedInvoicesAll.filter(i => i.status === 'overdue' || i.status === 'due').length;
  const collectionPct = Math.round((totalDeposited / (totalExpected || 1)) * 100);

  const classBreakdown = Array.from({ length: 10 }, (_, idx) => {
    const cName = `Class ${idx + 1}`;
    const clsInvoices = scopedInvoicesAll.filter(i => i.className === cName);
    const expected = clsInvoices.reduce((s, i) => s + (i.total - i.concession), 0);
    const collected = clsInvoices.reduce((s, i) => s + i.paidAmount, 0);
    return {
      className: cName,
      expected,
      collected,
      pct: Math.round((collected / (expected || 1)) * 100)
    };
  });

  const modeBreakdown = (['UPI', 'Bank Transfer', 'Cash', 'Cheque'] as const).map(mode => {
    const modePays = visiblePayments.filter(p => p.mode === mode);
    const total = modePays.reduce((s, p) => s + p.amount, 0);
    return {
      mode,
      count: modePays.length,
      total,
      pct: Math.round((total / (totalDeposited || 1)) * 100)
    };
  });

  const toggleInvoiceSelection = (id: string) => {
    setSelectedInvoiceIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const selectAllOverdue = () => {
    const ids = scopedInvoicesAll.filter(i => i.status === 'overdue').map(i => i.id);
    setSelectedInvoiceIds(ids);
  };

  const selectAllPending = () => {
    const ids = scopedInvoicesAll.filter(i => i.balanceAmount > 0).map(i => i.id);
    setSelectedInvoiceIds(ids);
  };

  const handleSendBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = sendBulkFeeNotice(selectedInvoiceIds, bulkTitle, bulkMessage);
    setBulkConfirmation(
      `Bulk Notice Sent! Dispatched simultaneously to ${res.notifiedParents} Parent(s) and ${res.notifiedTeachers} Class Teacher(s) covering ₹${res.totalDues.toLocaleString('en-IN')} in pending dues.`
    );
    setIsBulkModalOpen(false);
    setSelectedInvoiceIds([]);
  };

  const downloadReceiptPDF = (pay: Payment) => {
    const doc = new jsPDF();

    doc.setFillColor(22, 56, 41);
    doc.rect(0, 0, 210, 32, 'F');
    doc.setFillColor(241, 236, 227);
    doc.rect(0, 30, 210, 2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(schoolSettings.schoolName.toUpperCase(), 14, 16);
    
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`${schoolSettings.address} | Affiliation: ${schoolSettings.affiliationNo}`, 14, 24);

    doc.setTextColor(27, 27, 26);
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('OFFICIAL FEE PAYMENT RECEIPT', 14, 44);

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Receipt No: ${pay.receiptNo}`, 14, 52);
    doc.text(`Date of Issue: ${pay.paidOn}`, 14, 58);
    doc.text(`Mode of Payment: ${pay.mode} (${pay.reference})`, 14, 64);

    doc.setFillColor(232, 229, 222);
    doc.roundedRect(14, 72, 182, 30, 3, 3, 'F');
    doc.setFont('helvetica', 'bold');
    doc.text(`Student Name: ${pay.studentName}`, 20, 80);
    doc.setFont('helvetica', 'normal');
    doc.text(`Class & Section: ${pay.className}`, 20, 86);
    doc.text(`Admission Number: ${pay.admissionNo}`, 20, 92);
    doc.text(`Academic Year: ${schoolSettings.academicYear}`, 120, 86);

    doc.setDrawColor(211, 207, 198);
    doc.line(14, 115, 196, 115);
    doc.setFont('helvetica', 'bold');
    doc.text('Particulars', 20, 122);
    doc.text('Amount (INR)', 150, 122);
    doc.line(14, 126, 196, 126);

    doc.setFont('helvetica', 'normal');
    doc.text('Composite Tuition & Institutional Facility Fee', 20, 134);
    doc.text(`Rs. ${pay.amount.toLocaleString('en-IN')}`, 150, 134);

    doc.line(14, 142, 196, 142);
    doc.setFont('helvetica', 'bold');
    doc.text('TOTAL AMOUNT RECEIVED:', 20, 150);
    doc.text(`Rs. ${pay.amount.toLocaleString('en-IN')}`, 150, 150);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(94, 93, 89);
    doc.text('This is a computer-generated fee acknowledgment issued by Campusly.', 14, 180);
    doc.text(`Recorded By: ${pay.recordedBy} | Zero Payment Gateway Charges.`, 14, 186);

    doc.save(`${pay.receiptNo}_${pay.studentName.replace(/\s+/g, '_')}.pdf`);
  };

  const handleOpenRecordModal = (inv: Invoice) => {
    setRecordTargetInvoice(inv);
    setPaymentAmount(inv.balanceAmount);
    setPaymentMode('UPI');
    setPaymentReference(`UPI/${Date.now().toString().slice(-6)}/SBI`);
    setPaymentNotes('');
    setRecordError('');
    setIsRecordModalOpen(true);
  };

  const handleSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recordTargetInvoice) return;

    if (paymentAmount <= 0) {
      setRecordError('Amount must be greater than zero');
      return;
    }
    if (paymentAmount > recordTargetInvoice.balanceAmount) {
      setRecordError(`Amount cannot exceed pending balance of Rs. ${recordTargetInvoice.balanceAmount.toLocaleString('en-IN')}`);
      return;
    }
    if (!paymentReference.trim()) {
      setRecordError('Please provide a payment reference (UTR, Cheque number, etc.)');
      return;
    }

    try {
      const pay = recordPayment(
        recordTargetInvoice.id,
        paymentAmount,
        paymentMode,
        paymentReference,
        paymentNotes
      );
      setIsRecordModalOpen(false);
      downloadReceiptPDF(pay);
    } catch (err: any) {
      setRecordError(err.message || 'Payment recording failed');
    }
  };

  return (
    <div className="space-y-6 text-left">
      {/* Halden Graphite Header */}
      <div className="halden-graphite-panel p-6 rounded-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-white">
              Fee Ledger & Analytics
            </span>
            <span className="text-xs text-white/80 font-medium">Zero Payment Gateway Charges</span>
          </div>
          <h1 className="text-2xl font-extrabold text-[#FFFFFF] mt-1.5 tracking-tight">
            {isFamilyView ? 'Fee Invoices & Receipts' : 'Fee Management, Bulk Reminders & Analytics'}
          </h1>
          <p className="text-xs text-white/75 mt-1">
            {isFamilyView
              ? 'View remaining balance, last date to clear dues, and download official PDF receipts.'
              : 'Record manual payments, trigger simultaneous Parent + Teacher defaulter notices, and inspect real-time collections.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center bg-black/35 rounded-xl p-1 border border-white/15">
          {[
            { id: 'invoices', label: `Invoices (${visibleInvoices.length})` },
            { id: 'analytics', label: 'Fee Analytics', show: canManageFees },
            { id: 'structures', label: 'Structures', show: !isFamilyView },
            { id: 'payments', label: `Receipts (${visiblePayments.length})` }
          ]
            .filter(t => t.show !== false)
            .map(tab => {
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
                      layoutId="feesTabPill"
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

      {/* BULK CONFIRMATION BANNER */}
      {bulkConfirmation && (
        <div className="p-4 rounded-2xl bg-[#163829]/10 border border-[#163829]/30 text-[#12291F] text-xs font-bold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#163829] shrink-0" />
            <span>{bulkConfirmation}</span>
          </div>
          <button onClick={() => setBulkConfirmation(null)} className="text-[#58635D] hover:text-[#12291F] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: INVOICES + MULTI-SELECT BULK DEFAULTER NOTICE */}
      {activeTab === 'invoices' && (
        <>
          {!isFamilyView && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-64">
                  <Search className="w-4 h-4 text-[#58635D] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search student, invoice #, ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 rounded-xl text-xs bg-[#FFFFFF] border border-[#E5E7E4] text-[#12291F] placeholder-[#58635D] focus:outline-none focus:border-[#163829]"
                  />
                </div>

                {canManageFees && (
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={selectAllOverdue}
                      className="px-2.5 py-2 rounded-xl text-xs font-bold bg-[#FFFFFF] border border-[#E5E7E4] text-rose-700 hover:bg-rose-50 cursor-pointer"
                    >
                      Select Overdue ({scopedInvoicesAll.filter(i => i.status === 'overdue').length})
                    </button>
                    <button
                      onClick={selectAllPending}
                      className="px-2.5 py-2 rounded-xl text-xs font-bold bg-[#FFFFFF] border border-[#E5E7E4] text-[#12291F] hover:bg-[#F5F6F4] cursor-pointer"
                    >
                      Select All Pending
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                {(['all', 'overdue', 'partial', 'due', 'paid'] as const).map(st => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase cursor-pointer transition-colors border ${
                      statusFilter === st
                        ? 'bg-[#12291F] text-white border-[#12291F]'
                        : 'bg-[#FFFFFF] text-[#58635D] border-[#E5E7E4] hover:bg-[#F5F6F4]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* SLICE 3 FLOATING BULK ACTION BAR */}
          <AnimatePresence>
            {canManageFees && selectedInvoiceIds.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                className="halden-klein-panel p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3"
              >
                <div className="text-xs font-bold">
                  <span className="tabular-nums">{selectedInvoiceIds.length} Pending Account(s) Selected</span>
                  <span className="mx-2 opacity-60">•</span>
                  <span className="tabular-nums">
                    Total Due: ₹{invoices.filter(i => selectedInvoiceIds.includes(i.id)).reduce((s, i) => s + i.balanceAmount, 0).toLocaleString('en-IN')}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setSelectedInvoiceIds([])}
                    className="px-3 py-1.5 rounded-lg text-xs font-bold bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                  >
                    Clear
                  </button>
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    onClick={() => setIsBulkModalOpen(true)}
                    className="px-4 py-2 rounded-xl text-xs font-extrabold bg-[#12291F] text-white hover:bg-black flex items-center gap-2 shadow-md cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Bulk Notice (Parents + Teachers)</span>
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="halden-surface rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#F5F6F4]/60 text-[#58635D] font-bold border-b border-[#E5E7E4] uppercase tracking-wider text-[11px]">
                  <tr>
                    {canManageFees && <th className="py-3.5 px-3 w-10">Pick</th>}
                    <th className="py-3.5 px-4">Invoice #</th>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Class</th>
                    <th className="py-3.5 px-4">Last Date</th>
                    <th className="py-3.5 px-4 text-right">Total</th>
                    <th className="py-3.5 px-4 text-right">Paid</th>
                    <th className="py-3.5 px-4 text-right">Balance</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E7E4]/55">
                  {paginatedInvoices.map(inv => {
                    const isChecked = selectedInvoiceIds.includes(inv.id);
                    return (
                      <tr key={inv.id} className={`transition-colors ${isChecked ? 'bg-[#163829]/5' : 'hover:bg-[#F5F6F4]/45'}`}>
                        {canManageFees && (
                          <td className="py-3.5 px-3">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={inv.balanceAmount <= 0}
                              onChange={() => toggleInvoiceSelection(inv.id)}
                              className="rounded border-[#E5E7E4] text-[#163829] cursor-pointer disabled:opacity-30"
                            />
                          </td>
                        )}
                        <td className="py-3.5 px-4 font-bold text-[#12291F] tabular-nums">{inv.invoiceNo}</td>
                        <td className="py-3.5 px-4">
                          <span className="font-bold text-[#12291F] block">{inv.studentName}</span>
                          <span className="text-[11px] text-[#58635D] tabular-nums">{inv.admissionNo}</span>
                        </td>
                        <td className="py-3.5 px-4 text-[#12291F] font-semibold">{inv.className}-{inv.sectionName}</td>
                        <td className="py-3.5 px-4 text-[#58635D] tabular-nums">{inv.dueDate}</td>
                        <td className="py-3.5 px-4 text-[#12291F] font-bold text-right tabular-nums">
                          ₹{(inv.total - inv.concession).toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-emerald-700 font-bold text-right tabular-nums">
                          ₹{inv.paidAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4 text-rose-700 font-extrabold text-right tabular-nums">
                          ₹{inv.balanceAmount.toLocaleString('en-IN')}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            inv.status === 'paid' ? 'bg-emerald-100 text-emerald-800' :
                            inv.status === 'partial' ? 'bg-[#163829]/10 text-[#163829]' :
                            inv.status === 'overdue' ? 'bg-rose-700 text-white' : 'bg-amber-100 text-amber-900'
                          }`}>
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {canManageFees && inv.balanceAmount > 0 && (
                            <motion.button
                              whileTap={{ scale: 0.96 }}
                              onClick={() => handleOpenRecordModal(inv)}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#163829] hover:bg-[#12291F] transition-colors cursor-pointer"
                            >
                              Record Pay
                            </motion.button>
                          )}

                          {isFamilyView && payments.find(p => p.invoiceId === inv.id) && (
                            <motion.button
                              whileTap={{ scale: 0.96 }}
                              onClick={() => {
                                const p = payments.find(pay => pay.invoiceId === inv.id);
                                if (p) downloadReceiptPDF(p);
                              }}
                              className="px-3 py-1.5 rounded-lg text-xs font-bold text-[#12291F] bg-[#F5F6F4] hover:bg-[#163829] hover:text-white transition-colors cursor-pointer flex items-center gap-1 ml-auto"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Receipt</span>
                            </motion.button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-4 py-3 bg-[#F5F6F4]/50 border-t border-[#E5E7E4] flex items-center justify-between text-xs text-[#58635D]">
                <span className="tabular-nums">
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({visibleInvoices.length} invoices)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5E7E4] bg-[#FFFFFF] hover:bg-[#F5F6F4] disabled:opacity-40 cursor-pointer flex items-center gap-1 font-bold"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    disabled={page === totalPages}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5E7E4] bg-[#FFFFFF] hover:bg-[#F5F6F4] disabled:opacity-40 cursor-pointer flex items-center gap-1 font-bold"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 2: SLICE 3 FEE ANALYTICS PAGE */}
      {activeTab === 'analytics' && canManageFees && (
        <div className="space-y-6">
          {/* Top 4 Executive Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="halden-klein-panel p-5 rounded-2xl">
              <div className="flex items-center justify-between text-white/80">
                <span className="text-[11px] font-bold uppercase tracking-wider">Total Deposited</span>
                <Wallet className="w-4 h-4" />
              </div>
              <div className="text-2xl font-extrabold text-white mt-2 tabular-nums">
                ₹{totalDeposited.toLocaleString('en-IN')}
              </div>
              <p className="text-[11px] text-white/80 mt-1 tabular-nums">
                {collectionPct}% of ₹{totalExpected.toLocaleString('en-IN')} billed
              </p>
            </div>

            <div className="halden-card p-5 rounded-2xl">
              <div className="flex items-center justify-between text-[#58635D]">
                <span className="text-[11px] font-bold uppercase tracking-wider">Students Paid Full</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-700" />
              </div>
              <div className="text-2xl font-extrabold text-[#12291F] mt-2 tabular-nums">
                {paidCount}
              </div>
              <p className="text-[11px] text-emerald-700 font-bold mt-1">
                Zero outstanding balance
              </p>
            </div>

            <div className="halden-card p-5 rounded-2xl">
              <div className="flex items-center justify-between text-[#58635D]">
                <span className="text-[11px] font-bold uppercase tracking-wider">Pending Fee Students</span>
                <Users className="w-4 h-4 text-[#163829]" />
              </div>
              <div className="text-2xl font-extrabold text-[#12291F] mt-2 tabular-nums">
                {pendingCount}
              </div>
              <p className="text-[11px] text-[#58635D] font-semibold mt-1 tabular-nums">
                ₹{(totalExpected - totalDeposited).toLocaleString('en-IN')} receivable
              </p>
            </div>

            <div className="halden-card p-5 rounded-2xl border-l-4 border-l-rose-600">
              <div className="flex items-center justify-between text-[#58635D]">
                <span className="text-[11px] font-bold uppercase tracking-wider">Immediate Action Fee</span>
                <AlertTriangle className="w-4 h-4 text-rose-600" />
              </div>
              <div className="text-2xl font-extrabold text-rose-700 mt-2 tabular-nums">
                {urgentFeeCount}
              </div>
              <p className="text-[11px] text-rose-700 font-bold mt-1">
                Overdue or due within 7 days
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Class-Wise Fee Collection Progress */}
            <div className="lg:col-span-7 halden-surface p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <div>
                  <h2 className="text-base font-extrabold text-[#12291F]">Class-Wise Collection Ratio (Classes 1–10)</h2>
                  <p className="text-xs text-[#58635D]">Collected vs Expected Annual Tuition</p>
                </div>
                <BarChart3 className="w-4 h-4 text-[#163829]" />
              </div>

              <div className="space-y-3">
                {classBreakdown.map(row => (
                  <div key={row.className} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#12291F]">{row.className}</span>
                      <span className="text-[#58635D] tabular-nums">
                        <strong className="text-[#12291F]">₹{(row.collected / 100000).toFixed(2)}L</strong> / ₹{(row.expected / 100000).toFixed(2)}L ({row.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#F5F6F4] overflow-hidden">
                      <div
                        className="h-2 rounded-full bg-[#163829]"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Channel Breakdown & Quick Defaulter Trigger */}
            <div className="lg:col-span-5 space-y-6">
              <div className="halden-surface p-6 rounded-2xl space-y-4">
                <div className="border-b border-[#E5E7E4] pb-3">
                  <h2 className="text-base font-extrabold text-[#12291F]">Deposit Channel Breakdown</h2>
                  <p className="text-xs text-[#58635D]">100% Zero-Fee Manual Collection Modes</p>
                </div>
                <div className="space-y-3">
                  {modeBreakdown.map(m => (
                    <div key={m.mode} className="p-3 rounded-xl bg-[#F5F6F4]/55 border border-[#E5E7E4] flex items-center justify-between text-xs">
                      <div>
                        <span className="font-extrabold text-[#12291F] block">{m.mode}</span>
                        <span className="text-[11px] text-[#58635D] tabular-nums">{m.count} transactions</span>
                      </div>
                      <div className="text-right tabular-nums">
                        <span className="font-extrabold text-[#12291F] block">₹{m.total.toLocaleString('en-IN')}</span>
                        <span className="text-[11px] font-bold text-[#163829]">{m.pct}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="halden-graphite-panel p-5 rounded-2xl space-y-3">
                <h3 className="text-sm font-extrabold text-white">Action Required: Notify Overdue Students</h3>
                <p className="text-xs text-white/75 leading-relaxed">
                  {scopedInvoicesAll.filter(i => i.status === 'overdue').length} overdue accounts can be notified at once to both Parents and Class Teachers.
                </p>
                <motion.button
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    selectAllOverdue();
                    setActiveTab('invoices');
                    setIsBulkModalOpen(true);
                  }}
                  className="w-full py-2.5 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Notify All Overdue (Parents + Teachers)</span>
                </motion.button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CLASS STRUCTURES */}
      {activeTab === 'structures' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {feeStructures.map(fs => (
            <div key={fs.id} className="halden-card p-5 rounded-2xl space-y-3">
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-2">
                <h3 className="font-extrabold text-[#12291F] text-sm">{fs.className}</h3>
                <span className="text-xs font-bold text-[#163829] bg-[#163829]/10 px-2.5 py-0.5 rounded-full tabular-nums">
                  ₹{fs.totalAnnualAmount.toLocaleString('en-IN')}/yr
                </span>
              </div>
              <div className="space-y-1.5 text-xs">
                {fs.items.map(item => (
                  <div key={item.id} className="flex items-center justify-between text-[#58635D]">
                    <span>{item.head}</span>
                    <span className="font-bold text-[#12291F] tabular-nums">₹{item.amount.toLocaleString('en-IN')}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: RECEIPTS LOG */}
      {activeTab === 'payments' && (
        <div className="halden-surface rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#F5F6F4]/60 text-[#58635D] font-bold border-b border-[#E5E7E4] uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3.5 px-4">Receipt #</th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4">Mode & Ref</th>
                  <th className="py-3.5 px-4">Recorded By</th>
                  <th className="py-3.5 px-4 text-right">PDF Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7E4]/55">
                {visiblePayments.slice(0, 50).map(pay => (
                  <tr key={pay.id} className="hover:bg-[#F5F6F4]/45 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-[#12291F] tabular-nums">{pay.receiptNo}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-bold text-[#12291F] block">{pay.studentName}</span>
                      <span className="text-[11px] text-[#58635D]">{pay.className}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#58635D] tabular-nums">{pay.paidOn}</td>
                    <td className="py-3.5 px-4 text-emerald-700 font-extrabold text-right tabular-nums">
                      ₹{pay.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-[#12291F] block font-semibold">{pay.mode}</span>
                      <span className="text-[10px] text-[#58635D]">{pay.reference}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#58635D]">{pay.recordedBy}</td>
                    <td className="py-3.5 px-4 text-right">
                      <motion.button
                        whileTap={{ scale: 0.96 }}
                        onClick={() => downloadReceiptPDF(pay)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-bold text-[#12291F] bg-[#F5F6F4] hover:bg-[#163829] hover:text-white transition-colors cursor-pointer flex items-center gap-1 ml-auto"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </motion.button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: BULK DEFAULTER NOTICE (PARENTS + TEACHERS) */}
      <AnimatePresence>
        {isBulkModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/45 backdrop-blur-sm p-4"
            onClick={() => setIsBulkModalOpen(false)}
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
                    Simultaneous Dual Broadcast
                  </span>
                  <h3 className="text-base font-extrabold text-[#12291F]">Send Bulk Fee Notice</h3>
                </div>
                <button
                  onClick={() => setIsBulkModalOpen(false)}
                  className="text-[#58635D] hover:text-[#12291F] p-1.5 rounded-lg bg-[#F5F6F4] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSendBulkSubmit} className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] font-semibold text-[#12291F]">
                  Sending to <strong className="text-[#163829]">{selectedInvoiceIds.length}</strong> selected student account(s). Both their <strong>Parents</strong> and <strong>Respective Class Teachers</strong> will be notified immediately.
                </div>

                <div>
                  <label className="block text-[#12291F] font-bold mb-1">Reminder Title</label>
                  <input
                    type="text"
                    value={bulkTitle}
                    onChange={(e) => setBulkTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[#12291F] font-bold mb-1">Message to Parents & Teachers</label>
                  <textarea
                    rows={4}
                    value={bulkMessage}
                    onChange={(e) => setBulkMessage(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] resize-none"
                    required
                  />
                </div>

                <motion.button
                  whileTap={{ scale: 0.96 }}
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-[#163829] hover:bg-[#12291F] text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>Dispatch to All Selected Parents & Teachers</span>
                </motion.button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: RECORD OFFLINE PAYMENT */}
      <AnimatePresence>
        {isRecordModalOpen && recordTargetInvoice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/45 backdrop-blur-sm p-4"
            onClick={() => setIsRecordModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 10 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 10 }}
              transition={{ type: 'spring', stiffness: 360, damping: 28 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-[#FFFFFF] p-6 rounded-2xl border border-[#E5E7E4] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <div>
                  <span className="text-[10px] text-[#163829] uppercase font-extrabold tracking-wider">
                    Cash Counter Entry
                  </span>
                  <h3 className="text-base font-extrabold text-[#12291F]">Record Offline Payment</h3>
                </div>
                <button
                  onClick={() => setIsRecordModalOpen(false)}
                  className="text-[#58635D] hover:text-[#12291F] p-1.5 rounded-lg bg-[#F5F6F4] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitPayment} className="space-y-3 text-xs">
                {recordError && (
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                    {recordError}
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-[#F5F6F4] border border-[#E5E7E4] space-y-1">
                  <div className="flex justify-between text-[#58635D]">
                    <span>Student:</span>
                    <span className="font-bold text-[#12291F]">{recordTargetInvoice.studentName}</span>
                  </div>
                  <div className="flex justify-between text-[#58635D]">
                    <span>Invoice #:</span>
                    <span className="font-bold text-[#12291F]">{recordTargetInvoice.invoiceNo}</span>
                  </div>
                  <div className="flex justify-between text-[#58635D]">
                    <span>Pending Balance:</span>
                    <span className="font-extrabold text-rose-700 tabular-nums">
                      ₹{recordTargetInvoice.balanceAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[#12291F] font-bold mb-1">Payment Amount (INR)</label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-bold focus:outline-none focus:border-[#163829]"
                    max={recordTargetInvoice.balanceAmount}
                    min={1}
                  />
                </div>

                <div>
                  <label className="block text-[#12291F] font-bold mb-1">Payment Mode</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] font-semibold focus:outline-none focus:border-[#163829]"
                  >
                    <option value="UPI">UPI (GooglePay / PhonePe / Paytm)</option>
                    <option value="Cash">Cash (Counter Deposit)</option>
                    <option value="Cheque">Cheque / Demand Draft</option>
                    <option value="Bank Transfer">NEFT / RTGS / IMPS</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#12291F] font-bold mb-1">Transaction Reference / UTR #</label>
                  <input
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] focus:outline-none focus:border-[#163829]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[#12291F] font-bold mb-1">Notes (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Cleared Term 2 balance"
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-[#E5E7E4] text-[#12291F] focus:outline-none focus:border-[#163829]"
                  />
                </div>

                <div className="pt-2">
                  <motion.button
                    whileTap={{ scale: 0.96 }}
                    type="submit"
                    className="w-full py-2.5 rounded-xl text-xs font-bold text-white bg-[#163829] hover:bg-[#12291F] shadow-md flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Confirm Payment & Download Receipt</span>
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
