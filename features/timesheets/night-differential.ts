import { eachDate, manilaDate } from '@/lib/dates/manila-date'

export type NightDifferentialInput = {
  clockIn: string
  clockOut: string
  paidHours: number
  nsdStartTime: string
  nsdEndTime: string
}

/**
 * Paid hours that fall inside the payroll night window.
 * Each night runs from the start time through the end time on the next Manila date,
 * the same window payroll setup stores. A shift can cover more than one night.
 * The result cannot exceed the shift's paid hours.
 */
export function nightDifferentialHours(input: NightDifferentialInput): number {
  const clockIn = Date.parse(input.clockIn)
  const clockOut = Date.parse(input.clockOut)
  const paidHours = Math.max(0, input.paidHours)
  if (!Number.isFinite(clockIn) || !Number.isFinite(clockOut) || clockOut <= clockIn || paidHours === 0) {
    return 0
  }

  const firstNight = shiftDate(manilaDate(new Date(clockIn)), -1)
  const lastNight = manilaDate(new Date(clockOut))
  let overlapHours = 0
  for (const date of eachDate(firstNight, lastNight)) {
    const windowStart = manilaLocalToUtcMs(date, input.nsdStartTime)
    const windowEnd = manilaLocalToUtcMs(shiftDate(date, 1), input.nsdEndTime)
    const overlapStart = Math.max(clockIn, windowStart)
    const overlapEnd = Math.min(clockOut, windowEnd)
    overlapHours += Math.max(0, (overlapEnd - overlapStart) / 3_600_000)
  }

  return Math.round(Math.min(paidHours, overlapHours) * 100) / 100
}

function shiftDate(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10)
}

function manilaLocalToUtcMs(date: string, time: string): number {
  const [year, month, day] = date.split('-').map(Number)
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?/.exec(time)
  const hour = Number(match?.[1] ?? 0)
  const minute = Number(match?.[2] ?? 0)
  const second = Number(match?.[3] ?? 0)
  return Date.UTC(year, month - 1, day, hour - 8, minute, second)
}
