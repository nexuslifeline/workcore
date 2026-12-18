import { and, asc, count, desc, eq, gte, ilike, inArray, lte, ne, or, sql } from 'drizzle-orm'
import { employeeAssignments, employees, payPeriods, projectTasks, projects, timeLogs } from '@/db/schema'
import { formatHours, sumFormattedHours } from '@/features/timesheets/allocate-hours'
import { inclusiveDayCount } from '@/features/timesheets/date-range'
import { isPayPeriodMonth, isPayPeriodStatus } from '@/features/timesheets/pay-period'
import { payPeriodStatuses } from '@/types/timesheet'
import { db } from '@/lib/db'
import { markTaskInProgressIfPending } from '@/services/server/projects/project-service'
import { manilaDate } from '@/lib/dates/manila-date'
import { getPayrollSetup } from '@/services/server/payroll/payroll-setup-service'
import type {
  EmployeeTimecard,
  PayPeriod,
  PayPeriodInput,
  TimeLogInput,
  TimeLogSegment,
  TimesheetDay,
  TimesheetEmployeeOption,
  TimesheetEmployeeSummary,
  TimesheetProjectOption,
  TimesheetRangeLog,
  TimesheetRangeSummary,
  TimesheetSummary,
  TimesheetTaskOption,
} from '@/types/timesheet'

export class TimesheetInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TimesheetInputError'
  }
}

export class TimesheetConflictError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'TimesheetConflictError'
  }
}

type RawLog = {
  id: string
  employeeId: string
  employeeName: string
  employeeCode: string
  employeeImageUrl: string | null
  projectId: string | null
  projectCode: string | null
  projectName: string | null
  projectTaskId: string | null
  taskName: string | null
  workDate: string
  clockIn: string
  clockOut: string
  breakMinutes: number
  notes: string | null
  hourlyRate: string
  totalHours: string
  regularHours: string
  overtimeHours: string
  nightDifferentialHours: string
  isRestDay: boolean
}

function blankToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? ''
  return trimmed === '' ? null : trimmed
}

function asDateOnly(value: unknown): string {
  if (typeof value === 'string') return value.slice(0, 10)
  if (value instanceof Date) {
    const year = value.getUTCFullYear()
    const month = String(value.getUTCMonth() + 1).padStart(2, '0')
    const day = String(value.getUTCDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }
  return String(value).slice(0, 10)
}

function asIso(value: Date | string): string {
  const date = value instanceof Date ? value : new Date(value)
  return date.toISOString()
}

function parseDateOnly(value: string, label: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new TimesheetInputError(`${label} is not a valid date`)
  }
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    throw new TimesheetInputError(`${label} is not a valid date`)
  }
  return value
}

function parseTimestamp(value: string, label: string): Date {
  const date = new Date(value)
  if (!value.trim() || Number.isNaN(date.getTime())) {
    throw new TimesheetInputError(`${label} is not valid`)
  }
  return date
}

function assertShift(input: {
  clockIn: Date
  clockOut: Date
  workDate: string
  breakMinutes: number
}) {
  if (!(input.clockOut > input.clockIn)) {
    throw new TimesheetInputError('Clock out must be after clock in')
  }
  const spanSeconds = (input.clockOut.getTime() - input.clockIn.getTime()) / 1000
  if (input.breakMinutes * 60 > spanSeconds) {
    throw new TimesheetInputError('Break cannot be longer than the shift')
  }
  const startDate = manilaDate(input.clockIn)
  const endDate = manilaDate(input.clockOut)
  if (input.workDate < startDate || input.workDate > endDate) {
    throw new TimesheetInputError('Work date must be a date the shift covers')
  }
}

function toPgTime(value: string): string {
  const match = /^(\d{2}):(\d{2})(?::(\d{2}))?/.exec(value)
  if (!match) return value
  return `${match[1]}:${match[2]}:${match[3] ?? '00'}`
}

