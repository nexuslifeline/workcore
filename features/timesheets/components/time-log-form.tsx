'use client'

import { useEffect, useRef } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { format } from 'date-fns'
import { z } from 'zod'
import { Loader2, TriangleAlert } from 'lucide-react'
import { toast } from 'sonner'
import { Alert, AlertDescription, AlertTitle } from '@/components/common/alert'
import { Button } from '@/components/common/button'
import { EmployeeSelector } from '@/components/common/employee-selector'
import { ProjectCombobox } from '@/components/common/combobox/project-combobox'
import { ProjectTaskCombobox } from '@/components/common/combobox/project-task-combobox'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/common/form'
import { Input } from '@/components/common/input'
import { NumberInput } from '@/components/common/number-input'
import { Switch } from '@/components/common/switch'
import { Textarea } from '@/components/common/textarea'
import { useCreateTimeLog, useUpdateTimeLog } from '@/hooks/use-timesheets'
import { manilaDate } from '@/lib/dates/manila-date'
import type { PayPeriod, TimeLogSegment } from '@/types/timesheet'
import { formatHours } from '../allocate-hours'
import { toDatetimeLocal } from '../format'

const timePattern = /^([01]\d|2[0-3]):[0-5]\d$/

function shiftRange(workDate: string, clockIn: string, clockOut: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(workDate) || !timePattern.test(clockIn) || !timePattern.test(clockOut)) {
    return null
  }
  const [year, month, day] = workDate.split('-').map(Number)
  const [inHours, inMinutes] = clockIn.split(':').map(Number)
  const [outHours, outMinutes] = clockOut.split(':').map(Number)
  const start = new Date(year, month - 1, day, inHours, inMinutes, 0, 0)
  const overnight = clockOut < clockIn
  const end = new Date(year, month - 1, day + (overnight ? 1 : 0), outHours, outMinutes, 0, 0)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null
  return { start, end, overnight }
}

function loggedHoursLabel(
  range: { start: Date; end: Date } | null,
  breakMinutes: string
) {
  if (!range || range.end <= range.start || !/^\d+$/.test(breakMinutes.trim())) return null
  const netMs = range.end.getTime() - range.start.getTime() - Number(breakMinutes) * 60_000
  if (netMs < 0) return null
  const hours = Math.round((netMs / 3_600_000) * 100) / 100
  const text = formatHours(hours)
  return `${text} ${text === '1.00' ? 'hour' : 'hours'} will be logged`
}

function timeFromIso(value: string) {
  return toDatetimeLocal(value).slice(11, 16)
}

const timeLogSchema = z
  .object({
    employeeId: z.string().min(1, 'Employee is required'),
    projectId: z.string(),
    projectTaskId: z.string(),
    isRestDay: z.boolean(),
    workDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Work date is required'),
    clockIn: z.string().regex(timePattern, 'Clock in is required'),
    clockOut: z.string().regex(timePattern, 'Clock out is required'),
    breakMinutes: z.string().refine((value) => {
      if (!/^\d+$/.test(value.trim())) return false
      return Number.isInteger(Number(value)) && Number(value) >= 0
    }, 'Break must be zero or more'),
    notes: z.string().optional(),
  })
  .refine((values) => {
    const range = shiftRange(values.workDate, values.clockIn, values.clockOut)
    return Boolean(range && range.end > range.start)
  }, {
    message: 'Clock out must be after clock in',
    path: ['clockOut'],
  })
  .refine(
    (values) => {
      const range = shiftRange(values.workDate, values.clockIn, values.clockOut)
      if (!range || range.end <= range.start) return true
      return Number(values.breakMinutes) * 60 <= (range.end.getTime() - range.start.getTime()) / 1000
    },
    { message: 'Break cannot be longer than the shift', path: ['breakMinutes'] }
  )
  .refine(
    (values) => {
      const range = shiftRange(values.workDate, values.clockIn, values.clockOut)
      if (!range) return true
      return values.workDate >= manilaDate(range.start) && values.workDate <= manilaDate(range.end)
    },
    { message: 'Work date must be a date the shift covers', path: ['workDate'] }
  )
  .refine((values) => !values.projectId || Boolean(values.projectTaskId), {
    message: 'Task is required',
    path: ['projectTaskId'],
  })
  .refine((values) => !values.projectTaskId || Boolean(values.projectId), {
    message: 'Project is required',
    path: ['projectId'],
  })

