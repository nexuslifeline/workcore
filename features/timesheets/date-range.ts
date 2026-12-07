export const timesheetViews = ['weekly', 'biweekly', 'monthly'] as const

export type TimesheetView = (typeof timesheetViews)[number]

export type DateRange = {
  start: string
  end: string
}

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

export function rangeContaining(day: string, view: TimesheetView): DateRange {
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

export function shiftRange(range: DateRange, view: TimesheetView, direction: -1 | 1): DateRange {
  if (view === 'monthly') {
    const date = parseUtc(range.start)
    const next = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + direction, 1))
    return rangeContaining(formatUtc(next), 'monthly')
  }
  const step = view === 'weekly' ? 7 : 14
  return rangeContaining(addDays(range.start, direction * step), view)
}

export function selectDayForRange(range: DateRange, today: string): string {
  if (today >= range.start && today <= range.end) return today
  return range.start
}

export function dayAfterMove(
  currentDay: string,
  view: TimesheetView,
  direction: -1 | 1,
  today: string
): string {
  const next = shiftRange(rangeContaining(currentDay, view), view, direction)
  return selectDayForRange(next, today)
}

export function dayAfterViewChange(currentDay: string, view: TimesheetView, today: string): string {
  return selectDayForRange(rangeContaining(currentDay, view), today)
}

export function parseTimesheetView(value: string | null): TimesheetView {
  if (value === 'weekly' || value === 'biweekly' || value === 'monthly') return value
  return 'weekly'
}

export function parseDayParam(value: string | null, today: string): string {
  if (value && isDateOnly(value)) return value
  return today
}
