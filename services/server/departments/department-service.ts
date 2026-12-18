import { and, count, desc, eq, ilike, ne, or, sql } from 'drizzle-orm'
import { departments } from '@/db/schema'
import { db } from '@/lib/db'
import type { DepartmentInput } from '@/types/department'

export class DepartmentNameConflictError extends Error {
  constructor() {
    super('A department with this name already exists in the organization')
    this.name = 'DepartmentNameConflictError'
  }
}

export class DepartmentInUseError extends Error {
  constructor() {
    super('This department is used by an employee assignment and cannot be deleted')
    this.name = 'DepartmentInUseError'
  }
}

function blankToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? ''
  return trimmed === '' ? null : trimmed
}

function toRow(input: DepartmentInput) {
  return {
    name: input.name.trim(),
    description: blankToNull(input.description),
  }
}

function pgCode(error: unknown): string {
  const seen = new Set<unknown>()
  let current: unknown = error
  while (current && typeof current === 'object' && !seen.has(current)) {
    seen.add(current)
    const record = current as { code?: unknown; cause?: unknown }
    if (typeof record.code === 'string') return record.code
    current = record.cause
  }
  return ''
}

export async function departmentNameExists(params: {
  organizationId: string
  name: string
  excludeId?: string
}): Promise<boolean> {
  const conditions = [
    eq(departments.organizationId, params.organizationId),
    eq(sql`lower(${departments.name})`, params.name.trim().toLowerCase()),
  ]
  if (params.excludeId) {
    conditions.push(ne(departments.id, params.excludeId))
  }
  const [row] = await db
    .select({ id: departments.id })
    .from(departments)
    .where(and(...conditions))
    .limit(1)
  return Boolean(row)
}

export async function listDepartments(params: {
  organizationId: string
  page: number
  pageSize: number
  skip: number
  search?: string
}) {
  const conditions = [eq(departments.organizationId, params.organizationId)]
  if (params.search) {
    const term = `%${params.search}%`
    conditions.push(or(ilike(departments.name, term), ilike(departments.description, term))!)
  }
  const whereClause = and(...conditions)
  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(departments)
      .where(whereClause)
      .orderBy(desc(departments.updatedAt))
      .limit(params.pageSize)
      .offset(params.skip),
    db.select({ count: count() }).from(departments).where(whereClause),
  ])
  return { departments: rows, total: totalResult[0]?.count ?? 0 }
}

export async function getDepartment(organizationId: string, id: string) {
  const [row] = await db
    .select()
    .from(departments)
    .where(and(eq(departments.id, id), eq(departments.organizationId, organizationId)))
    .limit(1)
  return row ?? null
}

export async function createDepartment(organizationId: string, userId: string, input: DepartmentInput) {
  if (await departmentNameExists({ organizationId, name: input.name })) {
    throw new DepartmentNameConflictError()
  }
  try {
    const [row] = await db
      .insert(departments)
      .values({
        organizationId,
        ...toRow(input),
        createdBy: userId,
        updatedBy: userId,
      })
      .returning()
    return row
  } catch (error) {
    if (pgCode(error) === '23505') throw new DepartmentNameConflictError()
    throw error
  }
}

export async function updateDepartment(
  organizationId: string,
  id: string,
  userId: string,
  input: DepartmentInput
) {
  if (await departmentNameExists({ organizationId, name: input.name, excludeId: id })) {
    throw new DepartmentNameConflictError()
  }
  try {
    const [row] = await db
      .update(departments)
      .set({
        ...toRow(input),
        updatedBy: userId,
        updatedAt: new Date(),
      })
      .where(and(eq(departments.id, id), eq(departments.organizationId, organizationId)))
      .returning()
    return row ?? null
  } catch (error) {
    if (pgCode(error) === '23505') throw new DepartmentNameConflictError()
    throw error
  }
}

export async function deleteDepartment(organizationId: string, id: string) {
  try {
    const [row] = await db
      .delete(departments)
      .where(and(eq(departments.id, id), eq(departments.organizationId, organizationId)))
      .returning()
    return row ?? null
  } catch (error) {
    if (pgCode(error) === '23503') throw new DepartmentInUseError()
    throw error
  }
}