function logAssignment(input: TimeLogInput) {
  const projectId = input.projectId?.trim() || null
  const projectTaskId = input.projectTaskId?.trim() || null
  if (Boolean(projectId) !== Boolean(projectTaskId)) {
    throw new TimesheetInputError('Project and task are both required')
  }
  return { projectId, projectTaskId }
}

function snapshotRate(value: string): string {
  const num = Number(value)
  if (!Number.isFinite(num) || num < 0) {
    throw new TimesheetInputError('Hourly rate must be zero or more')
  }
  return num.toFixed(2)
}

function readPgError(error: unknown): { code: string; constraint: string } {
  const seen = new Set<unknown>()
  let current: unknown = error
  let code = ''
  let constraint = ''
  while (current && typeof current === 'object' && !seen.has(current)) {
    seen.add(current)
    const record = current as Record<string, unknown>
    if (!code && typeof record.code === 'string') code = record.code
    if (!constraint && typeof record.constraint === 'string') constraint = record.constraint
    if (!constraint && typeof record.constraint_name === 'string') {
      constraint = record.constraint_name
    }
    current = record.cause
  }
  return { code, constraint }
}

function rethrowTimesheetDbError(error: unknown): never {
  const pg = readPgError(error)
  if (pg.code === '23P01' || pg.constraint.includes('no_overlap')) {
    if (pg.constraint.includes('pay_period')) {
      throw new TimesheetConflictError('Pay periods for this organization cannot overlap')
    }
    throw new TimesheetConflictError('This employee already has a time log that overlaps that shift')
  }
  if (pg.code === '23514') {
    if (pg.constraint.includes('end_after')) {
      throw new TimesheetInputError('Clock out must be after clock in')
    }
    if (pg.constraint.includes('break')) {
      throw new TimesheetInputError('Break cannot be longer than the shift')
    }
    if (pg.constraint.includes('work_date')) {
      throw new TimesheetInputError('Work date must be a date the shift covers')
    }
    if (pg.constraint.includes('end_date') || pg.constraint.includes('end_on_or_after')) {
      throw new TimesheetInputError('End date must be on or after the start date')
    }
    if (pg.constraint.includes('year')) {
      throw new TimesheetInputError('Year must be between 2000 and 2100')
    }
    if (pg.constraint.includes('hourly_rate')) {
      throw new TimesheetInputError('Hourly rate must be zero or more')
    }
  }
  throw error
}

function periodColumns(input: PayPeriodInput) {
  const startDate = parseDateOnly(input.startDate, 'Start date')
  const endDate = parseDateOnly(input.endDate, 'End date')
  if (endDate < startDate) {
    throw new TimesheetInputError('End date must be on or after the start date')
  }
  if (!isPayPeriodMonth(input.month)) throw new TimesheetInputError('Month is required')
  if (!Number.isInteger(input.year) || input.year < 2000 || input.year > 2100) {
    throw new TimesheetInputError('Year must be between 2000 and 2100')
  }
  if (!isPayPeriodStatus(input.status)) throw new TimesheetInputError('Status is required')
  return {
    startDate,
    endDate,
    month: input.month,
    year: input.year,
    status: input.status,
  }
}

function toPayPeriod(row: typeof payPeriods.$inferSelect): PayPeriod {
  return {
    id: row.id,
    organizationId: row.organizationId,
    startDate: asDateOnly(row.startDate),
    endDate: asDateOnly(row.endDate),
    month: row.month,
    year: row.year,
    status: row.status,
    createdBy: row.createdBy,
    updatedBy: row.updatedBy,
    createdAt: asIso(row.createdAt),
    updatedAt: asIso(row.updatedAt),
  }
}

