import { NextResponse } from 'next/server'
import { badRequestResponse, errorResponse, notFoundResponse } from '@/lib/api-helpers'
import { PERMISSIONS } from '@/lib/constants/permission-codes'
import { createPaginationResponse, parseListQuery } from '@/lib/pagination-helpers'
import { resolvePermissions, validatePermissions } from '@/lib/shared/permissions'
import { getEmployee } from '@/services/server/employees/employee-service'
import {
  createEmployeeAssignment,
  DepartmentNotFoundError,
  DesignationNotFoundError,
  EmployeeAssignmentInputError,
  listEmployeeAssignments,
} from '@/services/server/employees/employee-assignment-service'
import {
  resolveRequestContext,
  validateRequestContext,
} from '@/services/server/organizations/organization-service'
import type { EmployeeAssignmentInput } from '@/types/employee-assignment'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function parseDateOnly(value: unknown): string | null {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null
  }
  return value
}

function parseUuid(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return UUID_PATTERN.test(trimmed) ? trimmed : null
}

function parseHourlyRate(value: unknown): string | null {
  if (typeof value !== 'string' && typeof value !== 'number') return null
  const raw = typeof value === 'number' ? String(value) : value.trim()
  if (!raw) return null
  const num = Number(raw)
  if (!Number.isFinite(num) || num < 0 || num >= 10_000_000_000) return null
  return num.toFixed(2)
}

function parseEndDate(value: unknown): { endDate: string | null } | { error: string } {
  if (value === undefined || value === null || value === '') return { endDate: null }
  const endDate = parseDateOnly(value)
  if (!endDate) return { error: 'End date must be a valid date' }
  return { endDate }
}

function parseAssignmentBody(body: Record<string, unknown>): { input: EmployeeAssignmentInput } | { error: string } {
  const departmentId = parseUuid(body.departmentId)
  const designationId = parseUuid(body.designationId)
  const hourlyRate = parseHourlyRate(body.hourlyRate)
  const startDate = parseDateOnly(body.startDate)
  const end = parseEndDate(body.endDate)
  if (!departmentId) return { error: 'Department is required' }
  if (!designationId) return { error: 'Designation is required' }
  if (!hourlyRate) return { error: 'Hourly rate must be zero or more' }
  if (!startDate) return { error: 'A valid start date is required' }
  if ('error' in end) return end
  if (end.endDate && end.endDate < startDate) {
    return { error: 'End date must be on or after the start date' }
  }
  return {
    input: {
      departmentId,
      designationId,
      hourlyRate,
      startDate,
      endDate: end.endDate,
    },
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    if (!UUID_PATTERN.test(id)) return notFoundResponse('Employee not found')
    const employee = await getEmployee(ctx.organization.id, id)
    if (!employee) return notFoundResponse('Employee not found')
    const { searchParams } = new URL(request.url)
    const { page, pageSize, skip } = parseListQuery(searchParams)
    const { assignments, total } = await listEmployeeAssignments({
      organizationId: ctx.organization.id,
      employeeId: id,
      page,
      pageSize,
      skip,
    })
    return NextResponse.json({
      assignments,
      pagination: createPaginationResponse(page, pageSize, total),
    })
  } catch (error) {
    if (error instanceof NextResponse) return error
    return errorResponse('Failed to fetch assignments', 500, error)
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    if (!UUID_PATTERN.test(id)) return notFoundResponse('Employee not found')
    const employee = await getEmployee(ctx.organization.id, id)
    if (!employee) return notFoundResponse('Employee not found')
    const body = await request.json()
    const parsed = parseAssignmentBody(body)
    if ('error' in parsed) return badRequestResponse(parsed.error)
    const assignment = await createEmployeeAssignment(ctx.organization.id, id, ctx.user.id, parsed.input)
    if (!assignment) return notFoundResponse('Employee not found')
    return NextResponse.json({ assignment }, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) return error
    if (error instanceof DepartmentNotFoundError || error instanceof DesignationNotFoundError) {
      return badRequestResponse(error.message)
    }
    if (error instanceof EmployeeAssignmentInputError) return badRequestResponse(error.message)
    return errorResponse('Failed to create assignment', 500, error)
  }
}