type TimeLogValues = z.infer<typeof timeLogSchema>

function defaultWorkDate(period: PayPeriod) {
  const today = new Date()
  const pad = (part: number) => String(part).padStart(2, '0')
  const value = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`
  if (value >= period.startDate && value <= period.endDate) return value
  return period.startDate
}

export function TimeLogForm({
  period,
  employeeId,
  workDate: defaultWorkDateValue,
  log,
  projectId: lockedProjectId,
  projectTaskId: lockedTaskId,
  projectLabel,
  taskLabel,
  lockAssignment = false,
  onClose,
}: {
  period?: PayPeriod
  employeeId?: string
  /** Work date for a new log when there is no pay period. */
  workDate?: string
  log: TimeLogSegment | null
  projectId?: string
  projectTaskId?: string
  projectLabel?: string
  taskLabel?: string
  /** Project and task stay on the values passed in and cannot be changed. */
  lockAssignment?: boolean
  onClose: () => void
}) {
  const createLog = useCreateTimeLog()
  const updateLog = useUpdateTimeLog()
  const initialWorkDate =
    log?.workDate ??
    defaultWorkDateValue ??
    (period ? defaultWorkDate(period) : manilaDate(new Date()))
  const form = useForm<TimeLogValues>({
    resolver: zodResolver(timeLogSchema),
    defaultValues: {
      employeeId: employeeId ?? '',
      projectId: log?.projectId ?? lockedProjectId ?? '',
      projectTaskId: log?.projectTaskId ?? lockedTaskId ?? '',
      isRestDay: log?.isRestDay ?? false,
      workDate: initialWorkDate,
      clockIn: log ? timeFromIso(log.clockIn) : '08:00',
      clockOut: log ? timeFromIso(log.clockOut) : '17:00',
      breakMinutes: String(log?.breakMinutes ?? 60),
      notes: log?.notes ?? '',
    },
  })

  const projectId = form.watch('projectId')
  const workDate = form.watch('workDate')
  const clockIn = form.watch('clockIn')
  const clockOut = form.watch('clockOut')
  const breakMinutes = form.watch('breakMinutes')
  const range = shiftRange(workDate, clockIn, clockOut)
  const hoursLabel = loggedHoursLabel(range, breakMinutes)
  const previousProject = useRef(log?.projectId ?? '')

  useEffect(() => {
    if (lockAssignment) return
    if (previousProject.current && previousProject.current !== projectId) {
      form.setValue('projectTaskId', '')
    }
    previousProject.current = projectId
  }, [form, lockAssignment, projectId])

  const isSaving = createLog.isPending || updateLog.isPending

  const onSubmit = form.handleSubmit(async (values) => {
    const bounds = shiftRange(values.workDate, values.clockIn, values.clockOut)
    if (!bounds) return
    const input = {
      employeeId: employeeId || values.employeeId,
      projectId: values.projectId || null,
      projectTaskId: values.projectTaskId || null,
      workDate: values.workDate,
      clockIn: bounds.start.toISOString(),
      clockOut: bounds.end.toISOString(),
      breakMinutes: Number(values.breakMinutes),
      isRestDay: values.isRestDay,
      notes: values.notes ?? null,
    }
    try {
      if (log) {
        await updateLog.mutateAsync({ id: log.id, input })
        toast.success('Time log updated')
      } else {
        await createLog.mutateAsync(input)
        toast.success('Time log added')
      }
      onClose()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save time log')
    }
  })

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className='grid gap-4'>
        {range?.overnight ? (
          <Alert className='border-amber-500/40 bg-amber-500/10 text-amber-950 dark:text-amber-100'>
            <TriangleAlert />
            <AlertTitle>Past the work date</AlertTitle>
            <AlertDescription className='text-amber-900/80 dark:text-amber-100/80'>
              Clock out is on {format(range.end, 'd MMM yyyy')}, after the selected work date.
            </AlertDescription>
          </Alert>
        ) : null}
        {!employeeId && (
          <FormField
            control={form.control}
            name='employeeId'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Employee</FormLabel>
                <FormControl>
                  <EmployeeSelector
                    value={field.value}
                    onValueChange={field.onChange}
                    placeholder='Select employee'
                    allowCreate
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        )}
        <FormField
          control={form.control}
          name='projectId'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Project</FormLabel>
              <ProjectCombobox
                value={field.value}
                onValueChange={field.onChange}
                disabled={lockAssignment}
                initialOptions={
                  log?.projectId
                    ? [
                        {
                          label: `${log.projectCode} - ${log.projectName}`,
                          value: log.projectId,
                        },
                      ]
                    : lockedProjectId && projectLabel
                      ? [{ label: projectLabel, value: lockedProjectId }]
                      : undefined
                }
              />
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='projectTaskId'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Task</FormLabel>
              <ProjectTaskCombobox
                projectId={projectId}
                value={field.value}
                onValueChange={field.onChange}
                disabled={lockAssignment || !projectId}
                initialOptions={
                  log?.projectTaskId && log.projectId === projectId
                    ? [{ label: log.taskName ?? 'Task', value: log.projectTaskId }]
                    : lockedTaskId && taskLabel && projectId === lockedProjectId
                      ? [{ label: taskLabel, value: lockedTaskId }]
                      : undefined
                }
              />
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='workDate'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Work date</FormLabel>
              <FormControl>
                <Input type='date' {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className='grid gap-2'>
          <div className='grid gap-4 sm:grid-cols-2'>
            <FormField
              control={form.control}
              name='clockIn'
              render={({ field }) => (
                <FormItem>
                  <div className='flex items-baseline justify-between gap-2'>
                    <FormLabel>Clock in</FormLabel>
                    {range?.overnight ? (
                      <span className='text-xs text-muted-foreground'>
                        {format(range.start, 'd MMM yyyy')}
                      </span>
                    ) : null}
                  </div>
                  <FormControl>
                    <Input type='time' step={60} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='clockOut'
              render={({ field }) => (
                <FormItem>
                  <div className='flex items-baseline justify-between gap-2'>
                    <FormLabel>Clock out</FormLabel>
                    {range?.overnight ? (
                      <span className='text-xs text-muted-foreground'>
                        {format(range.end, 'd MMM yyyy')}
                      </span>
                    ) : null}
                  </div>
                  <FormControl>
                    <Input type='time' step={60} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {hoursLabel ? <p className='text-sm text-muted-foreground'>{hoursLabel}</p> : null}
        </div>
        <FormField
          control={form.control}
          name='breakMinutes'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Break minutes</FormLabel>
              <FormControl>
                <NumberInput
                  value={field.value}
                  onValueChange={field.onChange}
                  decimalScale={0}
                  allowNegative={false}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='isRestDay'
          render={({ field }) => (
            <FormItem>
              <div className='flex items-center justify-between gap-4'>
                <FormLabel>Rest day</FormLabel>
                <FormControl>
                  <Switch checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name='notes'
          render={({ field }) => (
            <FormItem>
              <FormLabel>Note</FormLabel>
              <FormControl>
                <Textarea rows={3} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <p className='text-sm text-muted-foreground'>
          {log
            ? 'This log keeps the hourly rate saved with it.'
            : "The hourly rate is copied from the employee's active assignment when this log is saved. If there is no active assignment, the rate is 0."}{' '}
          Regular hours on this log stop at the payroll cap saved with it.
        </p>
        <div className='flex gap-2'>
          <Button type='submit' disabled={isSaving}>
            {isSaving && <Loader2 className='animate-spin' />}
            {log ? 'Save time log' : 'Add time log'}
          </Button>
          <Button type='button' variant='outline' onClick={onClose}>
            Cancel
          </Button>
        </div>
      </form>
    </Form>
  )
}
