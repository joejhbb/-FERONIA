import { useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import {
  Building2,
  ClipboardCheck,
  ClipboardList,
  Dna,
  HeartPulse,
  LayoutGrid,
  LogOut,
  Menu,
  Package,
  PawPrint,
  Trees,
  Users,
  X,
} from 'lucide-react'
import { AdminHeaderActions, type AdminAlertPreview } from '../admin/AdminHeaderControls'
import type { AnimalRecord } from '../../types/veterinary'

export interface NavItem {
  label: string
  to: string
  icon: ReactNode
}

/**
 * Exact 7 Admin navigation tabs matching FERONIA Admin Dashboard design:
 * 1. Dashboard, 2. Facilities, 3. Animals, 4. Health & Breeding,
 * 5. Inventory, 6. Users & Access, 7. Approvals
 */
const adminNavItems: NavItem[] = [
  { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutGrid className="w-[18px] h-[18px]" /> },
  { label: 'Facilities', to: '/admin/facilities', icon: <Building2 className="w-[18px] h-[18px]" /> },
  { label: 'Animals', to: '/admin/animals', icon: <PawPrint className="w-[18px] h-[18px]" /> },
  {
    label: 'Health & Breeding',
    to: '/admin/health-breeding',
    icon: <HeartPulse className="w-[18px] h-[18px]" />,
  },
  { label: 'Inventory', to: '/admin/inventory', icon: <Package className="w-[18px] h-[18px]" /> },
  { label: 'Users & Access', to: '/admin/users', icon: <Users className="w-[18px] h-[18px]" /> },
  {
    label: 'Approvals',
    to: '/admin/approvals',
    icon: <ClipboardCheck className="w-[18px] h-[18px]" />,
  },
]

/**
 * Exact 5 Keeper navigation modules:
 * 1. Today's Tasks, 2. Breeding Preparation, 3. Enclosures, 4. Inventory, 5. Animals
 */
const keeperNavItems: Array<NavItem & { shortLabel: string }> = [
  {
    label: "Today's Tasks",
    shortLabel: 'Tasks',
    to: '/keeper/tasks',
    icon: <ClipboardList className="w-[18px] h-[18px]" />,
  },
  {
    label: 'Breeding Preparation',
    shortLabel: 'Breeding',
    to: '/keeper/breeding',
    icon: <Dna className="w-[18px] h-[18px]" />,
  },
  {
    label: 'Enclosures',
    shortLabel: 'Enclosures',
    to: '/keeper/enclosures',
    icon: <Trees className="w-[18px] h-[18px]" />,
  },
  {
    label: 'Inventory',
    shortLabel: 'Inventory',
    to: '/keeper/inventory',
    icon: <Package className="w-[18px] h-[18px]" />,
  },
  {
    label: 'Animals',
    shortLabel: 'Animals',
    to: '/keeper/animals',
    icon: <PawPrint className="w-[18px] h-[18px]" />,
  },
]

function FeroniaLogoMark({ size = 40 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="20" cy="20" r="19" fill="#15803D" />
      <path
        d="M28.5 11.5C20.5 11.5 13 16 11.5 24.5C15.5 24.5 21 23 24.5 19.5C27 17 28.5 14 28.5 11.5Z"
        fill="#FFFFFF"
      />
      <path
        d="M11 28.5C14 24.5 18 20.5 24.5 15.5"
        stroke="#15803D"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      <path
        d="M12.5 16.5C15.5 13 20 11.5 24 12C19.5 14.5 15.5 18 13.5 22.5C12 20.5 11.5 18 12.5 16.5Z"
        fill="#DCFCE7"
        fillOpacity="0.92"
      />
    </svg>
  )
}

function AdminSidebarNatureSilhouette() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none overflow-hidden mt-auto pt-3"
    >
      <svg
        viewBox="0 0 240 148"
        className="w-full h-36 block"
        preserveAspectRatio="xMidYMax slice"
      >
        <defs>
          <linearGradient id="adminSidebarHillBack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#BBF7D0" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#4ADE80" stopOpacity="0.55" />
          </linearGradient>
          <linearGradient id="adminSidebarHillFront" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22C55E" stopOpacity="0.78" />
            <stop offset="100%" stopColor="#15803D" stopOpacity="0.95" />
          </linearGradient>
        </defs>

        <path
          d="M0 148 L0 100 Q58 80 124 95 Q182 108 240 82 L240 148 Z"
          fill="url(#adminSidebarHillBack)"
        />

        {/* Sunlit canopy tree */}
        <g>
          <rect x="65" y="66" width="6.5" height="44" rx="2.5" fill="#15803D" fillOpacity="0.6" />
          <path d="M68 81 L54 67 L57 64 L68 76 Z" fill="#15803D" fillOpacity="0.6" />
          <path d="M68 74 L82 60 L85 63 L68 79 Z" fill="#15803D" fillOpacity="0.6" />
          <circle cx="68" cy="48" r="22" fill="#4ADE80" fillOpacity="0.72" />
          <circle cx="50" cy="56" r="14" fill="#86EFAC" fillOpacity="0.72" />
          <circle cx="85" cy="55" r="15" fill="#22C55E" fillOpacity="0.62" />
          <circle cx="68" cy="34" r="14" fill="#86EFAC" fillOpacity="0.75" />
        </g>

        <path
          d="M0 148 L0 116 Q72 98 144 114 Q198 124 240 106 L240 148 Z"
          fill="url(#adminSidebarHillFront)"
        />

        {/* Lizard silhouette on hillside */}
        <g transform="translate(106, 85)" fill="#14532D" fillOpacity="0.9">
          <path d="M4 28 C12 24 20 20 26 20 C31 20 35 17 40 13 C44 10 49 8 54 9 C57 10 59 12 56 14 C53 16 49 16 46 18 L48 27 L44 27 L42 20 C38 22 33 23 28 24 L31 30 L27 30 L24 24 C17 25 10 28 3 31 Z" />
        </g>
      </svg>
    </div>
  )
}

