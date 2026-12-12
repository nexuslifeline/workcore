import { format, parseISO } from 'date-fns'

export function formatPeriodDate(value: string) {
  return format(parseISO(value), 'd MMM yyyy')
}

export function formatRangeDate(value: string) {
  return format(parseISO(value), 'dd MMM yyyy')
}

export function formatWorkDate(value: string) {
  return format(parseISO(value), 'EEE d MMM yyyy')
}

export function formatDayBadge(value: string) {
  return format(parseISO(value), 'EEE')
}

export function formatWorkDateLabel(value: string) {
  return format(parseISO(value), 'd MMM yyyy')
}

export function formatLoggedHours(totalHours: string) {
  const hours = Number(totalHours)
  if (!Number.isFinite(hours)) return totalHours
  const [whole, fraction = '00'] = Math.abs(hours).toFixed(2).split('.')
  const sign = hours < 0 ? '-' : ''
  return `${sign}${whole.padStart(2, '0')}.${fraction}`
}

export function formatClock(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return format(date, 'hh:mm a')
}

export function toDatetimeLocal(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
