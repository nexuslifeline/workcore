import { eachDate } from '@/lib/dates/manila-date'
import { cn } from '@/lib/utils'
import { formatPeriodDate, formatWorkDate } from '../format'

export function DayStrip({
  start,
  end,
  loggedDates,
}: {
  start: string
  end: string
  loggedDates: string[]
}) {
  const dates = eachDate(start, end)
  const logged = new Set(loggedDates)

  return (
    <div className='rounded-xl border bg-card px-4 py-4'>
      <div className='mb-3 flex flex-wrap items-center justify-between gap-2 text-sm'>
        <span>
          Start of pay <span className='font-medium'>{formatPeriodDate(start)}</span>
        </span>
        <span>
          End of pay <span className='font-medium'>{formatPeriodDate(end)}</span>
        </span>
      </div>
      {dates.length > 366 ? (
        <p className='text-sm text-muted-foreground'>
          This pay period is longer than a year, so the day strip is hidden.
        </p>
      ) : (
        <div className='flex gap-1 overflow-x-auto pb-1'>
          {dates.map((date) => {
            const hasLogs = logged.has(date)
            return (
              <div
                key={date}
                title={formatWorkDate(date)}
                className={cn(
                  'flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-xs font-medium',
                  hasLogs ? 'bg-emerald-600 text-white' : 'bg-muted text-muted-foreground'
                )}
              >
                {Number(date.slice(8, 10))}
              </div>
            )
          })}
        </div>
      )}
      <p className='mt-2 text-xs text-muted-foreground'>Filled days have time logs.</p>
    </div>
  )
}
