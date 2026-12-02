'use client'

import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { Avatar } from '@/components/common/avatar'
import { Button } from '@/components/common/button'
import { AvatarSkeleton, Skeleton } from '@/components/common/skeletons'
import { DeleteDialog } from '@/components/common/delete-dialog'
import { PageHeader } from '@/components/common/page-header'
import { SlidePanel } from '@/components/common/slide-panel'
import { useDeleteTimeLog, useEmployeeTimecard } from '@/hooks/use-timesheets'
import type { TimeLogSegment } from '@/types/timesheet'
import { formatClock, formatPeriodDate, formatWorkDate } from './format'
import { TimeLogForm } from './components/time-log-form'
import { TimecardBodySkeleton } from './components/timesheet-skeletons'

export function TimesheetTimecard({ employeeId }: { employeeId: string }) {
  const searchParams = useSearchParams()
  const periodId = searchParams.get('period') ?? ''
  const timecard = useEmployeeTimecard(employeeId, periodId)
  const deleteLog = useDeleteTimeLog()
  const [editing, setEditing] = useState<TimeLogSegment | null>(null)
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<TimeLogSegment | null>(null)

  if (!periodId) {
    return (
      <PageHeader
        title='Timecard'
        description='Open an employee from a pay period to see their time logs.'
        showBackButton
        backHref='/timesheets'
      />
    )
  }

  const data = timecard.data
  const backHref = `/timesheets?period=${periodId}`
  const loading = !data && !timecard.isError

  return (
    <>
      <PageHeader
        title={
          data?.employee.name ??
          (loading ? <Skeleton className='h-5 w-40' /> : 'Timecard')
        }
        description={
          data
            ? `${data.employee.code} · ${formatPeriodDate(data.period.startDate)} – ${formatPeriodDate(data.period.endDate)}`
            : loading
              ? <Skeleton className='mt-1 h-4 w-64' />
              : 'Hours grouped by work date.'
        }
        leading={
          data ? (
            <Avatar name={data.employee.name} src={data.employee.imageUrl} size={40} />
          ) : loading ? (
            <AvatarSkeleton size={40} />
          ) : null
        }
        showBackButton
        backHref={backHref}
        actions={
          data ? (
            <Button onClick={() => setAdding(true)}>
              <span>Add time log</span> <Plus size={18} />
            </Button>
          ) : loading ? (
            <Skeleton className='h-9 w-32' />
          ) : null
        }
      />

      {loading ? (
        <TimecardBodySkeleton />
      ) : timecard.isError || !data ? (
        <p className='text-sm text-destructive'>This timecard could not be loaded.</p>
      ) : (
        <div className='grid gap-4'>
          <div className='grid gap-3 sm:grid-cols-3'>
            <HourStat label='Regular' value={data.regularHours} />
            <HourStat label='Overtime' value={data.overtimeHours} />
            <HourStat label='Total hours' value={data.totalHours} />
          </div>
          <p className='text-sm text-muted-foreground'>
            The first {data.maxRegularShiftHours} hours of a work date are regular. A later project
            on that date keeps its own hours and carries any overtime.
          </p>

          {data.days.length === 0 ? (
            <div className='rounded-xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground'>
              No time logs in this pay period.
            </div>
          ) : (
            data.days.map((day) => (
              <section key={day.workDate} className='overflow-hidden rounded-xl border'>
                <header className='flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-3'>
                  <h2 className='font-medium'>{formatWorkDate(day.workDate)}</h2>
                  <p className='text-sm tabular-nums text-muted-foreground'>
                    {day.regularHours} regular · {day.overtimeHours} overtime · {day.totalHours}{' '}
                    total
                  </p>
                </header>
                <ul>
                  {day.logs.map((log) => (
                    <li
                      key={log.id}
                      className='grid gap-3 border-b px-4 py-3 last:border-0 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_auto]'
                    >
                      <div className='min-w-0'>
                        <p className='font-medium'>
                          {log.projectCode} · {log.projectName}
                        </p>
                        <p className='text-sm text-muted-foreground'>{log.taskName}</p>
                        {log.notes && (
                          <p className='mt-1 text-sm text-muted-foreground'>{log.notes}</p>
                        )}
                      </div>
                      <div className='text-sm tabular-nums'>
                        <p>
                          {formatClock(log.clockIn)} – {formatClock(log.clockOut)}
                        </p>
                        <p className='text-muted-foreground'>{log.breakMinutes} min break</p>
                        <p>
                          {log.totalHours} hrs · {log.regularHours} regular · {log.overtimeHours}{' '}
                          overtime
                        </p>
                      </div>
                      <div className='flex gap-1 sm:justify-end'>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          aria-label='Edit time log'
                          onClick={() => setEditing(log)}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          type='button'
                          variant='ghost'
                          size='icon'
                          aria-label='Delete time log'
                          onClick={() => setDeleting(log)}
                        >
                          <Trash2 />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            ))
          )}
        </div>
      )}

      {data && (
        <SlidePanel
          open={adding || editing !== null}
          onOpenChange={(open) => {
            if (!open) {
              setAdding(false)
              setEditing(null)
            }
          }}
          title={editing ? 'Edit time log' : 'Add time log'}
          showDefaultActions={false}
          className='w-full sm:max-w-xl'
        >
          {(adding || editing) && (
            <TimeLogForm
              period={data.period}
              employeeId={data.employee.id}
              log={editing}
              onClose={() => {
                setAdding(false)
                setEditing(null)
              }}
            />
          )}
        </SlidePanel>
      )}

      {deleting && (
        <DeleteDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleting(null)
          }}
          id={deleting.id}
          displayName={`${deleting.projectName} · ${formatWorkDate(deleting.workDate)}`}
          entityName='time log'
          entityNameLower='time log'
          destructive
          onDelete={(id) => deleteLog.mutateAsync(id)}
        />
      )}
    </>
  )
}

function HourStat({ label, value }: { label: string; value: string }) {
  return (
    <div className='rounded-xl border px-4 py-3'>
      <p className='text-sm text-muted-foreground'>{label}</p>
      <p className='text-2xl font-semibold tabular-nums'>{value}</p>
      <p className='text-xs text-muted-foreground'>hrs</p>
    </div>
  )
}
