import { eachDate } from '@/lib/dates/manila-date'
import { cn } from '@/lib/utils'
import { formatWorkDate } from '@/features/timesheets/format'

export function DayButtons({
  start,
  end,
  selectedDay,
  loggedDates,
  onSelect,
}: {
  start: string
  end: string
  selectedDay: string
  loggedDates: string[]
  onSelect: (day: string) => void
}) {
  const dates = eachDate(start, end)
  const logged = new Set(loggedDates)

  return (
    <div className='rounded-xl border bg-card px-4 py-4'>
      <div className='flex gap-1 overflow-x-auto pb-1'>
        {dates.map((date) => {
          const selected = date === selectedDay
          const hasLogs = logged.has(date)
          return (
            <button
              key={date}
              type='button'
              title={formatWorkDate(date)}
              aria-pressed={selected}
              onClick={() => onSelect(date)}
              className={cn(
                'flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-medium',
                selected && 'bg-primary text-primary-foreground',
                !selected && hasLogs && 'bg-emerald-600 text-white',
                !selected && !hasLogs && 'bg-muted text-muted-foreground'
              )}
            >
              {date.slice(8, 10)}
            </button>
          )
        })}
      </div>
    </div>
  )
}
