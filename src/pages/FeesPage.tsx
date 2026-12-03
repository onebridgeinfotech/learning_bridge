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
    doc.text('This is a computer-generated fee acknowledgment issued by ClassBridge.', 14, 180);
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
      {/* Unboxed Architectural Title Row + Underline Tab Strip */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-[#163829] text-[#F1ECE3]">
                {isFamilyView ? 'Fees & Receipts' : 'Fee Office'}
              </span>
              <span className="text-xs text-[#58635D] font-medium">
                Direct school collection • Zero payment gateway charges
              </span>
            </div>
            <h1 className="text-2xl font-bold text-[#111915] tracking-tight">
              {isFamilyView ? 'Fee Invoices & PDF Receipts' : 'Fee Collection & Reminders'}
            </h1>
            <p className="text-xs sm:text-sm text-[#58635D]">
              {isFamilyView
                ? 'Check remaining fees, due dates, and download official PDF payment receipts.'
                : 'Search students to collect payments, download PDF receipts, send due reminders, or check collection totals.'}
            </p>
          </div>

          {canManageFees && activeTab !== 'analytics' && (
            <button
              type="button"
              onClick={() => {
                selectAllOverdue();
                setIsBulkModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#163829] hover:bg-[#214E3A] text-white flex items-center gap-2 cursor-pointer btn-tactile shrink-0"
            >
              <Send className="w-3.5 h-3.5 text-[#F1ECE3]" />
              <span>Remind Overdue ({scopedInvoicesAll.filter(i => i.status === 'overdue').length})</span>
            </button>
          )}
        </div>

        {/* Full-Width 1px Underline Tab Bar */}
        <div className="border-b border-[#E5E7E4] flex items-center gap-6 overflow-x-auto">
          {[
            { id: 'invoices', label: `Fee Ledger (${visibleInvoices.length})` },
            { id: 'analytics', label: 'Collection Summary', show: canManageFees },
            { id: 'structures', label: 'Class Fee Rates', show: !isFamilyView },
            { id: 'payments', label: `Receipt History (${visiblePayments.length})` }
          ]
            .filter(t => t.show !== false)
            .map(tab => {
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

      {/* Confirmation Banner */}
      {bulkConfirmation && (
        <div className="p-4 rounded-2xl bg-[#DCFAE5] border border-[#BBF7D0] text-[#04250E] text-xs font-semibold flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#163829] shrink-0" />
            <span>{bulkConfirmation}</span>
          </div>
          <button type="button" onClick={() => setBulkConfirmation(null)} aria-label="Dismiss notification" className="text-[#04250E]/70 hover:text-[#04250E] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: FEE LEDGER */}
      {activeTab === 'invoices' && (
        <>
          {!isFamilyView && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-64">
                  <Search className="w-4 h-4 text-[#58635D] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search student, invoice #, or ID..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full h-9 pl-9 pr-3 rounded-xl text-xs bg-white border border-[#D1D5DB] text-[#111915] placeholder-[#58635D] focus:outline-none focus:border-[#163829]"
                  />
                </div>

                {canManageFees && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={selectAllOverdue}
                      className="h-9 px-3 rounded-xl text-xs font-semibold bg-white border border-[#D1D5DB] text-[#831C1E] hover:bg-[#FFEDEA] cursor-pointer transition-colors"
                    >
                      Pick Overdue ({scopedInvoicesAll.filter(i => i.status === 'overdue').length})
                    </button>
                    <button
                      type="button"
                      onClick={selectAllPending}
                      className="h-9 px-3 rounded-xl text-xs font-semibold bg-white border border-[#D1D5DB] text-[#111915] hover:bg-[#F1ECE3] cursor-pointer transition-colors"
                    >
                      Pick All Unpaid
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'overdue', 'partial', 'due', 'paid'] as const).map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`h-8 px-3 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors border ${
                      statusFilter === st
                        ? 'bg-[#163829] text-white border-[#163829]'
                        : 'bg-white text-[#58635D] border-[#E5E7E4] hover:bg-[#F1ECE3] hover:text-[#111915]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Selection Action Bar */}
          {canManageFees && selectedInvoiceIds.length > 0 && (
            <div className="bg-[#163829] text-white p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold">
                <span className="tabular-nums">{selectedInvoiceIds.length} unpaid account{selectedInvoiceIds.length === 1 ? '' : 's'} selected</span>
                <span className="mx-2 opacity-60">•</span>
                <span className="tabular-nums text-[#F1ECE3]">
                  Total Due: ₹{invoices.filter(i => selectedInvoiceIds.includes(i.id)).reduce((s, i) => s + i.balanceAmount, 0).toLocaleString('en-IN')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedInvoiceIds([])}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-white/15 hover:bg-white/25 text-white cursor-pointer"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={() => setIsBulkModalOpen(true)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold bg-[#F1ECE3] text-[#12291F] hover:bg-white flex items-center gap-2 cursor-pointer btn-tactile"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Fee Reminder (Parents + Teachers)</span>
                </button>
              </div>
            </div>
          )}

          <div className="halden-surface rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[#58635D] font-semibold border-b border-[#E5E7E4] text-xs">
                  <tr>
                    {canManageFees && <th className="py-3.5 px-3 w-10">Pick</th>}
                    <th className="py-3.5 px-4">Invoice #</th>
                    <th className="py-3.5 px-4">Student</th>
                    <th className="py-3.5 px-4">Class</th>
                    <th className="py-3.5 px-4">Due Date</th>
                    <th className="py-3.5 px-4 text-right">Total</th>
                    <th className="py-3.5 px-4 text-right">Paid</th>
                    <th className="py-3.5 px-4 text-right">Balance</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#ECEEEB]">
                  {paginatedInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={canManageFees ? 10 : 9} className="py-10 px-4 text-center text-sm text-[#58635D]">
                        No invoices match your search or status filter.
                      </td>
                    </tr>
                  ) : (
                    paginatedInvoices.map(inv => {
                      const isChecked = selectedInvoiceIds.includes(inv.id);
                      return (
                        <tr key={inv.id} className={`transition-colors ${isChecked ? 'bg-[#F1ECE3]/60' : 'hover:bg-[#F5F6F4]/60'}`}>
                          {canManageFees && (
                            <td className="py-3.5 px-3">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                disabled={inv.balanceAmount <= 0}
                                onChange={() => toggleInvoiceSelection(inv.id)}
                                className="rounded border-[#D1D5DB] accent-[#163829] cursor-pointer disabled:opacity-30"
                              />
                            </td>
                          )}
                          <td className="py-3.5 px-4 font-semibold text-[#111915] tabular-nums">{inv.invoiceNo}</td>
                          <td className="py-3.5 px-4">
                            <span className="font-semibold text-[#111915] block">{inv.studentName}</span>
                            <span className="text-[11px] text-[#58635D] tabular-nums">{inv.admissionNo}</span>
                          </td>
                          <td className="py-3.5 px-4 text-[#111915] font-medium">{inv.className}-{inv.sectionName}</td>
                          <td className="py-3.5 px-4 text-[#58635D] tabular-nums">{inv.dueDate}</td>
                          <td className="py-3.5 px-4 text-[#111915] font-medium text-right tabular-nums">
                            ₹{(inv.total - inv.concession).toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4 text-[#163829] font-semibold text-right tabular-nums">
                            ₹{inv.paidAmount.toLocaleString('en-IN')}
                          </td>
                          <td className={`py-3.5 px-4 font-bold text-right tabular-nums ${inv.balanceAmount > 0 ? 'text-[#831C1E]' : 'text-[#58635D]'}`}>
                            ₹{inv.balanceAmount.toLocaleString('en-IN')}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold capitalize ${
                              inv.status === 'paid' ? 'bg-[#DCFAE5] text-[#04250E]' :
                              inv.status === 'partial' ? 'bg-[#F1ECE3] text-[#6E5A44]' :
                              inv.status === 'overdue' ? 'bg-[#FFEDEA] text-[#831C1E]' : 'bg-[#FFFBEB] text-[#92400E]'
                            }`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            {canManageFees && inv.balanceAmount > 0 && (
                              <button
                                type="button"
                                onClick={() => handleOpenRecordModal(inv)}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#163829] hover:bg-[#214E3A] transition-colors cursor-pointer btn-tactile"
                              >
                                Collect Fee
                              </button>
                            )}

                            {isFamilyView && payments.find(p => p.invoiceId === inv.id) && (
                              <button
                                type="button"
                                onClick={() => {
                                  const p = payments.find(pay => pay.invoiceId === inv.id);
                                  if (p) downloadReceiptPDF(p);
                                }}
                                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#111915] bg-[#F5F6F4] border border-[#E5E7E4] hover:bg-[#163829] hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>PDF Receipt</span>
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="px-4 py-3 bg-[#F5F6F4]/60 border-t border-[#E5E7E4] flex items-center justify-between text-xs text-[#58635D]">
                <span className="tabular-nums">
                  Page <strong>{page}</strong> of <strong>{totalPages}</strong> ({visibleInvoices.length} invoices)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5E7E4] bg-white hover:bg-[#F1ECE3] disabled:opacity-40 cursor-pointer flex items-center gap-1 font-semibold text-[#111915]"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <button
                    type="button"
                    disabled={page === totalPages}
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-[#E5E7E4] bg-white hover:bg-[#F1ECE3] disabled:opacity-40 cursor-pointer flex items-center gap-1 font-semibold text-[#111915]"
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

      {/* TAB 2: COLLECTION SUMMARY (Framed-Sheet Bar List Analytics) */}
      {activeTab === 'analytics' && canManageFees && (
        <div className="space-y-6">
          {/* Unified 4-Column Divided KPI Strip */}
          <section className="bg-white rounded-2xl border border-[#E5E7E4] overflow-hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E5E7E4]">
            <div className="p-5 bg-[#163829] text-white">
              <div className="flex items-center justify-between text-[#E6DEC8]">
                <span className="text-xs font-semibold">Total Collected</span>
                <Wallet className="w-4 h-4" />
              </div>
              <div className="text-2xl font-bold mt-2 tabular-nums">
                ₹{totalDeposited.toLocaleString('en-IN')}
              </div>
              <p className="text-xs text-white/80 mt-1 tabular-nums">
                {collectionPct}% of ₹{totalExpected.toLocaleString('en-IN')} billed
              </p>
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between text-[#58635D]">
                <span className="text-xs font-semibold">Paid in Full</span>
                <CheckCircle2 className="w-4 h-4 text-[#163829]" />
              </div>
              <div className="text-2xl font-bold text-[#111915] mt-2 tabular-nums">
                {paidCount}
              </div>
              <p className="text-xs text-[#163829] font-medium mt-1">
                Zero balance left
              </p>
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between text-[#58635D]">
                <span className="text-xs font-semibold">Pending Accounts</span>
                <Users className="w-4 h-4 text-[#163829]" />
              </div>
              <div className="text-2xl font-bold text-[#111915] mt-2 tabular-nums">
                {pendingCount}
              </div>
              <p className="text-xs text-[#58635D] mt-1 tabular-nums">
                ₹{(totalExpected - totalDeposited).toLocaleString('en-IN')} remaining
              </p>
            </div>

            <div className="p-5">
              <div className="flex items-center justify-between text-[#58635D]">
                <span className="text-xs font-semibold">Overdue / Due Soon</span>
                <AlertTriangle className="w-4 h-4 text-[#831C1E]" />
              </div>
              <div className="text-2xl font-bold text-[#831C1E] mt-2 tabular-nums">
                {urgentFeeCount}
              </div>
              <p className="text-xs text-[#831C1E] font-medium mt-1">
                Past due date or within 7 days
              </p>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left: Class-Wise Collection Bar List */}
            <div className="lg:col-span-7 halden-surface p-6 rounded-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <div>
                  <h2 className="text-sm font-bold text-[#111915]">Collection by Class (Classes 1–10)</h2>
                  <p className="text-xs text-[#58635D]">Collected vs annual tuition expected</p>
                </div>
                <BarChart3 className="w-4 h-4 text-[#163829]" />
              </div>

              <div className="space-y-3">
                {classBreakdown.map(row => (
                  <div key={row.className} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#111915]">{row.className}</span>
                      <span className="text-[#58635D] tabular-nums">
                        <strong className="text-[#111915]">₹{(row.collected / 100000).toFixed(2)}L</strong> / ₹{(row.expected / 100000).toFixed(2)}L ({row.pct}%)
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-[#F5F6F4] overflow-hidden">
                      <div
                        className="h-2.5 rounded-full bg-[#163829]"
                        style={{ width: `${row.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Payment Modes + Reminder Prompt */}
            <div className="lg:col-span-5 space-y-5">
              <div className="halden-surface p-6 rounded-2xl space-y-4">
                <div className="border-b border-[#E5E7E4] pb-3">
                  <h2 className="text-sm font-bold text-[#111915]">Payment Modes</h2>
                  <p className="text-xs text-[#58635D]">Zero gateway deductions across all modes</p>
                </div>
                <div className="divide-y divide-[#ECEEEB]">
                  {modeBreakdown.map(m => (
                    <div key={m.mode} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-[#111915] block">{m.mode}</span>
                        <span className="text-[11px] text-[#58635D] tabular-nums">{m.count} payments</span>
                      </div>
                      <div className="text-right tabular-nums">
                        <span className="font-bold text-[#111915] block">₹{m.total.toLocaleString('en-IN')}</span>
                        <span className="text-[11px] font-medium text-[#163829]">{m.pct}%</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="halden-limestone-panel p-5 rounded-2xl space-y-3">
                <h3 className="text-sm font-bold text-[#12291F]">Send Overdue Fee Reminders</h3>
                <p className="text-xs text-[#58635D] leading-relaxed">
                  {scopedInvoicesAll.filter(i => i.status === 'overdue').length} overdue families can be notified together along with their Class Teachers.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    selectAllOverdue();
                    setActiveTab('invoices');
                    setIsBulkModalOpen(true);
                  }}
                  className="w-full h-10 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer btn-tactile"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Notify Overdue Families &amp; Teachers</span>
                </button>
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
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-2.5">
                <h3 className="font-bold text-[#111915] text-sm">{fs.className}</h3>
                <span className="text-xs font-bold text-[#12291F] bg-[#F1ECE3] border border-[#DCD2C0] px-2.5 py-0.5 rounded-md tabular-nums">
                  ₹{fs.totalAnnualAmount.toLocaleString('en-IN')}/yr
                </span>
              </div>
              <div className="space-y-2 text-xs">
                {fs.items.map(item => (
                  <div key={item.id} className="flex items-center justify-between text-[#58635D]">
                    <span>{item.head}</span>
                    <span className="font-semibold text-[#111915] tabular-nums">₹{item.amount.toLocaleString('en-IN')}</span>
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
              <thead className="text-[#58635D] font-semibold border-b border-[#E5E7E4] text-xs">
                <tr>
                  <th className="py-3.5 px-4">Receipt #</th>
                  <th className="py-3.5 px-4">Student</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 px-4">Mode &amp; Reference</th>
                  <th className="py-3.5 px-4">Recorded By</th>
                  <th className="py-3.5 px-4 text-right">PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEEEB]">
                {visiblePayments.slice(0, 50).map(pay => (
                  <tr key={pay.id} className="hover:bg-[#F5F6F4]/60 transition-colors">
                    <td className="py-3.5 px-4 font-semibold text-[#111915] tabular-nums">{pay.receiptNo}</td>
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-[#111915] block">{pay.studentName}</span>
                      <span className="text-[11px] text-[#58635D]">{pay.className}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#58635D] tabular-nums">{pay.paidOn}</td>
                    <td className="py-3.5 px-4 text-[#163829] font-bold text-right tabular-nums">
                      ₹{pay.amount.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="text-[#111915] block font-medium">{pay.mode}</span>
                      <span className="text-[11px] text-[#58635D] tabular-nums">{pay.reference}</span>
                    </td>
                    <td className="py-3.5 px-4 text-[#58635D]">{pay.recordedBy}</td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => downloadReceiptPDF(pay)}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#111915] bg-[#F5F6F4] border border-[#E5E7E4] hover:bg-[#163829] hover:text-white transition-colors cursor-pointer inline-flex items-center gap-1"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: BULK FEE REMINDER */}
      <AnimatePresence>
        {isBulkModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/40 p-4"
            onClick={() => setIsBulkModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white p-6 rounded-2xl border border-[#E5E7E4] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <div>
                  <span className="text-xs font-semibold text-[#163829]">Parent + Class Teacher Notice</span>
                  <h3 className="text-base font-bold text-[#111915]">Send Fee Due Reminder</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsBulkModalOpen(false)}
                  aria-label="Close reminder dialog"
                  className="text-[#58635D] hover:text-[#111915] p-1.5 rounded-lg bg-[#F5F6F4] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSendBulkSubmit} className="space-y-3 text-xs">
                <div className="p-3.5 rounded-xl bg-[#F1ECE3] border border-[#DCD2C0] font-medium text-[#12291F]">
                  Notifying <strong>{selectedInvoiceIds.length}</strong> selected student account(s). Both their <strong>Parents</strong> and <strong>Class Teachers</strong> receive this reminder immediately.
                </div>

                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">Reminder Title</label>
                  <input
                    type="text"
                    value={bulkTitle}
                    onChange={(e) => setBulkTitle(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">Message</label>
                  <textarea
                    rows={4}
                    value={bulkMessage}
                    onChange={(e) => setBulkMessage(e.target.value)}
                    className="w-full p-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] resize-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#163829] hover:bg-[#214E3A] text-white font-semibold flex items-center justify-center gap-2 cursor-pointer btn-tactile"
                >
                  <Send className="w-4 h-4" />
                  <span>Send Reminders</span>
                </button>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MODAL: COLLECT PAYMENT */}
      <AnimatePresence>
        {isRecordModalOpen && recordTargetInvoice && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#12291F]/40 p-4"
            onClick={() => setIsRecordModalOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.98, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.98, opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white p-6 rounded-2xl border border-[#E5E7E4] shadow-2xl space-y-4"
            >
              <div className="flex items-center justify-between border-b border-[#E5E7E4] pb-3">
                <div>
                  <span className="text-xs font-semibold text-[#163829]">Fee Office Receipt</span>
                  <h3 className="text-base font-bold text-[#111915]">Collect Fee Payment</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  aria-label="Close payment dialog"
                  className="text-[#58635D] hover:text-[#111915] p-1.5 rounded-lg bg-[#F5F6F4] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSubmitPayment} className="space-y-3 text-xs">
                {recordError && (
                  <div className="p-2.5 rounded-lg bg-[#FFEDEA] border border-rose-200 text-[#831C1E] font-semibold">
                    {recordError}
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-[#F1ECE3] border border-[#DCD2C0] space-y-1.5">
                  <div className="flex justify-between text-[#58635D]">
                    <span>Student</span>
                    <span className="font-bold text-[#111915]">{recordTargetInvoice.studentName}</span>
                  </div>
                  <div className="flex justify-between text-[#58635D]">
                    <span>Invoice #</span>
                    <span className="font-semibold text-[#111915] tabular-nums">{recordTargetInvoice.invoiceNo}</span>
                  </div>
                  <div className="flex justify-between text-[#58635D]">
                    <span>Remaining Balance</span>
                    <span className="font-bold text-[#831C1E] tabular-nums">
                      ₹{recordTargetInvoice.balanceAmount.toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">Amount Received (₹)</label>
                  <input
                    type="number"
                    value={paymentAmount}
                    onChange={(e) => setPaymentAmount(Number(e.target.value))}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-bold tabular-nums focus:outline-none focus:border-[#163829]"
                    max={recordTargetInvoice.balanceAmount}
                    min={1}
                  />
                </div>

                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">Payment Method</label>
                  <select
                    value={paymentMode}
                    onChange={(e) => setPaymentMode(e.target.value as any)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] font-medium focus:outline-none focus:border-[#163829]"
                  >
                    <option value="UPI">UPI (GooglePay / PhonePe / Paytm)</option>
                    <option value="Cash">Cash (Counter Deposit)</option>
                    <option value="Cheque">Cheque / Demand Draft</option>
                    <option value="Bank Transfer">Bank Transfer (NEFT / RTGS / IMPS)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">Reference / UTR Number</label>
                  <input
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] tabular-nums focus:outline-none focus:border-[#163829]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[#111915] font-semibold mb-1.5">Notes (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Cleared Term 2 balance"
                    value={paymentNotes}
                    onChange={(e) => setPaymentNotes(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-white border border-[#D1D5DB] text-[#111915] focus:outline-none focus:border-[#163829]"
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full h-11 rounded-xl text-xs font-semibold text-white bg-[#163829] hover:bg-[#214E3A] flex items-center justify-center gap-2 cursor-pointer btn-tactile"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Save Payment &amp; Download Receipt PDF</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
