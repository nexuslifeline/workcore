import { NextResponse } from 'next/server'
import { badRequestResponse, errorResponse, notFoundResponse } from '@/lib/api-helpers'
import { PERMISSIONS } from '@/lib/constants/permission-codes'
import { resolvePermissions, validatePermissions } from '@/lib/shared/permissions'
import {
  DepartmentInUseError,
  DepartmentNameConflictError,
  deleteDepartment,
  getDepartment,
  updateDepartment,
} from '@/services/server/departments/department-service'
import {
  resolveRequestContext,
  validateRequestContext,
} from '@/services/server/organizations/organization-service'
import type { DepartmentInput } from '@/types/department'

function parseDepartmentBody(body: Record<string, unknown>): { input: DepartmentInput } | { error: string } {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name) return { error: 'Department name is required' }
  return {
    input: {
      name,
      description: typeof body.description === 'string' ? body.description : null,
    },
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    const department = await getDepartment(ctx.organization.id, id)
    if (!department) return notFoundResponse('Department not found')
    return NextResponse.json({ department })
  } catch (error) {
    if (error instanceof NextResponse) return error
    return errorResponse('Failed to fetch department', 500, error)
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    const body = await request.json()
    const parsed = parseDepartmentBody(body)
    if ('error' in parsed) return badRequestResponse(parsed.error)
    const department = await updateDepartment(ctx.organization.id, id, ctx.user.id, parsed.input)
    if (!department) return notFoundResponse('Department not found')
    return NextResponse.json({ department })
  } catch (error) {
    if (error instanceof NextResponse) return error
    if (error instanceof DepartmentNameConflictError) return badRequestResponse(error.message)
    return errorResponse('Failed to update department', 500, error)
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    const department = await deleteDepartment(ctx.organization.id, id)
    if (!department) return notFoundResponse('Department not found')
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof NextResponse) return error
    if (error instanceof DepartmentInUseError) return badRequestResponse(error.message)
    return errorResponse('Failed to delete department', 500, error)
  }
}
