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
import { sumFormattedHours } from '@/features/timesheets/allocate-hours'
import { TimeLogForm } from '@/features/timesheets/components/time-log-form'
import { formatClock, formatLoggedHours, formatWorkDate } from '@/features/timesheets/format'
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

type DateGroup = {
  workDate: string
  logs: TimesheetRangeLog[]
}

export type TimeLogGroupBy = 'employee' | 'date'

export function matchesEmployeeSearch(log: TimesheetRangeLog, query: string) {
  if (!query) return true
  return (
    log.employeeName.toLowerCase().includes(query) ||
    log.employeeCode.toLowerCase().includes(query)
  )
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

export function groupLogsByWorkDate(logs: TimesheetRangeLog[]): DateGroup[] {
  const groups = new Map<string, DateGroup>()
  for (const log of logs) {
    const workDate = log.workDate.slice(0, 10)
    const current = groups.get(workDate) ?? { workDate, logs: [] }
    current.logs.push(log)
    groups.set(workDate, current)
  }
  return [...groups.values()].sort((left, right) => left.workDate.localeCompare(right.workDate))
}

export type WorkDateEmployeeRow = EmployeeGroup & { workDate: string }

/** One row per employee on a work date, dates oldest first, employees by name. */
export function groupLogsByWorkDateAndEmployee(logs: TimesheetRangeLog[]): WorkDateEmployeeRow[] {
  const rows: WorkDateEmployeeRow[] = []
  for (const dateGroup of groupLogsByWorkDate(logs)) {
    const employees = new Map<string, EmployeeGroup>()
    for (const log of dateGroup.logs) {
      const current = employees.get(log.employeeId) ?? {
        employeeId: log.employeeId,
        name: log.employeeName,
        code: log.employeeCode,
        imageUrl: log.employeeImageUrl,
        logs: [],
      }
      current.logs.push(log)
      employees.set(log.employeeId, current)
    }
    for (const employee of [...employees.values()].sort((left, right) =>
      left.name.localeCompare(right.name)
    )) {
      rows.push({ workDate: dateGroup.workDate, ...employee })
    }
  }
  return rows
}

export function TimeLogTable({
  logs,
  emptyMessage,
  showDate = false,
  showProject = true,
  groupBy = 'employee',
  lockAssignment = false,
}: {
  logs: TimesheetRangeLog[]
  emptyMessage: string
  showDate?: boolean
  showProject?: boolean
  /** Date grouping is for the project task list. Timesheets stay grouped by employee. */
  groupBy?: TimeLogGroupBy
  /** Keep each log on its current project and task while editing. */
  lockAssignment?: boolean
}) {
  const groups = groupBy === 'date' ? groupLogsByWorkDate(logs) : groupLogsByEmployee(logs)
  const columnCount = (groupBy === 'date' || showDate ? 10 : 9) - (showProject ? 0 : 1)
  const deleteLog = useDeleteTimeLog()
  const [editing, setEditing] = useState<TimesheetRangeLog | null>(null)
  const [deleting, setDeleting] = useState<TimesheetRangeLog | null>(null)

  return (
    <>
      <div className='overflow-x-auto rounded-xl border'>
        <Table>
          <TableHeader className='bg-muted/40'>
            <TableRow>
              <TableHead>{groupBy === 'date' ? 'Date' : 'Employee'}</TableHead>
              {groupBy === 'date' && <TableHead>Employee</TableHead>}
              {showDate && groupBy !== 'date' && <TableHead>Date</TableHead>}
              {showProject && <TableHead>Project</TableHead>}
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
                  colSpan={columnCount}
                  className='px-4 py-8 text-center text-muted-foreground'
                >
                  {emptyMessage}
                </TableCell>
              </TableRow>
            ) : (
              groupBy === 'date' ? (
                <DateEmployeeRows
                  logs={logs}
                  showProject={showProject}
                  onEdit={setEditing}
                  onDelete={setDeleting}
                />
              ) : (
                groups.flatMap((group) =>
                    group.logs.map((log, index) => (
                      <TimeLogRow
                        key={log.id}
                        log={log}
                        index={index}
                        rowSpan={group.logs.length}
                        showDate={showDate}
                        onEdit={() => setEditing(log)}
                        onDelete={() => setDeleting(log)}
                      />
                    ))
                  )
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
            lockAssignment={lockAssignment}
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
          displayName={`${deleting.employeeName} · ${deleting.projectName ?? 'No project'} · ${formatWorkDate(deleting.workDate)}`}
          entityName='time log'
          entityNameLower='time log'
          destructive
          onDelete={(id) => deleteLog.mutateAsync(id)}
        />
      )}
    </>
  )
}

function DateEmployeeRows({
  logs,
  showProject,
  onEdit,
  onDelete,
}: {
  logs: TimesheetRangeLog[]
  showProject: boolean
  onEdit: (log: TimesheetRangeLog) => void
  onDelete: (log: TimesheetRangeLog) => void
}) {
  const employees = groupLogsByWorkDateAndEmployee(logs)
  return employees.map((employee, index) => {
    const previous = employees[index - 1]
    const next = employees[index + 1]
    const isFirst = previous?.workDate !== employee.workDate
    const isLast = next?.workDate !== employee.workDate
    const rowSpan = employees.filter((item) => item.workDate === employee.workDate).length
    return (
      <EmployeeDayRow
        key={`${employee.workDate}-${employee.employeeId}`}
        employee={employee}
        isFirst={isFirst}
        isLast={isLast}
        rowSpan={rowSpan}
        showProject={showProject}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    )
  })
}

