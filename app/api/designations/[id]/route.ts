import { NextResponse } from 'next/server'
import { badRequestResponse, errorResponse, notFoundResponse } from '@/lib/api-helpers'
import { PERMISSIONS } from '@/lib/constants/permission-codes'
import { resolvePermissions, validatePermissions } from '@/lib/shared/permissions'
import {
  deleteDesignation,
  DesignationInUseError,
  DesignationNameConflictError,
  getDesignation,
  updateDesignation,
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

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    const designation = await getDesignation(ctx.organization.id, id)
    if (!designation) return notFoundResponse('Designation not found')
    return NextResponse.json({ designation })
  } catch (error) {
    if (error instanceof NextResponse) return error
    return errorResponse('Failed to fetch designation', 500, error)
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    const body = await request.json()
    const parsed = parseDesignationBody(body)
    if ('error' in parsed) return badRequestResponse(parsed.error)
    const designation = await updateDesignation(ctx.organization.id, id, ctx.user.id, parsed.input)
    if (!designation) return notFoundResponse('Designation not found')
    return NextResponse.json({ designation })
  } catch (error) {
    if (error instanceof NextResponse) return error
    if (error instanceof DesignationNameConflictError) return badRequestResponse(error.message)
    return errorResponse('Failed to update designation', 500, error)
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const ctx = validateRequestContext(await resolveRequestContext(request))
    validatePermissions(await resolvePermissions(ctx), PERMISSIONS.EMPLOYEES)
    const designation = await deleteDesignation(ctx.organization.id, id)
    if (!designation) return notFoundResponse('Designation not found')
    return NextResponse.json({ success: true })
  } catch (error) {
    if (error instanceof NextResponse) return error
    if (error instanceof DesignationInUseError) return badRequestResponse(error.message)
    return errorResponse('Failed to delete designation', 500, error)
  }
}
