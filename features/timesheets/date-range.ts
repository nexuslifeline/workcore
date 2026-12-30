export const timesheetPresetViews = ['weekly', 'biweekly', 'monthly'] as const

export type TimesheetPresetView = (typeof timesheetPresetViews)[number]

export const timesheetViews = ['weekly', 'biweekly', 'monthly', 'custom'] as const

export type TimesheetView = (typeof timesheetViews)[number]

export type DateRange = {
  start: string
  end: string
}

/** Inclusive day cap shared with `GET /timesheets/range`. */
export const MAX_TIMESHEET_RANGE_DAYS = 62

/** Monday that starts the fixed 14-day grid. */
const BIWEEKLY_EPOCH = '2024-01-01'

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

export function isDateOnly(value: string): boolean {
  if (!DATE_ONLY.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

function parseUtc(value: string): Date {
  const [year, month, day] = value.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day))
}

function formatUtc(date: Date): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, '0')
  const day = String(date.getUTCDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function addDays(value: string, days: number): string {
  const date = parseUtc(value)
  date.setUTCDate(date.getUTCDate() + days)
  return formatUtc(date)
}

function daysBetween(start: string, end: string): number {
  return Math.round((parseUtc(end).getTime() - parseUtc(start).getTime()) / 86_400_000)
}

export function inclusiveDayCount(start: string, end: string): number {
  return daysBetween(start, end) + 1
}

/** Monday of the week that contains `value`. Sunday belongs to the previous Monday. */
export function startOfWeekMonday(value: string): string {
  const weekday = parseUtc(value).getUTCDay()
  const offset = weekday === 0 ? 6 : weekday - 1
  return addDays(value, -offset)
}

export function isTimesheetPresetView(view: TimesheetView): view is TimesheetPresetView {
  return view !== 'custom'
}

export function rangeContaining(day: string, view: TimesheetPresetView): DateRange {
  if (view === 'weekly') {
    const start = startOfWeekMonday(day)
    return { start, end: addDays(start, 6) }
  }
  if (view === 'biweekly') {
    const weekStart = startOfWeekMonday(day)
    const block = Math.floor(daysBetween(BIWEEKLY_EPOCH, weekStart) / 14)
    const start = addDays(BIWEEKLY_EPOCH, block * 14)
    return { start, end: addDays(start, 13) }
  }
  const date = parseUtc(day)
  const start = formatUtc(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)))
  const end = formatUtc(new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)))
  return { start, end }
}

export function shiftRange(
  range: DateRange,
  view: TimesheetPresetView,
  direction: -1 | 1
): DateRange {
  if (view === 'monthly') {
    const date = parseUtc(range.start)
    const next = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + direction, 1))
    return rangeContaining(formatUtc(next), 'monthly')
  }
  const step = view === 'weekly' ? 7 : 14
  return rangeContaining(addDays(range.start, direction * step), view)
}

export function parseCustomRange(
  from: string | null | undefined,
  to: string | null | undefined
): DateRange | null {
  if (!from || !to) return null
  if (!isDateOnly(from) || !isDateOnly(to)) return null
  if (to < from) return null
  if (inclusiveDayCount(from, to) > MAX_TIMESHEET_RANGE_DAYS) return null
  return { start: from, end: to }
}

export function shiftCustomRange(range: DateRange, direction: -1 | 1): DateRange {
  const span = inclusiveDayCount(range.start, range.end)
  return {
    start: addDays(range.start, direction * span),
    end: addDays(range.end, direction * span),
  }
}

export function dayInsideRange(range: DateRange, day: string, today: string): string {
  if (day >= range.start && day <= range.end) return day
  return selectDayForRange(range, today)
}

export function selectDayForRange(range: DateRange, today: string): string {
  if (today >= range.start && today <= range.end) return today
  return range.start
}

export function dayAfterMove(
  currentDay: string,
  view: TimesheetPresetView,
  direction: -1 | 1,
  today: string
): string {
  const next = shiftRange(rangeContaining(currentDay, view), view, direction)
  return selectDayForRange(next, today)
}

export function dayAfterViewChange(
  currentDay: string,
  view: TimesheetPresetView,
  today: string
): string {
  return selectDayForRange(rangeContaining(currentDay, view), today)
}

export function parseTimesheetView(value: string | null): TimesheetView {
  if (value === 'weekly' || value === 'biweekly' || value === 'monthly' || value === 'custom') {
    return value
  }
  return 'weekly'
}

export function parseDayParam(value: string | null, today: string): string {
  if (value && isDateOnly(value)) return value
  return today
}

export function resolveTimesheetSelection(input: {
  viewParam: string | null
  dayParam: string | null
  fromParam: string | null
  toParam: string | null
  today: string
}): { view: TimesheetView; day: string; range: DateRange } {
  const view = parseTimesheetView(input.viewParam)
  const requestedDay = parseDayParam(input.dayParam, input.today)

  if (view === 'custom') {
    const range =
      parseCustomRange(input.fromParam, input.toParam) ?? rangeContaining(input.today, 'weekly')
    return {
      view,
      range,
      day: dayInsideRange(range, requestedDay, input.today),
    }
  }

  return {
    view,
    day: requestedDay,
    range: rangeContaining(requestedDay, view),
  }
}
