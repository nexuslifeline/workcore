'use client'

import { useEffect, useRef } from 'react'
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
  const scrollerRef = useRef<HTMLDivElement>(null)
  const selectedRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const scroller = scrollerRef.current
    const selected = selectedRef.current
    if (!scroller || !selected) return
    const left = selected.offsetLeft - scroller.clientWidth / 2 + selected.clientWidth / 2
    scroller.scrollTo({ left: Math.max(0, left) })
  }, [selectedDay, start, end])

  return (
    <div className='min-w-0 max-w-full overflow-hidden rounded-xl border bg-card px-4 py-4'>
      <div ref={scrollerRef} className='flex min-w-0 gap-1 overflow-x-auto pb-1'>
        {dates.map((date) => {
          const selected = date === selectedDay
          const hasLogs = logged.has(date)
          return (
            <button
              key={date}
              ref={selected ? selectedRef : undefined}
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