function EmployeeDayRow({
  employee,
  isFirst,
  isLast,
  rowSpan,
  showProject,
  onEdit,
  onDelete,
}: {
  employee: WorkDateEmployeeRow
  isFirst: boolean
  isLast: boolean
  rowSpan: number
  showProject: boolean
  onEdit: (log: TimesheetRangeLog) => void
  onDelete: (log: TimesheetRangeLog) => void
}) {
  const cellBorder = cn(
    'group-hover/row:bg-muted/50',
    isLast ? 'border-b-2' : 'border-b border-border/40'
  )
  const projects = uniqueProjects(employee.logs)
  const notes = employee.logs
    .map((log) => log.notes?.trim() ?? '')
    .filter(Boolean)
    .join('\n\n')

  return (
    <TableRow className='border-b-0 hover:bg-transparent'>
      {isFirst && (
        <TableCell rowSpan={rowSpan} className='align-top border-b-2 whitespace-nowrap'>
          <span className='inline-flex py-1 font-medium'>{formatWorkDate(employee.workDate)}</span>
        </TableCell>
      )}
      <TableCell className={cn('align-top', cellBorder)}>
        <EmployeeLabel
          name={employee.name}
          code={employee.code}
          imageUrl={employee.imageUrl}
        />
      </TableCell>
      {showProject && (
        <TableCell className={cn('whitespace-normal align-top', cellBorder)}>
          <div className='grid gap-2'>
            {projects.map((log) =>
              log.projectName ? (
                <div key={log.projectId ?? 'none'}>
                  <p className='font-medium'>{log.projectName}</p>
                  <p className='text-muted-foreground'>
                    {log.projectCode} · {log.taskName}
                  </p>
                </div>
              ) : (
                <p key='none' className='text-muted-foreground'>
                  No project
                </p>
              )
            )}
          </div>
        </TableCell>
      )}
      <TableCell className={cn('align-top tabular-nums', cellBorder)}>
        <div className='grid gap-1'>
          {employee.logs.map((log) => (
            <div key={log.id} className='flex items-center gap-2 py-1'>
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
          ))}
        </div>
      </TableCell>
      <TableCell className={cn('align-top tabular-nums', cellBorder)}>
        <span className='inline-flex py-1'>
          {employee.logs.reduce((total, log) => total + log.breakMinutes, 0)}
        </span>
      </TableCell>
      <TableCell className={cn('align-top tabular-nums', cellBorder)}>
        <span className='inline-flex py-1'>
          {sumFormattedHours(employee.logs.map((log) => log.regularHours))}
        </span>
      </TableCell>
      <TableCell className={cn('align-top tabular-nums', cellBorder)}>
        <span className='inline-flex py-1'>
          {sumFormattedHours(employee.logs.map((log) => log.overtimeHours))}
        </span>
      </TableCell>
      <TableCell className={cn('align-top tabular-nums', cellBorder)}>
        <span className='inline-flex py-1'>
          {sumFormattedHours(employee.logs.map((log) => log.nightDifferentialHours))}
        </span>
      </TableCell>
      <TableCell className={cn('align-top', cellBorder)}>
        <NoteButton notes={notes || null} />
      </TableCell>
      <TableCell className={cn('align-top', cellBorder)}>
        <div className='grid gap-1'>
          {employee.logs.map((log) => (
            <TimeLogActions
              key={log.id}
              onEdit={() => onEdit(log)}
              onDelete={() => onDelete(log)}
            />
          ))}
        </div>
      </TableCell>
    </TableRow>
  )
}

function uniqueProjects(logs: TimesheetRangeLog[]) {
  const seen = new Set<string>()
  const projects: TimesheetRangeLog[] = []
  for (const log of logs) {
    const key = log.projectId ?? ''
    if (seen.has(key)) continue
    seen.add(key)
    projects.push(log)
  }
  return projects
}

function TimeLogRow({
  log,
  index,
  rowSpan,
  showDate,
  onEdit,
  onDelete,
}: {
  log: TimesheetRangeLog
  index: number
  rowSpan: number
  showDate: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const isFirst = index === 0
  const isLast = index === rowSpan - 1
  const cellBorder = cn(
    'group-hover/row:bg-muted/50',
    isLast ? 'border-b-2' : 'border-b border-border/40'
  )

  return (
    <TableRow className='border-b-0 hover:bg-transparent'>
      {isFirst && (
        <TableCell rowSpan={rowSpan} className='align-top border-b-2'>
          <EmployeeLabel name={log.employeeName} code={log.employeeCode} imageUrl={log.employeeImageUrl} />
        </TableCell>
      )}
      {showDate && (
        <TableCell className={cn('align-top whitespace-nowrap', cellBorder)}>
          <span className='inline-flex py-1'>{formatWorkDate(log.workDate)}</span>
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

function EmployeeLabel({
  name,
  code,
  imageUrl,
}: {
  name: string
  code: string
  imageUrl: string | null
}) {
  return (
    <div className='flex items-center gap-3 py-1'>
      <Avatar name={name} src={imageUrl} size={36} />
      <span>
        <span className='block font-medium'>{name}</span>
        <span className='text-xs text-muted-foreground'>{code}</span>
      </span>
    </div>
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

