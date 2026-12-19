import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  Calendar,
  CalendarCheck2,
  Check,
  CheckCircle2,
  CheckSquare,
  ClipboardCheck,
  HeartPulse,
  Leaf,
  Package,
  ShieldCheck,
  Users,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import { AdminHeaderActions } from '../../components/admin/AdminHeaderControls'
import {
  approveVetRescheduleRequest,
  fetchAdminOperationalData,
  scheduleVetFollowUpRequest,
  type AdminOperationalSnapshot,
} from '../../data/adminOpsData'
import { getLocalDateISO } from '../../data/vetFallbackData'

function AdminSubpageHeader({
  title,
  subtitle,
  icon,
  snapshot,
}: {
  title: string
  subtitle: string
  icon: React.ReactNode
  snapshot: AdminOperationalSnapshot | null
}) {
  return (
    <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5 lg:gap-4 mb-4">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <span className="text-[#15803D] shrink-0">{icon}</span>
          <h1 className="text-[24px] sm:text-[28px] font-extrabold tracking-tight text-[#1F2937] truncate leading-tight">
            {title}
          </h1>
        </div>
        <p className="text-[13px] sm:text-sm text-[#6B7280] mt-0.5 leading-snug">{subtitle}</p>
      </div>

      <div className="hidden lg:flex items-center gap-2.5 shrink-0">
        <Link
          to="/admin/dashboard"
          className="px-3.5 py-2 rounded-full bg-white border border-[#E5E7EB] text-xs font-semibold text-[#1F2937] hover:bg-[#F7F9F7] transition-colors"
        >
          Back to Dashboard
        </Link>
        <AdminHeaderActions animals={snapshot?.animals ?? []} />
      </div>
    </header>
  )
}

export function HealthBreedingPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get('tab')
  const tab: 'alerts' | 'appointments' | 'breeding' =
    rawTab === 'appointments' || rawTab === 'breeding' ? rawTab : 'alerts'

  const [snapshot, setSnapshot] = useState<AdminOperationalSnapshot | null>(null)

  useEffect(() => {
    void fetchAdminOperationalData().then(setSnapshot)
  }, [])

  const animalMap = useMemo(
    () => new Map((snapshot?.animals ?? []).map((a) => [a.id, a])),
    [snapshot],
  )

  return (
    <AdminLayout animals={snapshot?.animals ?? []}>
      <AdminSubpageHeader
        title="Health & Breeding"
        subtitle="Clinical alerts, scheduled veterinary checkups, and breeding lifecycle updates."
        icon={<HeartPulse className="w-6 h-6 sm:w-7 sm:h-7" />}
        snapshot={snapshot}
      />

      <div className="flex flex-wrap items-center gap-2 mb-4">
        {[
          { key: 'alerts' as const, label: 'Health Alerts', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
          {
            key: 'appointments' as const,
            label: 'Vet Appointments',
            icon: <CalendarCheck2 className="w-3.5 h-3.5" />,
          },
          { key: 'breeding' as const, label: 'Breeding Updates', icon: <Leaf className="w-3.5 h-3.5" /> },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setSearchParams({ tab: item.key })}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
              tab === item.key
                ? 'bg-[#15803D] text-white'
                : 'bg-white border border-[#E5E7EB] text-[#1F2937] hover:bg-[#F0FDF4]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </div>

      {tab === 'alerts' && (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] divide-y divide-[#F3F4F6]">
          {(snapshot?.medicalCases ?? [])
            .filter((mc) => mc.status !== 'Cleared' && mc.status !== 'Closed')
            .map((mc) => {
              const animal = animalMap.get(mc.animalId)
              return (
                <div key={mc.id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-[#1F2937]">
                        {mc.animalId} {animal?.name ?? ''}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          mc.priority === 'High'
                            ? 'bg-[#FEE2E2] text-[#DC2626]'
                            : 'bg-[#FEF9C3] text-[#A16207]'
                        }`}
                      >
                        {mc.priority === 'High' ? 'High' : 'Medium'}
                      </span>
                    </div>
                    <p className="text-sm text-[#1F2937] mt-1">{mc.reportedConcern}</p>
                    {mc.notes && <p className="text-xs text-[#6B7280] mt-0.5">{mc.notes}</p>}
                  </div>
                  <span className="text-xs font-semibold text-[#6B7280] shrink-0">
                    {mc.id} · {mc.status}
                  </span>
                </div>
              )
            })}
        </div>
      )}

      {tab === 'appointments' && (
        <div className="bg-white rounded-2xl border border-[#E5E7EB] divide-y divide-[#F3F4F6]">
          {(snapshot?.examinations ?? [])
            .filter((ex) => ex.status === 'Scheduled' || ex.status === 'In Progress')
            .map((ex) => {
              const animal = animalMap.get(ex.animalId)
              return (
                <div key={ex.id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-bold text-[#1F2937]">
                      {ex.animalId} {animal?.name ?? ''}
                    </p>
                    <p className="text-xs text-[#6B7280] mt-0.5">{ex.examType}</p>
                    {ex.reason && <p className="text-xs text-[#6B7280] mt-0.5">{ex.reason}</p>}
                  </div>
                  <div className="text-right text-xs shrink-0">
                    <p className="font-semibold text-[#1F2937] inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                      {ex.scheduledDate}
                    </p>
                    <p className="text-[#6B7280] tabular-nums mt-0.5">{ex.scheduledTime}</p>
                  </div>
                </div>
              )
            })}
        </div>
      )}

      {tab === 'breeding' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(snapshot?.breedingUpdates ?? []).map((item) => (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-[#E5E7EB] p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-mono text-xs font-semibold text-[#15803D]">
                  {item.pairCode} · {item.enclosureId}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                    item.status === 'On Track'
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : 'bg-[#FEF9C3] text-[#A16207]'
                  }`}
                >
                  {item.stage}
                </span>
              </div>
              <h2 className="text-base font-bold text-[#1F2937]">{item.species}</h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                Pair: {item.femaleName} &amp; {item.maleName}
              </p>
              <p className="text-sm text-[#1F2937] mt-3">{item.summary}</p>
            </div>
          ))}
        </div>
      )}
    </AdminLayout>
  )
}

export function InventoryPage() {
  const [snapshot, setSnapshot] = useState<AdminOperationalSnapshot | null>(null)
  const [requestedIds, setRequestedIds] = useState<string[]>([])

  useEffect(() => {
    void fetchAdminOperationalData().then(setSnapshot)
  }, [])

  return (
    <AdminLayout animals={snapshot?.animals ?? []}>
      <AdminSubpageHeader
        title="Inventory Alerts"
        subtitle="Feed, medical consumables, and supplement reorder reminders."
        icon={<Package className="w-6 h-6 sm:w-7 sm:h-7" />}
        snapshot={snapshot}
      />

      <div className="bg-white rounded-2xl border border-[#E5E7EB] divide-y divide-[#F3F4F6] shadow-[0_1px_4px_rgba(15,23,42,0.03)]">
        {(snapshot?.inventoryAlerts ?? []).map((item) => {
          const isRequested = requestedIds.includes(item.id)
          return (
            <div
              key={item.id}
              className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-[#1F2937]">{item.name}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      item.severity === 'Critical'
                        ? 'bg-[#FEE2E2] text-[#DC2626]'
                        : 'bg-[#FEF9C3] text-[#A16207]'
                    }`}
                  >
                    {item.severity}
                  </span>
                </div>
                <p className="text-xs text-[#6B7280] mt-1 tabular-nums">
                  {item.category} · {item.facility} · Remaining: {item.currentStock} (Min:{' '}
                  {item.threshold})
                </p>
              </div>
              <button
                type="button"
                disabled={isRequested}
                onClick={() => setRequestedIds((prev) => [...prev, item.id])}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                  isRequested
                    ? 'bg-[#DCFCE7] text-[#15803D] cursor-default'
                    : 'bg-[#15803D] hover:bg-[#166534] text-white'
                }`}
              >
                {isRequested ? 'Restock Queued' : 'Request Restock'}
              </button>
            </div>
          )
        })}
      </div>
    </AdminLayout>
  )
}

export function UsersAccessPage() {
  const [snapshot, setSnapshot] = useState<AdminOperationalSnapshot | null>(null)

  useEffect(() => {
    void fetchAdminOperationalData().then(setSnapshot)
  }, [])

  return (
    <AdminLayout animals={snapshot?.animals ?? []}>
      <AdminSubpageHeader
        title="Users & Access"
        subtitle="Manage role permissions across Administrators, Veterinarians, and Keepers."
        icon={<Users className="w-6 h-6 sm:w-7 sm:h-7" />}
        snapshot={snapshot}
      />

      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.03)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-[11px] font-bold uppercase tracking-wider text-[#6B7280] bg-[#F0FDF4]">
                <th className="py-3 px-5">Staff Member</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Facility Scope</th>
                <th className="py-3 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] text-sm">
              {(snapshot?.staffUsers ?? []).map((user) => (
                <tr key={user.id} className="hover:bg-[#F7F9F7]">
                  <td className="py-3.5 px-5">
                    <p className="font-semibold text-[#1F2937]">{user.name}</p>
                    <p className="text-xs text-[#6B7280]">{user.email}</p>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#15803D] bg-[#DCFCE7] px-2.5 py-0.5 rounded-full">
                      <ShieldCheck className="w-3 h-3" />
                      {user.role}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-[#6B7280]">{user.facilityScope}</td>
                  <td className="py-3.5 px-5 text-right text-xs text-[#6B7280]">{user.lastActive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminLayout>
  )
}

export function ApprovalsPage() {
  const [snapshot, setSnapshot] = useState<AdminOperationalSnapshot | null>(null)
  const [approvedGeneralIds, setApprovedGeneralIds] = useState<string[]>([])
  const [busyId, setBusyId] = useState<string | null>(null)

  const refresh = () => {
    void fetchAdminOperationalData().then(setSnapshot)
  }

  useEffect(() => {
    refresh()
  }, [])

  const handleApproveReschedule = async (reqId: string, date: string, time: string) => {
    setBusyId(reqId)
    await approveVetRescheduleRequest(reqId, date, time).catch(() => false)
    setBusyId(null)
    refresh()
  }

  const handleScheduleFollowUp = async (reqId: string, date: string, time: string) => {
    setBusyId(reqId)
    await scheduleVetFollowUpRequest(reqId, date, time).catch(() => false)
    setBusyId(null)
    refresh()
  }

  return (
    <AdminLayout animals={snapshot?.animals ?? []}>
      <AdminSubpageHeader
        title="Approvals & Vet Requests"
        subtitle="Review facility approvals, veterinary reschedule requests, and follow-up scheduling."
        icon={<ClipboardCheck className="w-6 h-6 sm:w-7 sm:h-7" />}
        snapshot={snapshot}
      />

      <div className="space-y-3.5">
        {/* Live Vet Reschedule & Follow-Up Requests */}
        {(snapshot?.rescheduleRequests ?? [])
          .filter((r) => r.status === 'Pending Admin Approval')
          .map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.03)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626]">
                  Vet Reschedule Request
                </span>
                <p className="text-sm font-bold text-[#1F2937] mt-1.5">
                  {req.animalId} · {req.targetType} ({req.requestedDate} at {req.requestedTime})
                </p>
                <p className="text-xs text-[#6B7280] mt-0.5">{req.reason}</p>
              </div>
              <button
                type="button"
                disabled={busyId === req.id}
                onClick={() =>
                  void handleApproveReschedule(req.id, req.requestedDate, req.requestedTime)
                }
                className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold shrink-0 transition-colors"
              >
                {busyId === req.id ? 'Approving...' : 'Approve Schedule'}
              </button>
            </div>
          ))}

        {(snapshot?.followUpRequests ?? [])
          .filter((r) => r.status === 'Pending Admin Approval')
          .map((req) => (
            <div
              key={req.id}
              className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.03)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full bg-[#FEF9C3] text-[#A16207]">
                  Vet Follow-Up Request
                </span>
                <p className="text-sm font-bold text-[#1F2937] mt-1.5">
                  {req.animalId} · {req.recommendedTimeframe}
                </p>
                <p className="text-xs text-[#6B7280] mt-0.5">{req.reason}</p>
              </div>
              <button
                type="button"
                disabled={busyId === req.id}
                onClick={() =>
                  void handleScheduleFollowUp(req.id, getLocalDateISO(1), '09:30 AM')
                }
                className="px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold shrink-0 transition-colors"
              >
                {busyId === req.id ? 'Scheduling...' : 'Confirm & Schedule'}
              </button>
            </div>
          ))}

        {/* General Facility Approvals */}
        {(snapshot?.generalApprovals ?? []).map((item) => {
          const isApproved = approvedGeneralIds.includes(item.id) || item.status !== 'Pending'
          return (
            <div
              key={item.id}
              className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.03)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F0FDF4] text-[#15803D]">
                    {item.type}
                  </span>
                  <span className="text-xs text-[#6B7280]">{item.requestedBy}</span>
                </div>
                <p className="text-sm font-bold text-[#1F2937] mt-1.5">{item.title}</p>
                <p className="text-xs text-[#6B7280] mt-0.5">{item.details}</p>
              </div>

              <button
                type="button"
                disabled={isApproved}
                onClick={() => setApprovedGeneralIds((prev) => [...prev, item.id])}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                  isApproved
                    ? 'bg-[#DCFCE7] text-[#15803D] cursor-default'
                    : 'bg-[#15803D] hover:bg-[#166534] text-white'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{isApproved ? 'Approved' : 'Approve'}</span>
              </button>
            </div>
          )
        })}
      </div>
    </AdminLayout>
  )
}

export function KeeperTasksPage() {
  const [snapshot, setSnapshot] = useState<AdminOperationalSnapshot | null>(null)
  const [completedIds, setCompletedIds] = useState<string[]>([])

  useEffect(() => {
    void fetchAdminOperationalData().then((data) => {
      setSnapshot(data)
      setCompletedIds(data.keeperTasks.filter((t) => t.status === 'Completed').map((t) => t.id))
    })
  }, [])

  const toggleTask = (id: string) => {
    setCompletedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))
  }

  return (
    <AdminLayout animals={snapshot?.animals ?? []}>
      <AdminSubpageHeader
        title="Keeper Tasks"
        subtitle="Daily husbandry, sanitization, and habitat calibration progress across all facilities."
        icon={<CheckSquare className="w-6 h-6 sm:w-7 sm:h-7" />}
        snapshot={snapshot}
      />

      <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-[0_1px_4px_rgba(15,23,42,0.03)] divide-y divide-[#F3F4F6]">
        {(snapshot?.keeperTasks ?? []).map((task) => {
          const done = completedIds.includes(task.id)
          return (
            <div key={task.id} className="p-4 sm:p-5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => toggleTask(task.id)}
                  aria-label={`Toggle ${task.title}`}
                  className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    done
                      ? 'bg-[#15803D] border-[#15803D] text-white'
                      : 'border-[#E5E7EB] bg-white hover:border-[#15803D]'
                  }`}
                >
                  {done && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                </button>
                <div className="min-w-0">
                  <p
                    className={`text-sm font-semibold ${
                      done ? 'line-through text-[#6B7280]' : 'text-[#1F2937]'
                    }`}
                  >
                    {task.title}
                  </p>
                  <p className="text-xs text-[#6B7280] mt-0.5">
                    {task.enclosureId} · {task.facility} · {task.assignee}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-xs">
                <span
                  className={`px-2.5 py-0.5 rounded-full font-bold ${
                    done
                      ? 'bg-[#DCFCE7] text-[#15803D]'
                      : task.priority === 'High'
                        ? 'bg-[#FEF9C3] text-[#A16207]'
                        : 'bg-[#F7F9F7] text-[#6B7280]'
                  }`}
                >
                  {done ? 'Completed' : task.status}
                </span>
                <span className="text-[#6B7280] tabular-nums">{task.dueTime}</span>
              </div>
            </div>
          )
        })}
      </div>
    </AdminLayout>
  )
}
