import type { ReactNode } from 'react'
import { CalendarDays } from 'lucide-react'

function getTimeOfDayGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning, Keeper!'
  if (hour < 18) return 'Good afternoon, Keeper!'
  return 'Good evening, Keeper!'
}

function getFormattedTodayDate(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

interface KeeperPageHeaderProps {
  title?: string
  subtitle: string
  icon: ReactNode
  showGreeting?: boolean
  rightAction?: ReactNode
}

export default function KeeperPageHeader({
  title,
  subtitle,
  icon,
  showGreeting = false,
  rightAction,
}: KeeperPageHeaderProps) {
  const heading = showGreeting ? getTimeOfDayGreeting() : title || ''
  const dateLabel = getFormattedTodayDate()

  return (
    <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
      <div className="min-w-0">
        <div className="flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl bg-[#ECFDF3] text-[#15803D] flex items-center justify-center shrink-0">
            {icon}
          </span>
          <div className="min-w-0">
            <h1 className="text-[22px] sm:text-[26px] font-extrabold tracking-tight text-[#111827] leading-tight truncate">
              {heading}
            </h1>
            <p className="text-[13px] sm:text-sm text-[#4B5563] mt-0.5 leading-snug">
              {subtitle}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
        <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-[#E5ECE6] text-xs font-semibold text-[#374151] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <CalendarDays className="w-4 h-4 text-[#15803D] shrink-0" />
          <span>{dateLabel}</span>
        </div>
        {rightAction}
      </div>
    </header>
  )
}
