import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowUpRight,
  Building2,
  Calendar,
  CalendarCheck2,
  Check,
  CheckSquare,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Dna,
  LayoutGrid,
  Monitor,
  Package,
  PawPrint,
  RefreshCw,
  Search,
  Stethoscope,
  Trees,
  X,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import { AdminHeaderActions, type AdminAlertPreview } from '../../components/admin/AdminHeaderControls'
import {
  fetchAdminOperationalData,
  type AdminOperationalSnapshot,
} from '../../data/adminOpsData'
import type { AnimalRecord, AttentionPriority } from '../../types/veterinary'

interface CareTask {
  id: string
  task: string
  enclosure: string
  assignee: string
  due: string
  priority: 'High' | 'Normal'
  completed: boolean
}

const initialKeeperTasks: CareTask[] = [
  {
    id: 'TSK-104',
    task: 'Morning diet & hydration check',
    enclosure: 'ENC-02 · Aviary North',
    assignee: 'M. Santos',
    due: '08:30 AM',
    priority: 'High',
    completed: true,
  },
  {
    id: 'TSK-105',
    task: 'UVB lamp & humidity calibration',
    enclosure: 'ENC-07 · Reptile Terrarium',
    assignee: 'R. Alvarez',
    due: '10:00 AM',
    priority: 'High',
    completed: false,
  },
  {
    id: 'TSK-106',
    task: 'Post-quarantine weight log',
    enclosure: 'ENC-11 · Quarantine Bay B',
    assignee: 'Dr. E. Vance',
    due: '01:30 PM',
    priority: 'Normal',
    completed: false,
  },
  {
    id: 'TSK-107',
    task: 'Substrate sanitization & enrichment swap',
    enclosure: 'ENC-04 · Primate Habitat',
    assignee: 'J. Reyes',
    due: '03:00 PM',
    priority: 'Normal',
    completed: false,
  },
]

const keeperEnclosures = [
  { code: 'ENC-01', name: 'Savanna Reserve', species: '3 species · 18 animals', climate: '26°C · 45% RH', status: 'Optimal' },
  { code: 'ENC-02', name: 'Aviary North', species: '5 species · 42 animals', climate: '24°C · 60% RH', status: 'Optimal' },
  { code: 'ENC-07', name: 'Reptile Terrarium', species: '4 species · 16 animals', climate: '31°C · 72% RH', status: 'Attention' },
  { code: 'ENC-11', name: 'Quarantine Bay B', species: '1 species · 2 animals', climate: '23°C · 50% RH', status: 'Monitored' },
]

const keeperInventoryAlerts = [
  { name: 'Avian Fortified Pellets', remaining: '14 kg', percent: 18, threshold: '50 kg' },
  { name: 'Electrolyte Solution (Vet)', remaining: '6 bottles', percent: 24, threshold: '25 bottles' },
  { name: 'Calcium + D3 Supplement', remaining: '3 tubs', percent: 30, threshold: '10 tubs' },
]

