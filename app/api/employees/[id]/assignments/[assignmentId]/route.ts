import { NextResponse } from 'next/server'
import { badRequestResponse, errorResponse, notFoundResponse } from '@/lib/api-helpers'
import { PERMISSIONS } from '@/lib/constants/permission-codes'
import { resolvePermissions, validatePermissions } from '@/lib/shared/permissions'
import { getEmployee } from '@/services/server/employees/employee-service'
import {
  DepartmentNotFoundError,
  DesignationNotFoundError,
  EmployeeAssignmentInputError,
  getEmployeeAssignment,
  updateEmployeeAssignment,
} from '@/services/server/employees/employee-assignment-service'
import {
  resolveRequestContext,
  validateRequestContext,
} from '@/services/server/organizations/organization-service'
import type { EmployeeAssignmentStatus, EmployeeAssignmentUpdateInput } from '@/types/employee-assignment'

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

function parseStatus(value: unknown): EmployeeAssignmentStatus | null {
  if (value === 'active' || value === 'inactive') return value
  return null
}

function parseAssignmentBody(
  body: Record<string, unknown>
): { input: EmployeeAssignmentUpdateInput } | { error: string } {
  const departmentId = parseUuid(body.departmentId)
  const designationId = parseUuid(body.designationId)
  const hourlyRate = parseHourlyRate(body.hourlyRate)
  const startDate = parseDateOnly(body.startDate)
  const end = parseEndDate(body.endDate)
  const status = parseStatus(body.status)
  if (!departmentId) return { error: 'Department is required' }
  if (!designationId) return { error: 'Designation is required' }
  if (!hourlyRate) return { error: 'Hourly rate must be zero or more' }
  if (!startDate) return { error: 'A valid start date is required' }
  if ('error' in end) return end
  if (end.endDate && end.endDate < startDate) {
    return { error: 'End date must be on or after the start date' }
  }
  if (!status) return { error: 'Status must be active or inactive' }
  return {
    input: {
      departmentId,
      designationId,
      hourlyRate,
      startDate,
      endDate: end.endDate,
      status,
    },
  }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; assignmentId: string }> }
) {
  try {
    const { id, assignmentId } = await params
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    if (!UUID_PATTERN.test(id)) return notFoundResponse('Employee not found')
    if (!UUID_PATTERN.test(assignmentId)) return notFoundResponse('Assignment not found')
    const employee = await getEmployee(ctx.organization.id, id)
    if (!employee) return notFoundResponse('Employee not found')
    const assignment = await getEmployeeAssignment(ctx.organization.id, id, assignmentId)
    if (!assignment) return notFoundResponse('Assignment not found')
    return NextResponse.json({ assignment })
  } catch (error) {
    if (error instanceof NextResponse) return error
    return errorResponse('Failed to fetch assignment', 500, error)
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; assignmentId: string }> }
) {
  try {
    const { id, assignmentId } = await params
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    if (!UUID_PATTERN.test(id)) return notFoundResponse('Employee not found')
    if (!UUID_PATTERN.test(assignmentId)) return notFoundResponse('Assignment not found')
    const employee = await getEmployee(ctx.organization.id, id)
    if (!employee) return notFoundResponse('Employee not found')
    const body = await request.json()
    const parsed = parseAssignmentBody(body)
    if ('error' in parsed) return badRequestResponse(parsed.error)
    const assignment = await updateEmployeeAssignment(
      ctx.organization.id,
      id,
      assignmentId,
      ctx.user.id,
      parsed.input
    )
    if (!assignment) return notFoundResponse('Assignment not found')
    return NextResponse.json({ assignment })
  } catch (error) {
    if (error instanceof NextResponse) return error
    if (error instanceof DepartmentNotFoundError || error instanceof DesignationNotFoundError) {
      return badRequestResponse(error.message)
    }
    if (error instanceof EmployeeAssignmentInputError) return badRequestResponse(error.message)
    return errorResponse('Failed to update assignment', 500, error)
  }
}
