import { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import ClickableStatCard from '../../../shared/components/dashboard/ClickableStatCard'
import {
  useGetInvoicesQuery,
  useCreateInvoiceMutation,
  useRecordPaymentMutation,
  useDeleteInvoiceMutation
} from '../services/billingApi'
import { useGetPatientsQuery } from '../../patients/services/patientApi'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'
import SearchBar from '../../../shared/components/common/SearchBar'
import {
  CreditCard,
  Plus,
  Search,
  X,
  FileText,
  DollarSign,
  Printer,
  CheckCircle2,
  AlertCircle,
  Clock,
  Trash2,
  ShieldCheck
} from 'lucide-react'

export default function BillingDashboard() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)

  // Modals
  const [showGenerateModal, setShowGenerateModal] = useState(false)
  const [paymentInvoice, setPaymentInvoice] = useState(null)
  const [printingInvoice, setPrintingInvoice] = useState(null)

  // Line items state for new invoice form
  const [lineItems, setLineItems] = useState([
    { description: 'OPD Doctor Consultation Fee', quantity: 1, unit_price: 2000 }
  ])
  const [discountAmount, setDiscountAmount] = useState(0)

  // API Queries & Mutations
  const { data: invoicesData, isLoading, isFetching } = useGetInvoicesQuery({
    search,
    status: statusFilter || undefined,
    page
  })

  const { data: patientsData } = useGetPatientsQuery({ page: 1 })

  const [createInvoice, { isLoading: isCreating }] = useCreateInvoiceMutation()
  const [recordPayment, { isLoading: isRecording }] = useRecordPaymentMutation()
  const [deleteInvoice] = useDeleteInvoiceMutation()

  const handleAddLineItem = () => {
    setLineItems([...lineItems, { description: '', quantity: 1, unit_price: 0 }])
  }

  const handleRemoveLineItem = (index) => {
    if (lineItems.length === 1) return
    setLineItems(lineItems.filter((_, i) => i !== index))
  }

  const handleLineItemChange = (index, field, value) => {
    const updated = [...lineItems]
    updated[index][field] = field === 'description' ? value : parseFloat(value) || 0
    setLineItems(updated)
  }

  const subtotalMath = lineItems.reduce((acc, item) => acc + (item.quantity * item.unit_price), 0)
  const netTotalMath = Math.max(0, subtotalMath - discountAmount)

  const handleGenerateSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const patientId = fd.get('patient')

    if (!patientId) {
      toast.error('Select a patient')
      return
    }

    const payload = {
      patient: patientId,
      items: lineItems.filter(item => item.description.trim() !== ''),
      discount_amount: discountAmount,
      notes: fd.get('notes') || '',
    }

    try {
      const res = await createInvoice(payload).unwrap()
      toast.success(`Invoice ${res.invoice_number} generated! Net total: PKR ${res.total_amount}`)
      setShowGenerateModal(false)
      setLineItems([{ description: 'OPD Doctor Consultation Fee', quantity: 1, unit_price: 2000 }])
      setDiscountAmount(0)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to generate invoice')
    }
  }

  const handlePaymentSubmit = async (e) => {
    e.preventDefault()
    if (!paymentInvoice) return
    const fd = new FormData(e.target)
    const payAmt = parseFloat(fd.get('amount'))

    try {
      const res = await recordPayment({
        id: paymentInvoice.id,
        amount: payAmt,
        payment_method: fd.get('payment_method'),
        transaction_id: fd.get('transaction_id') || '',
        notes: fd.get('notes') || '',
      }).unwrap()

      toast.success(`Payment of PKR ${payAmt} recorded! Remaining balance: PKR ${res.balance_due}`)
      setPaymentInvoice(null)
    } catch (err) {
      const msg = err?.data?.amount ? err.data.amount[0] : (err?.data?.detail || 'Payment failed')
      toast.error(msg)
    }
  }

  const handleDownloadInvoicePDF = async (invId) => {
    try {
      toast.loading('Rendering active Invoice PDF template...', { id: 'inv_print' })
      const res = await authFetch(`/api/v1/reports/invoice/${invId || 'demo'}/pdf/`)
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        window.open(url, '_blank')
        toast.success('Invoice PDF rendered and opened!', { id: 'inv_print' })
      } else {
        toast.error('Failed to generate Invoice PDF', { id: 'inv_print' })
      }
    } catch {
      toast.error('Network error fetching Invoice PDF', { id: 'inv_print' })
    }
  }

  const getStatusBadge = (s) => {
    switch (s) {
      case 'paid': return <span className="badge badge-success">Fully Paid</span>
      case 'partial': return <span className="badge badge-warning">Partially Paid</span>
      case 'pending': return <span className="badge badge-danger">Unpaid</span>
      default: return <span className="badge badge-neutral">{s}</span>
    }
  }

  return (
    <DashboardLayout title="Billing & Financial Management">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            Patient Billing & Invoices
          </h1>
          <p className="text-muted text-sm">
            {invoicesData?.count || 0} financial invoice records
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowGenerateModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Plus size={18} /> Generate New Invoice
        </button>
      </div>

      {/* KPI Stat Cards — Clickable */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
        <ClickableStatCard
          title="Total Invoices"
          value={invoicesData?.count || 0}
          subtext="Generated invoice records"
          trend={{ text: 'Active Ledger', type: 'up' }}
          icon={FileText}
          color="blue"
          onClick={() => { setStatusFilter(''); setPage(1); }}
          badge="Invoices"
        />
        <ClickableStatCard
          title="Paid Invoices"
          value={invoicesData?.results?.filter(i => i.status === 'paid')?.length || 0}
          subtext="Settled patient payments"
          trend={{ text: 'Completed', type: 'up' }}
          icon={CheckCircle2}
          color="green"
          onClick={() => { setStatusFilter('paid'); setPage(1); }}
          badge="Paid"
        />
        <ClickableStatCard
          title="Unpaid / Pending"
          value={invoicesData?.results?.filter(i => i.status === 'pending')?.length || 0}
          subtext="Outstanding balance due"
          trend={{ text: 'Pending Balance', type: 'down' }}
          icon={Clock}
          color="amber"
          onClick={() => { setStatusFilter('pending'); setPage(1); }}
          badge="Unpaid"
        />
        <ClickableStatCard
          title="Revenue Report"
          value="Reports"
          subtext="View deep revenue analytics"
          trend={{ text: 'Analytics Hub', type: 'up' }}
          icon={DollarSign}
          color="purple"
          link="/reports/revenue"
          badge="Detailed Report"
        />
      </div>

      {/* Search & Filter Bar */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
          <div style={{ flex: 1, minWidth: 260 }}>
            <SearchBar
              placeholder="Search by invoice #, patient name, or MRN..."
              value={search}
              onChange={(val) => { setSearch(val); setPage(1); }}
              loading={isFetching}
            />
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <select
              className="form-control"
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }}
              style={{ width: 170 }}
            >
              <option value="">All Payment Statuses</option>
              <option value="paid">Fully Paid</option>
              <option value="partial">Partially Paid</option>
              <option value="pending">Unpaid / Pending</option>
            </select>
          </div>
        </div>
      </div>

      {/* Invoices Table */}
      <div className="card" style={{ padding: 0 }}>
        {isLoading || isFetching ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 1rem' }} />
            <p className="text-muted">Loading billing invoices...</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Invoice Number</th>
                  <th>Patient</th>
                  <th>Total Amount</th>
                  <th>Paid Amount</th>
                  <th>Balance Due</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoicesData?.results?.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
                      No invoices found matching criteria.
                    </td>
                  </tr>
                ) : (
                  invoicesData?.results?.map((inv) => (
                    <tr key={inv.id}>
                      <td>
                        <span style={{ fontFamily: 'monospace', color: 'var(--color-accent-primary)', fontSize: '0.85rem', fontWeight: 600 }}>
                          {inv.invoice_number}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{inv.patient_name}</div>
                        <div className="text-xs text-muted">MRN: {inv.patient_mrn}</div>
                      </td>
                      <td>
                        <strong style={{ fontSize: '0.95rem' }}>
                          PKR {Number(inv.total_amount || 0).toLocaleString()}
                        </strong>
                      </td>
                      <td>
                        <span style={{ color: 'var(--color-accent-success)', fontWeight: 600 }}>
                          PKR {Number(inv.paid_amount || 0).toLocaleString()}
                        </span>
                      </td>
                      <td>
                        <strong style={{ color: Number(inv.balance) > 0 ? 'var(--color-accent-danger)' : 'var(--color-text-muted)' }}>
                          PKR {Number(inv.balance || 0).toLocaleString()}
                        </strong>
                      </td>
                      <td>{getStatusBadge(inv.status)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          {Number(inv.balance) > 0 && (
                            <button
                              className="btn btn-secondary btn-sm"
                              title="Record Payment"
                              onClick={() => setPaymentInvoice(inv)}
                              style={{ padding: '4px 8px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                            >
                              <CreditCard size={14} /> Pay
                            </button>
                          )}
                          <button
                            className="btn btn-ghost btn-sm"
                            title="Print Invoice Receipt"
                            onClick={() => setPrintingInvoice(inv)}
                            style={{ padding: '6px' }}
                          >
                            <Printer size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {invoicesData && invoicesData.total_pages > 1 && (
          <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)' }}>
            <span className="text-sm text-muted">
              Page {page} of {invoicesData.total_pages} — {invoicesData.count} total invoices
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                ← Prev
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => p + 1)} disabled={page >= invoicesData.total_pages}>
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* GENERATE INVOICE MODAL */}
      {showGenerateModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 700 }}>
            <div className="modal-header">
              <h3 className="card-title">Generate Patient Invoice</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowGenerateModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleGenerateSubmit}>
              <div className="modal-body">
                {/* REAL Patient Selector */}
                <div className="form-group">
                  <label className="form-label">Select Patient *</label>
                  <select className="form-control" name="patient" required defaultValue="">
                    <option value="" disabled>-- Select Patient --</option>
                    {patientsData?.results?.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name} ({p.mrn}) — {p.phone}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Line Items Builder */}
                <div className="form-group" style={{ marginTop: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <label className="form-label" style={{ margin: 0 }}>Itemized Services & Charges *</label>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={handleAddLineItem} style={{ fontSize: '0.75rem' }}>
                      + Add Service Line
                    </button>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {lineItems.map((item, idx) => (
                      <div key={idx} style={{ display: 'grid', gridTemplateColumns: '2fr 80px 120px 30px', gap: '0.5rem', alignItems: 'center' }}>
                        <input
                          className="form-control"
                          placeholder="Service description e.g. Lab CBC, Doctor Fee..."
                          value={item.description}
                          onChange={(e) => handleLineItemChange(idx, 'description', e.target.value)}
                          required
                        />
                        <input
                          type="number"
                          min={1}
                          className="form-control"
                          value={item.quantity}
                          onChange={(e) => handleLineItemChange(idx, 'quantity', e.target.value)}
                          required
                        />
                        <input
                          type="number"
                          step="50"
                          className="form-control"
                          placeholder="Price"
                          value={item.unit_price}
                          onChange={(e) => handleLineItemChange(idx, 'unit_price', e.target.value)}
                          required
                        />
                        {lineItems.length > 1 && (
                          <button type="button" onClick={() => handleRemoveLineItem(idx)} style={{ background: 'none', border: 'none', color: 'var(--color-accent-danger)', cursor: 'pointer' }}>
                            <X size={16} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Calculations Summary */}
                <div className="card" style={{ marginTop: '1rem', background: 'var(--color-bg-secondary)', padding: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem' }}>
                    <span>Subtotal Services:</span>
                    <strong>PKR {subtotalMath.toLocaleString()}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem' }}>
                    <span>Discount (PKR):</span>
                    <input
                      type="number"
                      className="form-control"
                      style={{ width: 120, textAlign: 'right' }}
                      value={discountAmount}
                      onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem', fontWeight: 800, marginTop: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid var(--color-border)', color: 'var(--color-accent-primary)' }}>
                    <span>Net Total Payable:</span>
                    <span>PKR {netTotalMath.toLocaleString()}</span>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowGenerateModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isCreating}>
                  {isCreating ? 'Generating...' : 'Generate Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RECORD PAYMENT MODAL */}
      {paymentInvoice && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3 className="card-title">Record Payment ({paymentInvoice.invoice_number})</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setPaymentInvoice(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handlePaymentSubmit}>
              <div className="modal-body">
                <p className="text-sm text-muted">
                  Patient: <strong>{paymentInvoice.patient_name}</strong> • Remaining Balance: <strong style={{ color: 'var(--color-accent-danger)' }}>PKR {paymentInvoice.balance}</strong>
                </p>
                <div className="form-group" style={{ marginTop: '1rem' }}>
                  <label className="form-label">Payment Amount (PKR) *</label>
                  <input
                    type="number"
                    step="50"
                    max={paymentInvoice.balance}
                    className="form-control"
                    name="amount"
                    defaultValue={paymentInvoice.balance}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Payment Method *</label>
                  <select className="form-control" name="payment_method" defaultValue="cash">
                    <option value="cash">Cash Payment</option>
                    <option value="jazzcash">JazzCash</option>
                    <option value="easypaisa">Easypaisa</option>
                    <option value="credit_card">Credit / Debit Card</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="insurance">Insurance Coverage</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Transaction Reference #</label>
                  <input className="form-control" name="transaction_id" placeholder="e.g. TXN-104928" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setPaymentInvoice(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isRecording}>
                  {isRecording ? 'Processing...' : 'Confirm Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRINTABLE RECEIPT MODAL */}
      {printingInvoice && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 650 }}>
            <div className="modal-header">
              <h3 className="card-title">Hospital Invoice Receipt</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setPrintingInvoice(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ padding: '1.5rem', background: '#ffffff', color: '#0f172a', borderRadius: 'var(--radius-md)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #2563eb', paddingBottom: '1rem', marginBottom: '1rem' }}>
                <div>
                  <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#2563eb', margin: 0 }}>HMS SYSTEM</h2>
                  <p style={{ fontSize: '0.8rem', color: '#64748b', margin: 0 }}>Official Patient Billing Receipt</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <strong style={{ fontSize: '1rem', fontFamily: 'monospace' }}>{printingInvoice.invoice_number}</strong>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Date: {new Date(printingInvoice.created_at).toLocaleDateString()}</div>
                </div>
              </div>

              <div style={{ fontSize: '0.85rem', marginBottom: '1.5rem' }}>
                <div><strong>Patient Name:</strong> {printingInvoice.patient_name}</div>
                <div><strong>MRN:</strong> {printingInvoice.patient_mrn}</div>
                <div><strong>Contact:</strong> {printingInvoice.patient_phone}</div>
              </div>

              <table style={{ width: '100%', fontSize: '0.85rem', borderCollapse: 'collapse', marginBottom: '1.5rem' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #cbd5e1', textAlign: 'left' }}>
                    <th style={{ padding: '6px 0' }}>Description</th>
                    <th style={{ padding: '6px 0', textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ padding: '6px 0' }}>Total Services Rendered</td>
                    <td style={{ padding: '6px 0', textAlign: 'right' }}>PKR {Number(printingInvoice.subtotal || printingInvoice.total_amount).toLocaleString()}</td>
                  </tr>
                  {Number(printingInvoice.discount_amount) > 0 && (
                    <tr>
                      <td style={{ padding: '6px 0', color: '#dc2626' }}>Discount Granted</td>
                      <td style={{ padding: '6px 0', textAlign: 'right', color: '#dc2626' }}>- PKR {Number(printingInvoice.discount_amount).toLocaleString()}</td>
                    </tr>
                  )}
                  <tr style={{ borderTop: '2px solid #0f172a', fontWeight: 800, fontSize: '1rem' }}>
                    <td style={{ padding: '8px 0' }}>Net Total Payable</td>
                    <td style={{ padding: '8px 0', textAlign: 'right', color: '#2563eb' }}>PKR {Number(printingInvoice.total_amount).toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '4px 0', color: '#16a34a' }}>Paid Amount</td>
                    <td style={{ padding: '4px 0', textAlign: 'right', color: '#16a34a', fontWeight: 700 }}>PKR {Number(printingInvoice.paid_amount).toLocaleString()}</td>
                  </tr>
                  <tr>
                    <td style={{ padding: '4px 0', color: '#dc2626' }}>Balance Due</td>
                    <td style={{ padding: '4px 0', textAlign: 'right', color: '#dc2626', fontWeight: 700 }}>PKR {Number(printingInvoice.balance).toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setPrintingInvoice(null)}>Close</button>
              <button className="btn btn-primary" onClick={() => handleDownloadInvoicePDF(printingInvoice?.id)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', background: '#0284c7', borderColor: '#0284c7' }}>
                <Printer size={16} /> Print Active Formatted PDF Invoice
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
