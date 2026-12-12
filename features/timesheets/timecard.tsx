'use client'

import { useState } from 'react'
import { DotsVerticalIcon } from '@radix-ui/react-icons'
import { Pencil, Plus, StickyNote, Trash2 } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { Avatar } from '@/components/common/avatar'
import { Badge } from '@/components/common/badges/badge'
import { Button } from '@/components/common/button'
import { AvatarSkeleton, Skeleton } from '@/components/common/skeletons'
import { DeleteDialog } from '@/components/common/delete-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/common/dropdown-menu'
import { PageHeader } from '@/components/common/page-header'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/common/popover'
import { SlidePanel } from '@/components/common/slide-panel'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/common/table'
import { useDeleteTimeLog, useEmployeeTimecard } from '@/hooks/use-timesheets'
import { cn } from '@/lib/utils'
import type { TimeLogSegment, TimesheetDay } from '@/types/timesheet'
import {
  formatClock,
  formatLoggedHours,
  formatDayBadge,
  formatPeriodDate,
  formatWorkDate,
  formatWorkDateLabel,
} from './format'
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
            Each time log stores its own regular hours, up to the payroll cap saved with that log.
            The current cap is {data.maxRegularShiftHours} hours.
          </p>

          {data.days.length === 0 ? (
            <div className='rounded-xl border border-dashed px-6 py-10 text-center text-sm text-muted-foreground'>
              No time logs in this pay period.
            </div>
          ) : (
            <div className='overflow-hidden rounded-xl border'>
              <Table>
                <TableHeader className='bg-muted/40'>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Project</TableHead>
                    <TableHead>Time in/out</TableHead>
                    <TableHead>Break (mins)</TableHead>
                    <TableHead>Regular</TableHead>
                    <TableHead>Overtime</TableHead>
                    <TableHead>NSD</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead className='w-10'>
                      <span className='sr-only'>Actions</span>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.days.map((day) =>
                    day.logs.map((log, index) => (
                      <TimeLogRow
                        key={log.id}
                        day={day}
                        log={log}
                        index={index}
                        onEdit={() => setEditing(log)}
                        onDelete={() => setDeleting(log)}
                      />
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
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
          displayName={`${deleting.projectName ?? 'No project'} · ${formatWorkDate(deleting.workDate)}`}
          entityName='time log'
          entityNameLower='time log'
          destructive
          onDelete={(id) => deleteLog.mutateAsync(id)}
        />
      )}
    </>
  )
}

function TimeLogRow({
  day,
  log,
  index,
  onEdit,
  onDelete,
}: {
  day: TimesheetDay
  log: TimeLogSegment
  index: number
  onEdit: () => void
  onDelete: () => void
}) {
  const isFirst = index === 0
  const isLast = index === day.logs.length - 1
  const cellBorder = cn(
    'group-hover/row:bg-muted/50',
    isLast ? 'border-b-2' : 'border-b border-border/40'
  )

  return (
    <TableRow className='border-b-0 hover:bg-transparent'>
      {isFirst && (
        <TableCell rowSpan={day.logs.length} className='align-top border-b-2'>
          <div className='flex items-center gap-2 py-1'>
            <Badge variant='secondary' size='sm'>
              {formatDayBadge(day.workDate)}
            </Badge>
            <span className='font-medium'>{formatWorkDateLabel(day.workDate)}</span>
          </div>
        </TableCell>
      )}
      <TableCell className={cn('whitespace-normal align-top', cellBorder)}>
        {log.projectName ? (
          <>
            <p className='font-medium'>{log.projectName}</p>
            <p className='text-muted-foreground'>
              {log.projectCode} · {log.taskName}
            </p>
          </>
        ) : (
          <p className='text-muted-foreground'>No project</p>
        )}
      </TableCell>
      <TableCell className={cn('align-top tabular-nums', cellBorder)}>
        <div className='flex items-center gap-2 py-1'>
          <span>{formatClock(log.clockIn)}</span>
          <span aria-hidden className='text-muted-foreground'>
            ···
          </span>
          <span className='text-muted-foreground'>{formatLoggedHours(log.totalHours)}</span>
          <span aria-hidden className='text-muted-foreground'>
            ···
          </span>
          <span>{formatClock(log.clockOut)}</span>
        </div>
      </TableCell>
      <TableCell className={cn('align-top tabular-nums', cellBorder)}>
        <span className='inline-flex py-1'>{log.breakMinutes}</span>
      </TableCell>
      <TableCell className={cn('align-top tabular-nums', cellBorder)}>
        <span className='inline-flex py-1'>{log.regularHours}</span>
      </TableCell>
      <TableCell className={cn('align-top tabular-nums', cellBorder)}>
        <span className='inline-flex py-1'>{log.overtimeHours}</span>
      </TableCell>
      <TableCell className={cn('align-top tabular-nums', cellBorder)}>
        <span className='inline-flex py-1'>{log.nightDifferentialHours}</span>
      </TableCell>
      <TableCell className={cn('align-top', cellBorder)}>
        <NoteButton notes={log.notes} />
      </TableCell>
      <TableCell className={cn('align-top', cellBorder)}>
        <TimeLogActions onEdit={onEdit} onDelete={onDelete} />
      </TableCell>
    </TableRow>
  )
}

function NoteButton({ notes }: { notes: string | null }) {
  const text = notes?.trim() ?? ''
  if (!text) {
    return (
      <Button type='button' variant='ghost' size='icon' disabled aria-label='No note'>
        <StickyNote />
      </Button>
    )
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type='button' variant='ghost' size='icon' aria-label='View note'>
          <StickyNote />
        </Button>
      </PopoverTrigger>
      <PopoverContent align='end' className='text-sm'>
        <p className='whitespace-pre-wrap'>{text}</p>
      </PopoverContent>
    </Popover>
  )
}

function TimeLogActions({
  onEdit,
  onDelete,
}: {
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant='ghost'
          className='flex h-8 w-8 shrink-0 p-0 data-[state=open]:bg-muted'
        >
          <DotsVerticalIcon className='h-4 w-4' />
          <span className='sr-only'>Open menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-[160px]'>
        <DropdownMenuItem onClick={onEdit}>
          <Pencil className='mr-2 h-4 w-4 flex-shrink-0' />
          <span className='flex-1'>Edit</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant='destructive' className='text-red-500!' onClick={onDelete}>
          <Trash2 className='mr-2 h-4 w-4 flex-shrink-0' />
          <span className='flex-1'>Delete</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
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
