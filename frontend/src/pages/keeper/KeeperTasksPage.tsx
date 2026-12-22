import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Droplets,
  Pill,
  RefreshCw,
  Ruler,
  ShieldCheck,
  Sparkles,
  Utensils,
} from 'lucide-react'
import AdminLayout from '../../components/layout/AdminLayout'
import KeeperPageHeader from '../../components/keeper/KeeperPageHeader'
import { completeKeeperTask, fetchKeeperTasks } from '../../services/keeperService'
import type {
  KeeperTaskCategory,
  KeeperTaskRecord,
  KeeperTaskStatus,
  KeeperTasksSnapshot,
} from '../../types/keeper'

type StatusFilter = 'All' | KeeperTaskStatus

function getCategoryMeta(category: KeeperTaskCategory) {
  switch (category) {
    case 'Feeding':
      return {
        label: 'Feeding',
        icon: <Utensils className="w-3.5 h-3.5" />,
        badge: 'bg-[#ECFDF3] text-[#15803D] border-[#BBF7D0]',
      }
    case 'Supplement':
      return {
        label: 'Supplement',
        icon: <Pill className="w-3.5 h-3.5" />,
        badge: 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]',
      }
    case 'Disinfection':
      return {
        label: 'Disinfection',
        icon: <Sparkles className="w-3.5 h-3.5" />,
        badge: 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]',
      }
    case 'Measurement':
      return {
        label: 'Measurement',
        icon: <Ruler className="w-3.5 h-3.5" />,
        badge: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
      }
    default:
      return {
        label: 'Daily Care',
        icon: <Droplets className="w-3.5 h-3.5" />,
        badge: 'bg-[#F0FDF4] text-[#166534] border-[#DCFCE7]',
      }
  }
}

function getStatusBadge(status: KeeperTaskStatus) {
  if (status === 'Completed') {
    return 'bg-[#DCFCE7] text-[#15803D]'
  }
  if (status === 'Overdue') {
    return 'bg-[#FEE2E2] text-[#DC2626]'
  }
  return 'bg-[#FEF9C3] text-[#A16207]'
}

