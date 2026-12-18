import { NextResponse } from 'next/server'
import { badRequestResponse, errorResponse } from '@/lib/api-helpers'
import { PERMISSIONS } from '@/lib/constants/permission-codes'
import { createPaginationResponse, parseListQuery } from '@/lib/pagination-helpers'
import { resolvePermissions, validatePermissions } from '@/lib/shared/permissions'
import {
  createDepartment,
  DepartmentNameConflictError,
  listDepartments,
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

export async function GET(request: Request) {
  try {
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    const { searchParams } = new URL(request.url)
    const { page, pageSize, skip, search } = parseListQuery(searchParams)
    const { departments, total } = await listDepartments({
      organizationId: ctx.organization.id,
      page,
      pageSize,
      skip,
      search: search || undefined,
    })
    return NextResponse.json({
      departments,
      pagination: createPaginationResponse(page, pageSize, total),
    })
  } catch (error) {
    if (error instanceof NextResponse) return error
    return errorResponse('Failed to fetch departments', 500, error)
  }
}

export async function POST(request: Request) {
  try {
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    const body = await request.json()
    const parsed = parseDepartmentBody(body)
    if ('error' in parsed) return badRequestResponse(parsed.error)
    const department = await createDepartment(ctx.organization.id, ctx.user.id, parsed.input)
    return NextResponse.json({ department }, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) return error
    if (error instanceof DepartmentNameConflictError) return badRequestResponse(error.message)
    return errorResponse('Failed to create department', 500, error)
  }
}
