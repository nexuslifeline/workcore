'use client'

import { useState } from 'react'
import { format, parseISO } from 'date-fns'
import { CalendarDays, ChevronLeft, ChevronRight, List } from 'lucide-react'
import type { DateRange as CalendarRange } from 'react-day-picker'
import { Badge } from '@/components/common/badges/badge'
import { Button } from '@/components/common/button'
import { Calendar } from '@/components/common/calendar'
import { Input } from '@/components/common/input'
import { Label } from '@/components/common/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/common/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/common/select'
import { formatDayBadge, formatRangeDate } from '@/features/timesheets/format'
import {
  inclusiveDayCount,
  isDateOnly,
  MAX_TIMESHEET_RANGE_DAYS,
  parseCustomRange,
  timesheetViews,
  type TimesheetView,
} from '@/features/timesheets/date-range'

const viewLabels: Record<TimesheetView, string> = {
  weekly: 'Weekly',
  biweekly: 'Bi-weekly',
  monthly: 'Monthly',
  custom: 'Custom',
}

export type TimesheetLayout = 'day' | 'range'

function toDateOnly(date: Date): string {
  return format(date, 'yyyy-MM-dd')
}

function CustomRangePicker({
  start,
  end,
  onApply,
}: {
  start: string
  end: string
  onApply: (from: string, to: string) => void
}) {
  const [draftFrom, setDraftFrom] = useState(start)
  const [draftTo, setDraftTo] = useState(end)
  const parsed = parseCustomRange(draftFrom, draftTo)
  const inverted = Boolean(
    draftFrom && draftTo && isDateOnly(draftFrom) && isDateOnly(draftTo) && draftTo < draftFrom
  )
  const tooLong = Boolean(
    draftFrom &&
      draftTo &&
      isDateOnly(draftFrom) &&
      isDateOnly(draftTo) &&
      draftTo >= draftFrom &&
      inclusiveDayCount(draftFrom, draftTo) > MAX_TIMESHEET_RANGE_DAYS
  )
  const selected: CalendarRange | undefined =
    draftFrom && isDateOnly(draftFrom)
      ? {
          from: parseISO(draftFrom),
          to: draftTo && isDateOnly(draftTo) ? parseISO(draftTo) : undefined,
        }
      : undefined

  return (
    <div className='flex flex-col'>
      <Calendar
        mode='range'
        weekStartsOn={1}
        numberOfMonths={2}
        selected={selected}
        onSelect={(range) => {
          if (!range?.from) {
            setDraftFrom('')
            setDraftTo('')
            return
          }
          setDraftFrom(toDateOnly(range.from))
          setDraftTo(range.to ? toDateOnly(range.to) : '')
        }}
      />
      <div className='border-t border-border p-3'>
        <div className='grid grid-cols-2 gap-4'>
          <div className='space-y-2'>
            <Label htmlFor='timesheet-custom-start' className='text-xs'>
              Start
            </Label>
            <Input
              id='timesheet-custom-start'
              type='date'
              value={draftFrom}
              onChange={(event) => setDraftFrom(event.target.value)}
              className='h-9 text-right [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-100'
              aria-invalid={inverted || tooLong}
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='timesheet-custom-end' className='text-xs'>
              End
            </Label>
            <Input
              id='timesheet-custom-end'
              type='date'
              value={draftTo}
              onChange={(event) => setDraftTo(event.target.value)}
              className='h-9 text-right [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-100'
              aria-invalid={inverted || tooLong}
            />
          </div>
        </div>
        <p className='mt-2 text-xs text-muted-foreground'>Up to 62 days</p>
        {inverted ? (
          <p className='mt-1 text-xs text-destructive'>End must be on or after Start</p>
        ) : null}
        {tooLong ? (
          <p className='mt-1 text-xs text-destructive'>Date range cannot be longer than 62 days</p>
        ) : null}
      </div>
      <div className='border-t border-border p-3'>
        <Button
          type='button'
          size='sm'
          className='w-full'
          disabled={!parsed}
          onClick={() => {
            if (!parsed) return
            onApply(parsed.start, parsed.end)
          }}
        >
          Apply
        </Button>
      </div>
    </div>
  )
}

export function RangeNavigator({
  view,
  day,
  start,
  end,
  layout,
  onViewChange,
  onDayChange,
  onCustomRangeChange,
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
  onCustomRangeChange: (from: string, to: string) => void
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
            {view === 'custom' ? (
              <CustomRangePicker
                key={`${start}:${end}:${open}`}
                start={start}
                end={end}
                onApply={(from, to) => {
                  onCustomRangeChange(from, to)
                  setOpen(false)
                }}
              />
            ) : (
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
            )}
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