function KeeperDashboardView() {
  const [tasks, setTasks] = useState<CareTask[]>(initialKeeperTasks)
  const [searchQuery] = useState('')

  const toggleTask = (id: string) => {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t)),
    )
  }

  const filteredTasks = tasks.filter(
    (t) =>
      t.task.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.enclosure.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.assignee.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const completedCount = tasks.filter((t) => t.completed).length

  return (
    <AdminLayout>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="font-sora text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Dashboard
          </h1>
          <p className="text-sm text-stone-500 mt-1">
            Daily overview of animal census, enclosure conditions, and facility operations.
          </p>
        </div>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-8" aria-label="Key metrics">
        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Total Animals
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <PawPrint className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">148</span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
              +4 this month
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">Across 12 active species</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Enclosures
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <Trees className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">
              24<span className="text-lg font-semibold text-stone-400">/26</span>
            </span>
            <span className="text-xs font-semibold text-stone-600 bg-stone-100 px-2 py-0.5 rounded-md tabular-nums">
              92% occupied
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">1 habitat flagged for maintenance</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Low Stock Items
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">5</span>
            <span className="text-xs font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">
              Needs restock
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">2 feeds · 3 veterinary supplies</p>
        </div>

        <div className="bg-white rounded-2xl border border-stone-200/80 p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold uppercase tracking-wider text-stone-400">
              Breeding Pairs
            </span>
            <div className="w-8 h-8 rounded-lg bg-stone-100 text-green-950 flex items-center justify-center">
              <Dna className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline justify-between">
            <span className="font-sora text-3xl font-extrabold text-stone-900 tabular-nums">9</span>
            <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
              3 due soon
            </span>
          </div>
          <p className="text-xs text-stone-500 mt-1.5">2 active incubation clutches</p>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 space-y-6">
          <section className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-sora text-base font-bold text-stone-900">
                  Daily Operations Schedule
                </h2>
                <p className="text-xs text-stone-500 mt-0.5 tabular-nums">
                  {completedCount} of {tasks.length} routine tasks completed today
                </p>
              </div>
              <span className="text-xs font-medium text-stone-500 bg-stone-100 px-2.5 py-1 rounded-lg">
                Today
              </span>
            </div>

            <div className="divide-y divide-stone-100">
              {filteredTasks.map((item) => (
                <div
                  key={item.id}
                  className="px-6 py-3.5 flex items-center justify-between gap-4 hover:bg-stone-50/70 transition-colors"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleTask(item.id)}
                      aria-label={`Mark ${item.task} as ${item.completed ? 'incomplete' : 'complete'}`}
                      className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        item.completed
                          ? 'bg-green-950 border-green-950 text-white'
                          : 'border-stone-300 bg-white hover:border-green-900'
                      }`}
                    >
                      {item.completed && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                    </button>

                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          item.completed ? 'line-through text-stone-400' : 'text-stone-900'
                        }`}
                      >
                        {item.task}
                      </p>
                      <p className="text-xs text-stone-500 mt-0.5 truncate">
                        {item.enclosure} · Assigned to {item.assignee}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {item.priority === 'High' && !item.completed && (
                      <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-amber-800 bg-amber-50 px-2 py-0.5 rounded-md">
                        Priority
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 text-xs text-stone-500 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-stone-400" />
                      {item.due}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-stone-200/80 overflow-hidden">
            <div className="px-6 py-4 border-b border-stone-100 flex items-center justify-between">
              <div>
                <h2 className="font-sora text-base font-bold text-stone-900">
                  Enclosure Monitoring
                </h2>
                <p className="text-xs text-stone-500 mt-0.5">
                  Live habitat environmental readings and census counts
                </p>
              </div>
              <Link
                to="/keeper/animals"
                className="inline-flex items-center gap-1 text-xs font-semibold text-green-900 hover:text-green-700 transition-colors"
              >
                View all <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-stone-100 text-[11px] font-semibold uppercase tracking-wider text-stone-400 bg-stone-50/50">
                    <th className="py-3 px-6">Habitat</th>
                    <th className="py-3 px-4">Census</th>
                    <th className="py-3 px-4">Climate</th>
                    <th className="py-3 px-6 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-sm">
                  {keeperEnclosures.map((enc) => (
                    <tr key={enc.code} className="hover:bg-stone-50/70 transition-colors">
                      <td className="py-3.5 px-6">
                        <span className="font-semibold text-stone-900 block">{enc.name}</span>
                        <span className="text-xs text-stone-400 font-mono">{enc.code}</span>
                      </td>
                      <td className="py-3.5 px-4 text-stone-600 tabular-nums">{enc.species}</td>
                      <td className="py-3.5 px-4 text-stone-600 tabular-nums">{enc.climate}</td>
                      <td className="py-3.5 px-6 text-right">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            enc.status === 'Optimal'
                              ? 'bg-emerald-50 text-emerald-800'
                              : enc.status === 'Attention'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-stone-100 text-stone-700'
                          }`}
                        >
                          {enc.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="xl:col-span-4 space-y-6">
          <section className="bg-white rounded-2xl border border-stone-200/80 p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <h2 className="font-sora text-base font-bold text-stone-900">
                  Inventory Watchlist
                </h2>
              </div>
              <span className="text-xs font-medium text-stone-400">Below 35%</span>
            </div>

            <div className="space-y-4">
              {keeperInventoryAlerts.map((item) => (
                <div key={item.name}>
                  <div className="flex items-baseline justify-between text-sm mb-1.5">
                    <span className="font-medium text-stone-800">{item.name}</span>
                    <span className="text-xs font-semibold text-stone-600 tabular-nums">
                      {item.remaining}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-stone-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-amber-500 transition-all duration-300"
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-stone-400 mt-1 tabular-nums">
                    Reorder threshold: {item.threshold}
                  </p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AdminLayout>
  )
}

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]

function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-')
  if (parts.length !== 3) return isoDate
  const year = Number(parts[0])
  const monthIdx = Number(parts[1]) - 1
  const day = Number(parts[2])
  if (!Number.isFinite(year) || monthIdx < 0 || monthIdx > 11 || !Number.isFinite(day)) {
    return isoDate
  }
  return `${MONTHS_SHORT[monthIdx]} ${day}, ${year}`
}

function getAdminGreeting(date: Date): string {
  const hour = date.getHours()
  if (hour < 12) return 'Good morning, Admin!'
  if (hour < 18) return 'Good afternoon, Admin!'
  return 'Good evening, Admin!'
}

function formatBannerDate(date: Date): { formattedDate: string; shortWeekday: string } {
  return {
    formattedDate: date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    shortWeekday: date.toLocaleDateString('en-US', { weekday: 'short' }),
  }
}

function AdminAnimalThumb({ src, name }: { src?: string; name: string }) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!src || failedSrc === src) {
    return (
      <div
        aria-label={name}
        className="w-16 h-11 rounded-lg bg-[#F0FDF4] border border-[#BBF7D0] flex items-center justify-center text-[#15803D] font-bold text-xs shrink-0"
      >
        {name.slice(0, 2).toUpperCase()}
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
      className="w-16 h-11 sm:w-[70px] sm:h-12 rounded-lg object-cover border border-[#E5E7EB] bg-[#F7F9F7] shrink-0"
    />
  )
}

function BreedingEggsIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <ellipse cx="9.2" cy="12" rx="4.5" ry="6.2" />
      <ellipse cx="14.8" cy="12" rx="4.5" ry="6.2" />
    </svg>
  )
}

function SeverityBadge({ severity }: { severity: 'High' | 'Medium' }) {
  if (severity === 'High') {
    return (
      <span className="inline-flex items-center justify-center min-w-[68px] px-3 py-1 rounded-full text-xs font-bold bg-[#FEE2E2] text-[#DC2626] whitespace-nowrap">
        High
      </span>
    )
  }
  return (
    <span className="inline-flex items-center justify-center min-w-[68px] px-3 py-1 rounded-full text-xs font-bold bg-[#FEF3C7] text-[#B45309] whitespace-nowrap">
      Medium
    </span>
  )
}

function AdminWelcomeNatureBackdrop() {
  const [imgFailed, setImgFailed] = useState(false)

  return (
    <>
      {/* Desktop sleek banner: left leaves + full-width continuous hills + right iguana/log at 100% uncropped height */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none hidden sm:block absolute inset-0 overflow-hidden bg-[#FFFFFF]"
      >
        {/* Continuous soft sweeping meadow hills spanning 100% width to connect left leaves and right iguana scene */}
        <svg
          viewBox="0 0 1120 152"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full"
        >
          <path
            d="M0 92 Q145 102 295 124 Q465 138 640 112 Q780 90 940 96 L1120 82 L1120 152 L0 152 Z"
            fill="#E0F2DD"
          />
          <path
            d="M0 114 Q165 120 335 134 Q500 142 665 124 Q810 108 960 112 L1120 104 L1120 152 L0 152 Z"
            fill="#BEE7BB"
          />
          <path
            d="M0 130 Q185 134 365 142 Q530 146 690 136 Q840 126 980 128 L1120 122 L1120 152 L0 152 Z"
            fill="#73CF6F"
          />
        </svg>

        {!imgFailed && (
          <>
            {/* Left botanical leaves slice at full uncropped height */}
            <div
              className="absolute inset-y-0 left-0 h-full aspect-[275/312] overflow-hidden"
              style={{
                WebkitMaskImage: 'linear-gradient(to right, black 80%, transparent 100%)',
                maskImage: 'linear-gradient(to right, black 80%, transparent 100%)',
              }}
            >
              <img
                src="/assets/aistudio/image_4168f214.png"
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-left"
              />
            </div>

            {/* Right iguana + full brown log + hills slice at full uncropped height */}
            <div
              className="absolute inset-y-0 right-0 h-full aspect-[1040/312] overflow-hidden"
              style={{
                WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 7%, black 100%)',
                maskImage: 'linear-gradient(to right, transparent 0%, black 7%, black 100%)',
              }}
            >
              <img
                src="/assets/aistudio/image_4168f214.png"
                alt=""
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover object-right"
              />
            </div>
          </>
        )}
      </div>

      {/* Mobile crisp composition using the same iguana artwork anchored to bottom + left leaves */}
      <div
        aria-hidden="true"
        className="pointer-events-none select-none sm:hidden absolute inset-0 overflow-hidden bg-gradient-to-r from-[#FAFCF8] via-[#F1F9EE] to-[#DCF0DA]"
      >
        {/* Mobile subtle hills */}
        <svg viewBox="0 0 390 88" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
          <path d="M0 70 Q95 56 190 74 Q285 48 390 62 L390 88 L0 88 Z" fill="#D5EED3" opacity="0.82" />
          <path d="M0 77 Q110 83 225 70 Q315 60 390 74 L390 88 L0 88 Z" fill="#7AD177" opacity="0.82" />
          {/* Mobile left leaves */}
          <path d="M6 -2 C16 8 28 14 48 14" fill="none" stroke="#65A30D" strokeWidth="1.3" opacity="0.7" />
          <path d="M10 4 C4 12 7 21 15 22 C18 14 16 7 10 4 Z" fill="#84CC16" />
          <path d="M24 9 C18 17 21 25 29 26 C31 18 29 12 24 9 Z" fill="#65A30D" />
          <path d="M-4 88 C2 64 14 44 26 36 C26 56 16 76 4 88 Z" fill="#22C55E" opacity="0.92" />
          <path d="M0 88 C14 70 30 56 48 54 C38 72 22 84 6 88 Z" fill="#15803D" opacity="0.95" />
        </svg>

        {!imgFailed && (
          <div
            className="absolute inset-y-0 right-0 w-48 overflow-hidden"
            style={{
              WebkitMaskImage: 'linear-gradient(to right, transparent 0%, black 22%, black 100%)',
              maskImage: 'linear-gradient(to right, transparent 0%, black 22%, black 100%)',
            }}
          >
            <img
              src="/assets/aistudio/image_4168f214.png"
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-[70%_100%]"
            />
          </div>
        )}
      </div>
    </>
  )
}

interface HealthAlertRow {
  id: string
  animal: AnimalRecord
  concern: string
  severity: 'High' | 'Medium'
  sourceLabel: string
  caseId: string | null
  notes?: string
}

interface AppointmentRow {
  id: string
  animal: AnimalRecord
  title: string
  date: string
  time: string
  kind: 'Checkup' | 'Follow-up'
}

const PRIORITY_WEIGHT: Record<AttentionPriority, number> = {
  High: 0,
  Medium: 1,
  Normal: 2,
}

function AdminDashboardView() {
  const navigate = useNavigate()
  const [snapshot, setSnapshot] = useState<AdminOperationalSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [now, setNow] = useState(() => new Date())
  const [selectedAlert, setSelectedAlert] = useState<HealthAlertRow | null>(null)

  const reloadSnapshot = async () => {
    setLoading(true)
    setError(null)
    try {
      const next = await fetchAdminOperationalData()
      setSnapshot(next)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load facility overview.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    void fetchAdminOperationalData()
      .then((next) => {
        if (!active) return
        setSnapshot(next)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err instanceof Error ? err.message : 'Unable to load facility overview.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  const greeting = getAdminGreeting(now)
  const { formattedDate, shortWeekday } = formatBannerDate(now)
  const normalizedQuery = searchQuery.trim().toLowerCase()

  const activeAnimals = useMemo(
    () => (snapshot?.animals ?? []).filter((a) => !a.archived),
    [snapshot],
  )

  const animalMap = useMemo(
    () => new Map(activeAnimals.map((a) => [a.id, a])),
    [activeAnimals],
  )

  // Urgent Animal Health Alerts derived from active high/medium medical cases & pending keeper observations
  const healthAlerts = useMemo<HealthAlertRow[]>(() => {
    if (!snapshot) return []
    const seenAnimals = new Set<string>()
    const rows: HealthAlertRow[] = []

    const sortedCases = [...snapshot.medicalCases]
      .filter((mc) => mc.status !== 'Cleared' && mc.status !== 'Closed')
      .sort((a, b) => PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority])

    for (const mc of sortedCases) {
      const animal = animalMap.get(mc.animalId)
      if (!animal || seenAnimals.has(animal.id)) continue
      const severity: 'High' | 'Medium' = mc.priority === 'High' ? 'High' : 'Medium'
      seenAnimals.add(animal.id)
      rows.push({
        id: mc.id,
        animal,
        concern: mc.reportedConcern,
        severity,
        sourceLabel: `${mc.id} · ${mc.status}`,
        caseId: mc.id,
        notes: mc.notes,
      })
    }

    const sortedObs = [...snapshot.observationReports]
      .filter((obs) => obs.status === 'Pending Review')
      .sort((a, b) => PRIORITY_WEIGHT[a.priority] - PRIORITY_WEIGHT[b.priority])

    for (const obs of sortedObs) {
      const animal = animalMap.get(obs.animalId)
      if (!animal || seenAnimals.has(animal.id)) continue
      if (obs.priority === 'Normal') continue
      seenAnimals.add(animal.id)
      rows.push({
        id: obs.id,
        animal,
        concern: obs.concern,
        severity: obs.priority === 'High' ? 'High' : 'Medium',
        sourceLabel: `${obs.reportedByKeeper} · ${obs.reportedAt}`,
        caseId: obs.caseId,
      })
    }

    return rows
  }, [snapshot, animalMap])

  // Upcoming Veterinary Appointments (scheduled examinations + pending follow-ups)
  const upcomingAppointments = useMemo<AppointmentRow[]>(() => {
    if (!snapshot) return []
    const items: AppointmentRow[] = []

    for (const ex of snapshot.examinations) {
      if (ex.status !== 'Scheduled' && ex.status !== 'In Progress') continue
      const animal = animalMap.get(ex.animalId)
      if (!animal) continue
      items.push({
        id: ex.id,
        animal,
        title: ex.examType,
        date: ex.scheduledDate,
        time: ex.scheduledTime,
        kind: 'Checkup',
      })
    }

    for (const fu of snapshot.followUps) {
      if (fu.status !== 'Pending') continue
      const animal = animalMap.get(fu.animalId)
      if (!animal) continue
      items.push({
        id: fu.id,
        animal,
        title: fu.reason,
        date: fu.dueDate,
        time: fu.dueTime,
        kind: 'Follow-up',
      })
    }

    return items.sort((a, b) => {
      const dateCmp = a.date.localeCompare(b.date)
      if (dateCmp !== 0) return dateCmp
      return a.time.localeCompare(b.time)
    })
  }, [snapshot, animalMap])

  // Counts for summary cards & compact bottom horizontal list
  const vetRequestsCount = useMemo(() => {
    if (!snapshot) return 0
    const pendingReschedules = snapshot.rescheduleRequests.filter(
      (r) => r.status === 'Pending Admin Approval',
    ).length
    const pendingFollowUpReqs = snapshot.followUpRequests.filter(
      (r) => r.status === 'Pending Admin Approval',
    ).length
    const vetApprovals = snapshot.generalApprovals.filter(
      (a) => a.status === 'Pending' && a.requestedBy.startsWith('Dr.'),
    ).length
    return pendingReschedules + pendingFollowUpReqs + vetApprovals
  }, [snapshot])

  const pendingActionsCount = useMemo(() => {
    if (!snapshot) return 0
    const pendingReschedules = snapshot.rescheduleRequests.filter(
      (r) => r.status === 'Pending Admin Approval',
    ).length
    const pendingFollowUpReqs = snapshot.followUpRequests.filter(
      (r) => r.status === 'Pending Admin Approval',
    ).length
    const generalPending = snapshot.generalApprovals.filter((a) => a.status === 'Pending').length
    return pendingReschedules + pendingFollowUpReqs + generalPending
  }, [snapshot])

  const openKeeperTasksCount = useMemo(
    () => (snapshot?.keeperTasks ?? []).filter((t) => t.status !== 'Completed').length,
    [snapshot],
  )

  const inventoryAlertsCount = snapshot?.inventoryAlerts.length ?? 0
  const breedingUpdatesCount = snapshot?.breedingUpdates.length ?? 0

  // Header notification alerts feed
  const headerAlerts = useMemo<AdminAlertPreview[]>(() => {
    const list: AdminAlertPreview[] = []
    for (const ha of healthAlerts.slice(0, 2)) {
      list.push({
        id: ha.id,
        title: `${ha.animal.id} ${ha.animal.name}`,
        detail: ha.concern,
        badge: ha.severity,
        href: '/admin/health-breeding?tab=alerts',
      })
    }
    for (const inv of (snapshot?.inventoryAlerts ?? []).slice(0, 2)) {
      list.push({
        id: inv.id,
        title: `Low Stock: ${inv.name}`,
        detail: `${inv.currentStock} remaining (threshold ${inv.threshold})`,
        badge: inv.severity,
        href: '/admin/inventory',
      })
    }
    return list
  }, [healthAlerts, snapshot])

  // Global search across animals, facilities, and enclosures
  const searchResults = useMemo(() => {
    if (!snapshot || !normalizedQuery) return []
    const results: Array<{
      id: string
      title: string
      subtitle: string
      category: 'Animal' | 'Facility' | 'Enclosure'
      href: string
    }> = []

    for (const a of activeAnimals) {
      if (
        a.id.toLowerCase().includes(normalizedQuery) ||
        a.name.toLowerCase().includes(normalizedQuery) ||
        a.species.toLowerCase().includes(normalizedQuery)
      ) {
        results.push({
          id: a.id,
          title: `${a.id} ${a.name}`,
          subtitle: `${a.species} · ${a.enclosureId ?? 'Clinical Bay'}`,
          category: 'Animal',
          href: `/admin/animals?highlight=${encodeURIComponent(a.id)}`,
        })
      }
    }

    for (const f of snapshot.facilities) {
      if (
        f.id.toLowerCase().includes(normalizedQuery) ||
        f.name.toLowerCase().includes(normalizedQuery) ||
        f.zone.toLowerCase().includes(normalizedQuery)
      ) {
        results.push({
          id: f.id,
          title: f.name,
          subtitle: `${f.id} · ${f.zone}`,
          category: 'Facility',
          href: `/admin/facilities/${encodeURIComponent(f.id)}`,
        })
      }
    }

    for (const enc of snapshot.enclosures) {
      if (
        enc.id.toLowerCase().includes(normalizedQuery) ||
        enc.name.toLowerCase().includes(normalizedQuery) ||
        enc.biome.toLowerCase().includes(normalizedQuery)
      ) {
        results.push({
          id: enc.id,
          title: `${enc.id} · ${enc.name}`,
          subtitle: `${enc.facilityName} · ${enc.animalCount} animals`,
          category: 'Enclosure',
          href: `/admin/facilities/${encodeURIComponent(enc.facilityId)}?enclosure=${encodeURIComponent(enc.id)}`,
        })
      }
    }

    return results.slice(0, 6)
  }, [snapshot, activeAnimals, normalizedQuery])

  return (
    <AdminLayout
      alertCount={headerAlerts.length}
      alerts={headerAlerts}
      animals={activeAnimals}
    >
      <div className="lg:min-h-[calc(100vh-3rem)] flex flex-col">
      {/* Top Header */}
      <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 lg:gap-4 mb-3 sm:mb-4">
        <div className="flex items-start gap-3 min-w-0">
          <div className="sm:hidden w-10 h-10 rounded-xl bg-[#EEF9F0] border border-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0 mt-0.5">
            <Monitor className="w-5 h-5" />
          </div>
          <Monitor className="hidden sm:block w-7 h-7 text-[#15803D] shrink-0 mt-1" />
          <div className="min-w-0">
            <h1 className="text-[22px] sm:text-[28px] font-extrabold tracking-tight text-[#111827] truncate leading-tight">
              Admin Dashboard
            </h1>
            <p className="text-[12.5px] sm:text-[13.5px] font-medium text-[#4B5563] mt-0.5 leading-snug">
              Operational overview and pending actions across all facilities.
            </p>
          </div>
        </div>

        {/* Desktop Search + QR Scanner + Notifications + Profile */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <div className="relative">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search animal, facility, or record..."
              aria-label="Search animals, facilities, or records"
              className="w-64 xl:w-72 h-10 pl-9 pr-8 rounded-full bg-white border border-[#E5E7EB] text-[13px] font-medium text-[#1F2937] placeholder-[#6B7280] shadow-2xs focus:outline-none focus:border-[#15803D] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#6B7280] hover:text-[#1F2937]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <AdminHeaderActions
            alertCount={headerAlerts.length}
            alerts={headerAlerts}
            animals={activeAnimals}
          />
        </div>
      </header>

      {/* Instant Search Results Panel */}
      {normalizedQuery && (
        <section
          aria-label="Dashboard search matches"
          className="mb-3.5 bg-white rounded-2xl border border-[#E5E7EB] shadow-xs p-4"
        >
          <div className="flex items-center justify-between mb-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-[#6B7280]">
              Search Results ({searchResults.length})
            </p>
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="text-xs font-semibold text-[#15803D] hover:underline"
            >
              Clear
            </button>
          </div>
          {searchResults.length === 0 ? (
            <p className="text-sm text-[#6B7280] py-1.5">
              No animals, facilities, or enclosures match &ldquo;{searchQuery}&rdquo;.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {searchResults.map((item) => (
                <button
                  key={`${item.category}-${item.id}`}
                  type="button"
                  onClick={() => navigate(item.href)}
                  className="flex items-center justify-between gap-2.5 p-2.5 rounded-xl border border-[#E5E7EB] hover:border-[#15803D]/50 hover:bg-[#F0FDF4] text-left transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#DCFCE7] text-[#166534]">
                        {item.category}
                      </span>
                      <p className="text-sm font-semibold text-[#1F2937] truncate">{item.title}</p>
                    </div>
                    <p className="text-xs text-[#6B7280] truncate mt-0.5">{item.subtitle}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#6B7280] shrink-0" />
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Welcome Banner */}
      <section
        aria-label="Welcome banner and current date"
        className="relative mb-2.5 sm:mb-4 bg-[#FAFCF8] rounded-2xl border border-[#E2ECE0] shadow-[0_2px_8px_rgba(15,23,42,0.03)] px-4 py-3 sm:pl-24 md:pl-28 sm:pr-6 sm:py-3 min-h-[84px] sm:min-h-[144px] sm:h-[144px] lg:h-[152px] flex items-center overflow-hidden"
      >
        <AdminWelcomeNatureBackdrop />

        <div className="relative z-10 w-full flex items-center justify-between gap-4">
          <div className="min-w-0 pl-10 sm:pl-3 pr-32 sm:pr-4 max-w-[400px]">
            <h2 className="text-[18px] sm:text-[26px] font-extrabold text-[#0F172A] tracking-tight leading-[1.15]">
              {greeting}
            </h2>
            <p className="hidden sm:block text-[13.5px] font-medium text-[#1F2937] mt-1 leading-[1.38] max-w-[320px]">
              Here are the latest facility updates and items that need your attention.
            </p>
          </div>

          <div className="hidden md:flex items-center gap-3.5 bg-white/95 rounded-2xl px-4 py-3 shadow-[0_4px_16px_rgba(15,23,42,0.07)] border border-white shrink-0">
            <Calendar className="w-7 h-7 text-[#16A34A] stroke-[2] shrink-0" />
            <div className="leading-tight">
              <span className="block text-[11.5px] font-medium text-[#374151]">Today is</span>
              <span className="block text-[15.5px] font-extrabold text-[#0F172A] tabular-nums mt-0.5 whitespace-nowrap">
                {formattedDate} ({shortWeekday})
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Mobile Dedicated Current Date Card */}
      <div className="md:hidden mb-2.5 bg-white rounded-xl border border-[#E5E7EB] shadow-[0_1px_3px_rgba(15,23,42,0.03)] px-3.5 py-2.5 flex items-center gap-3">
        <Calendar className="w-6 h-6 text-[#15803D] shrink-0" />
        <div className="leading-tight">
          <span className="block text-[11px] font-semibold text-[#6B7280]">Today is</span>
          <span className="block text-[15px] font-extrabold text-[#111827] tabular-nums mt-0.5">
            {formattedDate} ({shortWeekday})
          </span>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-3.5 bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center justify-between gap-4"
        >
          <p className="text-xs sm:text-sm text-[#DC2626]">{error}</p>
          <button
            type="button"
            onClick={() => void reloadSnapshot()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#DC2626] text-white text-xs font-semibold shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Retry
          </button>
        </div>
      )}

      {loading && !snapshot ? (
        <div className="space-y-3.5" aria-busy="true" aria-label="Loading dashboard">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-20 bg-white rounded-2xl border border-[#E5E7EB] p-4 animate-pulse"
              />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[0, 1].map((i) => (
              <div
                key={i}
                className="h-64 bg-white rounded-2xl border border-[#E5E7EB] animate-pulse"
              />
            ))}
          </div>
        </div>
      ) : (
        snapshot && (
          <>
            {/* 1. Top Summary Cards Row (4 columns on desktop, 2x2 grid on mobile) */}
            <section
              aria-label="Facility summary metrics"
              className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 mb-2.5 sm:mb-4"
            >
              <Link
                to="/admin/animals"
                className="group bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-[#15803D]/50 transition-all px-3 py-2.5 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <PawPrint className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11.5px] sm:text-[13px] font-bold text-[#1F2937] leading-tight sm:truncate">
                      Total Animals
                    </p>
                    <p className="text-[22px] sm:text-[27px] font-extrabold text-[#111827] tabular-nums leading-none mt-1">
                      {activeAnimals.length}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#1F2937] group-hover:text-[#15803D] shrink-0" />
              </Link>

              <Link
                to="/admin/facilities"
                className="group bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-[#15803D]/50 transition-all px-3 py-2.5 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11.5px] sm:text-[13px] font-bold text-[#1F2937] leading-tight sm:truncate">
                      Facilities
                    </p>
                    <p className="text-[22px] sm:text-[27px] font-extrabold text-[#111827] tabular-nums leading-none mt-1">
                      {snapshot.facilities.length}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#1F2937] group-hover:text-[#15803D] shrink-0" />
              </Link>

              <Link
                to="/admin/facilities/FAC-01"
                className="group bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-[#15803D]/50 transition-all px-3 py-2.5 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <LayoutGrid className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11.5px] sm:text-[13px] font-bold text-[#1F2937] leading-tight sm:truncate">
                      Enclosures
                    </p>
                    <p className="text-[22px] sm:text-[27px] font-extrabold text-[#111827] tabular-nums leading-none mt-1">
                      {snapshot.enclosures.length}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#1F2937] group-hover:text-[#15803D] shrink-0" />
              </Link>

              <Link
                to="/admin/approvals"
                className="group bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_1px_3px_rgba(15,23,42,0.03)] hover:border-[#15803D]/50 transition-all px-3 py-2.5 sm:px-4 sm:py-3.5 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#FEF9C3] text-[#CA8A04] flex items-center justify-center shrink-0">
                    <ClipboardCheck className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11.5px] sm:text-[13px] font-bold text-[#1F2937] leading-tight sm:truncate">
                      Pending Actions
                    </p>
                    <p className="text-[22px] sm:text-[27px] font-extrabold text-[#111827] tabular-nums leading-none mt-1">
                      {pendingActionsCount}
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#1F2937] group-hover:text-[#15803D] shrink-0" />
              </Link>
            </section>

            {/* 2. Desktop Main 2-Column Content */}
            <section
              aria-label="Health alerts and veterinary appointments"
              className="hidden sm:grid grid-cols-1 lg:grid-cols-2 lg:flex-1 gap-4 mb-4 items-stretch"
            >
              {/* LEFT CARD: Urgent Animal Health Alerts */}
              <div className="bg-gradient-to-b from-[#FDF1F1] to-[#FFF9F9] rounded-2xl border border-[#F8D8D8] shadow-[0_2px_8px_rgba(15,23,42,0.03)] p-4 flex flex-col">
                <div className="flex items-center justify-between gap-3 mb-3 px-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0" />
                    <h2 className="text-[17px] font-extrabold text-[#111827] leading-tight truncate">
                      Urgent Animal Health Alerts
                    </h2>
                  </div>
                  <Link
                    to="/admin/health-breeding?tab=alerts"
                    className="inline-flex items-center gap-0.5 px-3 py-1 rounded-full bg-[#FADEDE] hover:bg-[#F7CCCC] text-xs font-bold text-[#1F2937] whitespace-nowrap shrink-0 transition-colors"
                  >
                    <span>View Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="bg-white rounded-xl border border-[#F5E4E4] divide-y divide-[#F3F4F6] flex-1 flex flex-col overflow-hidden">
                  {healthAlerts.length === 0 ? (
                    <div className="px-5 py-8 text-center text-xs text-[#6B7280] flex-1 flex items-center justify-center">
                      No urgent animal health alerts at this time.
                    </div>
                  ) : (
                    healthAlerts.slice(0, 3).map((alert) => (
                      <button
                        key={alert.id}
                        type="button"
                        onClick={() => setSelectedAlert(alert)}
                        className="flex-1 w-full text-left px-4 py-3 hover:bg-[#F7F9F7] transition-colors flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <AdminAnimalThumb src={alert.animal.image} name={alert.animal.name} />
                          <div className="min-w-0">
                            <p className="text-[14px] font-extrabold text-[#111827] truncate leading-snug">
                              {alert.animal.id} {alert.animal.name}
                            </p>
                            <p className="text-[12.5px] font-medium text-[#4B5563] truncate mt-0.5">
                              {alert.concern}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0">
                          <SeverityBadge severity={alert.severity} />
                        </div>
                      </button>
                    ))
                  )}
                </div>
              </div>

              {/* RIGHT CARD: Upcoming Veterinary Appointments */}
              <div className="bg-gradient-to-b from-[#EDF9EF] to-[#F7FCF8] rounded-2xl border border-[#CBEFD5] shadow-[0_2px_8px_rgba(15,23,42,0.03)] p-4 flex flex-col">
                <div className="flex items-center justify-between gap-3 mb-3 px-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <CalendarCheck2 className="w-5 h-5 text-[#15803D] shrink-0" />
                    <h2 className="text-[17px] font-extrabold text-[#111827] leading-tight truncate">
                      Upcoming Veterinary Appointments
                    </h2>
                  </div>
                  <Link
                    to="/admin/health-breeding?tab=appointments"
                    className="inline-flex items-center gap-0.5 px-3 py-1 rounded-full bg-[#D9F7DF] hover:bg-[#BDF2C8] text-xs font-bold text-[#166534] whitespace-nowrap shrink-0 transition-colors"
                  >
                    <span>View All</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                <div className="bg-white rounded-xl border border-[#E0F2E4] divide-y divide-[#F3F4F6] flex-1 flex flex-col overflow-hidden">
                  {upcomingAppointments.length === 0 ? (
                    <div className="px-5 py-8 text-center text-xs text-[#6B7280] flex-1 flex items-center justify-center">
                      No upcoming veterinary appointments scheduled.
                    </div>
                  ) : (
                    upcomingAppointments.slice(0, 3).map((appt) => (
                      <Link
                        key={appt.id}
                        to="/admin/health-breeding?tab=appointments"
                        className="flex-1 px-4 py-3 hover:bg-[#F7F9F7] transition-colors flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <AdminAnimalThumb src={appt.animal.image} name={appt.animal.name} />
                          <div className="min-w-0">
                            <p className="text-[14px] font-extrabold text-[#111827] truncate leading-snug">
                              {appt.animal.id} {appt.animal.name}
                            </p>
                            <p className="text-[12.5px] font-medium text-[#4B5563] truncate mt-0.5">
                              {appt.title}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0 text-right">
                          <div className="flex items-center justify-end gap-1.5 text-[13px] font-extrabold text-[#111827] tabular-nums leading-snug">
                            <Calendar className="w-3.5 h-3.5 text-[#1F2937] shrink-0" />
                            <span>{formatShortDate(appt.date)}</span>
                          </div>
                          <p className="text-[12px] font-medium text-[#4B5563] tabular-nums mt-0.5">
                            {appt.time}
                          </p>
                        </div>
                      </Link>
                    ))
                  )}
                </div>
              </div>
            </section>

            {/* 3. Desktop Bottom 4 Quick-Access Cards (compact horizontal row, distinct from KPI cards) */}
            <section
              aria-label="Operational queues and updates"
              className="hidden sm:grid grid-cols-2 lg:grid-cols-4 gap-4"
            >
              <Link
                to="/admin/approvals?tab=vet-requests"
                className="group bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-[#15803D]/50 transition-all px-4 py-3.5 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <Stethoscope className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-extrabold text-[#111827] truncate leading-tight">
                      Vet Requests
                    </p>
                    <span className="inline-flex items-center justify-center min-w-[54px] px-3.5 py-0.5 mt-1 rounded-full text-xs font-extrabold bg-[#FEE2E2] text-[#DC2626] tabular-nums leading-tight">
                      {vetRequestsCount}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#1F2937] group-hover:text-[#15803D] shrink-0" />
              </Link>

              <Link
                to="/admin/keeper-tasks"
                className="group bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-[#15803D]/50 transition-all px-4 py-3.5 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <CheckSquare className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-extrabold text-[#111827] truncate leading-tight">
                      Keeper Tasks
                    </p>
                    <span className="inline-flex items-center justify-center min-w-[54px] px-3.5 py-0.5 mt-1 rounded-full text-xs font-extrabold bg-[#FEF3C7] text-[#B45309] tabular-nums leading-tight">
                      {openKeeperTasksCount}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#1F2937] group-hover:text-[#15803D] shrink-0" />
              </Link>

              <Link
                to="/admin/inventory"
                className="group bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-[#15803D]/50 transition-all px-4 py-3.5 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <Package className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-extrabold text-[#111827] truncate leading-tight">
                      Inventory Alerts
                    </p>
                    <span className="inline-flex items-center justify-center min-w-[54px] px-3.5 py-0.5 mt-1 rounded-full text-xs font-extrabold bg-[#FEE2E2] text-[#DC2626] tabular-nums leading-tight">
                      {inventoryAlertsCount}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#1F2937] group-hover:text-[#15803D] shrink-0" />
              </Link>

              <Link
                to="/admin/health-breeding?tab=breeding"
                className="group bg-white rounded-2xl border border-[#ECEFEF] shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-[#15803D]/50 transition-all px-4 py-3.5 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <BreedingEggsIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-extrabold text-[#111827] truncate leading-tight">
                      Breeding Updates
                    </p>
                    <span className="inline-flex items-center justify-center min-w-[54px] px-3.5 py-0.5 mt-1 rounded-full text-xs font-extrabold bg-[#DCFCE7] text-[#15803D] tabular-nums leading-tight">
                      {breedingUpdatesCount}
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#1F2937] group-hover:text-[#15803D] shrink-0" />
              </Link>
            </section>

            {/* 4. Mobile Compact Stacked Quick-Access List */}
            <section
              aria-label="Mobile alerts and quick access"
              className="sm:hidden bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_1px_3px_rgba(15,23,42,0.03)] divide-y divide-[#F3F4F6] overflow-hidden"
            >
              <Link
                to="/admin/health-breeding?tab=alerts"
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F7F9F7]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-extrabold text-[#111827] truncate leading-tight">
                      Urgent Animal Health Alerts
                    </p>
                    <p className="text-xs font-medium text-[#6B7280] truncate mt-0.5">
                      {healthAlerts.length} animal{healthAlerts.length === 1 ? '' : 's'} need attention.
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#1F2937] shrink-0" />
              </Link>

              <Link
                to="/admin/health-breeding?tab=appointments"
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F7F9F7]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <CalendarCheck2 className="w-[18px] h-[18px]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[13.5px] font-extrabold text-[#111827] truncate leading-tight">
                      Upcoming Vet Appointments
                    </p>
                    <p className="text-xs font-medium text-[#6B7280] truncate mt-0.5">
                      {upcomingAppointments.length} scheduled checkup{upcomingAppointments.length === 1 ? '' : 's'}.
                    </p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[#1F2937] shrink-0" />
              </Link>

              <Link
                to="/admin/approvals?tab=vet-requests"
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F7F9F7]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <Stethoscope className="w-[18px] h-[18px]" />
                  </div>
                  <p className="text-[13.5px] font-extrabold text-[#111827] truncate">Vet Requests</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center justify-center min-w-[34px] px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#FEE2E2] text-[#DC2626] tabular-nums">
                    {vetRequestsCount}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#1F2937]" />
                </div>
              </Link>

              <Link
                to="/admin/keeper-tasks"
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F7F9F7]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <CheckSquare className="w-[18px] h-[18px]" />
                  </div>
                  <p className="text-[13.5px] font-extrabold text-[#111827] truncate">Keeper Tasks</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center justify-center min-w-[34px] px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#FEF3C7] text-[#B45309] tabular-nums">
                    {openKeeperTasksCount}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#1F2937]" />
                </div>
              </Link>

              <Link
                to="/admin/inventory"
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F7F9F7]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <Package className="w-[18px] h-[18px]" />
                  </div>
                  <p className="text-[13.5px] font-extrabold text-[#111827] truncate">Inventory Alerts</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center justify-center min-w-[34px] px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#FEE2E2] text-[#DC2626] tabular-nums">
                    {inventoryAlertsCount}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#1F2937]" />
                </div>
              </Link>

              <Link
                to="/admin/health-breeding?tab=breeding"
                className="px-3.5 py-2.5 flex items-center justify-between gap-3 hover:bg-[#F7F9F7]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#EEF9F0] text-[#15803D] flex items-center justify-center shrink-0">
                    <BreedingEggsIcon className="w-[18px] h-[18px]" />
                  </div>
                  <p className="text-[13.5px] font-extrabold text-[#111827] truncate">Breeding Updates</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="inline-flex items-center justify-center min-w-[34px] px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-[#DCFCE7] text-[#15803D] tabular-nums">
                    {breedingUpdatesCount}
                  </span>
                  <ChevronRight className="w-4 h-4 text-[#1F2937]" />
                </div>
              </Link>
            </section>
          </>
        )
      )}

      {/* Urgent Health Alert Detail Modal */}
      {selectedAlert && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setSelectedAlert(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-[#E5E7EB] shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <SeverityBadge severity={selectedAlert.severity} />
                <h2 className="text-base font-bold text-[#1F2937]">
                  {selectedAlert.animal.id} {selectedAlert.animal.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAlert(null)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#1F2937]"
                aria-label="Close health alert details"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-sm">
              <div className="flex items-center gap-3">
                <AdminAnimalThumb src={selectedAlert.animal.image} name={selectedAlert.animal.name} />
                <div>
                  <p className="font-semibold text-[#1F2937]">{selectedAlert.animal.species}</p>
                  <p className="text-xs text-[#6B7280]">
                    Enclosure: {selectedAlert.animal.enclosureId ?? 'Clinical Bay'} · Status:{' '}
                    {selectedAlert.animal.status}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F7F9F7] border border-[#E5E7EB] space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B7280]">
                  Reported Health Concern
                </p>
                <p className="text-[#1F2937] font-medium">{selectedAlert.concern}</p>
                {selectedAlert.notes && (
                  <p className="text-xs text-[#6B7280]">{selectedAlert.notes}</p>
                )}
                <p className="text-[11px] text-[#6B7280] pt-1">{selectedAlert.sourceLabel}</p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <Link
                  to={`/admin/animals?highlight=${encodeURIComponent(selectedAlert.animal.id)}`}
                  onClick={() => setSelectedAlert(null)}
                  className="px-3.5 py-2 rounded-xl border border-[#E5E7EB] text-xs font-semibold text-[#1F2937] hover:bg-[#F7F9F7]"
                >
                  Open Animal Record
                </Link>
                <Link
                  to="/admin/health-breeding?tab=alerts"
                  onClick={() => setSelectedAlert(null)}
                  className="px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold transition-colors"
                >
                  View Health Overview
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </AdminLayout>
  )
}

export default function Dashboard() {
  const { pathname } = useLocation()
  const isKeeper = pathname.startsWith('/keeper')

  if (isKeeper) {
    return <KeeperDashboardView />
  }

  return <AdminDashboardView />
}
