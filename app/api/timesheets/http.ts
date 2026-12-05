import { NextResponse } from 'next/server'
import { badRequestResponse, errorResponse } from '@/lib/api-helpers'
import { PERMISSIONS } from '@/lib/constants/permission-codes'
import { resolvePermissions, validatePermissions } from '@/lib/shared/permissions'
import {
  resolveRequestContext,
  validateRequestContext,
} from '@/services/server/organizations/organization-service'
import {
  TimesheetConflictError,
  TimesheetInputError,
} from '@/services/server/timesheets/timesheet-service'

export async function authorizeTimesheet(request: Request) {
  const ctx = validateRequestContext(await resolveRequestContext(request))
  validatePermissions(await resolvePermissions(ctx), PERMISSIONS.TIMESHEETS)
  return ctx
}

export async function authorizePayPeriod(request: Request) {
  const ctx = validateRequestContext(await resolveRequestContext(request))
  validatePermissions(await resolvePermissions(ctx), [
    PERMISSIONS.TIMESHEETS,
    PERMISSIONS.SETTINGS_PAYROLL,
  ])
  return ctx
}

export function timesheetErrorResponse(error: unknown, fallback: string) {
  if (error instanceof NextResponse) return error
  if (error instanceof TimesheetInputError || error instanceof TimesheetConflictError) {
    return badRequestResponse(error.message)
  }
  return errorResponse(fallback, 500, error)
}
