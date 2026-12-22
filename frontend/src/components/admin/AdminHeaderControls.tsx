import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Bell,
  CheckCircle2,
  LogOut,
  QrCode,
  Settings,
  ShieldCheck,
  User,
  UserCircle2,
  X,
} from 'lucide-react'
import {
  baselineEnclosures,
  baselineFacilities,
  baselineInventoryAlerts,
  getBaselineGeneralApprovals,
} from '../../data/adminOpsData'
import type { AnimalRecord } from '../../types/veterinary'

export interface AdminAlertPreview {
  id: string
  title: string
  detail: string
  badge: string
  href: string
}

interface AdminHeaderActionsProps {
  compact?: boolean
  variant?: 'default' | 'minimal'
  alertCount?: number
  alerts?: AdminAlertPreview[]
  animals?: AnimalRecord[]
  onSelectLookup?: (target: { kind: 'animal' | 'enclosure' | 'facility'; id: string }) => void
}

export function AdminHeaderActions({
  compact = false,
  variant = 'default',
  alertCount,
  alerts,
  animals = [],
  onSelectLookup,
}: AdminHeaderActionsProps) {
  const navigate = useNavigate()
  const [qrOpen, setQrOpen] = useState(false)
  const [qrInput, setQrInput] = useState('')
  const [qrError, setQrError] = useState<string | null>(null)

  const [notifOpen, setNotifOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [profileModal, setProfileModal] = useState<'profile' | 'settings' | null>(null)
  const [digestNotifications, setDigestNotifications] = useState(true)

  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setNotifOpen(false)
        setProfileOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    return () => document.removeEventListener('mousedown', handleOutsideClick)
  }, [])

  const fallbackAlerts: AdminAlertPreview[] = [
    ...getBaselineGeneralApprovals()
      .slice(0, 2)
      .map((a) => ({
        id: a.id,
        title: a.title,
        detail: a.details,
        badge: a.priority,
        href: '/admin/approvals',
      })),
    ...baselineInventoryAlerts.slice(0, 2).map((inv) => ({
      id: inv.id,
      title: `Low Stock: ${inv.name}`,
      detail: `${inv.currentStock} left (reorder at ${inv.threshold})`,
      badge: inv.severity,
      href: '/admin/inventory',
    })),
  ]

  const effectiveAlerts = alerts && alerts.length > 0 ? alerts : fallbackAlerts
  const effectiveAlertCount = alertCount ?? effectiveAlerts.length

  const handleQrLookup = async (rawCode: string) => {
    const trimmed = rawCode.trim()
    if (!trimmed) {
      setQrError('Enter an Animal, Enclosure, or Facility ID (e.g. ANM-108 or ENC-001).')
      return
    }

    let normalized = trimmed.toUpperCase()
    if (trimmed.startsWith('{')) {
      try {
        const parsed = JSON.parse(trimmed) as { enclosureId?: string; facilityId?: string }
        if (parsed.enclosureId) normalized = parsed.enclosureId.toUpperCase()
        else if (parsed.facilityId) normalized = parsed.facilityId.toUpperCase()
      } catch {
        // Fallback to raw code lookup
      }
    }

    const matchedAnimal = animals.find((a) => a.id.toUpperCase() === normalized)
    if (matchedAnimal) {
      setQrError(null)
      setQrOpen(false)
      setQrInput('')
      if (onSelectLookup) {
        onSelectLookup({ kind: 'animal', id: matchedAnimal.id })
      } else {
        navigate(`/admin/animals/${encodeURIComponent(matchedAnimal.id)}`)
      }
      return
    }

    // Try live admin animals endpoint so newly registered animals resolve from any screen
    try {
      const res = await fetch('/api/admin/animals')
      const contentType = res.headers.get('content-type') || ''
      if (res.ok && contentType.includes('application/json')) {
        const liveAnimals = (await res.json()) as Array<{ id: string }>
        const matchedLiveAnimal = Array.isArray(liveAnimals)
          ? liveAnimals.find((a) => a.id.toUpperCase() === normalized)
          : undefined
        if (matchedLiveAnimal) {
          setQrError(null)
          setQrOpen(false)
          setQrInput('')
          if (onSelectLookup) {
            onSelectLookup({ kind: 'animal', id: matchedLiveAnimal.id })
          } else {
            navigate(`/admin/animals/${encodeURIComponent(matchedLiveAnimal.id)}`)
          }
          return
        }
      }
    } catch {
      // Fall back to enclosures and facilities lookup
    }

    // Try live enclosures endpoint first so newly added enclosures resolve cleanly
    try {
      const res = await fetch('/api/enclosures')
      if (res.ok) {
        const liveEnclosures = (await res.json()) as Array<{ id: string; facilityId: string }>
        const matchedLiveEnc = Array.isArray(liveEnclosures)
          ? liveEnclosures.find((e) => e.id.toUpperCase() === normalized)
          : undefined
        if (matchedLiveEnc) {
          setQrError(null)
          setQrOpen(false)
          setQrInput('')
          if (onSelectLookup) {
            onSelectLookup({ kind: 'enclosure', id: matchedLiveEnc.id })
          } else {
            navigate(
              `/admin/facilities/${encodeURIComponent(matchedLiveEnc.facilityId)}?enclosure=${encodeURIComponent(matchedLiveEnc.id)}`,
            )
          }
          return
        }
      }
    } catch {
      // Fall back to baseline enclosures
    }

    const matchedEnclosure = baselineEnclosures.find((e) => e.id.toUpperCase() === normalized)
    if (matchedEnclosure) {
      setQrError(null)
      setQrOpen(false)
      setQrInput('')
      if (onSelectLookup) {
        onSelectLookup({ kind: 'enclosure', id: matchedEnclosure.id })
      } else {
        navigate(
          `/admin/facilities/${encodeURIComponent(matchedEnclosure.facilityId)}?enclosure=${encodeURIComponent(matchedEnclosure.id)}`,
        )
      }
      return
    }

    const matchedFacility = baselineFacilities.find((f) => f.id.toUpperCase() === normalized)
    if (matchedFacility) {
      setQrError(null)
      setQrOpen(false)
      setQrInput('')
      if (onSelectLookup) {
        onSelectLookup({ kind: 'facility', id: matchedFacility.id })
      } else {
        navigate(`/admin/facilities/${encodeURIComponent(matchedFacility.id)}`)
      }
      return
    }

    if (normalized.startsWith('ANM-')) {
      setQrError(null)
      setQrOpen(false)
      setQrInput('')
      navigate(`/admin/animals?highlight=${encodeURIComponent(normalized)}`)
      return
    }

    setQrError(`No animal, enclosure, or facility found for "${normalized}".`)
  }

  const isMinimal = variant === 'minimal'

  return (
    <div ref={containerRef} className={`flex items-center ${isMinimal ? 'gap-1.5 sm:gap-2' : 'gap-1.5 sm:gap-2'} relative`}>
      {/* 1. QR Scanner Button (Positioned near Search Bar, BEFORE Notifications) */}
      <button
        type="button"
        onClick={() => {
          setQrOpen(true)
          setNotifOpen(false)
          setProfileOpen(false)
          setQrError(null)
        }}
        aria-label="Open QR Scanner"
        title="QR Scanner"
        className={`${
          compact ? 'w-9 h-9' : 'w-9 h-9 sm:w-10 sm:h-10'
        } rounded-full bg-[#F0FDF4] border border-[#BBF7D0] text-[#078B36] hover:bg-[#DCFCE7] flex items-center justify-center transition-colors shadow-2xs shrink-0`}
      >
        <QrCode className="w-[18px] h-[18px]" />
      </button>

      {/* 2. Notifications Button + Popover */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setNotifOpen((prev) => !prev)
            setProfileOpen(false)
          }}
          aria-label="Notifications"
          title="Notifications"
          className={`${
            compact ? 'w-9 h-9' : 'w-9 h-9 sm:w-10 sm:h-10'
          } relative rounded-full bg-white border border-stone-200/90 text-stone-800 hover:bg-[#F7F9F7] hover:text-[#078B36] flex items-center justify-center transition-colors shadow-2xs shrink-0`}
        >
          <Bell className="w-[18px] h-[18px]" />
          {effectiveAlertCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#DC2626] ring-2 ring-white" />
          )}
        </button>

        {notifOpen && (
          <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white rounded-2xl border border-stone-200 shadow-xl p-4 z-50">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="font-sora text-sm font-bold text-stone-900">Admin Alerts</p>
                <p className="text-[11px] text-stone-500">
                  Health escalations, approvals &amp; stock reminders
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700"
                aria-label="Close notifications"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto">
              {effectiveAlerts.slice(0, 5).map((item) => (
                <Link
                  key={item.id}
                  to={item.href}
                  onClick={() => setNotifOpen(false)}
                  className="block p-2.5 rounded-xl bg-stone-50 hover:bg-emerald-50/60 border border-stone-200/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-stone-900 truncate">
                      {item.title}
                    </span>
                    <span className="text-[10px] font-semibold bg-rose-50 text-rose-700 px-1.5 py-0.5 rounded-full shrink-0">
                      {item.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-600 line-clamp-1 mt-0.5">{item.detail}</p>
                </Link>
              ))}
              {effectiveAlerts.length === 0 && (
                <p className="text-xs text-stone-500 py-4 text-center">
                  All facilities clear — no pending notifications.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 3. User Profile Icon + Dropdown */}
      <div className="relative">
        <button
          type="button"
          onClick={() => {
            setProfileOpen((prev) => !prev)
            setNotifOpen(false)
          }}
          aria-label="Admin profile menu"
          aria-expanded={profileOpen}
          className={
            isMinimal
              ? 'w-9 h-9 rounded-full bg-stone-100 border border-stone-200/80 text-stone-700 hover:bg-[#EEF9F0] hover:text-[#15803D] flex items-center justify-center transition-colors'
              : `${
                  compact ? 'w-9 h-9' : 'w-10 h-10'
                } rounded-full bg-white border border-[#E5E7EB] text-[#1F2937] hover:bg-[#F7F9F7] flex items-center justify-center transition-colors shadow-2xs`
          }
        >
          <UserCircle2 className="w-5 h-5" />
        </button>

        {profileOpen && (
          <div
            role="menu"
            className="absolute right-0 mt-2 w-60 bg-white rounded-2xl border border-stone-200 shadow-xl py-2 z-50"
          >
            <div className="px-4 py-2.5 border-b border-stone-100">
              <p className="text-sm font-bold text-stone-900 truncate">Facility Admin</p>
              <p className="text-xs text-stone-500 truncate">admin@feronia.org</p>
            </div>

            <div className="py-1">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false)
                  setProfileModal('profile')
                }}
                className="w-full px-4 py-2 text-left text-sm text-stone-700 hover:bg-stone-50 flex items-center gap-2.5"
              >
                <User className="w-4 h-4 text-stone-400" />
                <span>Profile</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setProfileOpen(false)
                  setProfileModal('settings')
                }}
                className="w-full px-4 py-2 text-left text-sm text-stone-700 hover:bg-stone-50 flex items-center gap-2.5"
              >
                <Settings className="w-4 h-4 text-stone-400" />
                <span>Settings</span>
              </button>
            </div>

            <div className="pt-1 border-t border-stone-100">
              <Link
                to="/login"
                role="menuitem"
                onClick={() => setProfileOpen(false)}
                className="w-full px-4 py-2 text-left text-sm font-medium text-rose-700 hover:bg-rose-50/70 flex items-center gap-2.5"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* QR Scanner Modal */}
      {qrOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setQrOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#F0FDF4] text-[#15803D] flex items-center justify-center">
                  <QrCode className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-[#1F2937]">
                    Facility &amp; Animal QR Scanner
                  </h2>
                  <p className="text-xs text-[#6B7280]">
                    Lookup an Animal, Enclosure, or Facility tag ID.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQrOpen(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#1F2937]"
                aria-label="Close QR scanner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  void handleQrLookup(qrInput)
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={qrInput}
                  onChange={(e) => setQrInput(e.target.value)}
                  placeholder="Enter ID (e.g. ANM-108, ENC-001, FAC-01)"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm text-[#1F2937] focus:outline-none focus:border-[#15803D]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#15803D] hover:bg-[#166534] text-white text-sm font-semibold transition-colors"
                >
                  Open
                </button>
              </form>

              {qrError && <p className="text-xs text-rose-600">{qrError}</p>}

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400 mb-2">
                  Quick Tag Lookup
                </p>
                <div className="flex flex-wrap gap-2">
                  {(animals.length > 0 ? animals.slice(0, 2) : [{ id: 'ANM-108', name: 'Rajah' }, { id: 'ANM-089', name: 'Haribon' }]).map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => void handleQrLookup(a.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-stone-50 hover:bg-emerald-50 border border-stone-200/80 text-xs font-medium text-stone-700"
                    >
                      {a.id} · {a.name}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => void handleQrLookup('ENC-001')}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-50 hover:bg-emerald-50 border border-stone-200/80 text-xs font-medium text-stone-700"
                  >
                    ENC-001 · Iguana Enclosure
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleQrLookup('FAC-01')}
                    className="px-2.5 py-1.5 rounded-lg bg-stone-50 hover:bg-emerald-50 border border-stone-200/80 text-xs font-medium text-stone-700"
                  >
                    FAC-01 · Main Facility
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile / Settings Modal */}
      {profileModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-stone-950/35 backdrop-blur-[1px]"
            onClick={() => setProfileModal(null)}
          />
          <div className="relative z-10 w-full max-w-md bg-white rounded-2xl border border-stone-200 shadow-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between">
              <h2 className="font-sora text-base font-bold text-stone-900">
                {profileModal === 'profile' ? 'Administrator Profile' : 'Console Settings'}
              </h2>
              <button
                type="button"
                onClick={() => setProfileModal(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {profileModal === 'profile' ? (
              <div className="p-5 space-y-3 text-sm">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F0FDF4] border border-[#DCFCE7]">
                  <div className="w-11 h-11 rounded-full bg-[#15803D] text-white font-bold flex items-center justify-center">
                    FA
                  </div>
                  <div>
                    <p className="font-bold text-[#1F2937]">Facility Admin</p>
                    <p className="text-xs text-[#6B7280]">admin@feronia.org</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-[#F7F9F7] border border-[#E5E7EB]">
                    <span className="text-[#6B7280] block">Access Level</span>
                    <span className="font-semibold text-[#1F2937] inline-flex items-center gap-1 mt-0.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" />
                      System Administrator
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-[#F7F9F7] border border-[#E5E7EB]">
                    <span className="text-[#6B7280] block">Facility Scope</span>
                    <span className="font-semibold text-[#1F2937] mt-0.5 block">
                      All 3 Sectors
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-5 space-y-3 text-sm">
                <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F7F9F7] border border-[#E5E7EB] cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-[#1F2937]">
                      Real-time facility alert digest
                    </p>
                    <p className="text-[11px] text-[#6B7280]">
                      Highlight urgent animal alerts and low-stock notifications in the header.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={digestNotifications}
                    onChange={(e) => setDigestNotifications(e.target.checked)}
                    className="accent-[#15803D] w-4 h-4"
                  />
                </label>

                <div className="flex items-center gap-2 text-xs text-[#166534] pt-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Preferences saved for this session.</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
