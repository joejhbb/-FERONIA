import { useMemo, useState } from 'react'
import {
  Calendar,
  Check,
  ClipboardCheck,
  Dna,
  FileText,
  Plus,
  Search,
  Trees,
  X,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'

type PreparationStatus = 'In Progress' | 'Needs Review' | 'Ready for Pairing'

interface ChecklistTask {
  id: string
  label: string
  done: boolean
}

interface ClosurePreparationRecord {
  id: string
  enclosureCode: string
  enclosureName: string
  species: string
  pairSummary: string
  targetDate: string
  assignedKeeper: string
  climateTarget: string
  notes: string
  checklist: ChecklistTask[]
}

type BreedingEventType =
  | 'Pairing Initiated'
  | 'Courtship Observed'
  | 'Nesting Activity'
  | 'Clutch / Offspring Logged'
  | 'Separation Complete'

interface BreedingLogEntry {
  id: string
  date: string
  time: string
  species: string
  pairLabel: string
  enclosureCode: string
  eventType: BreedingEventType
  behaviorSummary: string
  notes: string
  loggedBy: string
}

const INITIAL_PREPARATIONS: ClosurePreparationRecord[] = [
  {
    id: 'CP-201',
    enclosureCode: 'ENC-02B',
    enclosureName: 'Aviary North — Breeding Annex',
    species: 'Palawan Peacock-Pheasant',
    pairSummary: 'ANM-101 Sari & ANM-114 Datu',
    targetDate: '2026-12-08',
    assignedKeeper: 'Keeper Alex',
    climateTarget: '24°C · 62% RH',
    notes: 'Visual privacy screening mounted along east walkway to prevent visitor disturbance during courtship.',
    checklist: [
      { id: 't1', label: 'Install visual privacy barrier & close public viewing deck', done: true },
      { id: 't2', label: 'Deep-clean perches and refresh leaf-litter floor substrate', done: true },
      { id: 't3', label: 'Position two sheltered ground nesting alcoves', done: true },
      { id: 't4', label: 'Calibrate misting timer and acoustic monitoring mic', done: false },
      { id: 't5', label: 'Confirm pre-pairing quarantine clearance', done: false },
    ],
  },
  {
    id: 'CP-202',
    enclosureCode: 'ENC-07A',
    enclosureName: 'Reptile Terrarium — Isolation Bay',
    species: 'Reticulated Python',
    pairSummary: 'ANM-092 Kala & ANM-099 Lakan',
    targetDate: '2026-12-10',
    assignedKeeper: 'R. Alvarez',
    climateTarget: '30°C · 74% RH',
    notes: 'Gradual nocturnal thermal drop schedule configured; basking zone verified after scale check.',
    checklist: [
      { id: 't1', label: 'Sanitize enclosure glass, hides, and soak basin', done: true },
      { id: 't2', label: 'Verify thermal gradient (26°C cool / 31°C warm spot)', done: true },
      { id: 't3', label: 'Prepare humid sphagnum lay box for post-ovulation', done: true },
      { id: 't4', label: 'Seal secondary service hatch & post closure signage', done: true },
    ],
  },
  {
    id: 'CP-203',
    enclosureCode: 'ENC-01C',
    enclosureName: 'Savanna Reserve — North Paddock',
    species: 'Visayan Spotted Deer',
    pairSummary: 'ANM-095 Bantay & ANM-107 Amihan',
    targetDate: '2026-12-14',
    assignedKeeper: 'J. Reyes',
    climateTarget: '25°C · 50% RH',
    notes: 'Soft perimeter buffer inspection underway prior to controlled gate transfer.',
    checklist: [
      { id: 't1', label: 'Inspect paddock fencing tension & soft-mesh buffer', done: true },
      { id: 't2', label: 'Clear non-breeding herd members to South Paddock', done: false },
      { id: 't3', label: 'Stock dual mineral-block and browse feeding stations', done: false },
      { id: 't4', label: 'Lock service gate & set restricted keeper-only entry', done: false },
    ],
  },
]

const INITIAL_BREEDING_LOGS: BreedingLogEntry[] = [
  {
    id: 'BL-408',
    date: '2026-12-04',
    time: '07:30 AM',
    species: 'Reticulated Python',
    pairLabel: 'ANM-092 Kala × ANM-099 Lakan',
    enclosureCode: 'ENC-07A',
    eventType: 'Courtship Observed',
    behaviorSummary: 'Calm coiling and tongue-flicking near warm hide',
    notes: 'No defensive striking observed. Both individuals settled calmly after morning misting cycle.',
    loggedBy: 'R. Alvarez',
  },
  {
    id: 'BL-407',
    date: '2026-12-03',
    time: '04:15 PM',
    species: 'Brahminy Kite',
    pairLabel: 'ANM-112 Maya × ANM-109 Lawin',
    enclosureCode: 'ENC-02',
    eventType: 'Nesting Activity',
    behaviorSummary: 'Arranged fresh twigs and dry bark inside upper platform',
    notes: 'Maya carrying nesting materials steadily with full wing symmetry; male bringing prey offerings.',
    loggedBy: 'Keeper Alex',
  },
  {
    id: 'BL-406',
    date: '2026-12-01',
    time: '09:10 AM',
    species: 'Palawan Peacock-Pheasant',
    pairLabel: 'ANM-101 Sari × ANM-114 Datu',
    enclosureCode: 'ENC-02B',
    eventType: 'Pairing Initiated',
    behaviorSummary: 'Visual introduction through divider mesh',
    notes: 'Positive vocalization response and normal foraging appetite within 40 minutes of introduction.',
    loggedBy: 'M. Santos',
  },
  {
    id: 'BL-405',
    date: '2026-11-27',
    time: '02:45 PM',
    species: 'Philippine Tarsier',
    pairLabel: 'ANM-104 Tala × ANM-103 Kidlat',
    enclosureCode: 'ENC-04',
    eventType: 'Separation Complete',
    behaviorSummary: 'Returned to individual nocturnal habitats',
    notes: 'Completed scheduled 5-day monitored contact window; routine nocturnal feeding resumed normally.',
    loggedBy: 'J. Reyes',
  },
]

const EVENT_TYPES: BreedingEventType[] = [
  'Pairing Initiated',
  'Courtship Observed',
  'Nesting Activity',
  'Clutch / Offspring Logged',
  'Separation Complete',
]

function getPreparationStatus(record: ClosurePreparationRecord): PreparationStatus {
  const doneCount = record.checklist.filter((item) => item.done).length
  if (doneCount === record.checklist.length && record.checklist.length > 0) {
    return 'Ready for Pairing'
  }
  if (doneCount === 0 || doneCount <= Math.floor(record.checklist.length / 3)) {
    return 'Needs Review'
  }
  return 'In Progress'
}

function formatDateLabel(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
  if (Number.isNaN(date.getTime())) return isoDate
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function BreedingPreparation() {
  const [activeTab, setActiveTab] = useState<'closure' | 'log'>('closure')

  const [preparations, setPreparations] =
    useState<ClosurePreparationRecord[]>(INITIAL_PREPARATIONS)
  const [selectedPrepId, setSelectedPrepId] = useState<string>(INITIAL_PREPARATIONS[0].id)
  const [prepSearch, setPrepSearch] = useState('')
  const [prepStatusFilter, setPrepStatusFilter] = useState<'All' | PreparationStatus>('All')

  const [logs, setLogs] = useState<BreedingLogEntry[]>(INITIAL_BREEDING_LOGS)
  const [logSearch, setLogSearch] = useState('')
  const [logEventFilter, setLogEventFilter] = useState<'All' | BreedingEventType>('All')
  const [selectedLog, setSelectedLog] = useState<BreedingLogEntry | null>(null)

  const [isNewPrepOpen, setIsNewPrepOpen] = useState(false)
  const [newPrepEnclosureCode, setNewPrepEnclosureCode] = useState('')
  const [newPrepEnclosureName, setNewPrepEnclosureName] = useState('')
  const [newPrepSpecies, setNewPrepSpecies] = useState('')
  const [newPrepPair, setNewPrepPair] = useState('')
  const [newPrepTargetDate, setNewPrepTargetDate] = useState('2026-12-15')
  const [newPrepClimate, setNewPrepClimate] = useState('25°C · 60% RH')
  const [newPrepNotes, setNewPrepNotes] = useState('')

  const [isNewLogOpen, setIsNewLogOpen] = useState(false)
  const [newLogSpecies, setNewLogSpecies] = useState('')
  const [newLogPair, setNewLogPair] = useState('')
  const [newLogEnclosure, setNewLogEnclosure] = useState('')
  const [newLogEventType, setNewLogEventType] =
    useState<BreedingEventType>('Courtship Observed')
  const [newLogSummary, setNewLogSummary] = useState('')
  const [newLogNotes, setNewLogNotes] = useState('')

  const filteredPreparations = useMemo(() => {
    const q = prepSearch.trim().toLowerCase()
    return preparations.filter((prep) => {
      const status = getPreparationStatus(prep)
      if (prepStatusFilter !== 'All' && status !== prepStatusFilter) return false
      if (!q) return true
      return (
        prep.enclosureCode.toLowerCase().includes(q) ||
        prep.enclosureName.toLowerCase().includes(q) ||
        prep.species.toLowerCase().includes(q) ||
        prep.pairSummary.toLowerCase().includes(q) ||
        prep.assignedKeeper.toLowerCase().includes(q)
      )
    })
  }, [preparations, prepSearch, prepStatusFilter])

  const activePreparation = useMemo(() => {
    return (
      filteredPreparations.find((p) => p.id === selectedPrepId) ??
      filteredPreparations[0] ??
      null
    )
  }, [filteredPreparations, selectedPrepId])

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase()
    return logs.filter((entry) => {
      if (logEventFilter !== 'All' && entry.eventType !== logEventFilter) return false
      if (!q) return true
      return (
        entry.id.toLowerCase().includes(q) ||
        entry.species.toLowerCase().includes(q) ||
        entry.pairLabel.toLowerCase().includes(q) ||
        entry.enclosureCode.toLowerCase().includes(q) ||
        entry.behaviorSummary.toLowerCase().includes(q) ||
        entry.loggedBy.toLowerCase().includes(q)
      )
    })
  }, [logs, logSearch, logEventFilter])

  const toggleChecklistTask = (prepId: string, taskId: string) => {
    setPreparations((prev) =>
      prev.map((prep) =>
        prep.id !== prepId
          ? prep
          : {
              ...prep,
              checklist: prep.checklist.map((task) =>
                task.id === taskId ? { ...task, done: !task.done } : task,
              ),
            },
      ),
    )
  }

  const handleCreatePreparation = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newPrepEnclosureCode.trim() || !newPrepSpecies.trim()) return

    const nextId = `CP-${201 + preparations.length}`
    const created: ClosurePreparationRecord = {
      id: nextId,
      enclosureCode: newPrepEnclosureCode.trim().toUpperCase(),
      enclosureName: newPrepEnclosureName.trim() || 'Breeding Isolation Zone',
      species: newPrepSpecies.trim(),
      pairSummary: newPrepPair.trim() || 'Pair pending confirmation',
      targetDate: newPrepTargetDate || '2026-12-15',
      assignedKeeper: 'Keeper Alex',
      climateTarget: newPrepClimate.trim() || '25°C · 60% RH',
      notes:
        newPrepNotes.trim() ||
        'Standard breeding enclosure closure protocol scheduled.',
      checklist: [
        { id: 't1', label: 'Close public access & install visual screening', done: false },
        { id: 't2', label: 'Sanitize habitat surfaces & replace bedding substrate', done: false },
        { id: 't3', label: 'Verify temperature, humidity, and lighting schedule', done: false },
        { id: 't4', label: 'Prepare nesting area & confirm keeper-only signage', done: false },
      ],
    }

    setPreparations((prev) => [created, ...prev])
    setSelectedPrepId(created.id)
    setNewPrepEnclosureCode('')
    setNewPrepEnclosureName('')
    setNewPrepSpecies('')
    setNewPrepPair('')
    setNewPrepNotes('')
    setIsNewPrepOpen(false)
  }

  const handleCreateLog = (e: React.FormEvent) => {
    e.preventDefault()
    if (!newLogSpecies.trim() || !newLogPair.trim() || !newLogSummary.trim()) return

    const now = new Date()
    const isoDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    const timeLabel = now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })

    const created: BreedingLogEntry = {
      id: `BL-${405 + logs.length}`,
      date: isoDate,
      time: timeLabel,
      species: newLogSpecies.trim(),
      pairLabel: newLogPair.trim(),
      enclosureCode: newLogEnclosure.trim().toUpperCase() || 'ENC-02',
      eventType: newLogEventType,
      behaviorSummary: newLogSummary.trim(),
      notes: newLogNotes.trim() || 'Observed during routine breeding enclosure check.',
      loggedBy: 'Keeper Alex',
    }

    setLogs((prev) => [created, ...prev])
    setNewLogSpecies('')
    setNewLogPair('')
    setNewLogEnclosure('')
    setNewLogSummary('')
    setNewLogNotes('')
    setIsNewLogOpen(false)
  }

  const readyCount = preparations.filter(
    (p) => getPreparationStatus(p) === 'Ready for Pairing',
  ).length

  return (
    <AdminLayout>
      {/* Top Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="font-sora text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Breeding Preparation
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Coordinate enclosure closure readiness and record daily breeding observations.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            activeTab === 'closure' ? setIsNewPrepOpen(true) : setIsNewLogOpen(true)
          }
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-green-950 text-white text-sm font-semibold hover:bg-green-900 active:scale-[0.99] transition-all shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-900"
        >
          <Plus className="w-4 h-4" />
          <span>{activeTab === 'closure' ? 'New Closure Prep' : 'Add Breeding Log'}</span>
        </button>
      </div>

      {/* Section Tabs: Closure Preparation | Breeding Log */}
      <div
        role="tablist"
        aria-label="Breeding preparation sections"
        className="inline-flex items-center gap-1 p-1 bg-stone-200/70 rounded-xl mb-6"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'closure'}
          onClick={() => setActiveTab('closure')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors min-h-[40px] focus-visible:outline-2 focus-visible:outline-green-900 ${
            activeTab === 'closure'
              ? 'bg-white text-stone-900 shadow-xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          <Trees className="w-4 h-4" />
          <span>Closure Preparation</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'log'}
          onClick={() => setActiveTab('log')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-colors min-h-[40px] focus-visible:outline-2 focus-visible:outline-green-900 ${
            activeTab === 'log'
              ? 'bg-white text-stone-900 shadow-xs'
              : 'text-stone-600 hover:text-stone-900'
          }`}
        >
          <Dna className="w-4 h-4" />
          <span>Breeding Log</span>
        </button>
      </div>

      {activeTab === 'closure' ? (
        <div className="space-y-6">
          {/* Summary strip (2 clean metrics) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
              <p className="text-xs font-medium text-stone-500">Scheduled Enclosures</p>
              <div className="flex items-baseline justify-between mt-2">
                <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
                  {preparations.length}
                </span>
                <span className="text-xs font-medium text-stone-500 tabular-nums">
                  {readyCount} ready for pairing
                </span>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
              <p className="text-xs font-medium text-stone-500">Checklist Completion</p>
              <div className="flex items-baseline justify-between mt-2">
                <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
                  {preparations.reduce(
                    (acc, p) => acc + p.checklist.filter((c) => c.done).length,
                    0,
                  )}
                  <span className="text-lg font-semibold text-stone-400">
                    /
                    {preparations.reduce((acc, p) => acc + p.checklist.length, 0)}
                  </span>
                </span>
                <span className="text-xs font-medium text-emerald-800">
                  Pre-pairing tasks verified
                </span>
              </div>
            </div>
          </div>

          {/* Two-Column Closure Preparation Workspace */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            {/* Left List */}
            <section className="xl:col-span-5 bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
              <div className="p-4 border-b border-stone-100 space-y-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={prepSearch}
                    onChange={(e) => setPrepSearch(e.target.value)}
                    placeholder="Search enclosure, species, or keeper..."
                    aria-label="Search closure preparation records"
                    className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-stone-900 placeholder-stone-400 focus:bg-white focus:outline-none focus:border-green-900 transition-colors"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(['All', 'In Progress', 'Ready for Pairing', 'Needs Review'] as const).map(
                    (statusOption) => (
                      <button
                        key={statusOption}
                        type="button"
                        onClick={() => setPrepStatusFilter(statusOption)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors min-h-[32px] ${
                          prepStatusFilter === statusOption
                            ? 'bg-green-950 text-white'
                            : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                        }`}
                      >
                        {statusOption}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="divide-y divide-stone-100">
                {filteredPreparations.length === 0 ? (
                  <div className="px-5 py-10 text-center text-sm text-stone-400">
                    No matching closure preparation records found.
                  </div>
                ) : (
                  filteredPreparations.map((prep) => {
                    const status = getPreparationStatus(prep)
                    const doneCount = prep.checklist.filter((item) => item.done).length
                    const isSelected = activePreparation?.id === prep.id

                    return (
                      <button
                        key={prep.id}
                        type="button"
                        onClick={() => setSelectedPrepId(prep.id)}
                        className={`w-full text-left px-5 py-4 transition-colors ${
                          isSelected
                            ? 'bg-emerald-50/60'
                            : 'bg-white hover:bg-stone-50/80'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-sora text-sm font-bold text-stone-900 truncate">
                              {prep.enclosureCode} · {prep.enclosureName}
                            </p>
                            <p className="text-xs font-medium text-stone-700 mt-1 truncate">
                              {prep.species}
                            </p>
                          </div>
                          <span
                            className={`text-xs font-semibold shrink-0 ${
                              status === 'Ready for Pairing'
                                ? 'text-emerald-700'
                                : status === 'Needs Review'
                                  ? 'text-amber-700'
                                  : 'text-stone-600'
                            }`}
                          >
                            {status}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mt-2 tabular-nums">
                          <span>{prep.pairSummary}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {doneCount}/{prep.checklist.length} tasks
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>Target {formatDateLabel(prep.targetDate)}</span>
                        </div>
                      </button>
                    )
                  })
                )}
              </div>
            </section>

            {/* Right Checklist & Details */}
            <section className="xl:col-span-7 bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
              {!activePreparation ? (
                <div className="p-10 text-center text-sm text-stone-400">
                  Select an enclosure preparation record to inspect its checklist.
                </div>
              ) : (
                <div>
                  <div className="p-6 border-b border-stone-100">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-xs font-medium text-stone-500 tabular-nums">
                          {activePreparation.id} · {activePreparation.enclosureCode}
                        </p>
                        <h2 className="font-sora text-xl font-extrabold text-stone-900 mt-1">
                          {activePreparation.enclosureName}
                        </h2>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 mt-1.5 tabular-nums">
                          <span>{activePreparation.species}</span>
                          <span aria-hidden="true">·</span>
                          <span>{activePreparation.pairSummary}</span>
                          <span aria-hidden="true">·</span>
                          <span>Keeper: {activePreparation.assignedKeeper}</span>
                        </div>
                      </div>

                      <div className="text-right tabular-nums">
                        <p className="text-xs text-stone-500">Target Closure Date</p>
                        <p className="text-sm font-semibold text-stone-900 mt-0.5">
                          {formatDateLabel(activePreparation.targetDate)}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5 pt-4 border-t border-stone-100 text-xs">
                      <div>
                        <span className="text-stone-400 block">Climate Calibration Target</span>
                        <span className="font-semibold text-stone-800 mt-0.5 block tabular-nums">
                          {activePreparation.climateTarget}
                        </span>
                      </div>
                      <div>
                        <span className="text-stone-400 block">Preparation Notes</span>
                        <span className="text-stone-700 mt-0.5 block leading-relaxed">
                          {activePreparation.notes}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Checklist Items */}
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <ClipboardCheck className="w-4 h-4 text-green-900" />
                        <h3 className="font-sora text-base font-bold text-stone-900">
                          Closure Checklist
                        </h3>
                      </div>
                      <span className="text-xs font-semibold text-stone-600 tabular-nums">
                        {activePreparation.checklist.filter((t) => t.done).length} of{' '}
                        {activePreparation.checklist.length} completed
                      </span>
                    </div>

                    <div className="divide-y divide-stone-100">
                      {activePreparation.checklist.map((task) => (
                        <label
                          key={task.id}
                          className="py-3.5 flex items-start gap-3.5 cursor-pointer group"
                        >
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={task.done}
                            onClick={() => toggleChecklistTask(activePreparation.id, task.id)}
                            className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              task.done
                                ? 'bg-green-950 border-green-950 text-white'
                                : 'border-stone-300 bg-white group-hover:border-green-900'
                            }`}
                          >
                            {task.done && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                          </button>
                          <span
                            className={`text-sm leading-snug ${
                              task.done
                                ? 'line-through text-stone-400'
                                : 'text-stone-800 font-medium'
                            }`}
                          >
                            {task.label}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Breeding Log Filter & Table */}
          <section className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
            <div className="p-5 border-b border-stone-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={logSearch}
                  onChange={(e) => setLogSearch(e.target.value)}
                  placeholder="Search pair, species, enclosure, or keeper..."
                  aria-label="Search breeding log entries"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-stone-50/70 border border-stone-200 text-sm text-stone-900 placeholder-stone-400 focus:bg-white focus:outline-none focus:border-green-900 transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['All', ...EVENT_TYPES] as const).map((eventOpt) => (
                  <button
                    key={eventOpt}
                    type="button"
                    onClick={() => setLogEventFilter(eventOpt)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors min-h-[34px] ${
                      logEventFilter === eventOpt
                        ? 'bg-green-950 text-white'
                        : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    {eventOpt}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-100 text-xs font-semibold text-stone-500 bg-stone-50/50">
                    <th className="py-3.5 px-6">Date & Time</th>
                    <th className="py-3.5 px-4">Species & Pair</th>
                    <th className="py-3.5 px-4">Enclosure</th>
                    <th className="py-3.5 px-4">Event</th>
                    <th className="py-3.5 px-4">Observation Summary</th>
                    <th className="py-3.5 px-6 text-right">Logged By</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 px-6 text-center text-stone-400">
                        No breeding log entries match your search or filter.
                      </td>
                    </tr>
                  ) : (
                    filteredLogs.map((entry) => (
                      <tr
                        key={entry.id}
                        onClick={() => setSelectedLog(entry)}
                        className="hover:bg-stone-50/80 cursor-pointer transition-colors"
                      >
                        <td className="py-4 px-6 whitespace-nowrap tabular-nums">
                          <span className="font-semibold text-stone-900 block">
                            {formatDateLabel(entry.date)}
                          </span>
                          <span className="text-xs text-stone-500">
                            {entry.time} · {entry.id}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <span className="font-semibold text-stone-900 block">
                            {entry.species}
                          </span>
                          <span className="text-xs text-stone-500">{entry.pairLabel}</span>
                        </td>
                        <td className="py-4 px-4 font-mono text-xs font-semibold text-stone-800 whitespace-nowrap">
                          {entry.enclosureCode}
                        </td>
                        <td className="py-4 px-4 whitespace-nowrap font-medium text-emerald-800">
                          {entry.eventType}
                        </td>
                        <td className="py-4 px-4 max-w-xs">
                          <span className="text-stone-700 line-clamp-2">
                            {entry.behaviorSummary}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right whitespace-nowrap text-stone-600">
                          {entry.loggedBy}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-6 py-3.5 border-t border-stone-100 bg-stone-50/40 flex items-center justify-between text-xs text-stone-500 tabular-nums">
              <span>
                Showing {filteredLogs.length} breeding log{' '}
                {filteredLogs.length === 1 ? 'entry' : 'entries'}
              </span>
              <span>Click any entry to view full keeper notes</span>
            </div>
          </section>
        </div>
      )}

      {/* Breeding Log Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setSelectedLog(null)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <p className="text-xs text-stone-500 tabular-nums">
                  {selectedLog.id} · {formatDateLabel(selectedLog.date)} · {selectedLog.time}
                </p>
                <h2 className="font-sora text-lg font-bold text-stone-900 mt-0.5">
                  {selectedLog.eventType}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLog(null)}
                aria-label="Close breeding log details"
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-4 pb-4 border-b border-stone-100">
                <div>
                  <span className="text-xs text-stone-400 block">Species</span>
                  <span className="font-semibold text-stone-900 mt-0.5 block">
                    {selectedLog.species}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-stone-400 block">Enclosure</span>
                  <span className="font-mono text-xs font-semibold text-stone-800 mt-1 block">
                    {selectedLog.enclosureCode}
                  </span>
                </div>
                <div>
                  <span className="text-xs text-stone-400 block">Breeding Pair</span>
                  <span className="text-stone-800 mt-0.5 block">{selectedLog.pairLabel}</span>
                </div>
                <div>
                  <span className="text-xs text-stone-400 block">Logged By</span>
                  <span className="text-stone-800 mt-0.5 block">{selectedLog.loggedBy}</span>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-stone-400" />
                  <span>Observation Summary</span>
                </div>
                <p className="text-stone-900 font-medium">{selectedLog.behaviorSummary}</p>
              </div>

              <div>
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-600 mb-1">
                  <FileText className="w-3.5 h-3.5 text-stone-400" />
                  <span>Keeper Notes</span>
                </div>
                <p className="text-stone-600 leading-relaxed">{selectedLog.notes}</p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedLog(null)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* New Closure Preparation Modal */}
      {isNewPrepOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setIsNewPrepOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-sora text-lg font-bold text-stone-900">
                  New Closure Preparation
                </h2>
                <p className="text-xs text-stone-500">
                  Schedule enclosure isolation and pre-pairing readiness checks.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewPrepOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePreparation} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Enclosure Code *
                  </label>
                  <input
                    type="text"
                    required
                    value={newPrepEnclosureCode}
                    onChange={(e) => setNewPrepEnclosureCode(e.target.value)}
                    placeholder="e.g. ENC-04B"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Enclosure Name
                  </label>
                  <input
                    type="text"
                    value={newPrepEnclosureName}
                    onChange={(e) => setNewPrepEnclosureName(e.target.value)}
                    placeholder="e.g. Primate Breeding Bay"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Species *
                  </label>
                  <input
                    type="text"
                    required
                    value={newPrepSpecies}
                    onChange={(e) => setNewPrepSpecies(e.target.value)}
                    placeholder="e.g. Philippine Tarsier"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Target Closure Date
                  </label>
                  <input
                    type="date"
                    value={newPrepTargetDate}
                    onChange={(e) => setNewPrepTargetDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Breeding Pair
                  </label>
                  <input
                    type="text"
                    value={newPrepPair}
                    onChange={(e) => setNewPrepPair(e.target.value)}
                    placeholder="e.g. ANM-104 Tala & ANM-103 Kidlat"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Climate Target
                  </label>
                  <input
                    type="text"
                    value={newPrepClimate}
                    onChange={(e) => setNewPrepClimate(e.target.value)}
                    placeholder="e.g. 25°C · 60% RH"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Preparation Notes
                </label>
                <textarea
                  rows={3}
                  value={newPrepNotes}
                  onChange={(e) => setNewPrepNotes(e.target.value)}
                  placeholder="Describe barrier placement, substrate updates, or isolation steps..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsNewPrepOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-green-950 text-white text-sm font-semibold hover:bg-green-900"
                >
                  Save Preparation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Breeding Log Modal */}
      {isNewLogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setIsNewLogOpen(false)}
          />
          <div className="relative z-10 w-full max-w-lg bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-sora text-lg font-bold text-stone-900">
                  Add Breeding Log Entry
                </h2>
                <p className="text-xs text-stone-500">
                  Record pairing activity, behavioral observations, or clutch updates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsNewLogOpen(false)}
                aria-label="Close modal"
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateLog} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Species *
                  </label>
                  <input
                    type="text"
                    required
                    value={newLogSpecies}
                    onChange={(e) => setNewLogSpecies(e.target.value)}
                    placeholder="e.g. Brahminy Kite"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Breeding Pair *
                  </label>
                  <input
                    type="text"
                    required
                    value={newLogPair}
                    onChange={(e) => setNewLogPair(e.target.value)}
                    placeholder="e.g. ANM-112 Maya × ANM-109 Lawin"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Enclosure Code
                  </label>
                  <input
                    type="text"
                    value={newLogEnclosure}
                    onChange={(e) => setNewLogEnclosure(e.target.value)}
                    placeholder="e.g. ENC-02B"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                    Event Type
                  </label>
                  <select
                    value={newLogEventType}
                    onChange={(e) =>
                      setNewLogEventType(e.target.value as BreedingEventType)
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm bg-white focus:outline-none focus:border-green-900"
                  >
                    {EVENT_TYPES.map((ev) => (
                      <option key={ev} value={ev}>
                        {ev}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Observation Summary *
                </label>
                <input
                  type="text"
                  required
                  value={newLogSummary}
                  onChange={(e) => setNewLogSummary(e.target.value)}
                  placeholder="e.g. Both birds perched calmly near nesting shelf"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-stone-600 mb-1.5">
                  Detailed Keeper Notes
                </label>
                <textarea
                  rows={3}
                  value={newLogNotes}
                  onChange={(e) => setNewLogNotes(e.target.value)}
                  placeholder="Enter behavioral observations, feeding intake, or enclosure notes..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-green-900"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsNewLogOpen(false)}
                  className="px-4 py-2 rounded-xl border border-stone-200 text-sm font-medium text-stone-700 hover:bg-stone-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-green-950 text-white text-sm font-semibold hover:bg-green-900"
                >
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}
