import { describe, expect, it } from 'vitest'
import { nightDifferentialHours } from './night-differential'

const window = { nsdStartTime: '22:00', nsdEndTime: '06:00' }

describe('nightDifferentialHours', () => {
  it('counts none of a daytime shift', () => {
    expect(
      nightDifferentialHours({
        clockIn: '2026-12-03T08:00:00+08:00',
        clockOut: '2026-12-03T17:00:00+08:00',
        paidHours: 8,
        ...window,
      })
    ).toBe(0)
  })

  it('counts the part of an evening shift after the window opens', () => {
    expect(
      nightDifferentialHours({
        clockIn: '2026-12-03T20:00:00+08:00',
        clockOut: '2026-12-03T23:00:00+08:00',
        paidHours: 3,
        ...window,
      })
    ).toBe(1)
  })

  it('counts a full night shift and lets paid hours limit it', () => {
    expect(
      nightDifferentialHours({
        clockIn: '2026-12-03T22:00:00+08:00',
        clockOut: '2026-12-04T06:00:00+08:00',
        paidHours: 7,
        ...window,
      })
    ).toBe(7)
  })

  it('counts an early-morning shift against the night that opened the evening before', () => {
    expect(
      nightDifferentialHours({
        clockIn: '2026-12-04T01:00:00+08:00',
        clockOut: '2026-12-04T05:00:00+08:00',
        paidHours: 4,
        ...window,
      })
    ).toBe(4)
  })
})