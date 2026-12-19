import { useMemo, useState } from 'react'
import {
  BarChart3,
  BookOpenCheck,
  Box,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  Egg,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react'
import type {
  BreedingCycleRecord,
  BreedingCycleStage,
  BreedingForecastSummary,
  BreedingPairRecord,
  SelectableScheduleAnimal,
} from '../../../../types/healthBreeding'
import {
  formatBreedingDate,
  getPairStatusBadgeClass,
  getReadinessBadgeClass,
} from './breedingBadges'
import {
  CheckReadinessModal,
  CompleteCycleModal,
  CreatePairModal,
  RecordProgressModal,
  StartCycleModal,
} from './BreedingActionModals'
import { CompletedCycleDetailModal, SupplyForecastModal } from './BreedingModals'
import RegisterHatchlingsModal from './RegisterHatchlingsModal'

type BreedingSubTab = 'pairs' | 'active' | 'completed'

type ActiveModalState =
  | { kind: 'none' }
  | { kind: 'createPair' }
  | { kind: 'checkReadiness'; pairId?: string }
  | { kind: 'startCycle'; pairId?: string }
  | { kind: 'recordProgress'; cycleId?: string; step?: BreedingCycleStage }
  | { kind: 'completeCycle'; cycleId?: string }
  | { kind: 'supplyForecast' }
  | { kind: 'cycleDetail'; cycle: BreedingCycleRecord }
  | { kind: 'registerHatchlings'; cycle: BreedingCycleRecord }

interface BreedingManagementTabProps {
  pairs: BreedingPairRecord[]
  cycles: BreedingCycleRecord[]
  forecast: BreedingForecastSummary
  selectableAnimals: SelectableScheduleAnimal[]
  speciesOptions: string[]
  enclosures: Array<{ id: string; name: string; facilityId: string }>
  search: string
  onRefresh: (message: string) => Promise<void>
}

export default function BreedingManagementTab({
  pairs,
  cycles,
  forecast,
  selectableAnimals,
  speciesOptions,
  enclosures,
  search,
  onRefresh,
}: BreedingManagementTabProps) {
  const [subTab, setSubTab] = useState<BreedingSubTab>('pairs')
  const [modal, setModal] = useState<ActiveModalState>({ kind: 'none' })

  const query = search.trim().toLowerCase()

  const filteredPairs = useMemo(() => {
    if (!query) return pairs
    return pairs.filter((pair) =>
      [
        pair.pairCode,
        pair.species,
        pair.maleId,
        pair.femaleId,
        pair.readiness,
        pair.status,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query),
    )
  }, [pairs, query])

  const activeCycles = useMemo(() => {
    const list = cycles.filter((c) => c.lifecycleStatus === 'Active')
    if (!query) return list
    return list.filter((c) =>
      [c.id, c.pairCode, c.species, c.stage, c.cycleName]
        .join(' ')
        .toLowerCase()
        .includes(query),
    )
  }, [cycles, query])

  const completedCycles = useMemo(() => {
    const list = cycles.filter((c) => c.lifecycleStatus === 'Completed')
    if (!query) return list
    return list.filter((c) =>
      [c.id, c.pairCode, c.species, c.cycleName]
        .join(' ')
        .toLowerCase()
        .includes(query),
    )
  }, [cycles, query])

  const closeModal = () => setModal({ kind: 'none' })

  return (
    <div className="space-y-4">
      {/* Side-by-side Upper Layout on Desktop, stacked vertically on Mobile */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left: 3 Navigation Tabs + Single Active Table */}
        <div className="xl:col-span-8 space-y-3 min-w-0">
          {/* 3 Navigation Tabs */}
          <div
            role="tablist"
            aria-label="Breeding management tables"
            className="grid grid-cols-3 rounded-xl bg-white border border-stone-200/90 p-0.5 shadow-2xs overflow-hidden"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'pairs'}
              onClick={() => setSubTab('pairs')}
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                subTab === 'pairs'
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'text-stone-800 hover:bg-stone-50'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span className="truncate">Breeding Pairs</span>
              <span
                className={`hidden sm:inline-flex px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  subTab === 'pairs'
                    ? 'bg-white/20 text-white'
                    : 'bg-stone-100 text-stone-600'
                }`}
              >
                {pairs.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'active'}
              onClick={() => setSubTab('active')}
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                subTab === 'active'
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'text-stone-800 hover:bg-stone-50'
              }`}
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span className="truncate">Active Cycles</span>
              <span
                className={`hidden sm:inline-flex px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  subTab === 'active'
                    ? 'bg-white/20 text-white'
                    : 'bg-stone-100 text-stone-600'
                }`}
              >
                {cycles.filter((c) => c.lifecycleStatus === 'Active').length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'completed'}
              onClick={() => setSubTab('completed')}
              className={`inline-flex items-center justify-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                subTab === 'completed'
                  ? 'bg-[#15803D] text-white shadow-xs'
                  : 'text-stone-800 hover:bg-stone-50'
              }`}
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span className="truncate">Completed Cycles</span>
              <span
                className={`hidden sm:inline-flex px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                  subTab === 'completed'
                    ? 'bg-white/20 text-white'
                    : 'bg-stone-100 text-stone-600'
                }`}
              >
                {cycles.filter((c) => c.lifecycleStatus === 'Completed').length}
              </span>
            </button>
          </div>

          {/* A. BREEDING PAIRS TABLE */}
          {subTab === 'pairs' && (
            <section className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
              <div className="px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#15803D] shrink-0" />
                  <h2 className="font-sora text-base sm:text-lg font-extrabold text-stone-900">
                    Breeding Pairs
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setModal({ kind: 'createPair' })}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create Breeding Pair</span>
                </button>
              </div>

              {filteredPairs.length === 0 ? (
                <div className="px-5 py-8 text-center border-t border-stone-100 text-xs text-stone-500">
                  No breeding pairs match your search.
                </div>
              ) : (
                <>
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="bg-[#DCFCE7] border-y border-[#BBF7D0] text-xs font-bold text-stone-900">
                          <th className="py-2 pl-4 pr-2 w-12">
                            <span className="sr-only">Species Photo</span>
                          </th>
                          <th className="py-2 px-2.5">Pair ID</th>
                          <th className="py-2 px-2.5">Species</th>
                          <th className="py-2 px-2.5">Male</th>
                          <th className="py-2 px-2.5">Female</th>
                          <th className="py-2 px-2.5 text-center">Readiness</th>
                          <th className="py-2 px-2.5 text-center">Status</th>
                          <th className="py-2 pr-4 pl-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-xs sm:text-[13px]">
                        {filteredPairs.map((pair) => {
                          const canStartCycle =
                            pair.readiness !== 'Not Ready' &&
                            pair.readiness !== 'Insufficient Data' &&
                            pair.status !== 'Completed'
                          return (
                            <tr
                              key={pair.id}
                              className="hover:bg-stone-50/75 transition-colors"
                            >
                              <td className="py-2.5 pl-4 pr-2">
                                <img
                                  src={pair.maleImage}
                                  alt={pair.species}
                                  className="w-11 h-7 rounded-md object-cover border border-stone-200 bg-stone-100"
                                />
                              </td>
                              <td className="py-2.5 px-2.5 font-bold text-stone-900 tabular-nums whitespace-nowrap">
                                {pair.pairCode}
                              </td>
                              <td className="py-2.5 px-2.5 font-medium text-stone-800 whitespace-nowrap">
                                {pair.species}
                              </td>
                              <td className="py-2.5 px-2.5 font-medium text-stone-800 whitespace-nowrap tabular-nums">
                                {pair.maleId}
                              </td>
                              <td className="py-2.5 px-2.5 font-medium text-stone-800 whitespace-nowrap tabular-nums">
                                {pair.femaleId}
                              </td>
                              <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getReadinessBadgeClass(pair.readiness)}`}
                                >
                                  {pair.readiness}
                                </span>
                              </td>
                              <td className="py-2.5 px-2.5 text-center whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getPairStatusBadgeClass(pair.status)}`}
                                >
                                  {pair.status}
                                </span>
                              </td>
                              <td className="py-2.5 pr-4 pl-2 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setModal({ kind: 'checkReadiness', pairId: pair.id })
                                    }
                                    className="px-2.5 py-1 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold transition-colors"
                                  >
                                    Check Readiness
                                  </button>
                                  {canStartCycle && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setModal({ kind: 'startCycle', pairId: pair.id })
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-[11px] font-semibold transition-colors"
                                    >
                                      Start Cycle
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="md:hidden divide-y divide-stone-100 border-t border-stone-100">
                    {filteredPairs.map((pair) => {
                      const canStartCycle =
                        pair.readiness !== 'Not Ready' &&
                        pair.readiness !== 'Insufficient Data' &&
                        pair.status !== 'Completed'
                      return (
                        <div key={pair.id} className="p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <img
                                src={pair.maleImage}
                                alt={pair.species}
                                className="w-11 h-9 rounded-lg object-cover border border-stone-200 shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-sora text-xs font-extrabold text-stone-900">
                                    {pair.pairCode}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getReadinessBadgeClass(pair.readiness)}`}
                                  >
                                    {pair.readiness}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${getPairStatusBadgeClass(pair.status)}`}
                                  >
                                    {pair.status}
                                  </span>
                                </div>
                                <p className="text-xs text-stone-700 truncate mt-0.5">
                                  {pair.species} · ♂ {pair.maleId} × ♀ {pair.femaleId}
                                </p>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ kind: 'checkReadiness', pairId: pair.id })
                              }
                              className="flex-1 py-1.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] text-xs font-bold"
                            >
                              Check Readiness
                            </button>
                            {canStartCycle && (
                              <button
                                type="button"
                                onClick={() =>
                                  setModal({ kind: 'startCycle', pairId: pair.id })
                                }
                                className="flex-1 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold"
                              >
                                Start Cycle
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </section>
          )}

          {/* B. ACTIVE CYCLES TABLE */}
          {subTab === 'active' && (
            <section className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
              <div className="px-4 py-3 sm:px-5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <RefreshCw className="w-5 h-5 text-[#15803D] shrink-0" />
                  <h2 className="font-sora text-base sm:text-lg font-extrabold text-stone-900">
                    Active Cycles <span className="text-sm font-semibold text-stone-500">(Ongoing)</span>
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setModal({ kind: 'startCycle' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-xs font-semibold shadow-xs transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Start Cycle</span>
                </button>
              </div>

              {activeCycles.length === 0 ? (
                <div className="px-5 py-8 border-t border-stone-100 text-xs text-stone-500 text-center">
                  No active breeding cycles match your filter.
                </div>
              ) : (
                <>
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="bg-[#DCFCE7] border-y border-[#BBF7D0] text-xs font-bold text-stone-900">
                          <th className="py-2 pl-4 pr-2">Cycle ID</th>
                          <th className="py-2 px-2">Pair</th>
                          <th className="py-2 px-2">Species</th>
                          <th className="py-2 px-2">Stage</th>
                          <th className="py-2 px-2">Progress</th>
                          <th className="py-2 px-2">Expected Hatch</th>
                          <th className="py-2 pr-4 pl-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-xs">
                        {activeCycles.map((cycle) => {
                          const hasHatchlingsToRegister =
                            (cycle.hatchedCount ?? 0) > cycle.registeredHatchlingIds.length
                          return (
                            <tr key={cycle.id} className="hover:bg-stone-50/75 transition-colors">
                              <td className="py-2.5 pl-4 pr-2 font-bold text-stone-900 tabular-nums whitespace-nowrap">
                                {cycle.id}
                              </td>
                              <td className="py-2.5 px-2 font-semibold text-stone-800 whitespace-nowrap">
                                {cycle.pairCode}
                              </td>
                              <td className="py-2.5 px-2 text-stone-800 whitespace-nowrap">
                                {cycle.species}
                              </td>
                              <td className="py-2.5 px-2 whitespace-nowrap">
                                <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[11px] font-bold">
                                  {cycle.stage}
                                </span>
                              </td>
                              <td className="py-2.5 px-2 whitespace-nowrap">
                                <div className="flex items-center gap-2">
                                  <div className="w-16 h-2 rounded-full bg-stone-200 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-[#15803D]"
                                      style={{ width: `${cycle.progressPercent}%` }}
                                    />
                                  </div>
                                  <span className="text-[11px] font-bold text-stone-700 tabular-nums">
                                    {cycle.progressPercent}%
                                  </span>
                                </div>
                              </td>
                              <td className="py-2.5 px-2 text-stone-700 whitespace-nowrap tabular-nums">
                                {formatBreedingDate(cycle.expectedHatchDate)}
                              </td>
                              <td className="py-2.5 pr-4 pl-2 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setModal({ kind: 'recordProgress', cycleId: cycle.id })
                                    }
                                    className="px-2.5 py-1 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] hover:bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold"
                                  >
                                    Record Progress
                                  </button>
                                  {hasHatchlingsToRegister && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setModal({ kind: 'registerHatchlings', cycle })
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#BBF7D0] bg-white hover:bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold"
                                    >
                                      <Egg className="w-3 h-3" />
                                      <span>Hatchlings</span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setModal({ kind: 'completeCycle', cycleId: cycle.id })
                                    }
                                    className="px-2.5 py-1 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-[11px] font-semibold"
                                  >
                                    Complete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="md:hidden divide-y divide-stone-100 border-t border-stone-100">
                    {activeCycles.map((cycle) => {
                      const hasHatchlingsToRegister =
                        (cycle.hatchedCount ?? 0) > cycle.registeredHatchlingIds.length
                      return (
                        <div key={cycle.id} className="p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-sora text-xs font-extrabold text-stone-900">
                                  {cycle.id} · {cycle.pairCode}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[10px] font-bold">
                                  {cycle.stage} ({cycle.progressPercent}%)
                                </span>
                              </div>
                              <p className="text-xs text-stone-600 mt-0.5">
                                {cycle.species} · Est. Hatch:{' '}
                                {formatBreedingDate(cycle.expectedHatchDate)}
                              </p>
                            </div>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ kind: 'recordProgress', cycleId: cycle.id })
                              }
                              className="flex-1 py-1.5 rounded-lg border border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] text-xs font-bold"
                            >
                              Record Progress
                            </button>
                            {hasHatchlingsToRegister && (
                              <button
                                type="button"
                                onClick={() =>
                                  setModal({ kind: 'registerHatchlings', cycle })
                                }
                                className="px-3 py-1.5 rounded-lg border border-[#BBF7D0] bg-white text-[#15803D] text-xs font-bold"
                              >
                                Register Hatchlings
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                setModal({ kind: 'completeCycle', cycleId: cycle.id })
                              }
                              className="flex-1 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold"
                            >
                              Complete
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </section>
          )}

          {/* C. COMPLETED CYCLES TABLE */}
          {subTab === 'completed' && (
            <section className="bg-white rounded-2xl border border-stone-200/80 shadow-xs overflow-hidden">
              <div className="px-4 py-3 sm:px-5 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-[#15803D] shrink-0" />
                <h2 className="font-sora text-base sm:text-lg font-extrabold text-stone-900">
                  Completed Cycles
                </h2>
              </div>

              {completedCycles.length === 0 ? (
                <div className="px-5 py-8 border-t border-stone-100 text-xs text-stone-500 text-center">
                  No completed breeding cycles match your filter.
                </div>
              ) : (
                <>
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full border-collapse text-left">
                      <thead>
                        <tr className="bg-[#DCFCE7] border-y border-[#BBF7D0] text-xs font-bold text-stone-900">
                          <th className="py-2 pl-4 pr-2">Cycle ID</th>
                          <th className="py-2 px-2">Pair</th>
                          <th className="py-2 px-2">Species</th>
                          <th className="py-2 px-2 text-center">Eggs / Litter</th>
                          <th className="py-2 px-2 text-center">Hatched</th>
                          <th className="py-2 px-2 text-center">Unsuccessful</th>
                          <th className="py-2 px-2 text-center">Hatch Rate</th>
                          <th className="py-2 px-2">Completed</th>
                          <th className="py-2 pr-4 pl-2 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-100 text-xs">
                        {completedCycles.map((cycle) => {
                          const remainingHatchlings = Math.max(
                            0,
                            (cycle.hatchedCount ?? 0) - cycle.registeredHatchlingIds.length,
                          )
                          return (
                            <tr key={cycle.id} className="hover:bg-stone-50/75 transition-colors">
                              <td className="py-2.5 pl-4 pr-2 font-bold text-stone-900 tabular-nums whitespace-nowrap">
                                {cycle.id}
                              </td>
                              <td className="py-2.5 px-2 font-semibold text-stone-800 whitespace-nowrap">
                                {cycle.pairCode}
                              </td>
                              <td className="py-2.5 px-2 text-stone-800 whitespace-nowrap">
                                {cycle.species}
                              </td>
                              <td className="py-2.5 px-2 text-center font-semibold text-stone-800 tabular-nums">
                                {cycle.totalEggs ?? cycle.eggsLaid ?? '—'}
                              </td>
                              <td className="py-2.5 px-2 text-center font-semibold text-stone-800 tabular-nums">
                                {cycle.hatchedCount ?? '—'}
                              </td>
                              <td className="py-2.5 px-2 text-center font-semibold text-stone-800 tabular-nums">
                                {cycle.notHatchedCount ?? '—'}
                              </td>
                              <td className="py-2.5 px-2 text-center whitespace-nowrap">
                                <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold tabular-nums">
                                  {cycle.hatchRatePercent !== null
                                    ? `${cycle.hatchRatePercent}%`
                                    : '—'}
                                </span>
                              </td>
                              <td className="py-2.5 px-2 text-stone-700 whitespace-nowrap tabular-nums">
                                {formatBreedingDate(cycle.dateCompleted)}
                              </td>
                              <td className="py-2.5 pr-4 pl-2 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  {remainingHatchlings > 0 && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setModal({ kind: 'registerHatchlings', cycle })
                                      }
                                      className="px-2.5 py-1 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-[11px] font-semibold"
                                    >
                                      Register ({remainingHatchlings})
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setModal({ kind: 'cycleDetail', cycle })}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-stone-200 hover:bg-stone-50 text-stone-700 text-[11px] font-bold"
                                  >
                                    <span>View</span>
                                    <ChevronRight className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="md:hidden divide-y divide-stone-100 border-t border-stone-100">
                    {completedCycles.map((cycle) => {
                      const remainingHatchlings = Math.max(
                        0,
                        (cycle.hatchedCount ?? 0) - cycle.registeredHatchlingIds.length,
                      )
                      return (
                        <div key={cycle.id} className="p-3.5 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="font-sora text-xs font-extrabold text-stone-900">
                                  {cycle.id} · {cycle.pairCode}
                                </span>
                                <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-[10px] font-bold">
                                  {cycle.hatchRatePercent !== null
                                    ? `${cycle.hatchRatePercent}%`
                                    : 'Completed'}
                                </span>
                              </div>
                              <p className="text-xs text-stone-600 mt-0.5">
                                {cycle.species} · {cycle.hatchedCount ?? 0}/{cycle.totalEggs ?? 0}{' '}
                                hatched · {formatBreedingDate(cycle.dateCompleted)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            {remainingHatchlings > 0 && (
                              <button
                                type="button"
                                onClick={() => setModal({ kind: 'registerHatchlings', cycle })}
                                className="flex-1 py-1.5 rounded-lg bg-[#15803D] text-white text-xs font-semibold"
                              >
                                Register Hatchlings ({remainingHatchlings})
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setModal({ kind: 'cycleDetail', cycle })}
                              className="flex-1 py-1.5 rounded-lg border border-stone-200 text-stone-700 text-xs font-bold"
                            >
                              View Summary
                            </button>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </>
              )}
            </section>
          )}
        </div>

        {/* Right: Breeding Forecast Panel (Estimated Only) */}
        <aside
          aria-label="Breeding forecast estimates"
          className="xl:col-span-4 bg-white rounded-2xl border border-stone-200/80 shadow-xs p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-[#15803D] shrink-0" />
              <h2 className="font-sora text-base sm:text-lg font-extrabold text-stone-900">
                Breeding Forecast
              </h2>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-stone-100 text-stone-600 text-[10px] font-bold">
              Estimate Only
            </span>
          </div>

          <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Calendar className="w-5 h-5 text-[#15803D] shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-stone-900 truncate">
                Expected Hatchings
              </span>
            </div>
            <span className="font-sora text-lg font-extrabold text-stone-900 tabular-nums shrink-0">
              {forecast.expectedHatchingsCount}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setModal({ kind: 'supplyForecast' })}
            className="w-full text-left rounded-xl bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-[#BBF7D0] px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <Box className="w-5 h-5 text-[#15803D] shrink-0" />
              <div className="min-w-0">
                <span className="block text-xs sm:text-sm font-bold text-stone-900">
                  Supply Forecast
                </span>
                <span className="block text-[11px] text-stone-600 truncate">
                  {forecast.supplyForecastSummary}
                </span>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-stone-700 shrink-0" />
          </button>

          <div className="rounded-xl bg-[#F0FDF4] border border-[#BBF7D0] px-3.5 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Calendar className="w-5 h-5 text-[#15803D] shrink-0" />
              <div className="min-w-0">
                <span className="block text-xs sm:text-sm font-bold text-stone-900">
                  Upcoming Hatch (Nearest)
                </span>
                <span className="block text-[11px] text-stone-600 truncate">
                  {forecast.nearestUpcomingHatch
                    ? `${forecast.nearestUpcomingHatch.pairCode} (${forecast.nearestUpcomingHatch.species})`
                    : 'No active hatch window'}
                </span>
              </div>
            </div>
            <span className="font-sora text-xs sm:text-sm font-extrabold text-stone-900 whitespace-nowrap shrink-0 tabular-nums">
              {forecast.nearestUpcomingHatch
                ? formatBreedingDate(forecast.nearestUpcomingHatch.expectedHatchDate)
                : '—'}
            </span>
          </div>
        </aside>
      </div>

      {/* D. Compact Visual Guide: Simplified Breeding Flow (opens modals sequentially when needed) */}
      <section
        aria-label="Simplified breeding workflow guide"
        className="rounded-2xl bg-[#DCFCE7] border border-[#BBF7D0] shadow-2xs flex flex-col xl:flex-row items-stretch overflow-hidden"
      >
        <div className="bg-[#15803D] text-white font-sora font-extrabold text-xs sm:text-sm px-4 py-2.5 flex items-center justify-between xl:justify-center gap-2 shrink-0 xl:rounded-r-xl">
          <span className="leading-tight">
            Simplified
            <br className="hidden xl:inline" /> Breeding Flow
          </span>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </div>

        <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[#BBF7D0]/70 lg:divide-x-0">
          {[
            {
              num: 1,
              title: 'Create Pair',
              sub: 'Select male & female',
              icon: Plus,
              action: () => setModal({ kind: 'createPair' }),
            },
            {
              num: 2,
              title: 'Check Readiness',
              sub: 'Evaluate suitability',
              icon: ClipboardCheck,
              action: () => setModal({ kind: 'checkReadiness' }),
            },
            {
              num: 3,
              title: 'Start Cycle',
              sub: 'Record breeding date',
              icon: ClipboardList,
              action: () => setModal({ kind: 'startCycle' }),
            },
            {
              num: 4,
              title: 'Record Progress',
              sub: 'Eggs → Incubation → Hatch',
              icon: RefreshCw,
              action: () => setModal({ kind: 'recordProgress' }),
            },
            {
              num: 5,
              title: 'Complete Cycle',
              sub: 'Finalize results',
              icon: BookOpenCheck,
              action: () => setModal({ kind: 'completeCycle' }),
            },
          ].map((step, idx) => (
            <button
              key={step.num}
              type="button"
              onClick={step.action}
              className="flex items-center justify-between gap-2 px-3 py-2.5 text-left hover:bg-[#DCFCE7]/80 transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-full bg-[#15803D] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                  {step.num}
                </span>
                <div className="min-w-0">
                  <span className="block font-sora text-xs font-extrabold text-stone-900 truncate">
                    {step.title}
                  </span>
                  <span className="block text-[10px] text-stone-700 truncate">{step.sub}</span>
                </div>
              </div>
              {idx < 4 && (
                <ChevronRight className="hidden lg:block w-4 h-4 text-stone-500 shrink-0" />
              )}
            </button>
          ))}
        </div>
      </section>

      {/* ON-DEMAND WORKFLOW MODALS */}
      {modal.kind === 'createPair' && (
        <CreatePairModal
          selectableAnimals={selectableAnimals}
          speciesOptions={speciesOptions}
          onClose={closeModal}
          onCreated={async (pair) => {
            setSubTab('pairs')
            await onRefresh(`Created pair ${pair.pairCode} (${pair.readiness}).`)
          }}
        />
      )}

      {modal.kind === 'checkReadiness' && (
        <CheckReadinessModal
          pairs={pairs}
          initialPairId={modal.pairId}
          onClose={closeModal}
          onSaved={async (pair) => {
            await onRefresh(`Readiness for ${pair.pairCode} updated to "${pair.readiness}".`)
          }}
        />
      )}

      {modal.kind === 'startCycle' && (
        <StartCycleModal
          pairs={pairs}
          initialPairId={modal.pairId}
          onClose={closeModal}
          onOpenCheckReadiness={(pairId) =>
            setModal({ kind: 'checkReadiness', pairId })
          }
          onStarted={async (cycle) => {
            setSubTab('active')
            await onRefresh(`Started breeding cycle ${cycle.id} for ${cycle.pairCode}.`)
          }}
        />
      )}

      {modal.kind === 'recordProgress' && (
        <RecordProgressModal
          cycles={cycles}
          initialCycleId={modal.cycleId}
          initialStep={modal.step}
          onClose={closeModal}
          onOpenRegisterHatchlings={(cycle) =>
            setModal({ kind: 'registerHatchlings', cycle })
          }
          onSaved={async (cycle) => {
            setSubTab('active')
            await onRefresh(`Saved progress for cycle ${cycle.id} (${cycle.stage}).`)
          }}
        />
      )}

      {modal.kind === 'completeCycle' && (
        <CompleteCycleModal
          cycles={cycles}
          initialCycleId={modal.cycleId}
          onClose={closeModal}
          onRecordResultsFirst={(cycleId) =>
            setModal({ kind: 'recordProgress', cycleId, step: 'Hatch' })
          }
          onCompleted={async (cycle) => {
            setSubTab('completed')
            await onRefresh(`Completed breeding cycle ${cycle.id}.`)
          }}
        />
      )}

      {modal.kind === 'supplyForecast' && (
        <SupplyForecastModal forecast={forecast} onClose={closeModal} />
      )}

      {modal.kind === 'cycleDetail' && (
        <CompletedCycleDetailModal
          cycle={modal.cycle}
          onClose={closeModal}
          onOpenRegisterHatchlings={(cycle) =>
            setModal({ kind: 'registerHatchlings', cycle })
          }
        />
      )}

      {modal.kind === 'registerHatchlings' && (
        <RegisterHatchlingsModal
          cycle={modal.cycle}
          enclosures={enclosures}
          onClose={closeModal}
          onRegistered={async (hatchlings, updatedCycle) => {
            await onRefresh(
              `Registered ${hatchlings.length} individual hatchling${hatchlings.length === 1 ? '' : 's'} (${hatchlings.map((h) => h.id).join(', ')}) linked to ${updatedCycle.maleId} × ${updatedCycle.femaleId}.`,
            )
          }}
        />
      )}
    </div>
  )
}
