export type AllocatableSegment = {
  id: string
  groupKey: string
  clockIn: string
  totalHours: number
}

export type HourSplit = {
  regularHours: number
  overtimeHours: number
}

function compareSegments(a: AllocatableSegment, b: AllocatableSegment) {
  const clock = Date.parse(a.clockIn) - Date.parse(b.clockIn)
  if (clock !== 0) return clock
  if (a.id < b.id) return -1
  if (a.id > b.id) return 1
  return 0
}

/**
 * Fill each employee-day's regular cap in clock-in order.
 * Hours after the cap stay on the segment where they were worked.
 * A segment's regular hours plus overtime hours equal its own total.
 */
export function allocateLogs(
  segments: AllocatableSegment[],
  maxRegularShiftHours: number
): Map<string, HourSplit> {
  const capCents = Math.max(0, Math.round(maxRegularShiftHours * 100))
  const groups = new Map<string, AllocatableSegment[]>()
  for (const segment of segments) {
    const list = groups.get(segment.groupKey)
    if (list) list.push(segment)
    else groups.set(segment.groupKey, [segment])
  }

  const result = new Map<string, HourSplit>()
  for (const group of groups.values()) {
    let remaining = capCents
    for (const segment of [...group].sort(compareSegments)) {
      const totalCents = Math.max(0, Math.round(segment.totalHours * 100))
      const regularCents = Math.min(totalCents, remaining)
      remaining -= regularCents
      result.set(segment.id, {
        regularHours: regularCents / 100,
        overtimeHours: (totalCents - regularCents) / 100,
      })
    }
  }
  return result
}

export function formatHours(hours: number): string {
  const cents = Math.round(hours * 100)
  const sign = cents < 0 ? '-' : ''
  const abs = Math.abs(cents)
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}

export function sumFormattedHours(values: string[]): string {
  const cents = values.reduce((total, value) => total + Math.round(Number(value) * 100), 0)
  return formatHours(cents / 100)
}
