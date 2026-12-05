import {
  payPeriodMonths,
  payPeriodStatuses,
  type PayPeriodInput,
  type PayPeriodMonth,
  type PayPeriodStatus,
} from '@/types/timesheet'

const months = new Set<string>(payPeriodMonths)
const statuses = new Set<string>(payPeriodStatuses)

export function payPeriodMonthLabel(month: string) {
  return month.charAt(0).toUpperCase() + month.slice(1)
}

export function payPeriodStatusLabel(status: string) {
  return status.charAt(0).toUpperCase() + status.slice(1)
}

export function payPeriodTitle(period: { month: string; year: number }) {
  return `${payPeriodMonthLabel(period.month)} ${period.year}`
}

export function isPayPeriodMonth(value: string): value is PayPeriodMonth {
  return months.has(value)
}

export function isPayPeriodStatus(value: string): value is PayPeriodStatus {
  return statuses.has(value)
}

export function isStatusOnlyBody(body: unknown): body is { status: string } {
  if (!body || typeof body !== 'object') return false
  const record = body as Record<string, unknown>
  const keys = Object.keys(record).filter((key) => record[key] !== undefined)
  return keys.length === 1 && keys[0] === 'status' && typeof record.status === 'string'
}

export function parsePayPeriodInput(body: unknown): { input: PayPeriodInput } | { error: string } {
  if (!body || typeof body !== 'object') {
    return { error: 'Start date and end date are required' }
  }
  const record = body as Record<string, unknown>
  const startDate = typeof record.startDate === 'string' ? record.startDate.trim() : ''
  const endDate = typeof record.endDate === 'string' ? record.endDate.trim() : ''
  const month = typeof record.month === 'string' ? record.month.trim().toLowerCase() : ''
  const status = typeof record.status === 'string' ? record.status.trim().toLowerCase() : ''
  const year =
    typeof record.year === 'number'
      ? record.year
      : typeof record.year === 'string' && record.year.trim() !== ''
        ? Number(record.year)
        : Number.NaN

  if (!startDate || !endDate) return { error: 'Start date and end date are required' }
  if (!isPayPeriodMonth(month)) return { error: 'Month is required' }
  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return { error: 'Year must be between 2000 and 2100' }
  }
  if (!isPayPeriodStatus(status)) return { error: 'Status is required' }
  return { input: { startDate, endDate, month, year, status } }
}