async function payrollHourRules(organizationId: string) {
  const setup = await getPayrollSetup(organizationId)
  const hours = setup?.maxRegularShiftHours
  return {
    maxRegularShiftHours: typeof hours === 'number' && hours >= 1 && hours <= 24 ? hours : 8,
    nsdStartTime: setup?.nightShiftDifferentialStartTime ?? '22:00',
    nsdEndTime: setup?.nightShiftDifferentialEndTime ?? '06:00',
  }
}

async function requireEmployee(organizationId: string, employeeId: string) {
  const [row] = await db
    .select({ id: employees.id })
    .from(employees)
    .where(and(eq(employees.id, employeeId), eq(employees.organizationId, organizationId)))
    .limit(1)
  if (!row) throw new TimesheetInputError('Employee was not found in this organization')
  const [active] = await db
    .select({ hourlyRate: employeeAssignments.hourlyRate })
    .from(employeeAssignments)
    .where(
      and(
        eq(employeeAssignments.organizationId, organizationId),
        eq(employeeAssignments.employeeId, employeeId),
        eq(employeeAssignments.status, 'active')
      )
    )
    .limit(1)
  return { id: row.id, hourlyRate: active?.hourlyRate ?? '0.00' }
}

async function requireTask(organizationId: string, projectId: string, taskId: string) {
  const [row] = await db
    .select({ id: projectTasks.id })
    .from(projectTasks)
    .innerJoin(projects, eq(projectTasks.projectId, projects.id))
    .where(
      and(
        eq(projectTasks.id, taskId),
        eq(projectTasks.projectId, projectId),
        eq(projects.organizationId, organizationId)
      )
    )
    .limit(1)
  if (!row) throw new TimesheetInputError('Task was not found on a project in this organization')
}

function prepareLog(input: TimeLogInput) {
  const workDate = parseDateOnly(input.workDate, 'Work date')
  const clockIn = parseTimestamp(input.clockIn, 'Clock in')
  const clockOut = parseTimestamp(input.clockOut, 'Clock out')
  if (!Number.isInteger(input.breakMinutes) || input.breakMinutes < 0) {
    throw new TimesheetInputError('Break must be zero or more')
  }
  assertShift({ clockIn, clockOut, workDate, breakMinutes: input.breakMinutes })
  return {
    workDate,
    clockIn,
    clockOut,
    breakMinutes: input.breakMinutes,
    notes: blankToNull(input.notes),
  }
}

export async function listPayPeriods(organizationId: string): Promise<PayPeriod[]> {
  const rows = await db
    .select()
    .from(payPeriods)
    .where(eq(payPeriods.organizationId, organizationId))
    .orderBy(desc(payPeriods.startDate))
  return rows.map(toPayPeriod)
}

export async function listPayPeriodsPage(params: {
  organizationId: string
  page: number
  pageSize: number
  search?: string
  statuses?: string[]
}) {
  const conditions = [eq(payPeriods.organizationId, params.organizationId)]
  const statuses = (params.statuses ?? []).filter(isPayPeriodStatus)
  if (statuses.length > 0 && statuses.length < payPeriodStatuses.length) {
    conditions.push(inArray(payPeriods.status, statuses))
  }
  const search = params.search?.trim()
  if (search) {
    const term = `%${search}%`
    conditions.push(
      or(
        ilike(sql`${payPeriods.month}::text`, term),
        ilike(sql`${payPeriods.year}::text`, term),
        ilike(sql`${payPeriods.month}::text || ' ' || ${payPeriods.year}::text`, term),
        ilike(sql`${payPeriods.startDate}::text`, term),
        ilike(sql`${payPeriods.endDate}::text`, term)
      )!
    )
  }
  const where = and(...conditions)
  const pageSize = Math.min(Math.max(params.pageSize, 1), 100)
  const page = Math.max(params.page, 1)
  const [totalRow] = await db.select({ total: count() }).from(payPeriods).where(where)
  const total = totalRow?.total ?? 0
  const rows = await db
    .select()
    .from(payPeriods)
    .where(where)
    .orderBy(desc(payPeriods.startDate), desc(payPeriods.endDate))
    .limit(pageSize)
    .offset((page - 1) * pageSize)
  return { periods: rows.map(toPayPeriod), total }
}

