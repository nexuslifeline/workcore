import { and, count, desc, eq, ilike, inArray, ne, or, sql } from 'drizzle-orm'
import { employees } from '@/db/schema'
import { db } from '@/lib/db'
import type { EmployeeInput, EmployeeNavigation } from '@/types/employee'

export class EmployeeCodeConflictError extends Error {
  constructor() {
    super('An employee with this code already exists in the organization')
    this.name = 'EmployeeCodeConflictError'
  }
}

function blankToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? ''
  return trimmed === '' ? null : trimmed
}

function toRow(input: EmployeeInput) {
  return {
    code: input.code.trim(),
    name: input.name.trim(),
    imageUrl: blankToNull(input.imageUrl),
    birthdate: blankToNull(input.birthdate),
    tin: blankToNull(input.tin),
    gender: input.gender,
    currentAddress: blankToNull(input.currentAddress),
    homeAddress: blankToNull(input.homeAddress),
    contactNumber: blankToNull(input.contactNumber),
    sssNumber: blankToNull(input.sssNumber),
    philhealthNumber: blankToNull(input.philhealthNumber),
    status: input.status,
  }
}

function isUniqueViolation(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const code = 'code' in error ? String((error as { code?: unknown }).code) : ''
  return code === '23505'
}

export async function employeeCodeExists(params: {
  organizationId: string
  code: string
  excludeId?: string
}): Promise<boolean> {
  const conditions = [
    eq(employees.organizationId, params.organizationId),
    eq(sql`lower(${employees.code})`, params.code.trim().toLowerCase()),
  ]
  if (params.excludeId) {
    conditions.push(ne(employees.id, params.excludeId))
  }
  const [row] = await db
    .select({ id: employees.id })
    .from(employees)
    .where(and(...conditions))
    .limit(1)
  return Boolean(row)
}

export async function listEmployees(params: {
  organizationId: string
  page: number
  pageSize: number
  skip: number
  search?: string
  status?: string[]
}) {
  const conditions = [eq(employees.organizationId, params.organizationId)]
  if (params.search) {
    const term = `%${params.search}%`
    conditions.push(or(ilike(employees.name, term), ilike(employees.code, term))!)
  }
  if (params.status && params.status.length > 0) {
    conditions.push(inArray(employees.status, params.status as Array<'active' | 'inactive'>))
  }
  const whereClause = and(...conditions)
  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(employees)
      .where(whereClause)
      .orderBy(desc(employees.updatedAt))
      .limit(params.pageSize)
      .offset(params.skip),
    db.select({ count: count() }).from(employees).where(whereClause),
  ])
  return { employees: rows, total: totalResult[0]?.count ?? 0 }
}

export async function getEmployeeNavigation(
  organizationId: string,
  id: string
): Promise<EmployeeNavigation> {
  const rows = (await db.execute(sql`
    WITH current AS (
      SELECT updated_at, id
      FROM employees
      WHERE organization_id = CAST(${organizationId} AS uuid)
        AND id = CAST(${id} AS uuid)
    )
    SELECT
      (
        SELECT COUNT(*)::int
        FROM employees AS e
        CROSS JOIN current AS c
        WHERE e.organization_id = CAST(${organizationId} AS uuid)
          AND (
            e.updated_at > c.updated_at
            OR (e.updated_at = c.updated_at AND e.id > c.id)
          )
      ) + 1 AS position,
      (
        SELECT COUNT(*)::int
        FROM employees
        WHERE organization_id = CAST(${organizationId} AS uuid)
      ) AS total,
      (
        SELECT e.id
        FROM employees AS e
        CROSS JOIN current AS c
        WHERE e.organization_id = CAST(${organizationId} AS uuid)
          AND (
            e.updated_at > c.updated_at
            OR (e.updated_at = c.updated_at AND e.id > c.id)
          )
        ORDER BY e.updated_at ASC, e.id ASC
        LIMIT 1
      ) AS previous_id,
      (
        SELECT e.id
        FROM employees AS e
        CROSS JOIN current AS c
        WHERE e.organization_id = CAST(${organizationId} AS uuid)
          AND (
            e.updated_at < c.updated_at
            OR (e.updated_at = c.updated_at AND e.id < c.id)
          )
        ORDER BY e.updated_at DESC, e.id DESC
        LIMIT 1
      ) AS next_id
  `)) as unknown as Array<{
    position: number | string
    total: number | string
    previous_id: string | null
    next_id: string | null
  }>

  const row = rows[0]
  return {
    index: Number(row?.position ?? 1),
    total: Number(row?.total ?? 0),
    previousId: row?.previous_id ?? null,
    nextId: row?.next_id ?? null,
  }
}

export async function getEmployee(organizationId: string, id: string) {
  const [row] = await db
    .select()
    .from(employees)
    .where(and(eq(employees.id, id), eq(employees.organizationId, organizationId)))
    .limit(1)
  return row ?? null
}

export async function createEmployee(organizationId: string, input: EmployeeInput) {
  if (await employeeCodeExists({ organizationId, code: input.code })) {
    throw new EmployeeCodeConflictError()
  }
  try {
    const [row] = await db
      .insert(employees)
      .values({
        organizationId,
        ...toRow(input),
      })
      .returning()
    return row
  } catch (error) {
    if (isUniqueViolation(error)) throw new EmployeeCodeConflictError()
    throw error
  }
}

export async function updateEmployee(
  organizationId: string,
  id: string,
  input: EmployeeInput
) {
  if (await employeeCodeExists({ organizationId, code: input.code, excludeId: id })) {
    throw new EmployeeCodeConflictError()
  }
  try {
    const [row] = await db
      .update(employees)
      .set({
        ...toRow(input),
        updatedAt: new Date(),
      })
      .where(and(eq(employees.id, id), eq(employees.organizationId, organizationId)))
      .returning()
    return row ?? null
  } catch (error) {
    if (isUniqueViolation(error)) throw new EmployeeCodeConflictError()
    throw error
  }
}
