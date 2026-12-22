import { useEffect, useRef, useState } from 'react'
import {
  CalendarCheck,
  Camera,
  Check,
  Layers,
  Plus,
  Thermometer,
  Trash2,
  Utensils,
  X,
} from 'lucide-react'
import {
  createSpecies,
  fetchInventoryItems,
  updateSpeciesCareTemplate,
} from '../../../../services/animalService'
import type {
  CareTaskFrequency,
  InventoryItemRecord,
  SpeciesCareTask,
  SpeciesCareTemplate,
  SpeciesFeedingGuideRow,
  SpeciesRecord,
} from '../../../../types/animal'

interface CareTemplateModalProps {
  mode: 'create' | 'edit'
  species?: SpeciesRecord | null
  onClose: () => void
  onSaved: (species: SpeciesRecord) => void
}

const DEFAULT_TEMPLATE: SpeciesCareTemplate = {
  careTasks: [
    { id: 'clean', label: 'Clean Enclosure', frequency: 'Daily' },
    { id: 'water', label: 'Provide Water', frequency: 'Daily' },
    { id: 'conditions', label: 'Keep Proper Conditions', frequency: 'Daily' },
    { id: 'disinfect', label: 'Disinfect Enclosure', frequency: 'Weekly' },
  ],
  enclosureConditions: {
    temperatureRange: '28 – 32 °C',
    humidityRange: '40 – 60 %',
  },
  feedingGuide: [
    {
      ageGroup: 'Young',
      foodInventoryId: 'INV-06',
      foodName: 'Superworms',
      foodQuantity: '5 pcs',
      feedingDays: 'Mon, Wed, Fri',
      supplementInventoryId: 'INV-04',
      supplementName: 'Calcium + D₃',
      supplementQuantity: '1 g',
      supplementDays: 'Tue, Thu',
    },
    {
      ageGroup: 'Adult',
      foodInventoryId: 'INV-07',
      foodName: 'Rat (Frozen, Small)',
      foodQuantity: '1 pc',
      feedingDays: 'Fri',
      supplementInventoryId: 'INV-04',
      supplementName: 'Calcium + D₃',
      supplementQuantity: '1 g',
      supplementDays: 'Wed',
    },
  ],
}