export async function getPayPeriod(organizationId: string, id: string): Promise<PayPeriod | null> {
  const [row] = await db
    .select()
    .from(payPeriods)
    .where(and(eq(payPeriods.id, id), eq(payPeriods.organizationId, organizationId)))
    .limit(1)
  return row ? toPayPeriod(row) : null
}

export async function createPayPeriod(
  organizationId: string,
  userId: string,
  input: PayPeriodInput
): Promise<PayPeriod> {
  const columns = periodColumns(input)
  try {
    const [row] = await db
      .insert(payPeriods)
      .values({
        organizationId,
        ...columns,
        createdBy: userId,
        updatedBy: userId,
      })
      .returning()
    return toPayPeriod(row)
  } catch (error) {
    rethrowTimesheetDbError(error)
  }
}

export async function updatePayPeriod(
  organizationId: string,
  userId: string,
  id: string,
  input: PayPeriodInput
): Promise<PayPeriod | null> {
  const existing = await getPayPeriod(organizationId, id)
  if (!existing) return null
  const columns = periodColumns(input)
  try {
    const [row] = await db
      .update(payPeriods)
      .set({ ...columns, updatedBy: userId, updatedAt: new Date() })
      .where(and(eq(payPeriods.id, id), eq(payPeriods.organizationId, organizationId)))
      .returning()
    return row ? toPayPeriod(row) : null
  } catch (error) {
    rethrowTimesheetDbError(error)
  }
}

export async function updatePayPeriodStatus(
  organizationId: string,
  userId: string,
  id: string,
  status: string
): Promise<PayPeriod | null> {
  if (!isPayPeriodStatus(status)) throw new TimesheetInputError('Status is required')
  const [row] = await db
    .update(payPeriods)
    .set({ status, updatedBy: userId, updatedAt: new Date() })
    .where(and(eq(payPeriods.id, id), eq(payPeriods.organizationId, organizationId)))
    .returning()
  return row ? toPayPeriod(row) : null
}

export async function deletePayPeriod(organizationId: string, id: string): Promise<boolean> {
  const deleted = await db
    .delete(payPeriods)
    .where(and(eq(payPeriods.id, id), eq(payPeriods.organizationId, organizationId)))
    .returning({ id: payPeriods.id })
  return deleted.length > 0
}

