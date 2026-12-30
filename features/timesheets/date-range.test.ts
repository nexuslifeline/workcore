import { describe, expect, it } from 'vitest'
import {
  dayAfterMove,
  dayAfterViewChange,
  dayInsideRange,
  inclusiveDayCount,
  parseCustomRange,
  parseDayParam,
  parseTimesheetView,
  rangeContaining,
  resolveTimesheetSelection,
  selectDayForRange,
  shiftCustomRange,
  shiftRange,
} from './date-range'

describe('rangeContaining', () => {
  it('uses the Monday through Sunday that contains the day', () => {
    expect(rangeContaining('2026-01-01', 'weekly')).toEqual({
      start: '2025-12-29',
      end: '2026-01-04',
    })
    expect(rangeContaining('2026-01-05', 'weekly')).toEqual({
      start: '2026-01-05',
      end: '2026-01-11',
    })
    expect(rangeContaining('2026-01-04', 'weekly')).toEqual({
      start: '2025-12-29',
      end: '2026-01-04',
    })
  })

  it('keeps bi-weekly blocks on the Monday 1 Jan 2024 grid', () => {
    expect(rangeContaining('2024-01-01', 'biweekly')).toEqual({
      start: '2024-01-01',
      end: '2024-01-14',
    })
    expect(rangeContaining('2024-01-14', 'biweekly')).toEqual({
      start: '2024-01-01',
      end: '2024-01-14',
    })
    expect(rangeContaining('2024-01-15', 'biweekly')).toEqual({
      start: '2024-01-15',
      end: '2024-01-28',
    })
    expect(rangeContaining('2023-12-25', 'biweekly')).toEqual({
      start: '2023-12-18',
      end: '2023-12-31',
    })
  })

  it('uses the calendar month, including a leap February', () => {
    expect(rangeContaining('2026-01-15', 'monthly')).toEqual({
      start: '2026-01-01',
      end: '2026-01-31',
    })
    expect(rangeContaining('2024-02-10', 'monthly')).toEqual({
      start: '2024-02-01',
      end: '2024-02-29',
    })
    expect(rangeContaining('2026-02-10', 'monthly')).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    })
  })
})

describe('shiftRange', () => {
  it('moves a week or two weeks without changing the grid', () => {
    const week = rangeContaining('2026-01-05', 'weekly')
    expect(shiftRange(week, 'weekly', 1)).toEqual({
      start: '2026-01-12',
      end: '2026-01-18',
    })
    const block = rangeContaining('2024-01-14', 'biweekly')
    expect(shiftRange(block, 'biweekly', -1)).toEqual({
      start: '2023-12-18',
      end: '2023-12-31',
    })
  })

  it('moves a calendar month across the year boundary', () => {
    const january = rangeContaining('2026-01-31', 'monthly')
    expect(shiftRange(january, 'monthly', 1)).toEqual({
      start: '2026-02-01',
      end: '2026-02-28',
    })
    expect(shiftRange(january, 'monthly', -1)).toEqual({
      start: '2025-12-01',
      end: '2025-12-31',
    })
  })
})

describe('selected day', () => {
  it('keeps today when the range contains it, otherwise the first day', () => {
    const range = { start: '2026-01-05', end: '2026-01-11' }
    expect(selectDayForRange(range, '2026-01-07')).toBe('2026-01-07')
    expect(selectDayForRange(range, '2026-01-12')).toBe('2026-01-05')
  })

  it('selects today after a move when today is in the next bucket', () => {
    expect(dayAfterMove('2026-01-01', 'weekly', 1, '2026-01-07')).toBe('2026-01-07')
    expect(dayAfterMove('2026-01-07', 'weekly', 1, '2026-01-07')).toBe('2026-01-12')
  })

  it('reselects today when the new view still contains today', () => {
    expect(dayAfterViewChange('2026-01-07', 'weekly', '2026-01-05')).toBe('2026-01-05')
    expect(dayAfterViewChange('2026-01-07', 'monthly', '2026-02-01')).toBe('2026-01-01')
  })
})

describe('query params', () => {
  it('falls back to weekly and today for missing or invalid values', () => {
    expect(parseTimesheetView(null)).toBe('weekly')
    expect(parseTimesheetView('yearly')).toBe('weekly')
    expect(parseTimesheetView('biweekly')).toBe('biweekly')
    expect(parseTimesheetView('custom')).toBe('custom')
    expect(parseDayParam(null, '2026-01-07')).toBe('2026-01-07')
    expect(parseDayParam('2026-02-31', '2026-01-07')).toBe('2026-01-07')
    expect(parseDayParam('2026-01-05', '2026-01-07')).toBe('2026-01-05')
  })

  it('counts inclusive days', () => {
    expect(inclusiveDayCount('2026-01-01', '2026-01-07')).toBe(7)
    expect(inclusiveDayCount('2026-01-01', '2026-01-01')).toBe(1)
  })
})

describe('custom range', () => {
  it('accepts a valid inclusive span up to 62 days', () => {
    expect(parseCustomRange('2026-03-03', '2026-03-20')).toEqual({
      start: '2026-03-03',
      end: '2026-03-20',
    })
    expect(parseCustomRange('2026-01-01', '2026-01-01')).toEqual({
      start: '2026-01-01',
      end: '2026-01-01',
    })
    expect(parseCustomRange('2026-01-01', '2026-03-03')).toEqual({
      start: '2026-01-01',
      end: '2026-03-03',
    })
  })

  it('rejects missing, inverted, invalid, or longer-than-62-day spans', () => {
    expect(parseCustomRange(null, '2026-03-20')).toBeNull()
    expect(parseCustomRange('2026-03-03', null)).toBeNull()
    expect(parseCustomRange('2026-03-20', '2026-03-03')).toBeNull()
    expect(parseCustomRange('2026-02-31', '2026-03-03')).toBeNull()
    expect(parseCustomRange('2026-01-01', '2026-03-04')).toBeNull()
  })

  it('shifts a custom range forward and back by its inclusive length', () => {
    const range = { start: '2026-03-03', end: '2026-03-20' }
    expect(shiftCustomRange(range, 1)).toEqual({
      start: '2026-03-21',
      end: '2026-04-07',
    })
    expect(shiftCustomRange(range, -1)).toEqual({
      start: '2026-02-13',
      end: '2026-03-02',
    })
  })

  it('keeps the selected day inside the custom range', () => {
    const range = { start: '2026-03-03', end: '2026-03-20' }
    expect(dayInsideRange(range, '2026-03-10', '2026-03-15')).toBe('2026-03-10')
    expect(dayInsideRange(range, '2026-03-21', '2026-03-15')).toBe('2026-03-15')
    expect(dayInsideRange(range, '2026-03-01', '2026-04-01')).toBe('2026-03-03')
  })

  it('falls back to the current week when custom from/to are missing or invalid', () => {
    expect(
      resolveTimesheetSelection({
        viewParam: 'custom',
        dayParam: '2026-01-07',
        fromParam: null,
        toParam: null,
        today: '2026-01-07',
      })
    ).toEqual({
      view: 'custom',
      day: '2026-01-07',
      range: { start: '2026-01-05', end: '2026-01-11' },
    })
    expect(
      resolveTimesheetSelection({
        viewParam: 'custom',
        dayParam: '2026-03-10',
        fromParam: '2026-03-03',
        toParam: '2026-03-20',
        today: '2026-01-07',
      })
    ).toEqual({
      view: 'custom',
      day: '2026-03-10',
      range: { start: '2026-03-03', end: '2026-03-20' },
    })
  })
})
