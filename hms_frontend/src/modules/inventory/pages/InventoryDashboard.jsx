import { useState } from 'react'
import DashboardLayout from '../../../shared/components/layout/DashboardLayout'
import {
  useGetInventoryItemsQuery,
  useCreateInventoryItemMutation,
  useUpdateInventoryItemMutation,
  useDeleteInventoryItemMutation,
  useAdjustStockMutation,
  useGetItemCategoriesQuery
} from '../services/inventoryApi'
import toast from 'react-hot-toast'
import {
  Package,
  Plus,
  Search,
  X,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Edit,
  Trash2,
  Boxes,
  RefreshCw,
  CheckCircle2
} from 'lucide-react'

export default function InventoryDashboard() {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [lowStockFilter, setLowStockFilter] = useState(false)
  const [page, setPage] = useState(1)

  // Modals state
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingItem, setEditingItem] = useState(null)
  const [deletingItem, setDeletingItem] = useState(null)
  const [adjustingItem, setAdjustingItem] = useState(null)

  // API Queries & Mutations
  const { data: categories } = useGetItemCategoriesQuery()
  const { data: itemsData, isLoading, isFetching } = useGetInventoryItemsQuery({
    search,
    category: categoryFilter || undefined,
    low_stock: lowStockFilter ? 'true' : undefined,
    page
  })

  const [createItem, { isLoading: isCreating }] = useCreateInventoryItemMutation()
  const [updateItem, { isLoading: isUpdating }] = useUpdateInventoryItemMutation()
  const [deleteItem, { isLoading: isDeleting }] = useDeleteInventoryItemMutation()
  const [adjustStock, { isLoading: isAdjusting }] = useAdjustStockMutation()

  const handleAddSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      name: fd.get('name'),
      sku: fd.get('sku'),
      unit: fd.get('unit') || 'Piece',
      is_consumable: fd.get('is_consumable') === 'on',
      is_equipment: fd.get('is_equipment') === 'on',
      reorder_level: parseInt(fd.get('reorder_level')) || 10,
      initial_stock: parseInt(fd.get('initial_stock')) || 50,
      description: fd.get('description') || '',
    }

    try {
      const res = await createItem(payload).unwrap()
      toast.success(`Inventory item ${res.name} created!`)
      setShowAddModal(false)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to add item')
    }
  }

  const handleEditSubmit = async (e) => {
    e.preventDefault()
    const fd = new FormData(e.target)
    const payload = {
      id: editingItem.id,
      name: fd.get('name'),
      unit: fd.get('unit'),
      reorder_level: parseInt(fd.get('reorder_level')) || 10,
      description: fd.get('description') || '',
    }

    try {
      await updateItem(payload).unwrap()
      toast.success(`Item ${payload.name} updated!`)
      setEditingItem(null)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to update item')
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingItem) return
    try {
      await deleteItem(deletingItem.id).unwrap()
      toast.success('Inventory item removed')
      setDeletingItem(null)
    } catch (err) {
      toast.error(err?.data?.detail || 'Failed to delete item')
    }
  }

  const handleAdjustSubmit = async (e) => {
    e.preventDefault()
    if (!adjustingItem) return
    const fd = new FormData(e.target)
    const movType = fd.get('movement_type')
    const qty = parseInt(fd.get('quantity'))

    try {
      const res = await adjustStock({
        id: adjustingItem.id,
        movement_type: movType,
        quantity: qty,
        notes: fd.get('notes') || '',
      }).unwrap()

      toast.success(res.message || 'Stock adjustment recorded!')
      setAdjustingItem(null)
    } catch (err) {
      const msg = err?.data?.quantity ? err.data.quantity[0] : (err?.data?.detail || 'Stock adjustment failed')
      toast.error(msg)
    }
  }

  return (
    <DashboardLayout title="Hospital Inventory & Supplies">
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-family-heading)', fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.25rem' }}>
            Equipment & Supplies Inventory
          </h1>
          <p className="text-muted text-sm">
            {itemsData?.count || 0} non-pharmacy hospital supply items
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowAddModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Plus size={18} /> Add New Supply Item
        </button>
      </div>

      {/* Search & Filter Bar */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
          <div className="search-bar" style={{ flex: 1, minWidth: 260 }}>
            <Search size={18} color="var(--color-text-muted)" />
            <input
              placeholder="Search by item name, SKU code, or description..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            />
            {search && (
              <button onClick={() => setSearch('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)' }}>
                <X size={16} />
              </button>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
            <button
              className={`btn ${lowStockFilter ? 'btn-danger' : 'btn-ghost'}`}
              onClick={() => { setLowStockFilter(!lowStockFilter); setPage(1); }}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              <AlertTriangle size={16} /> Low Stock Supplies
            </button>
          </div>
        </div>
      </div>

      {/* Supplies Table */}
      <div className="card" style={{ padding: 0 }}>
        {isLoading || isFetching ? (
          <div style={{ padding: '3rem', textAlign: 'center' }}>
            <div className="spinner" style={{ margin: '0 auto 1rem' }} />
            <p className="text-muted">Loading inventory supplies...</p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="table">
              <thead>
                <tr>
                  <th>SKU Code</th>
                  <th>Item Name</th>
                  <th>Type</th>
                  <th>Current Stock</th>
                  <th>Reorder Level</th>
                  <th>Stock Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {itemsData?.results?.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: 'var(--color-text-muted)' }}>
                      No inventory items found matching criteria.
                    </td>
                  </tr>
                ) : (
                  itemsData?.results?.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span style={{ fontFamily: 'monospace', color: 'var(--color-accent-primary)', fontSize: '0.85rem', fontWeight: 600 }}>
                          {item.sku}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--color-text-primary)' }}>{item.name}</div>
                        {item.description && <div className="text-xs text-muted">{item.description}</div>}
                      </td>
                      <td>
                        <span className={`badge ${item.is_equipment ? 'badge-royal' : 'badge-info'}`}>
                          {item.is_equipment ? 'Equipment' : 'Consumable'}
                        </span>
                      </td>
                      <td>
                        <strong style={{ fontSize: '1rem', color: item.is_low_stock ? 'var(--color-accent-danger)' : 'var(--color-text-primary)' }}>
                          {item.current_stock} {item.unit}s
                        </strong>
                      </td>
                      <td className="text-sm text-muted">{item.reorder_level} {item.unit}s</td>
                      <td>
                        {item.is_low_stock ? (
                          <span className="badge badge-danger">⚠️ Low Stock</span>
                        ) : (
                          <span className="badge badge-success">In Stock</span>
                        )}
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: '0.4rem' }}>
                          <button
                            className="btn btn-secondary btn-sm"
                            title="Stock In / Stock Out"
                            onClick={() => setAdjustingItem(item)}
                            style={{ padding: '4px 8px', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.2rem' }}
                          >
                            <RefreshCw size={14} /> Adjust
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            title="Edit Item"
                            onClick={() => setEditingItem(item)}
                            style={{ padding: '6px' }}
                          >
                            <Edit size={16} color="var(--color-accent-secondary)" />
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            title="Delete Item"
                            onClick={() => setDeletingItem(item)}
                            style={{ padding: '6px' }}
                          >
                            <Trash2 size={16} color="var(--color-accent-danger)" />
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

        {itemsData && itemsData.total_pages > 1 && (
          <div style={{ padding: '1rem 1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid var(--color-border)' }}>
            <span className="text-sm text-muted">
              Page {page} of {itemsData.total_pages} — {itemsData.count} inventory items
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                ← Prev
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setPage(p => p + 1)} disabled={page >= itemsData.total_pages}>
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ADD ITEM MODAL */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 600 }}>
            <div className="modal-header">
              <h3 className="card-title">Add Inventory Supply Item</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowAddModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div className="modal-body">
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Item Name *</label>
                    <input className="form-control" name="name" placeholder="e.g. Surgical Gloves (Large)" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">SKU Code (Auto-generated if empty)</label>
                    <input className="form-control" name="sku" placeholder="e.g. GLOVE-L-01" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit of Measure *</label>
                    <input className="form-control" name="unit" defaultValue="Box" placeholder="Piece, Box, Pack, Liter" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Initial Stock Quantity *</label>
                    <input type="number" className="form-control" name="initial_stock" defaultValue={50} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reorder Level Threshold *</label>
                    <input type="number" className="form-control" name="reorder_level" defaultValue={15} required />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '1.5rem', marginTop: '0.75rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                    <input type="checkbox" name="is_consumable" defaultChecked /> Consumable Supply
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.85rem', cursor: 'pointer' }}>
                    <input type="checkbox" name="is_equipment" /> Durable Equipment
                  </label>
                </div>

                <div className="form-group" style={{ marginTop: '0.75rem' }}>
                  <label className="form-label">Description / Storage Notes</label>
                  <textarea className="form-control" name="description" rows={2} placeholder="Storage location, specs..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isCreating}>
                  {isCreating ? 'Adding...' : 'Add Item'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ITEM MODAL */}
      {editingItem && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 500 }}>
            <div className="modal-header">
              <h3 className="card-title">Edit Supply Item</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setEditingItem(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleEditSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Item Name *</label>
                  <input className="form-control" name="name" defaultValue={editingItem.name} required />
                </div>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <input className="form-control" name="unit" defaultValue={editingItem.unit} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Reorder Threshold</label>
                    <input type="number" className="form-control" name="reorder_level" defaultValue={editingItem.reorder_level} />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setEditingItem(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isUpdating}>
                  {isUpdating ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADJUST STOCK MODAL */}
      {adjustingItem && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 450 }}>
            <div className="modal-header">
              <h3 className="card-title">Stock In / Stock Out ({adjustingItem.name})</h3>
              <button className="btn btn-ghost btn-icon" onClick={() => setAdjustingItem(null)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleAdjustSubmit}>
              <div className="modal-body">
                <p className="text-sm text-muted">
                  Current Available Stock: <strong style={{ color: 'var(--color-accent-primary)' }}>{adjustingItem.current_stock} {adjustingItem.unit}s</strong>
                </p>
                <div className="form-group" style={{ marginTop: '1rem' }}>
                  <label className="form-label">Action Type *</label>
                  <select className="form-control" name="movement_type" defaultValue="in">
                    <option value="in">➕ Stock In (Restock / Received Shipment)</option>
                    <option value="out">➖ Stock Out (Consumed / Used in Ward)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity ({adjustingItem.unit}s) *</label>
                  <input type="number" min={1} className="form-control" name="quantity" defaultValue={10} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Reason / Notes</label>
                  <input className="form-control" name="notes" placeholder="Restocked from supplier / Sent to ICU..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setAdjustingItem(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={isAdjusting}>
                  {isAdjusting ? 'Adjusting...' : 'Save Stock Adjustment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingItem && (
        <div className="modal-overlay">
          <div className="modal" style={{ maxWidth: 450 }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <AlertTriangle size={22} color="var(--color-accent-danger)" />
                <h3 className="card-title" style={{ color: 'var(--color-accent-danger)' }}>Delete Supply Item</h3>
              </div>
              <button className="btn btn-ghost btn-icon" onClick={() => setDeletingItem(null)}>
                <X size={18} />
              </button>
            </div>
            <div className="modal-body">
              <p>Are you sure you want to remove <strong>{deletingItem.name}</strong> ({deletingItem.sku}) from hospital inventory?</p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeletingItem(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDeleteConfirm} disabled={isDeleting}>
                {isDeleting ? 'Deleting...' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  )
}