async function logsInRange(
  organizationId: string,
  startDate: string,
  endDate: string,
  employeeId?: string
): Promise<{ logs: RawLog[]; maxRegularShiftHours: number }> {
  const conditions = [
    eq(employees.organizationId, organizationId),
    gte(timeLogs.workDate, startDate),
    lte(timeLogs.workDate, endDate),
  ]
  if (employeeId) conditions.push(eq(timeLogs.employeeId, employeeId))

  const rows = await db
    .select({
      id: timeLogs.id,
      employeeId: timeLogs.employeeId,
      employeeName: employees.name,
      employeeCode: employees.code,
      employeeImageUrl: employees.imageUrl,
      projectId: timeLogs.projectId,
      projectCode: projects.code,
      projectName: projects.name,
      projectTaskId: timeLogs.projectTaskId,
      taskName: projectTasks.name,
      workDate: timeLogs.workDate,
      clockIn: timeLogs.clockIn,
      clockOut: timeLogs.clockOut,
      breakMinutes: timeLogs.breakMinutes,
      notes: timeLogs.notes,
      hourlyRate: timeLogs.hourlyRate,
      totalHours: timeLogs.totalHours,
      regularHours: timeLogs.totalRegularHours,
      overtimeHours: timeLogs.totalOvertimeHours,
      nightDifferentialHours: timeLogs.totalNightShiftDifferentialHours,
      isRestDay: timeLogs.isRestDay,
    })
    .from(timeLogs)
    .innerJoin(employees, eq(timeLogs.employeeId, employees.id))
    .leftJoin(projects, eq(timeLogs.projectId, projects.id))
    .leftJoin(projectTasks, eq(timeLogs.projectTaskId, projectTasks.id))
    .where(and(...conditions))
    .orderBy(asc(timeLogs.workDate), asc(timeLogs.clockIn), asc(timeLogs.id))

  const rules = await payrollHourRules(organizationId)
  return {
    maxRegularShiftHours: rules.maxRegularShiftHours,
    logs: rows.map((row) => ({
      id: row.id,
      employeeId: row.employeeId,
      employeeName: row.employeeName,
      employeeCode: row.employeeCode,
      employeeImageUrl: row.employeeImageUrl,
      projectId: row.projectId,
      projectCode: row.projectCode,
      projectName: row.projectName,
      projectTaskId: row.projectTaskId,
      taskName: row.taskName,
      workDate: asDateOnly(row.workDate),
      clockIn: asIso(row.clockIn),
      clockOut: asIso(row.clockOut),
      breakMinutes: row.breakMinutes,
      notes: row.notes,
      hourlyRate: row.hourlyRate,
      totalHours: formatHours(Number(row.totalHours ?? 0)),
      regularHours: formatHours(Number(row.regularHours ?? 0)),
      overtimeHours: formatHours(Number(row.overtimeHours ?? 0)),
      nightDifferentialHours: formatHours(Number(row.nightDifferentialHours ?? 0)),
      isRestDay: Boolean(row.isRestDay),
    })),
  }
}

export async function getTimesheetSummary(
  organizationId: string,
  periodId: string
): Promise<TimesheetSummary | null> {
  const period = await getPayPeriod(organizationId, periodId)
  if (!period) return null
  const { logs, maxRegularShiftHours: cap } = await logsInRange(
    organizationId,
    period.startDate,
    period.endDate
  )
  const byEmployee = new Map<string, TimesheetEmployeeSummary>()
  for (const log of logs) {
    const current = byEmployee.get(log.employeeId) ?? {
      id: log.employeeId,
      name: log.employeeName,
      code: log.employeeCode,
      imageUrl: log.employeeImageUrl,
      regularHours: '0.00',
      overtimeHours: '0.00',
      totalHours: '0.00',
    }
    current.regularHours = sumFormattedHours([current.regularHours, log.regularHours])
    current.overtimeHours = sumFormattedHours([current.overtimeHours, log.overtimeHours])
    current.totalHours = sumFormattedHours([current.totalHours, log.totalHours])
    byEmployee.set(log.employeeId, current)
  }
  const employeesSummary = [...byEmployee.values()].sort((a, b) => a.name.localeCompare(b.name))
  const loggedDates = [...new Set(logs.map((log) => log.workDate))].sort()
  return {
    period,
    maxRegularShiftHours: cap,
    loggedDates,
    employees: employeesSummary,
  }
}

const MAX_TIMESHEET_RANGE_DAYS = 62

export async function getTimesheetRange(
  organizationId: string,
  from: string,
  to: string
): Promise<TimesheetRangeSummary> {
  const startDate = parseDateOnly(from, 'Start date')
  const endDate = parseDateOnly(to, 'End date')
  if (endDate < startDate) {
    throw new TimesheetInputError('End date must be on or after the start date')
  }
  if (inclusiveDayCount(startDate, endDate) > MAX_TIMESHEET_RANGE_DAYS) {
    throw new TimesheetInputError('Date range cannot be longer than 62 days')
  }
  const { logs, maxRegularShiftHours: cap } = await logsInRange(organizationId, startDate, endDate)
  const byDate = new Map<string, TimesheetRangeLog[]>()
  for (const log of logs) {
    const list = byDate.get(log.workDate) ?? []
    list.push({
      ...toSegment(log),
      employeeId: log.employeeId,
      employeeName: log.employeeName,
      employeeCode: log.employeeCode,
      employeeImageUrl: log.employeeImageUrl,
    })
    byDate.set(log.workDate, list)
  }
  const days = [...byDate.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([workDate, dayLogs]) => ({ workDate, logs: dayLogs }))
  return {
    startDate,
    endDate,
    maxRegularShiftHours: cap,
    loggedDates: days.map((day) => day.workDate),
    days,
  }
}

