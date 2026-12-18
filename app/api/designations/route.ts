import { NextResponse } from 'next/server'
import { badRequestResponse, errorResponse } from '@/lib/api-helpers'
import { PERMISSIONS } from '@/lib/constants/permission-codes'
import { createPaginationResponse, parseListQuery } from '@/lib/pagination-helpers'
import { resolvePermissions, validatePermissions } from '@/lib/shared/permissions'
import {
  createDesignation,
  DesignationNameConflictError,
  listDesignations,
} from '@/services/server/designations/designation-service'
import {
  resolveRequestContext,
  validateRequestContext,
} from '@/services/server/organizations/organization-service'
import type { DesignationInput } from '@/types/designation'

function parseDesignationBody(body: Record<string, unknown>): { input: DesignationInput } | { error: string } {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  if (!name) return { error: 'Designation name is required' }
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
    const { designations, total } = await listDesignations({
      organizationId: ctx.organization.id,
      page,
      pageSize,
      skip,
      search: search || undefined,
    })
    return NextResponse.json({
      designations,
      pagination: createPaginationResponse(page, pageSize, total),
    })
  } catch (error) {
    if (error instanceof NextResponse) return error
    return errorResponse('Failed to fetch designations', 500, error)
  }
}

export async function POST(request: Request) {
  try {
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    const body = await request.json()
    const parsed = parseDesignationBody(body)
    if ('error' in parsed) return badRequestResponse(parsed.error)
    const designation = await createDesignation(ctx.organization.id, ctx.user.id, parsed.input)
    return NextResponse.json({ designation }, { status: 201 })
  } catch (error) {
    if (error instanceof NextResponse) return error
    if (error instanceof DesignationNameConflictError) return badRequestResponse(error.message)
    return errorResponse('Failed to create designation', 500, error)
  }
}
