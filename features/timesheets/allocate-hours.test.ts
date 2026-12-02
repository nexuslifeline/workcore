import { describe, expect, it } from 'vitest'
import { allocateLogs, formatHours, sumFormattedHours } from './allocate-hours'

function segment(
  id: string,
  clockIn: string,
  totalHours: number,
  groupKey = 'emp|2022-06-01'
) {
  return { id, groupKey, clockIn, totalHours }
}

describe('allocateLogs', () => {
  it('puts the overtime on the later project of a 5h + 5h day', () => {
    const split = allocateLogs(
      [
        segment('b', '2022-06-01T05:00:00.000Z', 5),
        segment('a', '2022-06-01T00:00:00.000Z', 5),
      ],
      8
    )
    expect(split.get('a')).toEqual({ regularHours: 5, overtimeHours: 0 })
    expect(split.get('b')).toEqual({ regularHours: 3, overtimeHours: 2 })
    expect(sumFormattedHours(['5.00', '3.00'])).toBe('8.00')
    expect(sumFormattedHours(['0.00', '2.00'])).toBe('2.00')
  })

  it('keeps a 4h + 4h day entirely regular', () => {
    const split = allocateLogs(
      [
        segment('a', '2022-06-01T00:00:00.000Z', 4),
        segment('b', '2022-06-01T05:00:00.000Z', 4),
      ],
      8
    )
    expect(split.get('a')).toEqual({ regularHours: 4, overtimeHours: 0 })
    expect(split.get('b')).toEqual({ regularHours: 4, overtimeHours: 0 })
  })

  it('splits the segment that crosses the cap', () => {
    const split = allocateLogs(
      [
        segment('a', '2022-06-01T00:00:00.000Z', 3),
        segment('b', '2022-06-01T04:00:00.000Z', 3),
        segment('c', '2022-06-01T08:00:00.000Z', 3),
      ],
      8
    )
    expect(split.get('c')).toEqual({ regularHours: 2, overtimeHours: 1 })
    const regular = [...split.values()].reduce((total, hours) => total + hours.regularHours, 0)
    const overtime = [...split.values()].reduce((total, hours) => total + hours.overtimeHours, 0)
    expect(regular).toBe(8)
    expect(overtime).toBe(1)
  })

  it('does not share the cap across employees or dates', () => {
    const split = allocateLogs(
      [
        segment('a', '2022-06-01T00:00:00.000Z', 5, 'emp-1|2022-06-01'),
        segment('b', '2022-06-01T05:00:00.000Z', 5, 'emp-2|2022-06-01'),
        segment('c', '2022-06-02T00:00:00.000Z', 5, 'emp-1|2022-06-02'),
      ],
      8
    )
    expect(split.get('a')?.overtimeHours).toBe(0)
    expect(split.get('b')?.overtimeHours).toBe(0)
    expect(split.get('c')?.overtimeHours).toBe(0)
  })

  it('breaks a clock-in tie by id so the result is stable', () => {
    const split = allocateLogs(
      [
        segment('b', '2022-06-01T00:00:00.000Z', 5),
        segment('a', '2022-06-01T00:00:00.000Z', 5),
      ],
      8
    )
    expect(split.get('a')).toEqual({ regularHours: 5, overtimeHours: 0 })
    expect(split.get('b')).toEqual({ regularHours: 3, overtimeHours: 2 })
  })

  it('formats hour totals to two decimals', () => {
    expect(formatHours(5)).toBe('5.00')
    expect(formatHours(2.5)).toBe('2.50')
  })
})