function toSegment(log: RawLog): TimeLogSegment {
  return {
    id: log.id,
    workDate: log.workDate,
    projectId: log.projectId,
    projectCode: log.projectCode,
    projectName: log.projectName,
    projectTaskId: log.projectTaskId,
    taskName: log.taskName,
    clockIn: log.clockIn,
    clockOut: log.clockOut,
    breakMinutes: log.breakMinutes,
    notes: log.notes,
    hourlyRate: log.hourlyRate,
    totalHours: log.totalHours,
    regularHours: log.regularHours,
    overtimeHours: log.overtimeHours,
    nightDifferentialHours: log.nightDifferentialHours,
    isRestDay: log.isRestDay,
  }
}

export async function getEmployeeTimecard(
  organizationId: string,
  periodId: string,
  employeeId: string
): Promise<EmployeeTimecard | null> {
  const period = await getPayPeriod(organizationId, periodId)
  if (!period) return null
  const [employee] = await db
    .select({
      id: employees.id,
      name: employees.name,
      code: employees.code,
      imageUrl: employees.imageUrl,
    })
    .from(employees)
    .where(and(eq(employees.id, employeeId), eq(employees.organizationId, organizationId)))
    .limit(1)
  if (!employee) return null

  const { logs, maxRegularShiftHours: cap } = await logsInRange(
    organizationId,
    period.startDate,
    period.endDate,
    employeeId
  )
  const byDate = new Map<string, TimesheetDay>()
  for (const log of logs) {
    const day = byDate.get(log.workDate) ?? {
      workDate: log.workDate,
      totalHours: '0.00',
      regularHours: '0.00',
      overtimeHours: '0.00',
      logs: [],
    }
    day.logs.push(toSegment(log))
    day.totalHours = sumFormattedHours([day.totalHours, log.totalHours])
    day.regularHours = sumFormattedHours([day.regularHours, log.regularHours])
    day.overtimeHours = sumFormattedHours([day.overtimeHours, log.overtimeHours])
    byDate.set(log.workDate, day)
  }
  const days = [...byDate.values()].sort((a, b) => a.workDate.localeCompare(b.workDate))
  return {
    period,
    maxRegularShiftHours: cap,
    employee,
    totalHours: sumFormattedHours(days.map((day) => day.totalHours)),
    regularHours: sumFormattedHours(days.map((day) => day.regularHours)),
    overtimeHours: sumFormattedHours(days.map((day) => day.overtimeHours)),
    days,
  }
}

export async function createTimeLog(
  organizationId: string,
  userId: string,
  input: TimeLogInput
) {
  const employee = await requireEmployee(organizationId, input.employeeId)
  const assignment = logAssignment(input)
  if (assignment.projectId && assignment.projectTaskId) {
    await requireTask(organizationId, assignment.projectId, assignment.projectTaskId)
  }
  const prepared = prepareLog(input)
  const rules = await payrollHourRules(organizationId)
  try {
    const [row] = await db.transaction(async (tx) => {
      const inserted = await tx
        .insert(timeLogs)
        .values({
          employeeId: employee.id,
          projectId: assignment.projectId,
          projectTaskId: assignment.projectTaskId,
          hourlyRate: snapshotRate(employee.hourlyRate),
          isRestDay: Boolean(input.isRestDay),
          maxRegularShiftHours: rules.maxRegularShiftHours,
          nsdStartTime: toPgTime(rules.nsdStartTime),
          nsdEndTime: toPgTime(rules.nsdEndTime),
          createdBy: userId,
          updatedBy: userId,
          ...prepared,
        })
        .returning({ id: timeLogs.id })
      if (assignment.projectId && assignment.projectTaskId) {
        await markTaskInProgressIfPending(
          tx,
          organizationId,
          userId,
          assignment.projectId,
          assignment.projectTaskId
        )
      }
      return inserted
    })
    return row
  } catch (error) {
    rethrowTimesheetDbError(error)
  }
}

