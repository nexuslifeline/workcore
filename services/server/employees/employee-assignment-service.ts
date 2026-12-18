import { and, count, desc, eq, ne } from 'drizzle-orm'
import { departments, designations, employeeAssignments, employees } from '@/db/schema'
import { db, type DbTransaction } from '@/lib/db'
import type {
  EmployeeAssignment,
  EmployeeAssignmentInput,
  EmployeeAssignmentStatus,
  EmployeeAssignmentUpdateInput,
} from '@/types/employee-assignment'

export class DepartmentNotFoundError extends Error {
  constructor() {
    super('Department not found')
    this.name = 'DepartmentNotFoundError'
  }
}

export class DesignationNotFoundError extends Error {
  constructor() {
    super('Designation not found')
    this.name = 'DesignationNotFoundError'
  }
}

export class EmployeeAssignmentInputError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'EmployeeAssignmentInputError'
  }
}

const assignmentColumns = {
  id: employeeAssignments.id,
  organizationId: employeeAssignments.organizationId,
  employeeId: employeeAssignments.employeeId,
  departmentId: employeeAssignments.departmentId,
  departmentName: departments.name,
  designationId: employeeAssignments.designationId,
  designationName: designations.name,
  hourlyRate: employeeAssignments.hourlyRate,
  startDate: employeeAssignments.startDate,
  endDate: employeeAssignments.endDate,
  status: employeeAssignments.status,
  createdBy: employeeAssignments.createdBy,
  updatedBy: employeeAssignments.updatedBy,
  createdAt: employeeAssignments.createdAt,
  updatedAt: employeeAssignments.updatedAt,
}

function toMoney(value: unknown): string {
  const num = Number(value)
  if (!Number.isFinite(num)) return '0.00'
  return num.toFixed(2)
}

function toAssignment(row: {
  id: string
  organizationId: string
  employeeId: string
  departmentId: string
  departmentName: string
  designationId: string
  designationName: string
  hourlyRate: unknown
  startDate: string
  endDate: string | null
  status: EmployeeAssignmentStatus
  createdBy: string | null
  updatedBy: string | null
  createdAt: Date
  updatedAt: Date
}): EmployeeAssignment {
  return {
    ...row,
    hourlyRate: toMoney(row.hourlyRate),
    startDate: row.startDate.slice(0, 10),
    endDate: row.endDate ? row.endDate.slice(0, 10) : null,
  }
}

function assertDateOrder(startDate: string, endDate: string | null) {
  if (endDate && endDate < startDate) {
    throw new EmployeeAssignmentInputError('End date must be on or after the start date')
  }
}

function dayBefore(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  date.setUTCDate(date.getUTCDate() - 1)
  return date.toISOString().slice(0, 10)
}

async function lockEmployee(tx: DbTransaction, organizationId: string, employeeId: string) {
  const [employee] = await tx
    .select({ id: employees.id })
    .from(employees)
    .where(and(eq(employees.id, employeeId), eq(employees.organizationId, organizationId)))
    .limit(1)
    .for('update')
  return employee ?? null
}

async function requireCatalog(
  tx: DbTransaction,
  organizationId: string,
  departmentId: string,
  designationId: string
) {
  const [department] = await tx
    .select({ id: departments.id })
    .from(departments)
    .where(and(eq(departments.id, departmentId), eq(departments.organizationId, organizationId)))
    .limit(1)
  if (!department) throw new DepartmentNotFoundError()

  const [designation] = await tx
    .select({ id: designations.id })
    .from(designations)
    .where(and(eq(designations.id, designationId), eq(designations.organizationId, organizationId)))
    .limit(1)
  if (!designation) throw new DesignationNotFoundError()
}

async function closeOtherActiveAssignment(
  tx: DbTransaction,
  params: {
    organizationId: string
    employeeId: string
    assignmentId: string
    startDate: string
    userId: string
  }
) {
  const [previous] = await tx
    .select({
      id: employeeAssignments.id,
      startDate: employeeAssignments.startDate,
      endDate: employeeAssignments.endDate,
    })
    .from(employeeAssignments)
    .where(
      and(
        eq(employeeAssignments.organizationId, params.organizationId),
        eq(employeeAssignments.employeeId, params.employeeId),
        eq(employeeAssignments.status, 'active'),
        ne(employeeAssignments.id, params.assignmentId)
      )
    )
    .limit(1)
  if (!previous) return

  let endDate = previous.endDate
  if (!endDate) {
    const computed = dayBefore(params.startDate)
    if (computed < previous.startDate) {
      throw new EmployeeAssignmentInputError(
        'Set an end date on the current assignment before activating this one'
      )
    }
    endDate = computed
  }

  await tx
    .update(employeeAssignments)
    .set({
      status: 'inactive',
      endDate,
      updatedBy: params.userId,
      updatedAt: new Date(),
    })
    .where(eq(employeeAssignments.id, previous.id))
}

