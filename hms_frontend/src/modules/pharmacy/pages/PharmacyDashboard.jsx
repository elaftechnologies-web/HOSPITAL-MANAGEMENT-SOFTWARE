import { useState, useRef, useEffect } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import ClickableStatCard from '../../../shared/components/dashboard/ClickableStatCard'
import {
  useGetMedicinesQuery,
  useCreateMedicineMutation,
  useUpdateMedicineMutation,
  useDeleteMedicineMutation,
  useGetCategoriesQuery,
  usePosCheckoutMutation,
  useGetPOSSalesHistoryQuery,
  useAddStockBatchMutation,
  useCreateStockAdjustmentMutation,
  useGetPharmacySummaryQuery,
  useGetBestsellersQuery,
  useGetExpiriesQuery
} from '../services/pharmacyApi'
import { useGetPatientsQuery } from '../../patients/services/patientApi'
import toast from 'react-hot-toast'
import authFetch from '../../../services/authFetch'
import {
  Pill,
  Plus,
  Search,
  X,
  AlertTriangle,
  Clock,
  Edit,
  Trash2,
  Package,
  DollarSign,
  ShieldAlert,
  ShoppingCart,
  Printer,
  CheckCircle2,
  TrendingUp,
  FileText,
  Barcode,
  Building2,
  Calendar,
  Layers,
  ArrowRight,
  Filter,
  UserCheck,
  CreditCard,
  Maximize2,
  Minimize2,
  CornerDownLeft,
  ArrowDown,
  ArrowUp,
  Zap,
  Key
} from 'lucide-react'