async function timeLogInOrganization(organizationId: string, id: string) {
  const [row] = await db
    .select({ id: timeLogs.id })
    .from(timeLogs)
    .innerJoin(employees, eq(timeLogs.employeeId, employees.id))
    .where(and(eq(timeLogs.id, id), eq(employees.organizationId, organizationId)))
    .limit(1)
  return row ?? null
}

export async function updateTimeLog(
  organizationId: string,
  userId: string,
  id: string,
  input: TimeLogInput
) {
  const existing = await timeLogInOrganization(organizationId, id)
  if (!existing) return null
  const employee = await requireEmployee(organizationId, input.employeeId)
  const assignment = logAssignment(input)
  if (assignment.projectId && assignment.projectTaskId) {
    await requireTask(organizationId, assignment.projectId, assignment.projectTaskId)
  }
  const prepared = prepareLog(input)
  try {
    const [row] = await db
      .update(timeLogs)
      .set({
        employeeId: employee.id,
        projectId: assignment.projectId,
        projectTaskId: assignment.projectTaskId,
        isRestDay: Boolean(input.isRestDay),
        updatedBy: userId,
        updatedAt: new Date(),
        ...prepared,
      })
      .where(eq(timeLogs.id, id))
      .returning({ id: timeLogs.id })
    return row ?? null
  } catch (error) {
    rethrowTimesheetDbError(error)
  }
}

export async function deleteTimeLog(organizationId: string, id: string): Promise<boolean> {
  const existing = await timeLogInOrganization(organizationId, id)
  if (!existing) return false
  await db.delete(timeLogs).where(eq(timeLogs.id, id))
  return true
}

export async function listTimesheetEmployees(
  organizationId: string,
  search?: string
): Promise<TimesheetEmployeeOption[]> {
  const conditions = [
    eq(employees.organizationId, organizationId),
    eq(employees.status, 'active'),
  ]
  if (search?.trim()) {
    const term = `%${search.trim()}%`
    conditions.push(or(ilike(employees.name, term), ilike(employees.code, term))!)
  }
  return db
    .select({
      id: employees.id,
      name: employees.name,
      code: employees.code,
      imageUrl: employees.imageUrl,
    })
    .from(employees)
    .where(and(...conditions))
    .orderBy(asc(employees.name))
    .limit(50)
}

export async function listTimesheetProjects(
  organizationId: string,
  search?: string
): Promise<TimesheetProjectOption[]> {
  const conditions = [
    eq(projects.organizationId, organizationId),
    ne(projects.status, 'cancelled'),
  ]
  if (search?.trim()) {
    const term = `%${search.trim()}%`
    conditions.push(or(ilike(projects.name, term), ilike(projects.code, term))!)
  }
  return db
    .select({ id: projects.id, code: projects.code, name: projects.name })
    .from(projects)
    .where(and(...conditions))
    .orderBy(asc(projects.name))
    .limit(100)
}

export async function listTimesheetTasks(
  organizationId: string,
  projectId: string
): Promise<TimesheetTaskOption[]> {
  return db
    .select({ id: projectTasks.id, name: projectTasks.name })
    .from(projectTasks)
    .innerJoin(projects, eq(projectTasks.projectId, projects.id))
    .where(
      and(
        eq(projects.organizationId, organizationId),
        eq(projects.id, projectId),
        ne(projectTasks.status, 'cancelled')
      )
    )
    .orderBy(asc(projectTasks.name))
}