export default function KeeperTasksPage() {
  const [snapshot, setSnapshot] = useState<KeeperTasksSnapshot | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All')
  const [selectedEnclosure, setSelectedEnclosure] = useState<string>('ALL')
  const [completingKey, setCompletingKey] = useState<string | null>(null)
  const [feedback, setFeedback] = useState<string | null>(null)

  const loadTasks = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await fetchKeeperTasks()
      setSnapshot(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assigned tasks.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void fetchKeeperTasks()
      .then((data) => {
        if (active) setSnapshot(data)
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load assigned tasks.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleCompleteTask = async (task: KeeperTaskRecord) => {
    if (task.status === 'Completed' || completingKey === task.taskKey) return
    setCompletingKey(task.taskKey)
    setFeedback(null)
    try {
      const res = await completeKeeperTask(task.taskKey)
      setFeedback(`Marked "${res.task.title}" completed by ${res.task.completedBy}.`)
      await loadTasks()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete task.')
    } finally {
      setCompletingKey(null)
    }
  }

  const filteredGroups = useMemo(() => {
    if (!snapshot) return []
    return snapshot.enclosureGroups
      .filter((g) => selectedEnclosure === 'ALL' || g.enclosureId === selectedEnclosure)
      .map((g) => ({
        ...g,
        tasks: g.tasks.filter((t) => statusFilter === 'All' || t.status === statusFilter),
      }))
      .filter((g) => g.tasks.length > 0)
  }, [snapshot, selectedEnclosure, statusFilter])

  const summary = snapshot?.summary ?? { total: 0, pending: 0, completed: 0, overdue: 0 }

  return (
    <AdminLayout>
      <KeeperPageHeader
        showGreeting
        subtitle="Today's care, feeding, and maintenance tasks grouped by your assigned enclosures."
        icon={<ClipboardList className="w-5 h-5" />}
        rightAction={
          <button
            type="button"
            onClick={() => void loadTasks()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#E5ECE6] text-xs font-semibold text-[#1F2937] hover:bg-[#F0FDF4] hover:text-[#15803D] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Compact 3-Card Status Summary */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-5">
        <div className="bg-white rounded-2xl border border-[#E5ECE6] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7280]">Pending</span>
            <span className="w-7 h-7 rounded-lg bg-[#FEF9C3] text-[#A16207] flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl sm:text-[28px] font-extrabold text-[#111827] mt-1.5 tabular-nums">
            {summary.pending}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5ECE6] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7280]">Completed</span>
            <span className="w-7 h-7 rounded-lg bg-[#DCFCE7] text-[#15803D] flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl sm:text-[28px] font-extrabold text-[#15803D] mt-1.5 tabular-nums">
            {summary.completed}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E5ECE6] p-4 shadow-[0_1px_3px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#6B7280]">Overdue</span>
            <span className="w-7 h-7 rounded-lg bg-[#FEE2E2] text-[#DC2626] flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl sm:text-[28px] font-extrabold text-[#DC2626] mt-1.5 tabular-nums">
            {summary.overdue}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', 'Pending', 'Completed', 'Overdue'] as StatusFilter[]).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                statusFilter === st
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'bg-white border border-[#E5ECE6] text-[#374151] hover:bg-[#F0FDF4] hover:text-[#15803D]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by enclosure"
          value={selectedEnclosure}
          onChange={(e) => setSelectedEnclosure(e.target.value)}
          className="px-3.5 py-2 rounded-xl bg-white border border-[#E5ECE6] text-xs font-semibold text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#15803D]/25"
        >
          <option value="ALL">All Assigned Enclosures ({snapshot?.enclosureGroups.length ?? 0})</option>
          {(snapshot?.enclosureGroups ?? []).map((group) => (
            <option key={group.enclosureId} value={group.enclosureId}>
              {group.enclosureId} · {group.enclosureName}
            </option>
          ))}
        </select>
      </div>

      {feedback && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#ECFDF3] border border-[#BBF7D0] text-xs sm:text-sm font-semibold text-[#15803D] flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0" />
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

      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs sm:text-sm font-semibold text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Enclosure-Grouped Task Cards */}
      {loading && !snapshot ? (
        <div className="bg-white rounded-2xl border border-[#E5ECE6] p-8 text-center text-sm text-[#6B7280]">
          Loading today&apos;s enclosure tasks...
        </div>
      ) : filteredGroups.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E5ECE6] p-8 text-center">
          <CheckCircle2 className="w-8 h-8 text-[#15803D] mx-auto mb-2" />
          <p className="text-sm font-bold text-[#1F2937]">No tasks match this filter</p>
          <p className="text-xs text-[#6B7280] mt-1">
            Switch filters or check back after Admin updates care templates.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredGroups.map((group) => {
            const pct =
              group.totalCount > 0
                ? Math.round((group.completedCount / group.totalCount) * 100)
                : 0
            return (
              <section
                key={group.enclosureId}
                className="bg-white rounded-2xl border border-[#E5ECE6] shadow-[0_1px_4px_rgba(15,23,42,0.03)] overflow-hidden"
              >
                {/* Enclosure Group Header */}
                <div className="px-4 sm:px-5 py-3.5 bg-[#FAFBF9] border-b border-[#EAECE8] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={group.enclosureImage}
                      alt={group.enclosureName}
                      className="w-11 h-11 rounded-xl object-cover border border-[#E5ECE6] shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2 py-0.5 rounded-md bg-[#DCFCE7] text-[#15803D] font-mono text-[11px] font-bold">
                          {group.enclosureId}
                        </span>
                        <h2 className="text-[15px] font-bold text-[#111827] truncate">
                          {group.enclosureName}
                        </h2>
                      </div>
                      <p className="text-xs text-[#6B7280] mt-0.5 truncate">
                        {group.speciesNames.join(', ')} · {group.totalAnimals}{' '}
                        {group.totalAnimals === 1 ? 'animal' : 'animals'} · {group.facilityName}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="w-24 h-2 rounded-full bg-[#E5ECE6] overflow-hidden">
                      <div
                        className="h-full bg-[#15803D] rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-[#15803D] tabular-nums">
                      {group.completedCount}/{group.totalCount} done
                    </span>
                  </div>
                </div>

                {/* Grouped Tasks List */}
                <div className="divide-y divide-[#F3F4F6]">
                  {group.tasks.map((task) => {
                    const cat = getCategoryMeta(task.category)
                    const isDone = task.status === 'Completed'
                    const isBusy = completingKey === task.taskKey

                    return (
                      <div
                        key={task.taskKey}
                        className={`px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                          isDone ? 'bg-[#FAFDFB]' : 'hover:bg-[#FAFBF9]'
                        }`}
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <button
                            type="button"
                            disabled={isDone || isBusy}
                            onClick={() => void handleCompleteTask(task)}
                            aria-label={`Complete ${task.title}`}
                            className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                              isDone
                                ? 'bg-[#15803D] border-[#15803D] text-white cursor-default'
                                : 'border-[#CBD5E1] bg-white hover:border-[#15803D] hover:bg-[#ECFDF3]'
                            }`}
                          >
                            {isDone && <Check className="w-3.5 h-3.5 stroke-[2.8]" />}
                          </button>

                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`text-sm font-bold ${
                                  isDone ? 'line-through text-[#6B7280]' : 'text-[#111827]'
                                }`}
                              >
                                {task.title}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-semibold ${cat.badge}`}
                              >
                                {cat.icon}
                                {cat.label}
                              </span>
                              {task.ageGroup !== 'All Ages' && (
                                <span className="px-2 py-0.5 rounded-md bg-[#F3F4F6] text-[#374151] text-[11px] font-semibold">
                                  {task.ageGroup} · {task.animalCount}{' '}
                                  {task.animalCount === 1 ? 'animal' : 'animals'}
                                </span>
                              )}
                            </div>

                            <p className="text-xs text-[#4B5563] mt-0.5">{task.subtitle}</p>

                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] text-[#6B7280]">
                              <span className="font-semibold text-[#15803D]">
                                {task.scheduleLabel}
                              </span>
                              <span className="tabular-nums">Due {task.dueTime}</span>
                              {isDone && task.completedBy && (
                                <span className="text-[#15803D] font-medium">
                                  Completed by {task.completedBy} · {task.completedAt}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 sm:shrink-0 pl-9 sm:pl-0">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${getStatusBadge(
                              task.status,
                            )}`}
                          >
                            {task.status}
                          </span>
                          {!isDone && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleCompleteTask(task)}
                              className="px-3.5 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] disabled:opacity-60 text-white text-xs font-bold transition-colors"
                            >
                              {isBusy ? 'Saving...' : 'Mark Done'}
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      )}
    </AdminLayout>
  )
}