function assignmentSelect() {
  return db
    .select(assignmentColumns)
    .from(employeeAssignments)
    .innerJoin(departments, eq(departments.id, employeeAssignments.departmentId))
    .innerJoin(designations, eq(designations.id, employeeAssignments.designationId))
}

export async function listEmployeeAssignments(params: {
  organizationId: string
  employeeId: string
  page: number
  pageSize: number
  skip: number
}) {
  const whereClause = and(
    eq(employeeAssignments.organizationId, params.organizationId),
    eq(employeeAssignments.employeeId, params.employeeId)
  )
  const [rows, totalResult] = await Promise.all([
    assignmentSelect()
      .where(whereClause)
      .orderBy(desc(employeeAssignments.startDate), desc(employeeAssignments.createdAt))
      .limit(params.pageSize)
      .offset(params.skip),
    db.select({ count: count() }).from(employeeAssignments).where(whereClause),
  ])
  return {
    assignments: rows.map(toAssignment),
    total: totalResult[0]?.count ?? 0,
  }
}

export async function getEmployeeAssignment(organizationId: string, employeeId: string, id: string) {
  const [row] = await assignmentSelect()
    .where(
      and(
        eq(employeeAssignments.organizationId, organizationId),
        eq(employeeAssignments.employeeId, employeeId),
        eq(employeeAssignments.id, id)
      )
    )
    .limit(1)
  return row ? toAssignment(row) : null
}

export async function createEmployeeAssignment(
  organizationId: string,
  employeeId: string,
  userId: string,
  input: EmployeeAssignmentInput
) {
  const endDate = input.endDate ?? null
  assertDateOrder(input.startDate, endDate)
  const createdId = await db.transaction(async (tx) => {
    const employee = await lockEmployee(tx, organizationId, employeeId)
    if (!employee) return null
    await requireCatalog(tx, organizationId, input.departmentId, input.designationId)
    const [existing] = await tx
      .select({ id: employeeAssignments.id })
      .from(employeeAssignments)
      .where(
        and(
          eq(employeeAssignments.organizationId, organizationId),
          eq(employeeAssignments.employeeId, employeeId)
        )
      )
      .limit(1)
    const [row] = await tx
      .insert(employeeAssignments)
      .values({
        organizationId,
        employeeId,
        departmentId: input.departmentId,
        designationId: input.designationId,
        hourlyRate: input.hourlyRate,
        startDate: input.startDate,
        endDate,
        status: existing ? 'inactive' : 'active',
        createdBy: userId,
        updatedBy: userId,
      })
      .returning({ id: employeeAssignments.id })
    if (!row) throw new Error('Failed to create assignment')
    return row.id
  })
  if (!createdId) return null
  const created = await getEmployeeAssignment(organizationId, employeeId, createdId)
  if (!created) throw new Error('Failed to create assignment')
  return created
}

export async function updateEmployeeAssignment(
  organizationId: string,
  employeeId: string,
  assignmentId: string,
  userId: string,
  input: EmployeeAssignmentUpdateInput
) {
  const endDate = input.endDate ?? null
  assertDateOrder(input.startDate, endDate)
  const updatedId = await db.transaction(async (tx) => {
    const employee = await lockEmployee(tx, organizationId, employeeId)
    if (!employee) return null
    const [current] = await tx
      .select({ id: employeeAssignments.id })
      .from(employeeAssignments)
      .where(
        and(
          eq(employeeAssignments.id, assignmentId),
          eq(employeeAssignments.employeeId, employeeId),
          eq(employeeAssignments.organizationId, organizationId)
        )
      )
      .limit(1)
    if (!current) return null
    await requireCatalog(tx, organizationId, input.departmentId, input.designationId)
    if (input.status === 'active') {
      await closeOtherActiveAssignment(tx, {
        organizationId,
        employeeId,
        assignmentId,
        startDate: input.startDate,
        userId,
      })
    }
    const [row] = await tx
      .update(employeeAssignments)
      .set({
        departmentId: input.departmentId,
        designationId: input.designationId,
        hourlyRate: input.hourlyRate,
        startDate: input.startDate,
        endDate,
        status: input.status,
        updatedBy: userId,
        updatedAt: new Date(),
      })
      .where(eq(employeeAssignments.id, assignmentId))
      .returning({ id: employeeAssignments.id })
    return row?.id ?? null
  })
  if (!updatedId) return null
  const updated = await getEmployeeAssignment(organizationId, employeeId, updatedId)
  if (!updated) throw new Error('Failed to update assignment')
  return updated
}