export default function PharmacyDashboard() {
  const [activeTab, setActiveTab] = useState('pos') // 'pos', 'catalog', 'stock', 'history', 'reports'
  const [isFullScreenPOS, setIsFullScreenPOS] = useState(true) // Full-screen mode for cashier

  // POS State & Refs
  const [posSearch, setPosSearch] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [cart, setCart] = useState([])
  const [customerName, setCustomerName] = useState('Walk-in Customer')
  const [selectedPatientId, setSelectedPatientId] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash')
  const [discountAmount, setDiscountAmount] = useState(0)
  const [posNotes, setPosNotes] = useState('')
  const [completedInvoice, setCompletedInvoice] = useState(null)

  const searchInputRef = useRef(null)
  const resultsContainerRef = useRef(null)

  // Catalog Filters State
  const [catalogSearch, setCatalogSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [lowStockFilter, setLowStockFilter] = useState(false)
  const [expiringSoonFilter, setExpiringSoonFilter] = useState(false)
  const [page, setPage] = useState(1)

  // Modals state
  const [showAddMedicineModal, setShowAddMedicineModal] = useState(false)
  const [showAddBatchModal, setShowAddBatchModal] = useState(false)
  const [showAdjustmentModal, setShowAdjustmentModal] = useState(false)
  const [selectedDrugForBatch, setSelectedDrugForBatch] = useState(null)
  const [selectedDrugForAdj, setSelectedDrugForAdj] = useState(null)

  // API Queries & Mutations
  const { data: categories } = useGetCategoriesQuery()
  const { data: patientsData } = useGetPatientsQuery({ page: 1 })
  const { data: catalogData } = useGetMedicinesQuery({
    search: catalogSearch,
    category: categoryFilter || undefined,
    low_stock: lowStockFilter ? 'true' : undefined,
    expiring_soon: expiringSoonFilter ? 'true' : undefined,
    page
  })

  const { data: posMedicinesData } = useGetMedicinesQuery({
    search: posSearch,
    page: 1
  })

  const { data: salesHistory } = useGetPOSSalesHistoryQuery()
  const { data: summaryData } = useGetPharmacySummaryQuery()
  const { data: bestsellersData } = useGetBestsellersQuery()
  const { data: expiriesData } = useGetExpiriesQuery({ days: 90 })

  const [createMedicine] = useCreateMedicineMutation()
  const [posCheckout, { isLoading: isCheckoutLoading }] = usePosCheckoutMutation()
  const [addStockBatch] = useAddStockBatchMutation()
  const [createStockAdjustment] = useCreateStockAdjustmentMutation()

  const medicinesList = catalogData?.results || catalogData || []
  const posFilteredMedicines = posMedicinesData?.results || posMedicinesData || []
  const patientsList = patientsData?.results || patientsData || []

  // Auto-focus search input when POS opens or search changes
  useEffect(() => {
    if (activeTab === 'pos' && searchInputRef.current) {
      searchInputRef.current.focus()
    }
  }, [activeTab])

  // Reset selectedIndex to 0 when search query changes
  useEffect(() => {
    setSelectedIndex(0)
  }, [posSearch])

  // Scroll highlighted item into view automatically
  useEffect(() => {
    if (resultsContainerRef.current) {
      const selectedItemEl = resultsContainerRef.current.children[selectedIndex]
      if (selectedItemEl) {
        selectedItemEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
      }
    }
  }, [selectedIndex])

  // Global Keyboard Shortcuts (F2: Checkout, F8: Toggle Fullscreen, Esc: Clear Search)
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      // F2 or Ctrl+Enter -> Trigger Checkout
      if (e.key === 'F2' || (e.ctrlKey && e.key === 'Enter')) {
        e.preventDefault()
        if (activeTab === 'pos') {
          handlePOSCheckout()
        }
      }
      // F8 -> Toggle Fullscreen POS Mode
      if (e.key === 'F8') {
        e.preventDefault()
        setIsFullScreenPOS(prev => !prev)
      }
      // F4 -> Clear Cart
      if (e.key === 'F4') {
        e.preventDefault()
        if (activeTab === 'pos') {
          handleClearCart()
        }
      }
    }

    window.addEventListener('keydown', handleGlobalKeyDown)
    return () => window.removeEventListener('keydown', handleGlobalKeyDown)
  }, [cart, customerName, selectedPatientId, paymentMethod, discountAmount, posNotes, activeTab])

  // Keyboard navigation on Search Input
  const handleSearchKeyDown = (e) => {
    if (posFilteredMedicines.length === 0) return

    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(prev => Math.min(prev + 1, posFilteredMedicines.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(prev => Math.max(prev - 1, 0))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const highlightedDrug = posFilteredMedicines[selectedIndex]
      if (highlightedDrug) {
        handleAddToCart(highlightedDrug)
        setPosSearch('')
        setSelectedIndex(0)
        if (searchInputRef.current) {
          searchInputRef.current.focus()
        }
      }
    } else if (e.key === 'Escape') {
      e.preventDefault()
      setPosSearch('')
      setSelectedIndex(0)
    }
  }

  // POS Cart Handlers
  const handleAddToCart = (drug) => {
    if (drug.total_stock <= 0) {
      toast.error(`Out of stock! '${drug.name}' has 0 available units in inventory.`)
      return
    }

    const existingIndex = cart.findIndex(item => item.drug_id === drug.id)
    if (existingIndex > -1) {
      const currentQty = cart[existingIndex].quantity
      if (currentQty + 1 > drug.total_stock) {
        toast.error(`Stock limit reached! Only ${drug.total_stock} units available for '${drug.name}'.`)
        return
      }
      const updated = [...cart]
      updated[existingIndex].quantity += 1
      updated[existingIndex].total_price = updated[existingIndex].quantity * updated[existingIndex].unit_price
      setCart(updated)
    } else {
      const unitPrice = parseFloat(drug.retail_price || drug.latest_price || 0)
      setCart([...cart, {
        drug_id: drug.id,
        name: drug.name,
        brand_name: drug.brand_name || drug.name,
        generic_name: drug.generic_name,
        strength: drug.strength,
        form: drug.form,
        unit_price: unitPrice,
        quantity: 1,
        available_stock: drug.total_stock,
        total_price: unitPrice
      }])
    }
    toast.success(`+ 1 ${drug.name} added to cart!`, { duration: 1500, position: 'bottom-left' })
  }

  const handleUpdateCartQty = (drugId, newQty) => {
    const item = cart.find(i => i.drug_id === drugId)
    if (!item) return

    if (newQty > item.available_stock) {
      toast.error(`Stock limit reached! Only ${item.available_stock} units available for ${item.name}.`)
      return
    }

    if (newQty <= 0) {
      handleRemoveFromCart(drugId)
      return
    }

    setCart(cart.map(i => {
      if (i.drug_id === drugId) {
        return { ...i, quantity: newQty, total_price: newQty * i.unit_price }
      }
      return i
    }))
  }

  const handleRemoveFromCart = (drugId) => {
    setCart(cart.filter(i => i.drug_id !== drugId))
  }

  const handleClearCart = () => {
    setCart([])
    setDiscountAmount(0)
    toast.success('POS Cart cleared')
  }

  // Calculate POS totals
  const cartSubtotal = cart.reduce((sum, item) => sum + item.total_price, 0)
  const cartGrandTotal = Math.max(0, cartSubtotal - (parseFloat(discountAmount) || 0))

  const handlePrintPharmacyReceipt = async (saleData) => {
    try {
      toast.loading('Generating POS Sale Receipt PDF...', { id: 'pos_print' })
      const res = await authFetch('/api/v1/reports/generate-pdf/', {
        method: 'POST',
        body: JSON.stringify({
          report_type: 'PHARMACY_SALE_RECEIPT',
          report_data: {
            receipt_number: saleData?.invoice_number || `POS-${Date.now()}`,
            patient_name: saleData?.customer_name || customerName || 'Walk-in Customer',
            sale_date: new Date().toLocaleString(),
            pharmacist_name: 'Duty Pharmacist',
            medicine_items: (saleData?.items || cart).map(i => ({
              name: i.drug_name || i.name,
              qty: i.quantity,
              price: i.unit_price,
              total: i.total_price || (i.quantity * i.unit_price)
            })),
            total_amount: `${saleData?.total_amount || cartGrandTotal} PKR`,
            payment_mode: (saleData?.payment_method || paymentMethod).toUpperCase()
          }
        })
      })
      if (res.ok) {
        const blob = await res.blob()
        const url = window.URL.createObjectURL(blob)
        window.open(url, '_blank')
        toast.success('POS Sale Receipt PDF generated!', { id: 'pos_print' })
      } else {
        toast.error('Failed to generate Receipt PDF', { id: 'pos_print' })
      }
    } catch {
      toast.error('Network error generating Receipt PDF', { id: 'pos_print' })
    }
  }

  const handlePOSCheckout = async () => {
    if (cart.length === 0) {
      toast.error('POS Cart is empty! Search and add medicines before checkout.')
      return
    }

    const payload = {
      customer_name: customerName,
      patient_id: selectedPatientId ? parseInt(selectedPatientId) : null,
      payment_method: paymentMethod,
      discount_amount: parseFloat(discountAmount) || 0,
      notes: posNotes,
      items: cart.map(item => ({
        drug_id: item.drug_id,
        quantity: item.quantity,
        unit_price: item.unit_price
      }))
    }

    try {
      const res = await posCheckout(payload).unwrap()
      toast.success(res.message || 'Sale Completed!')
      setCompletedInvoice(res.sale)
      handleClearCart()
    } catch (err) {
      toast.error(err?.data?.detail || 'POS Checkout failed')
    }
  }

  const handleAddMedicineSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      name: fd.get('name'),
      generic_name: fd.get('generic_name'),
      brand_name: fd.get('brand_name') || fd.get('name'),
      category: fd.get('category') ? parseInt(fd.get('category')) : null,
      form: fd.get('form'),
      strength: fd.get('strength'),
      manufacturer: fd.get('manufacturer'),
      pack_size: fd.get('pack_size'),
      unit_price: parseFloat(fd.get('unit_price')) || 0,
      retail_price: parseFloat(fd.get('retail_price')) || 0,
      barcode: fd.get('barcode'),
      indication: fd.get('indication'),
      side_effects: fd.get('side_effects'),
      age_restriction: fd.get('age_restriction') || 'None',
      requires_prescription: fd.get('requires_prescription') === 'on',
      reorder_level: parseInt(fd.get('reorder_level')) || 30,
      initial_stock: parseInt(fd.get('initial_stock')) || 100,
      batch_number: fd.get('batch_number') || 'BATCH-001',
      expiry_date: fd.get('expiry_date') || undefined,
    }

    try {
      const res = await createMedicine(payload).unwrap()
      toast.success(`Medicine '${res.name}' added to catalog!`)
      setShowAddMedicineModal(false)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to add medicine')
    }
  }

  const handleAddBatchSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const drugId = selectedDrugForBatch ? selectedDrugForBatch.id : fd.get('drug_id')
    if (!drugId) {
      toast.error('Please select a medicine!')
      return
    }

    const qty = parseInt(fd.get('quantity_received'))
    const payload = {
      drug: drugId,
      batch_number: fd.get('batch_number') || `BAT-${Date.now().toString().slice(-4)}`,
      expiry_date: fd.get('expiry_date'),
      purchase_price: parseFloat(fd.get('purchase_price')) || 0,
      sale_price: parseFloat(fd.get('sale_price')) || 0,
      quantity_received: qty,
      quantity_available: qty,
      supplier_name: fd.get('supplier_name') || 'Primary Supplier'
    }

    try {
      await addStockBatch(payload).unwrap()
      toast.success(`Purchased ${qty} units stock added!`)
      setShowAddBatchModal(false)
      setSelectedDrugForBatch(null)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to add batch')
    }
  }

  const handleAdjustmentSubmit = async (e) => {
    e.preventDefault()
    if (!selectedDrugForAdj) return
    const fd = new FormData(e.target)
    const payload = {
      drug: selectedDrugForAdj.id,
      batch: fd.get('batch_id') ? parseInt(fd.get('batch_id')) : null,
      quantity_removed: parseInt(fd.get('quantity_removed')),
      reason: fd.get('reason'),
      notes: fd.get('notes')
    }

    try {
      await createStockAdjustment(payload).unwrap()
      toast.success(`Stock adjusted (-${payload.quantity_removed} units) for ${selectedDrugForAdj.name}!`)
      setShowAdjustmentModal(false)
      setSelectedDrugForAdj(null)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to adjust stock')
    }
  }

  const handlePrintReceipt = () => {
    window.print()
  }

  return (
    <DashboardLayout title="Medical Store POS & Pharmacy Master Hub" isFullScreen={activeTab === 'pos' && isFullScreenPOS}>
      {/* POS Top Control Bar when in POS Mode */}
      {activeTab === 'pos' && isFullScreenPOS ? (
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          background: '#0f172a', color: '#ffffff', padding: '0.75rem 1.25rem',
          borderRadius: 'var(--radius-md)', marginBottom: '1rem', boxShadow: 'var(--shadow-card)',
          width: '100%'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ background: 'var(--color-accent-primary)', width: 34, height: 34, borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Zap size={20} color="#fff" />
            </div>
            <div>
              <div style={{ fontSize: '1.1rem', fontWeight: 900, letterSpacing: '0.02em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                PAKISTAN MEDICAL STORE FAST POS COUNTER ⚡
              </div>
              <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                Stock Valuation: <strong>PKR {summaryData?.stock_valuation_pkr?.toLocaleString() || '0'}</strong>
              </div>
            </div>
          </div>

          {/* Keyboard Shortcuts Guide Pill Bar */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(255,255,255,0.08)', padding: '6px 12px', borderRadius: '20px', border: '1px solid rgba(255,255,255,0.15)' }}>
            <span style={{ fontSize: '0.75rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 3 }}>
              <kbd style={{ background: '#334155', color: '#fff', padding: '2px 6px', borderRadius: 4, fontWeight: 800 }}>↓/↑</kbd> Navigate
            </span>
            <span style={{ color: '#475569' }}>•</span>
            <span style={{ fontSize: '0.75rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 3 }}>
              <kbd style={{ background: '#334155', color: '#fff', padding: '2px 6px', borderRadius: 4, fontWeight: 800 }}>ENTER</kbd> Add
            </span>
            <span style={{ color: '#475569' }}>•</span>
            <span style={{ fontSize: '0.75rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 3 }}>
              <kbd style={{ background: '#16a34a', color: '#fff', padding: '2px 6px', borderRadius: 4, fontWeight: 800 }}>F2 / Ctrl+Enter</kbd> Checkout
            </span>
            <span style={{ color: '#475569' }}>•</span>
            <span style={{ fontSize: '0.75rem', color: '#cbd5e1', display: 'flex', alignItems: 'center', gap: 3 }}>
              <kbd style={{ background: '#ef4444', color: '#fff', padding: '2px 6px', borderRadius: 4, fontWeight: 800 }}>ESC</kbd> Clear
            </span>
          </div>

          {/* Tab Navigation & Stock Action Buttons in Topbar */}
          <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            <button
              onClick={() => setShowAddMedicineModal(true)}
              className="btn btn-sm"
              style={{ background: '#16a34a', color: '#ffffff', fontWeight: 800, fontSize: '0.75rem', padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 3 }}
            >
              <Plus size={14} /> Add Medicine
            </button>
            <button
              onClick={() => { setSelectedDrugForBatch(null); setShowAddBatchModal(true) }}
              className="btn btn-sm"
              style={{ background: '#9333EA', color: '#ffffff', fontWeight: 800, fontSize: '0.75rem', padding: '5px 10px', display: 'flex', alignItems: 'center', gap: 3 }}
            >
              <Plus size={14} /> Add Stock Batch
            </button>
            {[
              { id: 'pos', label: 'POS Counter' },
              { id: 'catalog', label: 'Catalog' },
              { id: 'stock', label: 'Stock' },
              { id: 'history', label: 'History' },
              { id: 'reports', label: 'Reports' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id)
                  if (tab.id !== 'pos') setIsFullScreenPOS(false)
                }}
                style={{
                  padding: '5px 10px', fontSize: '0.75rem', fontWeight: 700, borderRadius: '6px', border: 'none',
                  background: activeTab === tab.id ? 'var(--color-accent-primary)' : 'rgba(255,255,255,0.1)',
                  color: '#ffffff', cursor: 'pointer'
                }}
              >
                {tab.label}
              </button>
            ))}
            <button
              onClick={() => setIsFullScreenPOS(false)}
              className="btn"
              style={{ background: 'rgba(255,255,255,0.15)', color: '#ffffff', fontSize: '0.75rem', padding: '5px 10px', border: '1px solid rgba(255,255,255,0.3)', marginLeft: '0.3rem' }}
            >
              Exit Full-Screen (F8)
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Header Banner when NOT in Full-Screen POS */}
          <div style={{
            background: 'var(--gradient-primary)', color: '#ffffff', borderRadius: 'var(--radius-lg)',
            padding: '1.5rem', marginBottom: '1.5rem', boxShadow: 'var(--shadow-card)',
            display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem'
          }}>
            <div>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, opacity: 0.9, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Pakistan Medical Store POS System • Master Hub
              </div>
              <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.75rem', fontWeight: 800, margin: '0.25rem 0' }}>
                Pharmacy Master Catalog & Reports 💊
              </h1>
              <p style={{ fontSize: '0.9rem', opacity: 0.9 }}>
                Total Stock Valuation: <strong>PKR {summaryData?.stock_valuation_pkr?.toLocaleString() || '0'}</strong> • <strong>{summaryData?.total_medicines || 91} Medicines</strong> in catalog.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem' }}>
              <button
                className="btn"
                onClick={() => { setActiveTab('pos'); setIsFullScreenPOS(true) }}
                style={{ background: '#ffffff', color: 'var(--color-accent-primary)', fontWeight: 800, border: 'none' }}
              >
                <ShoppingCart size={16} style={{ marginRight: 4 }} /> Open Fast POS Counter (F2)
              </button>
            </div>
          </div>

          {/* KPI Stat Cards — Clickable */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <ClickableStatCard
              title="Today's POS Sales"
              value={`Rs. ${(summaryData?.today_sales || 0).toLocaleString()}`}
              subtext={`${summaryData?.today_orders || 0} Invoices today`}
              trend={{ text: 'Live POS', type: 'up' }}
              icon={DollarSign}
              color="green"
              onClick={() => { setActiveTab('history'); setIsFullScreenPOS(false); }}
              badge="Sales History"
            />
            <ClickableStatCard
              title="Monthly POS Revenue"
              value={`Rs. ${(summaryData?.monthly_sales || 0).toLocaleString()}`}
              subtext={`${summaryData?.monthly_orders || 0} Orders this month`}
              trend={{ text: 'Monthly Total', type: 'up' }}
              icon={TrendingUp}
              color="blue"
              onClick={() => { setActiveTab('reports'); setIsFullScreenPOS(false); }}
              badge="Pharmacy Report"
            />
            <ClickableStatCard
              title="Stock Valuation"
              value={`Rs. ${(summaryData?.stock_valuation_pkr || 0).toLocaleString()}`}
              subtext="Inventory worth in stock"
              trend={{ text: 'Total Stock', type: 'up' }}
              icon={Package}
              color="purple"
              onClick={() => { setActiveTab('stock'); setIsFullScreenPOS(false); }}
              badge="Inventory"
            />
            <ClickableStatCard
              title="Low Stock Alerts"
              value={`${summaryData?.low_stock_count || 0} Items`}
              subtext="Items below reorder level"
              trend={{ text: 'Reorder Needed', type: 'down' }}
              icon={AlertTriangle}
              color="amber"
              onClick={() => { setLowStockFilter(true); setActiveTab('catalog'); setIsFullScreenPOS(false); }}
              badge="Stock Warning"
            />
            <ClickableStatCard
              title="Expiring Soon (90 Days)"
              value={`${summaryData?.expiring_soon_count || 0} Batches`}
              subtext="Batches expiring within 90 days"
              trend={{ text: 'Expiry Alert', type: 'down' }}
              icon={ShieldAlert}
              color="red"
              onClick={() => { setExpiringSoonFilter(true); setActiveTab('catalog'); setIsFullScreenPOS(false); }}
              badge="Expiry Alert"
            />
          </div>

          {/* Main Navigation Tabs */}
          <div className="card" style={{ padding: '0.6rem 1rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {[
                  { id: 'pos', label: 'POS Sales Counter ⚡', icon: ShoppingCart },
                  { id: 'catalog', label: 'Medicine Catalog 💊', icon: Pill },
                  { id: 'stock', label: 'Stock & Purchase Entry 📦', icon: Package },
                  { id: 'history', label: 'Sales History 🧾', icon: FileText },
                  { id: 'reports', label: 'Analytics Reports 📊', icon: TrendingUp },
                ].map(tab => {
                  const TabIcon = tab.icon
                  const isActive = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id)
                        if (tab.id === 'pos') setIsFullScreenPOS(true)
                      }}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '0.4rem',
                        padding: '0.5rem 1.1rem', borderRadius: 'var(--radius-md)', border: 'none',
                        background: isActive ? 'var(--color-accent-primary)' : 'transparent',
                        color: isActive ? '#ffffff' : 'var(--color-text-secondary)',
                        fontWeight: isActive ? 800 : 500, fontSize: '0.85rem', cursor: 'pointer'
                      }}
                    >
                      <TabIcon size={16} /> {tab.label}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>
        </>
      )}

      {/* TAB 1: POS SALES COUNTER (KEYBOARD OPTIMIZED) */}
      {activeTab === 'pos' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.8fr 1fr', gap: '1.25rem', alignItems: 'start' }}>
          {/* LEFT SIDE (68% Width): Search Input + Live Keyboard Results List */}
          <div className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', minHeight: '680px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--color-text-primary)' }}>
                <Search size={20} color="var(--color-accent-primary)" /> Medicine Search Counter (Auto-Focused)
              </h3>
              <span className="badge badge-success" style={{ fontSize: '0.75rem', fontWeight: 700 }}>
                {posFilteredMedicines.length} Medicines Available
              </span>
            </div>

            {/* Keyboard Auto-Focused Search Box */}
            <div style={{ position: 'relative', marginBottom: '1rem' }}>
              <Search size={22} style={{ position: 'absolute', left: 14, top: 13, color: 'var(--color-accent-primary)' }} />
              <input
                ref={searchInputRef}
                type="text"
                className="form-control"
                placeholder="Type Medicine Name (e.g. Panadol, Augmentin, Risek) or Barcode... [Press ↓/↑ & Enter]"
                value={posSearch}
                onChange={(e) => setPosSearch(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                style={{
                  paddingLeft: '2.8rem', paddingRight: '1rem', fontSize: '1.1rem', fontWeight: 700,
                  height: '50px', borderRadius: 'var(--radius-md)', border: '2px solid var(--color-accent-primary)',
                  boxShadow: '0 0 0 3px rgba(24, 82, 246, 0.15)'
                }}
              />
            </div>

            {/* Live Filtered Results List with Keyboard Highlight */}
            <div
              ref={resultsContainerRef}
              style={{
                flex: 1, maxHeight: '560px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem',
                paddingRight: '4px', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', padding: '0.5rem'
              }}
            >
              {posFilteredMedicines.length === 0 ? (
                <div style={{ padding: '3rem 1rem', textAlign: 'center', color: 'var(--color-text-muted)' }}>
                  <Pill size={40} style={{ opacity: 0.3, marginBottom: '0.5rem' }} /><br />
                  No medicine matches "{posSearch}". Try searching brand name (e.g. Brufen) or generic name (e.g. Paracetamol).
                </div>
              ) : (
                posFilteredMedicines.map((drug, index) => {
                  const isSelected = index === selectedIndex
                  const inStock = drug.total_stock > 0
                  return (
                    <div
                      key={drug.id}
                      onClick={() => {
                        setSelectedIndex(index)
                        handleAddToCart(drug)
                        if (searchInputRef.current) searchInputRef.current.focus()
                      }}
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '0.85rem 1.1rem', borderRadius: 'var(--radius-md)', cursor: 'pointer',
                        background: isSelected ? 'rgba(24, 82, 246, 0.12)' : 'var(--color-bg-secondary)',
                        border: isSelected ? '2px solid var(--color-accent-primary)' : '1px solid var(--color-border)',
                        borderLeft: isSelected ? '6px solid var(--color-accent-primary)' : (inStock ? '4px solid #16a34a' : '4px solid #ef4444'),
                        transition: 'all 0.1s ease',
                      }}
                    >
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '2px' }}>
                          <span style={{ fontWeight: 900, fontSize: '1.05rem', color: isSelected ? 'var(--color-accent-primary)' : 'var(--color-text-primary)' }}>
                            {drug.name}
                          </span>
                          <span className="badge badge-neutral" style={{ textTransform: 'capitalize', fontSize: '0.72rem' }}>
                            {drug.form}
                          </span>
                          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--color-text-muted)' }}>
                            ({drug.strength})
                          </span>
                          {isSelected && (
                            <span className="badge badge-primary" style={{ fontSize: '0.68rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 2 }}>
                              <CornerDownLeft size={10} /> ENTER TO ADD
                            </span>
                          )}
                        </div>

                        <div style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)', display: 'flex', gap: '1rem' }}>
                          <span><strong>Generic:</strong> {drug.generic_name}</span>
                          <span>•</span>
                          <span><strong>Company:</strong> {drug.manufacturer || 'Local'}</span>
                          {drug.pack_size && (
                            <>
                              <span>•</span>
                              <span><strong>Pack:</strong> {drug.pack_size}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div style={{ textAlign: 'right', minWidth: '130px' }}>
                        <div style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--color-accent-primary)' }}>
                          Rs. {parseFloat(drug.retail_price || drug.latest_price || 0).toFixed(2)}
                        </div>
                        <div style={{ marginTop: '2px' }}>
                          {inStock ? (
                            <span className="badge badge-success" style={{ fontWeight: 800 }}>
                              {drug.total_stock} in stock
                            </span>
                          ) : (
                            <span className="badge badge-danger" style={{ fontWeight: 800 }}>
                              OUT OF STOCK
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
            </div>
          </div>

          {/* RIGHT SIDE (32% Width): STICKY CART & CHECKOUT PANEL */}
          <div className="card" style={{ padding: '1.25rem', position: 'sticky', top: '1rem', display: 'flex', flexDirection: 'column', minHeight: '680px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.6rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 900, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <ShoppingCart size={18} color="var(--color-accent-primary)" /> POS Sales Cart ({cart.length})
              </h3>
              {cart.length > 0 && (
                <button onClick={handleClearCart} className="btn btn-ghost btn-sm" style={{ color: 'var(--color-accent-danger)', fontSize: '0.75rem', fontWeight: 700 }}>
                  Clear (F4)
                </button>
              )}
            </div>

            {/* Customer Details */}
            <div style={{ background: 'var(--color-bg-primary)', padding: '0.75rem', borderRadius: 'var(--radius-md)', marginBottom: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div>
                  <label className="form-label" style={{ fontSize: '0.72rem', marginBottom: '2px' }}>Customer Name</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="Walk-in Customer"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    style={{ fontSize: '0.8rem', height: '32px' }}
                  />
                </div>
                <div>
                  <label className="form-label" style={{ fontSize: '0.72rem', marginBottom: '2px' }}>Link Patient</label>
                  <select
                    className="form-control"
                    value={selectedPatientId}
                    onChange={(e) => {
                      setSelectedPatientId(e.target.value)
                      const p = patientsList.find(x => x.id.toString() === e.target.value)
                      if (p) setCustomerName(p.full_name)
                    }}
                    style={{ fontSize: '0.8rem', height: '32px' }}
                  >
                    <option value="">-- Walk-in --</option>
                    {patientsList.map(p => (
                      <option key={p.id} value={p.id}>{p.full_name}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Cart Items List */}
            <div style={{ flex: 1, maxHeight: '280px', overflowY: 'auto', marginBottom: '0.85rem', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)' }}>
              {cart.length === 0 ? (
                <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: '0.85rem' }}>
                  <ShoppingCart size={32} style={{ opacity: 0.25, marginBottom: '0.4rem' }} /><br />
                  POS Cart is empty.<br />
                  Use <kbd style={{ background: 'var(--color-bg-secondary)', padding: '2px 6px', borderRadius: 4 }}>↑/↓</kbd> & <kbd style={{ background: 'var(--color-bg-secondary)', padding: '2px 6px', borderRadius: 4 }}>Enter</kbd> to add medicines.
                </div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.825rem' }}>
                  <thead>
                    <tr style={{ background: 'var(--color-bg-primary)', textAlign: 'left', borderBottom: '1px solid var(--color-border)' }}>
                      <th style={{ padding: '8px' }}>Medicine</th>
                      <th style={{ padding: '8px', textAlign: 'center' }}>Qty</th>
                      <th style={{ padding: '8px', textAlign: 'right' }}>Price</th>
                      <th style={{ padding: '8px', textAlign: 'right' }}>Total</th>
                      <th style={{ padding: '8px 4px' }}></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map(item => (
                      <tr key={item.drug_id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                        <td style={{ padding: '8px' }}>
                          <div style={{ fontWeight: 800, color: 'var(--color-text-primary)' }}>{item.name}</div>
                          <div style={{ fontSize: '0.7rem', color: 'var(--color-text-muted)' }}>{item.strength}</div>
                        </td>
                        <td style={{ padding: '8px', textAlign: 'center' }}>
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '3px' }}>
                            <button
                              onClick={() => handleUpdateCartQty(item.drug_id, item.quantity - 1)}
                              style={{ border: '1px solid var(--color-border)', background: 'var(--color-bg-secondary)', width: 22, height: 22, borderRadius: 4, cursor: 'pointer', fontWeight: 800 }}
                            >-</button>
                            <span style={{ fontWeight: 800, minWidth: 18, textAlign: 'center' }}>{item.quantity}</span>
                            <button
                              onClick={() => handleUpdateCartQty(item.drug_id, item.quantity + 1)}
                              style={{ border: '1px solid var(--color-border)', background: 'var(--color-bg-secondary)', width: 22, height: 22, borderRadius: 4, cursor: 'pointer', fontWeight: 800 }}
                            >+</button>
                          </div>
                        </td>
                        <td style={{ padding: '8px', textAlign: 'right', fontWeight: 600 }}>{item.unit_price.toFixed(2)}</td>
                        <td style={{ padding: '8px', textAlign: 'right', fontWeight: 900, color: 'var(--color-accent-primary)' }}>{item.total_price.toFixed(2)}</td>
                        <td style={{ padding: '8px 4px', textAlign: 'center' }}>
                          <button onClick={() => handleRemoveFromCart(item.drug_id)} style={{ background: 'none', border: 'none', color: 'var(--color-accent-danger)', cursor: 'pointer' }}>
                            <X size={14} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>

            {/* Subtotal, Discount & Grand Total Calculation */}
            <div style={{ background: 'var(--color-bg-primary)', padding: '0.85rem', borderRadius: 'var(--radius-md)', marginBottom: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.3rem' }}>
                <span>Subtotal:</span>
                <strong>PKR {cartSubtotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</strong>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                <span>Discount (PKR):</span>
                <input
                  type="number"
                  className="form-control"
                  style={{ width: '90px', height: '28px', textAlign: 'right', fontSize: '0.85rem', fontWeight: 700 }}
                  value={discountAmount}
                  onChange={(e) => setDiscountAmount(Math.max(0, parseFloat(e.target.value) || 0))}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 900, color: 'var(--color-accent-primary)', borderTop: '1px solid var(--color-border)', paddingTop: '0.5rem' }}>
                <span>GRAND TOTAL:</span>
                <span>PKR {cartGrandTotal.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div style={{ marginBottom: '0.85rem' }}>
              <label className="form-label" style={{ fontSize: '0.72rem', marginBottom: '0.3rem' }}>Payment Method</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.3rem' }}>
                {[
                  { id: 'cash', label: '💵 Cash' },
                  { id: 'card', label: '💳 Card' },
                  { id: 'easypaisa', label: '📲 Easypaisa' },
                  { id: 'jazzcash', label: '📲 JazzCash' },
                  { id: 'insurance', label: '🛡️ Insurance' },
                ].map(pm => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setPaymentMethod(pm.id)}
                    style={{
                      padding: '5px', fontSize: '0.72rem', fontWeight: 700, borderRadius: '6px',
                      border: `1px solid ${paymentMethod === pm.id ? 'var(--color-accent-primary)' : 'var(--color-border)'}`,
                      background: paymentMethod === pm.id ? 'rgba(24, 82, 246, 0.12)' : 'transparent',
                      color: paymentMethod === pm.id ? 'var(--color-accent-primary)' : 'var(--color-text-secondary)',
                      cursor: 'pointer'
                    }}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Complete Sale Checkout Button */}
            <button
              onClick={handlePOSCheckout}
              disabled={isCheckoutLoading || cart.length === 0}
              className="btn btn-primary"
              style={{
                width: '100%', padding: '0.85rem', fontSize: '1.05rem', fontWeight: 900,
                textTransform: 'uppercase', letterSpacing: '0.05em', background: cart.length > 0 ? '#16a34a' : 'var(--color-text-muted)',
                borderColor: cart.length > 0 ? '#16a34a' : 'var(--color-text-muted)', boxShadow: '0 4px 12px rgba(22, 163, 74, 0.25)'
              }}
            >
              {isCheckoutLoading ? 'Processing...' : `COMPLETE SALE (F2 / Ctrl+Enter)`}
            </button>

            <button
              onClick={() => handlePrintPharmacyReceipt(null)}
              className="btn btn-outline"
              style={{
                width: '100%', marginTop: '0.5rem', padding: '0.65rem', fontSize: '0.85rem', fontWeight: 700,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.4rem', borderColor: '#16a34a', color: '#16a34a'
              }}
            >
              <Printer size={15} /> Print Formatted POS Receipt
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: MEDICINE MASTER CATALOG */}
      {activeTab === 'catalog' && (
        <div className="card" style={{ padding: 0 }}>
          <div style={{ padding: '1.25rem', borderBottom: '1px solid var(--color-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', width: '280px' }}>
                <Search size={16} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--color-text-muted)' }} />
                <input
                  type="text"
                  className="form-control"
                  placeholder="Search Catalog by Brand / Generic..."
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                  style={{ paddingLeft: '2.2rem', fontSize: '0.85rem' }}
                />
              </div>

              <select
                className="form-control"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                style={{ width: '180px', fontSize: '0.85rem' }}
              >
                <option value="">All Categories</option>
                {categories?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>

              <button
                className={`btn btn-sm ${lowStockFilter ? 'btn-danger' : 'btn-ghost'}`}
                onClick={() => setLowStockFilter(!lowStockFilter)}
                style={{ fontSize: '0.8rem' }}
              >
                <AlertTriangle size={14} style={{ marginRight: 3 }} /> Low Stock Filter
              </button>
            </div>

            <button className="btn btn-primary btn-sm" onClick={() => setShowAddMedicineModal(true)}>
              <Plus size={14} style={{ marginRight: 4 }} /> Add New Medicine
            </button>
          </div>

          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Brand Name & Code</th>
                  <th>Generic Name</th>
                  <th>Form & Strength</th>
                  <th>Manufacturer</th>
                  <th>Pack Size</th>
                  <th>Retail Price (Rs.)</th>
                  <th>Rx Required</th>
                  <th>Stock Available</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {medicinesList.map(m => {
                  const isLow = m.is_low_stock
                  return (
                    <tr key={m.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--color-text-primary)' }}>{m.name}</div>
                        <div className="text-xs text-muted">Barcode: {m.barcode || 'N/A'}</div>
                      </td>
                      <td className="text-sm">{m.generic_name}</td>
                      <td>
                        <span className="badge badge-neutral" style={{ textTransform: 'capitalize' }}>{m.form}</span>
                        <div className="text-xs text-muted" style={{ marginTop: 2 }}>{m.strength}</div>
                      </td>
                      <td className="text-sm">{m.manufacturer || 'Local'}</td>
                      <td className="text-xs text-muted">{m.pack_size || 'Unit Pack'}</td>
                      <td style={{ fontWeight: 800, color: 'var(--color-accent-primary)' }}>
                        Rs. {parseFloat(m.retail_price || m.latest_price || 0).toFixed(2)}
                      </td>
                      <td>
                        {m.requires_prescription ? (
                          <span className="badge badge-warning">Rx Yes</span>
                        ) : (
                          <span className="badge badge-success">OTC No</span>
                        )}
                      </td>
                      <td>
                        <span className={`badge ${isLow ? 'badge-danger' : 'badge-success'}`}>
                          {m.total_stock} units
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setSelectedDrugForBatch(m)
                              setShowAddBatchModal(true)
                            }}
                            title="Add Purchase Stock Batch"
                            style={{ padding: '3px 6px', fontSize: '0.75rem' }}
                          >
                            + Stock
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => {
                              setSelectedDrugForAdj(m)
                              setShowAdjustmentModal(true)
                            }}
                            title="Stock Removal / Adjustment"
                            style={{ padding: '3px 6px', fontSize: '0.75rem', color: 'var(--color-accent-danger)' }}
                          >
                            Adj
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: STOCK & PURCHASE ENTRY */}
      {activeTab === 'stock' && (
        <div className="card" style={{ padding: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Stock Batches & Purchase Management</h3>
            <span className="badge badge-royal">Batch Tracking</span>
          </div>

          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Medicine</th>
                  <th>Batch #</th>
                  <th>Supplier / Manufacturer</th>
                  <th>Purchase Price (Rs.)</th>
                  <th>Retail Sale Price (Rs.)</th>
                  <th>Stock Available</th>
                  <th>Expiry Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {medicinesList.flatMap(m => (m.batches || []).map(b => {
                  const isExp = new Date(b.expiry_date) < new Date()
                  return (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 700 }}>{m.name} ({m.strength})</td>
                      <td style={{ fontFamily: 'monospace', fontWeight: 800 }}>{b.batch_number}</td>
                      <td className="text-sm">{b.supplier_name || m.manufacturer}</td>
                      <td className="text-sm">Rs. {parseFloat(b.purchase_price).toFixed(2)}</td>
                      <td style={{ fontWeight: 800, color: 'var(--color-accent-primary)' }}>Rs. {parseFloat(b.sale_price).toFixed(2)}</td>
                      <td>
                        <span className="badge badge-success">{b.quantity_available} units</span>
                      </td>
                      <td className="text-sm">{b.expiry_date}</td>
                      <td>
                        {isExp ? (
                          <span className="badge badge-danger">EXPIRED</span>
                        ) : (
                          <span className="badge badge-success">Valid</span>
                        )}
                      </td>
                    </tr>
                  )
                }))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: SALES HISTORY */}
      {activeTab === 'history' && (
        <div className="card" style={{ padding: '1.25rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, marginBottom: '1rem' }}>Completed POS Transactions & Invoices</h3>
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Customer / Patient</th>
                  <th>Payment Method</th>
                  <th>Items Count</th>
                  <th>Grand Total (Rs.)</th>
                  <th>Date & Time</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {salesHistory?.map(s => (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 800, color: 'var(--color-accent-primary)', fontFamily: 'monospace' }}>{s.invoice_number}</td>
                    <td style={{ fontWeight: 600 }}>{s.customer_name}</td>
                    <td>
                      <span className="badge badge-neutral" style={{ textTransform: 'uppercase' }}>{s.payment_method}</span>
                    </td>
                    <td className="text-sm">{s.items?.length || 0} Items</td>
                    <td style={{ fontWeight: 800, color: 'var(--color-accent-success)' }}>Rs. {parseFloat(s.grand_total).toLocaleString()}</td>
                    <td className="text-xs text-muted">{new Date(s.created_at).toLocaleString()}</td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={() => setCompletedInvoice(s)}>
                        <Printer size={14} style={{ marginRight: 2 }} /> Receipt
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: REPORTS & ANALYTICS */}
      {activeTab === 'reports' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div className="card" style={{ padding: '1.25rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '1rem' }}>🔥 Top 10 Bestselling Medicines</h3>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Medicine</th>
                    <th>Manufacturer</th>
                    <th>Units Sold</th>
                    <th>Revenue (Rs.)</th>
                  </tr>
                </thead>
                <tbody>
                  {bestsellersData?.map((item, idx) => (
                    <tr key={idx}>
                      <td style={{ fontWeight: 700 }}>{item.drug__name}</td>
                      <td className="text-xs text-muted">{item.drug__manufacturer}</td>
                      <td style={{ fontWeight: 800, color: 'var(--color-accent-primary)' }}>{item.total_qty} units</td>
                      <td style={{ fontWeight: 800 }}>Rs. {parseFloat(item.total_revenue || 0).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card" style={{ padding: '1.25rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '1rem' }}>⚠️ Expiry Alert Report (Within 90 Days)</h3>
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Medicine Batch</th>
                    <th>Batch #</th>
                    <th>Stock Left</th>
                    <th>Expiry Date</th>
                  </tr>
                </thead>
                <tbody>
                  {expiriesData?.map(b => (
                    <tr key={b.id}>
                      <td style={{ fontWeight: 700 }}>{b.drug_name || 'Medicine'}</td>
                      <td style={{ fontFamily: 'monospace' }}>{b.batch_number}</td>
                      <td><span className="badge badge-warning">{b.quantity_available} units</span></td>
                      <td style={{ fontWeight: 800, color: 'var(--color-accent-danger)' }}>{b.expiry_date}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* POS RECEIPT PRINT MODAL */}
      {completedInvoice && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(15, 23, 42, 0.7)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 2000, padding: '1rem'
        }}>
          <div className="card" style={{ width: '100%', maxWidth: '420px', padding: '1.5rem', background: '#ffffff', color: '#000000', fontFamily: 'monospace' }}>
            <div style={{ textAlign: 'center', borderBottom: '2px dashed #000000', paddingBottom: '0.75rem', marginBottom: '0.75rem' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 900, margin: 0 }}>HMS SYSTEM PHARMACY</h2>
              <p style={{ fontSize: '0.75rem', margin: '2px 0' }}>Main Boulevard, Lahore, Pakistan • Ph: 042-111-633-227</p>
              <h3 style={{ fontSize: '0.9rem', fontWeight: 800, margin: '6px 0 0' }}>MEDICAL STORE POS RECEIPT</h3>
            </div>

            <div style={{ fontSize: '0.75rem', marginBottom: '0.75rem' }}>
              <div><strong>Invoice #:</strong> {completedInvoice.invoice_number}</div>
              <div><strong>Date/Time:</strong> {new Date(completedInvoice.created_at || Date.now()).toLocaleString()}</div>
              <div><strong>Customer:</strong> {completedInvoice.customer_name}</div>
              <div><strong>Payment:</strong> {completedInvoice.payment_method?.toUpperCase()}</div>
            </div>

            <table style={{ width: '100%', fontSize: '0.75rem', borderCollapse: 'collapse', marginBottom: '0.75rem' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid #000' }}>
                  <th style={{ textAlign: 'left', padding: '4px 0' }}>Item</th>
                  <th style={{ textAlign: 'center', padding: '4px 0' }}>Qty</th>
                  <th style={{ textAlign: 'right', padding: '4px 0' }}>Price</th>
                  <th style={{ textAlign: 'right', padding: '4px 0' }}>Total</th>
                </tr>
              </thead>
              <tbody>
                {completedInvoice.items?.map((it, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px dotted #ccc' }}>
                    <td style={{ padding: '4px 0' }}>{it.drug_name || it.brand_name}</td>
                    <td style={{ textAlign: 'center', padding: '4px 0' }}>{it.quantity}</td>
                    <td style={{ textAlign: 'right', padding: '4px 0' }}>{parseFloat(it.unit_price).toFixed(2)}</td>
                    <td style={{ textAlign: 'right', padding: '4px 0' }}>{parseFloat(it.total_price).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div style={{ borderTop: '2px dashed #000', paddingTop: '0.5rem', fontSize: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Subtotal:</span>
                <span>PKR {parseFloat(completedInvoice.subtotal || 0).toFixed(2)}</span>
              </div>
              {parseFloat(completedInvoice.discount_amount) > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Discount:</span>
                  <span>- PKR {parseFloat(completedInvoice.discount_amount).toFixed(2)}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1rem', fontWeight: 900, marginTop: '4px' }}>
                <span>GRAND TOTAL:</span>
                <span>PKR {parseFloat(completedInvoice.grand_total || 0).toFixed(2)}</span>
              </div>
            </div>

            <div style={{ textAlign: 'center', fontSize: '0.7rem', marginTop: '1rem', borderTop: '1px solid #ccc', paddingTop: '0.5rem' }}>
              Thank you for choosing HMS System Pharmacy!<br />
              Medicines sold are non-returnable without original receipt.
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
              <button className="btn btn-ghost" onClick={() => setCompletedInvoice(null)} style={{ flex: 1 }}>Close</button>
              <button className="btn btn-primary" onClick={handlePrintReceipt} style={{ flex: 1 }}>
                <Printer size={16} style={{ marginRight: 4 }} /> Print Receipt
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD NEW MEDICINE MODAL */}
      {showAddMedicineModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: '650px', maxHeight: '90vh', overflowY: 'auto', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Add New Pakistani Medicine to Catalog</h3>
              <button onClick={() => setShowAddMedicineModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <form onSubmit={handleAddMedicineSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Brand Name *</label>
                  <input type="text" name="name" className="form-control" placeholder="e.g. Panadol" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Generic Name *</label>
                  <input type="text" name="generic_name" className="form-control" placeholder="e.g. Paracetamol" required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Form</label>
                  <select name="form" className="form-control" defaultValue="tablet">
                    <option value="tablet">Tablet</option>
                    <option value="capsule">Capsule</option>
                    <option value="syrup">Syrup</option>
                    <option value="injection">Injection</option>
                    <option value="drop">Drop</option>
                    <option value="cream">Cream/Gel</option>
                    <option value="inhaler">Inhaler</option>
                    <option value="powder">Powder/Sachet</option>
                    <option value="solution">Bottle/IV Fluid</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Strength</label>
                  <input type="text" name="strength" className="form-control" placeholder="e.g. 500mg" />
                </div>
                <div className="form-group">
                  <label className="form-label">Manufacturer</label>
                  <input type="text" name="manufacturer" className="form-control" placeholder="e.g. GSK Pakistan" />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Pack Size</label>
                  <input type="text" name="pack_size" className="form-control" placeholder="e.g. 10 tablets/strip" />
                </div>
                <div className="form-group">
                  <label className="form-label">Purchase Unit Price (Rs.)</label>
                  <input type="number" step="0.01" name="unit_price" className="form-control" placeholder="30.00" />
                </div>
                <div className="form-group">
                  <label className="form-label">Retail Sale Price (Rs.) *</label>
                  <input type="number" step="0.01" name="retail_price" className="form-control" placeholder="35.00" required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Barcode Number</label>
                  <input type="text" name="barcode" className="form-control" placeholder="8964000100012" />
                </div>
                <div className="form-group">
                  <label className="form-label">Initial Stock Received</label>
                  <input type="number" name="initial_stock" className="form-control" defaultValue="100" />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowAddMedicineModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Medicine</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD BATCH MODAL */}
      {showAddBatchModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>
                Purchase Stock Entry {selectedDrugForBatch ? `— ${selectedDrugForBatch.name}` : ''}
              </h3>
              <button onClick={() => { setShowAddBatchModal(false); setSelectedDrugForBatch(null) }} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <form onSubmit={handleAddBatchSubmit}>
              {!selectedDrugForBatch && (
                <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                  <label className="form-label">Select Medicine *</label>
                  <select name="drug_id" className="form-control" required>
                    <option value="">-- Choose Medicine from Catalog --</option>
                    {medicinesList.map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.strength}) — Current Stock: {m.total_stock} units</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label className="form-label">Batch Number *</label>
                <input
                  type="text"
                  name="batch_number"
                  className="form-control"
                  defaultValue={selectedDrugForBatch ? `BAT-${selectedDrugForBatch.name.substring(0,3).toUpperCase()}-101` : `BAT-${Date.now().toString().slice(-4)}`}
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Quantity Received *</label>
                  <input type="number" name="quantity_received" className="form-control" defaultValue="100" min="1" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Expiry Date *</label>
                  <input type="date" name="expiry_date" className="form-control" required />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '0.85rem' }}>
                <div className="form-group">
                  <label className="form-label">Purchase Price (Rs.)</label>
                  <input type="number" step="0.01" name="purchase_price" className="form-control" defaultValue={selectedDrugForBatch?.unit_price || 30} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Retail Sale Price (Rs.)</label>
                  <input type="number" step="0.01" name="sale_price" className="form-control" defaultValue={selectedDrugForBatch?.retail_price || 35} required />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => { setShowAddBatchModal(false); setSelectedDrugForBatch(null) }}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ background: '#9333EA', borderColor: '#9333EA' }}>Add Purchase Stock</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* STOCK ADJUSTMENT MODAL */}
      {showAdjustmentModal && selectedDrugForAdj && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }}>
          <div className="card" style={{ width: '100%', maxWidth: '500px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid var(--color-border)', paddingBottom: '0.5rem' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800 }}>Stock Removal / Adjustment — {selectedDrugForAdj.name}</h3>
              <button onClick={() => setShowAdjustmentModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <form onSubmit={handleAdjustmentSubmit}>
              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label className="form-label">Quantity to Remove *</label>
                <input type="number" name="quantity_removed" className="form-control" min="1" max={selectedDrugForAdj.total_stock} required />
              </div>

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label className="form-label">Adjustment Reason *</label>
                <select name="reason" className="form-control" defaultValue="expired">
                  <option value="expired">Expired Medicine Removal</option>
                  <option value="damaged">Damaged / Broken Packaging</option>
                  <option value="recount">Inventory Audit Recount</option>
                  <option value="returned">Returned to Supplier</option>
                </select>
              </div>

              <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                <label className="form-label">Notes & Justification</label>
                <textarea name="notes" className="form-control" rows={2} placeholder="Reason detail..." />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-ghost" onClick={() => setShowAdjustmentModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ background: 'var(--color-accent-danger)' }}>Confirm Removal</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
