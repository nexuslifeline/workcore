'use client'

import { useState } from 'react'
import { DotsVerticalIcon } from '@radix-ui/react-icons'
import { Pencil, StickyNote, Trash2 } from 'lucide-react'
import { Avatar } from '@/components/common/avatar'
import { Button } from '@/components/common/button'
import { DeleteDialog } from '@/components/common/delete-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/common/dropdown-menu'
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
import { TimeLogForm } from '@/features/timesheets/components/time-log-form'
import { formatClock, formatWorkDate } from '@/features/timesheets/format'
import { useDeleteTimeLog } from '@/hooks/use-timesheets'
import { cn } from '@/lib/utils'
import type { TimesheetRangeLog } from '@/types/timesheet'

type EmployeeGroup = {
  employeeId: string
  name: string
  code: string
  imageUrl: string | null
  logs: TimesheetRangeLog[]
}

export function groupLogsByEmployee(logs: TimesheetRangeLog[]): EmployeeGroup[] {
  const groups = new Map<string, EmployeeGroup>()
  for (const log of logs) {
    const current = groups.get(log.employeeId) ?? {
      employeeId: log.employeeId,
      name: log.employeeName,
      code: log.employeeCode,
      imageUrl: log.employeeImageUrl,
      logs: [],
    }
    current.logs.push(log)
    groups.set(log.employeeId, current)
  }
  return [...groups.values()].sort((left, right) => left.name.localeCompare(right.name))
}

export function TimeLogTable({
  logs,
  emptyMessage,
  showDate = false,
}: {
  logs: TimesheetRangeLog[]
  emptyMessage: string
  showDate?: boolean
}) {
  const groups = groupLogsByEmployee(logs)
  const deleteLog = useDeleteTimeLog()
  const [editing, setEditing] = useState<TimesheetRangeLog | null>(null)
  const [deleting, setDeleting] = useState<TimesheetRangeLog | null>(null)

  return (
    <>
      <div className='overflow-x-auto rounded-xl border'>
        <Table>
          <TableHeader className='bg-muted/40'>
            <TableRow>
              <TableHead>Employee</TableHead>
              {showDate && <TableHead>Date</TableHead>}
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
            {groups.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={showDate ? 10 : 9}
                  className='px-4 py-8 text-center text-muted-foreground'
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              groups.flatMap((group) =>
                group.logs.map((log, index) => (
                  <TimeLogRow
                    key={log.id}
                    group={group}
                    log={log}
                    index={index}
                    showDate={showDate}
                    onEdit={() => setEditing(log)}
                    onDelete={() => setDeleting(log)}
                  />
                ))
              )
            )}
          </TableBody>
        </Table>
      </div>

      <SlidePanel
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null)
        }}
        title='Edit time log'
        showDefaultActions={false}
        className='w-full sm:max-w-xl'
      >
        {editing && (
          <TimeLogForm
            employeeId={editing.employeeId}
            log={editing}
            onClose={() => setEditing(null)}
          />
        )}
      </SlidePanel>

      {deleting && (
        <DeleteDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleting(null)
          }}
          id={deleting.id}
          displayName={`${deleting.employeeName} · ${deleting.projectName} · ${formatWorkDate(deleting.workDate)}`}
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
  group,
  log,
  index,
  showDate,
  onEdit,
  onDelete,
}: {
  group: EmployeeGroup
  log: TimesheetRangeLog
  index: number
  showDate: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const isFirst = index === 0
  const isLast = index === group.logs.length - 1
  const cellBorder = cn(
    'group-hover/row:bg-muted/50',
    isLast ? 'border-b-2' : 'border-b border-border/40'
  )

  return (
    <TableRow className='border-b-0 hover:bg-transparent'>
      {isFirst && (
        <TableCell rowSpan={group.logs.length} className='align-top border-b-2'>
          <div className='flex items-center gap-3 py-1'>
            <Avatar name={group.name} src={group.imageUrl} size={36} />
            <span>
              <span className='block font-medium'>{group.name}</span>
              <span className='text-xs text-muted-foreground'>{group.code}</span>
            </span>
          </div>
        </TableCell>
      )}
      {showDate && (
        <TableCell className={cn('align-top whitespace-nowrap', cellBorder)}>
          <span className='inline-flex py-1'>{formatWorkDate(log.workDate)}</span>
        </TableCell>
      )}
      <TableCell className={cn('whitespace-normal align-top', cellBorder)}>
        <p className='font-medium'>{log.projectName}</p>
        <p className='text-muted-foreground'>
          {log.projectCode} · {log.taskName}
        </p>
      </TableCell>
      <TableCell className={cn('align-top tabular-nums', cellBorder)}>
        <div className='flex items-center gap-2 py-1'>
          <span>{formatClock(log.clockIn)}</span>
          <span aria-hidden className='text-muted-foreground'>
            ···
          </span>
          <span className='text-muted-foreground'>{loggedHoursLabel(log.totalHours)}</span>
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
        <Button variant='ghost' className='flex h-8 w-8 shrink-0 p-0 data-[state=open]:bg-muted'>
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

function loggedHoursLabel(totalHours: string) {
  const compact = totalHours.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1')
  return `${compact} hrs`
}