export default function CareTemplateModal({
  mode,
  species,
  onClose,
  onSaved,
}: CareTemplateModalProps) {
  const initialTemplate = species?.careTemplate ?? DEFAULT_TEMPLATE

  const [commonName, setCommonName] = useState(species?.commonName ?? '')
  const [scientificName, setScientificName] = useState(species?.scientificName ?? '')
  const [taxonGroup, setTaxonGroup] = useState<SpeciesRecord['taxonGroup']>(
    species?.taxonGroup ?? 'Reptile',
  )
  const [imageData, setImageData] = useState(
    species?.bannerImage || species?.defaultImage || '',
  )

  const [careTasks, setCareTasks] = useState<SpeciesCareTask[]>(() =>
    initialTemplate.careTasks.map((t) => ({ ...t })),
  )
  const [temperatureRange, setTemperatureRange] = useState(
    initialTemplate.enclosureConditions.temperatureRange,
  )
  const [humidityRange, setHumidityRange] = useState(
    initialTemplate.enclosureConditions.humidityRange,
  )
  const [feedingRows, setFeedingRows] = useState<
    [SpeciesFeedingGuideRow, SpeciesFeedingGuideRow]
  >(() => [
    { ...initialTemplate.feedingGuide[0] },
    { ...initialTemplate.feedingGuide[1] },
  ])

  const [inventoryItems, setInventoryItems] = useState<InventoryItemRecord[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    let active = true
    void fetchInventoryItems()
      .then((items) => {
        if (active) setInventoryItems(items)
      })
      .catch(() => {
        // Keep current selections intact if inventory fetch fails
      })
    return () => {
      active = false
    }
  }, [])

  const feedOptions = inventoryItems.filter((item) => item.category === 'Feed')
  const supplementOptions = inventoryItems.filter((item) => item.category === 'Supplement')

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageData(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const updateTask = (idx: number, patch: Partial<SpeciesCareTask>) => {
    setCareTasks((prev) =>
      prev.map((task, index) => (index === idx ? { ...task, ...patch } : task)),
    )
  }

  const addTask = () => {
    setCareTasks((prev) => [
      ...prev,
      { id: `task-${Date.now()}`, label: '', frequency: 'Daily' },
    ])
  }

  const removeTask = (idx: number) => {
    setCareTasks((prev) => (prev.length > 1 ? prev.filter((_, index) => index !== idx) : prev))
  }

  const updateFeedingRow = (idx: 0 | 1, patch: Partial<SpeciesFeedingGuideRow>) => {
    setFeedingRows((prev) => {
      const next: [SpeciesFeedingGuideRow, SpeciesFeedingGuideRow] = [{ ...prev[0] }, { ...prev[1] }]
      next[idx] = { ...next[idx], ...patch }
      return next
    })
  }

  const handleFoodSelect = (idx: 0 | 1, inventoryId: string) => {
    const found = feedOptions.find((item) => item.id === inventoryId)
    if (!found) return
    updateFeedingRow(idx, {
      foodInventoryId: found.id,
      foodName: found.name,
    })
  }

  const handleSupplementSelect = (idx: 0 | 1, inventoryId: string) => {
    if (!inventoryId) {
      updateFeedingRow(idx, {
        supplementInventoryId: null,
        supplementName: 'None',
        supplementQuantity: '—',
        supplementDays: '—',
      })
      return
    }
    const found = supplementOptions.find((item) => item.id === inventoryId)
    if (!found) return
    const currentRow = feedingRows[idx]
    updateFeedingRow(idx, {
      supplementInventoryId: found.id,
      supplementName: found.name,
      supplementQuantity:
        currentRow.supplementQuantity === '—' || !currentRow.supplementQuantity.trim()
          ? `1 ${found.defaultUnit}`
          : currentRow.supplementQuantity,
      supplementDays:
        currentRow.supplementDays === '—' || !currentRow.supplementDays.trim()
          ? 'Wed'
          : currentRow.supplementDays,
    })
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()

    const cleanedTasks = careTasks
      .map((t, idx) => ({
        id: t.id || `task-${idx + 1}`,
        label: t.label.trim(),
        frequency: t.frequency,
      }))
      .filter((t) => t.label.length > 0)

    if (cleanedTasks.length === 0) {
      setError('Add at least one care task.')
      return
    }

    const careTemplate: SpeciesCareTemplate = {
      careTasks: cleanedTasks,
      enclosureConditions: {
        temperatureRange: temperatureRange.trim() || '28 – 32 °C',
        humidityRange: humidityRange.trim() || '40 – 60 %',
      },
      feedingGuide: feedingRows,
    }

    setSubmitting(true)
    setError(null)
    try {
      if (mode === 'create') {
        if (!commonName.trim() || !scientificName.trim()) {
          setError('Common name and scientific name are required.')
          setSubmitting(false)
          return
        }
        const res = await createSpecies({
          commonName: commonName.trim(),
          scientificName: scientificName.trim(),
          taxonGroup,
          defaultImage: imageData || undefined,
          careTemplate,
        })
        onSaved(res.species)
      } else if (species) {
        const res = await updateSpeciesCareTemplate(species.id, {
          taxonGroup,
          defaultImage: imageData && imageData.startsWith('data:') ? imageData : undefined,
          bannerImage: imageData && imageData.startsWith('data:') ? imageData : undefined,
          careTemplate,
        })
        onSaved(res.species)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save care template.')
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="care-template-modal-title"
    >
      <div
        className="fixed inset-0 bg-stone-950/40 backdrop-blur-[1px]"
        onClick={onClose}
      />

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageUpload}
      />

      <div className="relative z-10 w-full max-w-2xl max-h-[92vh] bg-white rounded-2xl border border-[#DCE8DE] shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 py-3 border-b border-stone-100 flex items-center justify-between gap-3 bg-[#F4FBF5] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-[#078B36] text-white flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <h2
              id="care-template-modal-title"
              className="text-sm sm:text-base font-extrabold text-stone-900 leading-tight truncate"
            >
              {mode === 'create'
                ? 'Add Species Care Template'
                : `Edit Care Template · ${species?.commonName}`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-stone-500 hover:bg-white hover:text-stone-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="flex-1 overflow-y-auto p-4 space-y-3.5"
        >
          {/* Species Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[11px] font-bold text-stone-700 mb-1">
                Common Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                disabled={mode === 'edit'}
                value={commonName}
                onChange={(e) => setCommonName(e.target.value)}
                placeholder="e.g. Crested Gecko"
                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-200 text-xs text-stone-800 focus:outline-none focus:border-[#078B36] disabled:bg-stone-50 disabled:text-stone-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-700 mb-1">
                Scientific Name <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                disabled={mode === 'edit'}
                value={scientificName}
                onChange={(e) => setScientificName(e.target.value)}
                placeholder="e.g. Correlophus ciliatus"
                className="w-full px-2.5 py-1.5 rounded-xl border border-stone-200 text-xs italic text-stone-800 focus:outline-none focus:border-[#078B36] disabled:bg-stone-50 disabled:text-stone-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-stone-700 mb-1">
                Category
              </label>
              <div className="flex items-center gap-1.5">
                <select
                  value={taxonGroup}
                  onChange={(e) =>
                    setTaxonGroup(e.target.value as SpeciesRecord['taxonGroup'])
                  }
                  className="flex-1 px-2.5 py-1.5 rounded-xl border border-stone-200 bg-white text-xs text-stone-800 focus:outline-none focus:border-[#078B36]"
                >
                  <option value="Reptile">Reptile</option>
                  <option value="Avian">Avian</option>
                  <option value="Mammal">Mammal</option>
                  <option value="Amphibian">Amphibian</option>
                </select>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload species image"
                  aria-label="Upload species image"
                  className="p-1.5 rounded-xl border border-stone-200 hover:border-[#078B36] text-stone-600 hover:text-[#078B36] transition-colors shrink-0"
                >
                  <Camera className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Care Tasks & Enclosure Conditions */}
          <div className="grid grid-cols-1 md:grid-cols-[1.2fr_0.8fr] gap-3">
            {/* Care Tasks */}
            <div className="rounded-xl border border-[#DCE8DE] overflow-hidden">
              <div className="px-3 py-2 bg-[#F0FAF1] border-b border-[#DCE8DE] flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-stone-900">
                  <CalendarCheck className="w-3.5 h-3.5 text-[#078B36]" />
                  <span>Care Tasks</span>
                </span>
                <button
                  type="button"
                  onClick={addTask}
                  className="inline-flex items-center gap-0.5 text-[11px] font-bold text-[#078B36] hover:underline"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add Task</span>
                </button>
              </div>

              <div className="p-2.5 space-y-1.5 bg-white">
                {careTasks.map((task, idx) => (
                  <div key={task.id} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={task.label}
                      onChange={(e) => updateTask(idx, { label: e.target.value })}
                      placeholder="Task name"
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
                    />
                    <select
                      value={task.frequency}
                      onChange={(e) =>
                        updateTask(idx, { frequency: e.target.value as CareTaskFrequency })
                      }
                      className="px-2 py-1.5 rounded-lg border border-stone-200 bg-white text-xs font-semibold text-stone-800 focus:outline-none focus:border-[#078B36]"
                    >
                      <option value="Daily">Daily</option>
                      <option value="Weekly">Weekly</option>
                      <option value="Bi-weekly">Bi-weekly</option>
                      <option value="Monthly">Monthly</option>
                    </select>
                    <button
                      type="button"
                      disabled={careTasks.length <= 1}
                      onClick={() => removeTask(idx)}
                      aria-label="Remove task"
                      className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 disabled:opacity-30 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* Enclosure Conditions (Temperature & Humidity only) */}
            <div className="rounded-xl border border-[#DCE8DE] overflow-hidden flex flex-col">
              <div className="px-3 py-2 bg-[#F0FAF1] border-b border-[#DCE8DE] inline-flex items-center gap-1.5 text-xs font-extrabold text-stone-900">
                <Thermometer className="w-3.5 h-3.5 text-[#078B36]" />
                <span>Enclosure Conditions</span>
              </div>
              <div className="p-3 space-y-2.5 bg-white flex-1">
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Temperature
                  </label>
                  <input
                    type="text"
                    value={temperatureRange}
                    onChange={(e) => setTemperatureRange(e.target.value)}
                    placeholder="e.g. 28 – 32 °C"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-stone-700 mb-1">
                    Humidity
                  </label>
                  <input
                    type="text"
                    value={humidityRange}
                    onChange={(e) => setHumidityRange(e.target.value)}
                    placeholder="e.g. 40 – 60 %"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Feeding Guide (Young & Adult, bound to existing Inventory records) */}
          <div className="rounded-xl border border-[#DCE8DE] overflow-hidden">
            <div className="px-3 py-2 bg-[#078B36] text-white text-xs font-extrabold flex items-center gap-1.5">
              <Utensils className="w-3.5 h-3.5" />
              <span>Feeding Guide</span>
            </div>

            <div className="divide-y divide-stone-100 bg-white">
              {feedingRows.map((row, idx) => {
                const rowIdx = idx as 0 | 1
                const foodList =
                  feedOptions.length > 0
                    ? feedOptions
                    : [
                        {
                          id: row.foodInventoryId,
                          name: row.foodName,
                          category: 'Feed' as const,
                          defaultUnit: 'pcs',
                        },
                      ]
                const suppList =
                  supplementOptions.length > 0
                    ? supplementOptions
                    : row.supplementInventoryId
                      ? [
                          {
                            id: row.supplementInventoryId,
                            name: row.supplementName,
                            category: 'Supplement' as const,
                            defaultUnit: 'g',
                          },
                        ]
                      : []

                return (
                  <div key={row.ageGroup} className="p-3 space-y-2">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-[#E7F8EA] text-[#0A5A26] text-xs font-extrabold">
                      {row.ageGroup}
                    </span>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10.5px] font-bold text-stone-600 mb-0.5">
                          Food (Inventory)
                        </label>
                        <select
                          value={row.foodInventoryId}
                          onChange={(e) => handleFoodSelect(rowIdx, e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-800 focus:outline-none focus:border-[#078B36]"
                        >
                          {foodList.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10.5px] font-bold text-stone-600 mb-0.5">
                          Quantity
                        </label>
                        <input
                          type="text"
                          value={row.foodQuantity}
                          onChange={(e) =>
                            updateFeedingRow(rowIdx, { foodQuantity: e.target.value })
                          }
                          placeholder="e.g. 5 pcs"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10.5px] font-bold text-stone-600 mb-0.5">
                          Feeding Days
                        </label>
                        <input
                          type="text"
                          value={row.feedingDays}
                          onChange={(e) =>
                            updateFeedingRow(rowIdx, { feedingDays: e.target.value })
                          }
                          placeholder="e.g. Mon, Wed, Fri"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-[#078B36]"
                        />
                      </div>

                      <div>
                        <label className="block text-[10.5px] font-bold text-stone-600 mb-0.5">
                          Supplement (Inventory)
                        </label>
                        <select
                          value={row.supplementInventoryId ?? ''}
                          onChange={(e) => handleSupplementSelect(rowIdx, e.target.value)}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white text-xs text-stone-800 focus:outline-none focus:border-[#078B36]"
                        >
                          <option value="">None</option>
                          {suppList.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10.5px] font-bold text-stone-600 mb-0.5">
                          Quantity
                        </label>
                        <input
                          type="text"
                          disabled={!row.supplementInventoryId}
                          value={row.supplementQuantity}
                          onChange={(e) =>
                            updateFeedingRow(rowIdx, { supplementQuantity: e.target.value })
                          }
                          placeholder="e.g. 1 g"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-[#078B36] disabled:bg-stone-50 disabled:text-stone-400"
                        />
                      </div>

                      <div>
                        <label className="block text-[10.5px] font-bold text-stone-600 mb-0.5">
                          Supplement Days
                        </label>
                        <input
                          type="text"
                          disabled={!row.supplementInventoryId}
                          value={row.supplementDays}
                          onChange={(e) =>
                            updateFeedingRow(rowIdx, { supplementDays: e.target.value })
                          }
                          placeholder="e.g. Tue, Thu"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-stone-200 text-xs focus:outline-none focus:border-[#078B36] disabled:bg-stone-50 disabled:text-stone-400"
                        />
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {error && (
            <div className="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 rounded-full border border-stone-200 bg-white hover:bg-stone-50 text-xs font-bold text-stone-700 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#078B36] hover:bg-[#06722C] text-white text-xs font-bold shadow-xs transition-colors disabled:opacity-60"
            >
              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>
                {submitting
                  ? 'Saving...'
                  : mode === 'create'
                    ? 'Create Template'
                    : 'Save Template'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