interface AdminSidebarContentProps {
  pathname: string
  onCloseMobile?: () => void
  showMobileFooter?: boolean
}

function AdminSidebarContent({
  pathname,
  onCloseMobile,
  showMobileFooter = false,
}: AdminSidebarContentProps) {
  return (
    <div className="flex flex-col h-full bg-[#FAFBF9] border-r border-[#EAECE8]">
      {/* Brand header */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between">
        <Link to="/admin/dashboard" onClick={onCloseMobile} className="flex items-center gap-3">
          <FeroniaLogoMark size={38} />
          <div className="leading-tight min-w-0">
            <span className="text-[18px] font-extrabold tracking-tight text-[#111827] block">
              FERONIA
            </span>
            <span className="text-[11px] font-medium text-[#4B5563] block mt-0.5 truncate">
              Wildlife Management System
            </span>
          </div>
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F7F9F7]"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Exact 7 Admin Navigation Links */}
      <nav
        className="flex-1 px-3.5 py-2 space-y-1.5 overflow-y-auto"
        aria-label="Admin navigation"
      >
        {adminNavItems.map(({ label, to, icon }) => {
          const isActive =
            pathname === to ||
            (to === '/admin/dashboard' && pathname === '/admin') ||
            (to !== '/admin/dashboard' && pathname.startsWith(to))
          return (
            <Link
              key={to}
              to={to}
              onClick={onCloseMobile}
              className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] transition-colors duration-150 ${
                isActive
                  ? 'bg-[#15803D] text-white font-bold shadow-xs'
                  : 'text-[#1F2937] font-semibold hover:bg-[#EEF9F0] hover:text-[#15803D]'
              }`}
            >
              <span
                className={`transition-colors shrink-0 ${
                  isActive ? 'text-white' : 'text-[#374151] group-hover:text-[#15803D]'
                }`}
              >
                {icon}
              </span>
              <span className="truncate">{label}</span>
            </Link>
          )
        })}
      </nav>

      {showMobileFooter ? (
        <div className="p-3 border-t border-[#E5E7EB]">
          <Link
            to="/login"
            onClick={onCloseMobile}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-[#DC2626] hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-[17px] h-[17px]" />
            <span>Sign Out</span>
          </Link>
        </div>
      ) : (
        <AdminSidebarNatureSilhouette />
      )}
    </div>
  )
}

interface KeeperSidebarContentProps {
  pathname: string
  onCloseMobile?: () => void
  showMobileFooter?: boolean
}

function KeeperSidebarContent({
  pathname,
  onCloseMobile,
  showMobileFooter = false,
}: KeeperSidebarContentProps) {
  return (
    <div className="flex flex-col h-full bg-[#FAFBF9] border-r border-[#EAECE8]">
      {/* Brand header matching FERONIA Admin design */}
      <div className="px-5 pt-5 pb-4 flex items-center justify-between">
        <Link to="/keeper/tasks" onClick={onCloseMobile} className="flex items-center gap-3">
          <FeroniaLogoMark size={38} />
          <div className="leading-tight min-w-0">
            <span className="text-[18px] font-extrabold tracking-tight text-[#111827] block">
              FERONIA
            </span>
            <span className="text-[11px] font-medium text-[#4B5563] block mt-0.5 truncate">
              Wildlife Management System
            </span>
          </div>
        </Link>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F7F9F7]"
            aria-label="Close navigation"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Exact 5 Keeper Navigation Links */}
      <nav
        className="flex-1 px-3.5 py-2 space-y-1.5 overflow-y-auto"
        aria-label="Keeper navigation"
      >
        {keeperNavItems.map(({ label, to, icon }) => {
          const isActive =
            pathname === to ||
            (to === '/keeper/tasks' &&
              (pathname === '/keeper' || pathname === '/keeper/dashboard')) ||
            (to !== '/keeper/tasks' && pathname.startsWith(to))
          return (
            <Link
              key={to}
              to={to}
              onClick={onCloseMobile}
              className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-[14px] transition-colors duration-150 ${
                isActive
                  ? 'bg-[#15803D] text-white font-bold shadow-xs'
                  : 'text-[#1F2937] font-semibold hover:bg-[#EEF9F0] hover:text-[#15803D]'
              }`}
            >
              <span
                className={`transition-colors shrink-0 ${
                  isActive ? 'text-white' : 'text-[#374151] group-hover:text-[#15803D]'
                }`}
              >
                {icon}
              </span>
              <span className="truncate">{label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Keeper account badge + sign out */}
      <div className="px-3.5 pt-2 pb-1">
        <div className="flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white border border-[#E5ECE6]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-full bg-[#DCFCE7] text-[#15803D] font-bold text-xs flex items-center justify-center shrink-0">
              KA
            </div>
            <div className="min-w-0">
              <p className="text-[13px] font-bold text-[#1F2937] truncate leading-tight">
                Keeper Alex
              </p>
              <p className="text-[11px] font-medium text-[#6B7280] truncate">Keeper Portal</p>
            </div>
          </div>
          <Link
            to="/login"
            onClick={onCloseMobile}
            title="Sign Out"
            aria-label="Sign Out"
            className="p-1.5 rounded-lg text-[#6B7280] hover:text-[#DC2626] hover:bg-red-50 transition-colors shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {showMobileFooter ? (
        <div className="p-3 border-t border-[#E5E7EB]">
          <Link
            to="/login"
            onClick={onCloseMobile}
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold text-[#DC2626] hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-[17px] h-[17px]" />
            <span>Sign Out</span>
          </Link>
        </div>
      ) : (
        <AdminSidebarNatureSilhouette />
      )}
    </div>
  )
}

interface AdminLayoutProps {
  children: ReactNode
  alertCount?: number
  alerts?: AdminAlertPreview[]
  animals?: AnimalRecord[]
  onSelectLookup?: (target: { kind: 'animal' | 'enclosure' | 'facility'; id: string }) => void
}

export default function AdminLayout({
  children,
  alertCount,
  alerts,
  animals,
  onSelectLookup,
}: AdminLayoutProps) {
  const { pathname } = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const isKeeper = pathname.startsWith('/keeper')

  return (
    <div className="min-h-screen bg-[#F7F9F7] text-[#1F2937] flex overflow-x-hidden">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen">
        {isKeeper ? (
          <KeeperSidebarContent pathname={pathname} />
        ) : (
          <AdminSidebarContent pathname={pathname} />
        )}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-stone-950/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full">
            {isKeeper ? (
              <KeeperSidebarContent
                pathname={pathname}
                onCloseMobile={() => setMobileOpen(false)}
                showMobileFooter
              />
            ) : (
              <AdminSidebarContent
                pathname={pathname}
                onCloseMobile={() => setMobileOpen(false)}
                showMobileFooter
              />
            )}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Mobile Top Bar */}
        {isKeeper ? (
          <header className="lg:hidden h-14 px-3.5 bg-white border-b border-[#E5E7EB] flex items-center justify-between sticky top-0 z-30">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="p-1.5 -ml-1 rounded-lg text-[#1F2937] hover:bg-[#F7F9F7] shrink-0"
                aria-label="Open navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
              <Link to="/keeper/tasks" className="flex items-center gap-2 min-w-0">
                <FeroniaLogoMark size={30} />
                <div className="leading-tight min-w-0">
                  <span className="text-[14px] font-extrabold text-[#1F2937] tracking-tight block leading-none">
                    FERONIA
                  </span>
                  <span className="text-[9.5px] font-medium text-[#6B7280] block truncate mt-0.5">
                    Keeper Portal
                  </span>
                </div>
              </Link>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] text-[11px] font-bold">
                Keeper Alex
              </span>
            </div>
          </header>
        ) : (
          <header className="lg:hidden h-14 px-3.5 bg-white border-b border-[#E5E7EB] flex items-center justify-between sticky top-0 z-30">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="p-1.5 -ml-1 rounded-lg text-[#1F2937] hover:bg-[#F7F9F7] shrink-0"
                aria-label="Open navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
              <Link to="/admin/dashboard" className="flex items-center gap-2 min-w-0">
                <FeroniaLogoMark size={30} />
                <div className="leading-tight min-w-0">
                  <span className="text-[14px] font-extrabold text-[#1F2937] tracking-tight block leading-none">
                    FERONIA
                  </span>
                  <span className="text-[9.5px] font-medium text-[#6B7280] block truncate mt-0.5">
                    Wildlife Management System
                  </span>
                </div>
              </Link>
            </div>

            <AdminHeaderActions
              compact
              alertCount={alertCount}
              alerts={alerts}
              animals={animals}
              onSelectLookup={onSelectLookup}
            />
          </header>
        )}

        <main className="flex-1 px-3.5 py-4 sm:p-6 lg:px-7 lg:py-6 max-w-[1400px] w-full mx-auto pb-24 lg:pb-6">
          {children}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        {isKeeper ? (
          <nav
            aria-label="Keeper mobile bottom navigation"
            className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xs border-t border-[#E5ECE6] px-2 py-1.5 shadow-[0_-2px_10px_rgba(0,0,0,0.04)]"
          >
            <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
              {keeperNavItems.map(({ shortLabel, to, icon }) => {
                const isActive =
                  pathname === to ||
                  (to === '/keeper/tasks' &&
                    (pathname === '/keeper' || pathname === '/keeper/dashboard')) ||
                  (to !== '/keeper/tasks' && pathname.startsWith(to))
                return (
                  <Link
                    key={to}
                    to={to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] leading-tight transition-colors ${
                      isActive
                        ? 'bg-[#15803D] text-white font-bold shadow-xs'
                        : 'text-stone-600 font-semibold hover:bg-[#F0FAF1] hover:text-[#15803D]'
                    }`}
                  >
                    <span className="shrink-0">{icon}</span>
                    <span className="truncate max-w-full text-center">{shortLabel}</span>
                  </Link>
                )
              })}
            </div>
          </nav>
        ) : (
          <nav
            aria-label="Mobile bottom navigation"
            className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-xs border-t border-[#E5ECE6] px-2 py-1.5 shadow-[0_-2px_10px_rgba(0,0,0,0.04)]"
          >
            <div className="grid grid-cols-5 gap-1 max-w-lg mx-auto">
              {adminNavItems.slice(0, 5).map(({ label, to, icon }) => {
                const isActive =
                  pathname === to ||
                  (to === '/admin/dashboard' && pathname === '/admin') ||
                  (to !== '/admin/dashboard' && pathname.startsWith(to))
                return (
                  <Link
                    key={to}
                    to={to}
                    aria-current={isActive ? 'page' : undefined}
                    className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-xl text-[10px] leading-tight transition-colors ${
                      isActive
                        ? 'bg-[#078B36] text-white font-bold shadow-xs'
                        : 'text-stone-600 font-semibold hover:bg-[#F0FAF1] hover:text-[#078B36]'
                    }`}
                  >
                    <span className="shrink-0">{icon}</span>
                    <span className="truncate max-w-full text-center">{label}</span>
                  </Link>
                )
              })}
            </div>
          </nav>
        )}
      </div>
    </div>
  )
}
