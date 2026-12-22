import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  History,
  MinusCircle,
  Package,
  Search,
  X,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import KeeperPageHeader from '../../components/keeper/KeeperPageHeader'
import {
  fetchKeeperEnclosures,
  fetchKeeperInventory,
  recordInventoryUsage,
} from '../../services/keeperService'
import type {
  FacilityInventoryRecord,
  KeeperEnclosureSummary,
  KeeperInventoryPayload,
  StockStatus,
} from '../../types/keeper'

type CategoryFilter = 'All' | 'Feed' | 'Supplement' | 'Medicine' | 'Supplies'

function getStockBadge(status: StockStatus) {
  if (status === 'Critical') return 'bg-[#FEE2E2] text-[#DC2626]'
  if (status === 'Low') return 'bg-[#FEF9C3] text-[#A16207]'
  return 'bg-[#DCFCE7] text-[#15803D]'
}

export default function KeeperInventoryPage() {
  const [data, setData] = useState<KeeperInventoryPayload>({ items: [], usageHistory: [] })
  const [enclosures, setEnclosures] = useState<KeeperEnclosureSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All')

  // Usage modal state with explicit confirmation step before deducting stock
  const [usageItem, setUsageItem] = useState<FacilityInventoryRecord | null>(null)
  const [qtyInput, setQtyInput] = useState('')
  const [enclosureInput, setEnclosureInput] = useState('')
  const [notesInput, setNotesInput] = useState('')
  const [confirmStep, setConfirmStep] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [inv, encs] = await Promise.all([
        fetchKeeperInventory(),
        fetchKeeperEnclosures(),
      ])
      setData(inv)
      setEnclosures(encs)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load facility inventory.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void Promise.all([fetchKeeperInventory(), fetchKeeperEnclosures()])
      .then(([inv, encs]) => {
        if (!active) return
        setData(inv)
        setEnclosures(encs)
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load facility inventory.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return data.items.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.facility.toLowerCase().includes(q)
      )
    })
  }, [data.items, categoryFilter, searchQuery])

  const lowStockCount = useMemo(
    () => data.items.filter((i) => i.status === 'Low' || i.status === 'Critical').length,
    [data.items],
  )

  const openUsageModal = (item: FacilityInventoryRecord) => {
    setUsageItem(item)
    setQtyInput('')
    setEnclosureInput(enclosures[0]?.id ?? '')
    setNotesInput('')
    setConfirmStep(false)
    setError(null)
  }

  const parsedQty = Number(qtyInput)
  const isValidQty =
    usageItem !== null &&
    Number.isFinite(parsedQty) &&
    parsedQty > 0 &&
    parsedQty <= usageItem.quantityAvailable

  const handleConfirmUsage = async () => {
    if (!usageItem || !isValidQty) return
    setSubmitting(true)
    setError(null)
    setFeedback(null)
    try {
      const res = await recordInventoryUsage(usageItem.id, {
        quantityUsed: parsedQty,
        enclosureId: enclosureInput || null,
        notes: notesInput.trim() || undefined,
      })
      setFeedback(
        `Recorded ${res.usage.quantityUsed} ${res.usage.unit} of ${res.usage.itemName}. Remaining stock: ${res.item.quantityAvailable} ${res.item.unit}.`,
      )
      setUsageItem(null)
      setConfirmStep(false)
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record inventory usage.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AdminLayout>
      <KeeperPageHeader
        title="Inventory"
        subtitle="Check available feed, supplements, and supplies, and log actual usage."
        icon={<Package className="w-5 h-5" />}
      />

      {lowStockCount > 0 && (
        <div className="mb-4 px-4 py-3 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] text-xs sm:text-sm text-[#92400E] flex items-center gap-2.5">
          <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0" />
          <span>
            <strong>{lowStockCount}</strong> inventory{' '}
            {lowStockCount === 1 ? 'item is' : 'items are'} currently Low or Critical. Usage updates
            sync automatically with Admin restock alerts.
          </span>
        </div>
      )}

      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm font-semibold text-[#DC2626]">
          {error}
        </div>
      )}

      {feedback && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] text-xs sm:text-sm font-semibold text-[#15803D] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {feedback}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Feed', 'Supplement', 'Medicine', 'Supplies'] as CategoryFilter[]).map(
            (cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  categoryFilter === cat
                    ? 'bg-[#15803D] text-white shadow-xs'
                    : 'bg-white border border-[#E5ECE6] text-[#374151] hover:bg-[#F0FDF4] hover:text-[#15803D]'
                }`}
              >
                {cat}
              </button>
            ),
          )}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search feed or supplies..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-[#E5ECE6] text-xs font-medium text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Inventory List */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-[#E5ECE6] shadow-[0_1px_4px_rgba(15,23,42,0.03)] overflow-hidden">
          {loading && data.items.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6B7280]">Loading inventory...</div>
          ) : filteredItems.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#6B7280]">
              No inventory items match your search.
            </div>
          ) : (
            <div className="divide-y divide-[#F3F4F6]">
              {filteredItems.map((item) => (
                <div
                  key={item.id}
                  className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAFBF9] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#111827]">{item.name}</span>
                      <span className="px-2 py-0.5 rounded-md bg-[#F3F4F6] text-[#4B5563] text-[11px] font-semibold">
                        {item.category}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${getStockBadge(
                          item.status,
                        )}`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B7280] mt-1 tabular-nums">
                      Available:{' '}
                      <strong className="text-[#111827]">
                        {item.quantityAvailable} {item.unit}
                      </strong>{' '}
                      · Min threshold: {item.reorderThreshold} {item.unit} · {item.facility}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={item.quantityAvailable <= 0}
                    onClick={() => openUsageModal(item)}
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-40 text-white text-xs font-bold transition-colors shrink-0"
                  >
                    <MinusCircle className="w-3.5 h-3.5" />
                    <span>Record Usage</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Usage Log */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-[#E5ECE6] shadow-[0_1px_4px_rgba(15,23,42,0.03)] overflow-hidden">
          <div className="px-4 py-3.5 bg-[#FAFBF9] border-b border-[#EAECE8] flex items-center gap-2">
            <History className="w-4 h-4 text-[#15803D]" />
            <h2 className="text-sm font-extrabold text-[#111827]">Recent Usage Log</h2>
          </div>

          {data.usageHistory.length === 0 ? (
            <p className="p-5 text-xs text-[#6B7280]">No usage logged yet today.</p>
          ) : (
            <div className="divide-y divide-[#F3F4F6] max-h-[540px] overflow-y-auto">
              {data.usageHistory.map((entry) => (
                <div key={entry.id} className="px-4 py-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#111827] truncate">{entry.itemName}</span>
                    <span className="font-bold text-[#DC2626] tabular-nums shrink-0">
                      -{entry.quantityUsed} {entry.unit}
                    </span>
                  </div>
                  <p className="text-[#6B7280] mt-0.5 tabular-nums">
                    Left: {entry.remainingAfter} {entry.unit}
                    {entry.enclosureId ? ` · ${entry.enclosureId}` : ''}
                  </p>
                  {entry.notes && <p className="text-[#4B5563] mt-1">{entry.notes}</p>}
                  <p className="text-[11px] text-[#9CA3AF] mt-1">
                    {entry.usedBy} · {entry.usedAt}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Record Usage Modal (Two-Step Confirmation Before Deducting Stock) */}
      {usageItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/40 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl border border-[#E5ECE6] shadow-xl max-w-md w-full p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-sm font-extrabold text-[#111827]">
                  {confirmStep ? 'Confirm Inventory Deduction' : 'Record Actual Usage'}
                </h3>
                <p className="text-xs text-[#6B7280]">
                  {usageItem.name} · Available: {usageItem.quantityAvailable} {usageItem.unit}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUsageItem(null)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!confirmStep ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Quantity Used ({usageItem.unit})
                  </label>
                  <input
                    type="number"
                    step="any"
                    min={0.01}
                    max={usageItem.quantityAvailable}
                    value={qtyInput}
                    onChange={(e) => setQtyInput(e.target.value)}
                    placeholder={`Max ${usageItem.quantityAvailable} ${usageItem.unit}`}
                    className="w-full rounded-xl border border-[#E5ECE6] bg-[#FAFBF9] px-3.5 py-2.5 text-sm font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:bg-white"
                  />
                  {qtyInput !== '' && !isValidQty && (
                    <p className="text-[11px] text-[#DC2626] font-semibold mt-1">
                      Enter a positive amount up to {usageItem.quantityAvailable} {usageItem.unit}.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Used For Enclosure
                  </label>
                  <select
                    value={enclosureInput}
                    onChange={(e) => setEnclosureInput(e.target.value)}
                    className="w-full rounded-xl border border-[#E5ECE6] bg-[#FAFBF9] px-3.5 py-2.5 text-xs font-semibold text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:bg-white"
                  >
                    <option value="">General Facility Care</option>
                    {enclosures.map((enc) => (
                      <option key={enc.id} value={enc.id}>
                        {enc.id} · {enc.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#374151] mb-1">
                    Note (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={notesInput}
                    onChange={(e) => setNotesInput(e.target.value)}
                    placeholder="e.g. Morning feeding for adult group"
                    className="w-full rounded-xl border border-[#E5ECE6] bg-[#FAFBF9] px-3.5 py-2 text-sm text-[#111827] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25 focus:bg-white"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setUsageItem(null)}
                    className="px-4 py-2 rounded-xl border border-[#E5ECE6] text-xs font-bold text-[#374151] hover:bg-[#F7F9F7]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!isValidQty}
                    onClick={() => setConfirmStep(true)}
                    className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white text-xs font-bold"
                  >
                    Review Deduction
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="p-3.5 rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] text-xs space-y-1.5">
                  <p className="text-[#111827]">
                    <strong>Item:</strong> {usageItem.name}
                  </p>
                  <p className="text-[#111827] tabular-nums">
                    <strong>Deducting:</strong> {parsedQty} {usageItem.unit}
                  </p>
                  <p className="text-[#15803D] font-bold tabular-nums">
                    Remaining Stock After Deduction:{' '}
                    {Math.round((usageItem.quantityAvailable - parsedQty) * 100) / 100}{' '}
                    {usageItem.unit}
                  </p>
                  {enclosureInput && (
                    <p className="text-[#4B5563]">
                      <strong>Enclosure:</strong> {enclosureInput}
                    </p>
                  )}
                </div>

                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmStep(false)}
                    className="px-4 py-2 rounded-xl border border-[#E5ECE6] text-xs font-bold text-[#374151] hover:bg-[#F7F9F7]"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleConfirmUsage()}
                    className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-50 text-white text-xs font-bold"
                  >
                    {submitting ? 'Updating Stock...' : 'Confirm & Deduct'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
