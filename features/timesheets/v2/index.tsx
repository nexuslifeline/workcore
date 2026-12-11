'use client'

import { useEffect, useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/common/button'
import { Input } from '@/components/common/input'
import { PageHeader } from '@/components/common/page-header'
import { Skeleton } from '@/components/common/skeletons'
import { SlidePanel } from '@/components/common/slide-panel'
import { TablePagination } from '@/components/common/table-pagination'
import { TimeLogForm } from '@/features/timesheets/components/time-log-form'
import {
  dayAfterMove,
  dayAfterViewChange,
  parseDayParam,
  parseTimesheetView,
  rangeContaining,
  type TimesheetView,
} from '@/features/timesheets/date-range'
import { useTimesheetRange } from '@/hooks/use-timesheets'
import { manilaDate } from '@/lib/dates/manila-date'
import type { TimesheetRangeLog } from '@/types/timesheet'
import { DayButtons } from './day-buttons'
import { RangeNavigator, type TimesheetLayout } from './range-navigator'
import { groupLogsByEmployee, TimeLogTable } from './time-log-table'

function matchesEmployeeSearch(log: TimesheetRangeLog, query: string) {
  if (!query) return true
  return (
    log.employeeName.toLowerCase().includes(query) ||
    log.employeeCode.toLowerCase().includes(query)
  )
}

export function TimesheetsV2() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const today = manilaDate(new Date())
  const view = parseTimesheetView(searchParams.get('view'))
  const day = parseDayParam(searchParams.get('day'), today)
  const range = rangeContaining(day, view)
  const summary = useTimesheetRange(range.start, range.end)
  const [search, setSearch] = useState('')
  const [logOpen, setLogOpen] = useState(false)
  const [layout, setLayout] = useState<TimesheetLayout>('day')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const setQuery = (nextView: TimesheetView, nextDay: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('view', nextView)
    params.set('day', nextDay)
    router.replace(`${pathname}?${params.toString()}`)
  }

  const query = search.trim().toLowerCase()
  const dayLogs = summary.data?.days.find((entry) => entry.workDate === day)?.logs ?? []
  const logs = dayLogs.filter((log) => matchesEmployeeSearch(log, query))
  const rangeLogCount =
    summary.data?.days.reduce((count, entry) => count + entry.logs.length, 0) ?? 0
  const orderedRangeLogs = useMemo(() => {
    const filtered = (summary.data?.days ?? [])
      .flatMap((entry) => entry.logs)
      .filter((log) => matchesEmployeeSearch(log, query))
    return groupLogsByEmployee(filtered).flatMap((group) => group.logs)
  }, [summary.data, query])
  const totalPages = Math.max(1, Math.ceil(orderedRangeLogs.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const pageLogs = orderedRangeLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  useEffect(() => {
    setPage(1)
  }, [query, range.start, range.end])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  return (
    <>
      <PageHeader
        title='Time & Attendance'
        description='Employee hours for the selected day.'
        actions={
          <Button onClick={() => setLogOpen(true)}>
            <span>Add time log</span> <Plus size={18} />
          </Button>
        }
      />
      <div className='grid gap-4'>
        <RangeNavigator
          view={view}
          day={day}
          start={range.start}
          end={range.end}
          onViewChange={(nextView) => setQuery(nextView, dayAfterViewChange(day, nextView, today))}
          onDayChange={(nextDay) => setQuery(view, nextDay)}
          onPrevious={() => setQuery(view, dayAfterMove(day, view, -1, today))}
          onNext={() => setQuery(view, dayAfterMove(day, view, 1, today))}
          layout={layout}
          onLayoutChange={setLayout}
        />

        {summary.isLoading ? (
          <TimesheetV2BodySkeleton showDayButtons={layout === 'day'} />
        ) : summary.isError || !summary.data ? (
          <p className='text-sm text-destructive'>This date range could not be loaded.</p>
        ) : (
          <>
            {layout === 'day' && (
              <DayButtons
                start={range.start}
                end={range.end}
                selectedDay={day}
                loggedDates={summary.data.loggedDates}
                onSelect={(nextDay) => setQuery(view, nextDay)}
              />
            )}
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder='Search employee'
              className='max-w-sm'
            />
            <TimeLogTable
              logs={layout === 'day' ? logs : pageLogs}
              showDate={layout === 'range'}
              emptyMessage={
                layout === 'day'
                  ? dayLogs.length === 0
                    ? 'No time logs on this day.'
                    : 'No employees match that search.'
                  : rangeLogCount === 0
                    ? 'No time logs in this range.'
                    : 'No employees match that search.'
              }
            />
            {layout === 'range' && orderedRangeLogs.length > 0 && (
              <TablePagination
                currentPage={currentPage}
                totalPages={totalPages}
                pageSize={pageSize}
                onPageChange={setPage}
                onPageSizeChange={(nextPageSize) => {
                  setPageSize(nextPageSize)
                  setPage(1)
                }}
              />
            )}
          </>
        )}
      </div>

      <SlidePanel
        open={logOpen}
        onOpenChange={setLogOpen}
        title='Add time log'
        showDefaultActions={false}
        className='w-full sm:max-w-xl'
      >
        {logOpen && (
          <TimeLogForm
            key={day}
            log={null}
            workDate={day}
            onClose={() => setLogOpen(false)}
          />
        )}
      </SlidePanel>
    </>
  )
}

function TimesheetV2BodySkeleton({ showDayButtons }: { showDayButtons: boolean }) {
  return (
    <>
      {showDayButtons && (
        <div className='rounded-xl border bg-card px-4 py-4'>
          <div className='flex gap-1 overflow-hidden'>
            {Array.from({ length: 7 }).map((_, index) => (
              <Skeleton key={index} className='h-8 w-8 shrink-0' />
            ))}
          </div>
        </div>
      )}
      <Skeleton className='h-9 w-full max-w-sm' />
      <div className='overflow-hidden rounded-xl border'>
        <div className='flex gap-4 border-b bg-muted/40 px-4 py-3'>
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className='h-4 w-16' />
          ))}
        </div>
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className='flex items-center gap-4 border-b px-4 py-3 last:border-0'>
            <Skeleton className='h-4 w-32' />
            <Skeleton className='h-4 w-24' />
            <span className='grid gap-1.5'>
              <Skeleton className='h-4 w-28' />
              <Skeleton className='h-3 w-20' />
            </span>
            <Skeleton className='h-4 w-40' />
            <Skeleton className='h-4 w-8' />
            <Skeleton className='h-4 w-10' />
            <Skeleton className='h-4 w-10' />
            <Skeleton className='h-4 w-10' />
          </div>
        ))}
      </div>
    </>
  )
}
