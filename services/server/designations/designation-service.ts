import { and, count, desc, eq, ilike, ne, or, sql } from 'drizzle-orm'
import { designations } from '@/db/schema'
import { db } from '@/lib/db'
import type { DesignationInput } from '@/types/designation'

export class DesignationNameConflictError extends Error {
  constructor() {
    super('A designation with this name already exists in the organization')
    this.name = 'DesignationNameConflictError'
  }
}

export class DesignationInUseError extends Error {
  constructor() {
    super('This designation is used by an employee assignment and cannot be deleted')
    this.name = 'DesignationInUseError'
  }
}

function blankToNull(value: string | null | undefined): string | null {
  const trimmed = value?.trim() ?? ''
  return trimmed === '' ? null : trimmed
}

function toRow(input: DesignationInput) {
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

export async function designationNameExists(params: {
  organizationId: string
  name: string
  excludeId?: string
}): Promise<boolean> {
  const conditions = [
    eq(designations.organizationId, params.organizationId),
    eq(sql`lower(${designations.name})`, params.name.trim().toLowerCase()),
  ]
  if (params.excludeId) {
    conditions.push(ne(designations.id, params.excludeId))
  }
  const [row] = await db
    .select({ id: designations.id })
    .from(designations)
    .where(and(...conditions))
    .limit(1)
  return Boolean(row)
}

export async function listDesignations(params: {
  organizationId: string
  page: number
  pageSize: number
  skip: number
  search?: string
}) {
  const conditions = [eq(designations.organizationId, params.organizationId)]
  if (params.search) {
    const term = `%${params.search}%`
    conditions.push(or(ilike(designations.name, term), ilike(designations.description, term))!)
  }
  const whereClause = and(...conditions)
  const [rows, totalResult] = await Promise.all([
    db
      .select()
      .from(designations)
      .where(whereClause)
      .orderBy(desc(designations.updatedAt))
      .limit(params.pageSize)
      .offset(params.skip),
    db.select({ count: count() }).from(designations).where(whereClause),
  ])
  return { designations: rows, total: totalResult[0]?.count ?? 0 }
}

export async function getDesignation(organizationId: string, id: string) {
  const [row] = await db
    .select()
    .from(designations)
    .where(and(eq(designations.id, id), eq(designations.organizationId, organizationId)))
    .limit(1)
  return row ?? null
}

export async function createDesignation(organizationId: string, userId: string, input: DesignationInput) {
  if (await designationNameExists({ organizationId, name: input.name })) {
    throw new DesignationNameConflictError()
  }
  try {
    const [row] = await db
      .insert(designations)
      .values({
        organizationId,
        ...toRow(input),
        createdBy: userId,
        updatedBy: userId,
      })
      .returning()
    return row
  } catch (error) {
    if (pgCode(error) === '23505') throw new DesignationNameConflictError()
    throw error
  }
}

export async function updateDesignation(
  organizationId: string,
  id: string,
  userId: string,
  input: DesignationInput
) {
  if (await designationNameExists({ organizationId, name: input.name, excludeId: id })) {
    throw new DesignationNameConflictError()
  }
  try {
    const [row] = await db
      .update(designations)
      .set({
        ...toRow(input),
        updatedBy: userId,
        updatedAt: new Date(),
      })
      .where(and(eq(designations.id, id), eq(designations.organizationId, organizationId)))
      .returning()
    return row ?? null
  } catch (error) {
    if (pgCode(error) === '23505') throw new DesignationNameConflictError()
    throw error
  }
}

export async function deleteDesignation(organizationId: string, id: string) {
  try {
    const [row] = await db
      .delete(designations)
      .where(and(eq(designations.id, id), eq(designations.organizationId, organizationId)))
      .returning()
    return row ?? null
  } catch (error) {
    if (pgCode(error) === '23503') throw new DesignationInUseError()
    throw error
  }
}
