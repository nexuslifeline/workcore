'use client'

import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight, List } from 'lucide-react'
import { Badge } from '@/components/common/badges/badge'
import { Button } from '@/components/common/button'
import { Calendar } from '@/components/common/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/common/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/common/select'
import { formatDayBadge, formatRangeDate } from '@/features/timesheets/format'
import { timesheetViews, type TimesheetView } from '@/features/timesheets/date-range'

const viewLabels: Record<TimesheetView, string> = {
  weekly: 'Weekly',
  biweekly: 'Bi-weekly',
  monthly: 'Monthly',
}

export type TimesheetLayout = 'day' | 'range'

export function RangeNavigator({
  view,
  day,
  start,
  end,
  layout,
  onViewChange,
  onDayChange,
  onPrevious,
  onNext,
  onLayoutChange,
}: {
  view: TimesheetView
  day: string
  start: string
  end: string
  layout: TimesheetLayout
  onViewChange: (view: TimesheetView) => void
  onDayChange: (day: string) => void
  onPrevious: () => void
  onNext: () => void
  onLayoutChange: (layout: TimesheetLayout) => void
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className='flex flex-wrap items-center gap-2'>
      <div className='inline-flex h-9 items-center gap-1 rounded-md border bg-background px-1'>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='size-7'
          aria-label='Previous range'
          onClick={onPrevious}
        >
          <ChevronLeft />
        </Button>
        <Badge variant='secondary' size='md'>
          {formatDayBadge(start)}
        </Badge>
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button type='button' variant='ghost' className='h-7 px-2 font-medium tabular-nums'>
              {formatRangeDate(start)} – {formatRangeDate(end)}
            </Button>
          </PopoverTrigger>
          <PopoverContent className='w-auto p-0' align='start'>
            <Calendar
              mode='single'
              weekStartsOn={1}
              selected={parseISO(day)}
              onSelect={(date) => {
                if (!date) return
                onDayChange(format(date, 'yyyy-MM-dd'))
                setOpen(false)
              }}
            />
          </PopoverContent>
        </Popover>
        <Badge variant='secondary' size='md'>
          {formatDayBadge(end)}
        </Badge>
        <Button
          type='button'
          variant='ghost'
          size='icon'
          className='size-7'
          aria-label='Next range'
          onClick={onNext}
        >
          <ChevronRight />
        </Button>
      </div>
      <Select value={view} onValueChange={(value) => onViewChange(value as TimesheetView)}>
        <SelectTrigger className='h-9 w-[140px]' aria-label='Date range'>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {timesheetViews.map((option) => (
            <SelectItem key={option} value={option}>
              {viewLabels[option]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <div className='ml-auto inline-flex h-9 items-center gap-1 rounded-md border bg-background px-1'>
        <Button
          type='button'
          variant={layout === 'day' ? 'default' : 'ghost'}
          size='icon'
          className='size-7'
          aria-label='Day view'
          aria-pressed={layout === 'day'}
          onClick={() => onLayoutChange('day')}
        >
          <CalendarDays />
        </Button>
        <Button
          type='button'
          variant={layout === 'range' ? 'default' : 'ghost'}
          size='icon'
          className='size-7'
          aria-label='List view'
          aria-pressed={layout === 'range'}
          onClick={() => onLayoutChange('range')}
        >
          <List />
        </Button>
      </div>
    </div>
  )
}
