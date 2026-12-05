import { NextResponse } from 'next/server'
import { authorizePayPeriod, timesheetErrorResponse } from '@/app/api/timesheets/http'
import { isStatusOnlyBody, parsePayPeriodInput } from '@/features/timesheets/pay-period'
import { badRequestResponse, notFoundResponse } from '@/lib/api-helpers'
import {
  deletePayPeriod,
  getPayPeriod,
  updatePayPeriod,
  updatePayPeriodStatus,
} from '@/services/server/timesheets/timesheet-service'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const ctx = await authorizePayPeriod(request)
    const period = await getPayPeriod(ctx.organization.id, id)
    if (!period) return notFoundResponse('Pay period not found')
    return NextResponse.json({ period })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to fetch pay period')
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const ctx = await authorizePayPeriod(request)
    const body = await request.json()
    const period = isStatusOnlyBody(body)
      ? await updatePayPeriodStatus(ctx.organization.id, ctx.user.id, id, body.status)
      : null
    if (isStatusOnlyBody(body)) {
      if (!period) return notFoundResponse('Pay period not found')
      return NextResponse.json({ period })
    }
    const parsed = parsePayPeriodInput(body)
    if ('error' in parsed) return badRequestResponse(parsed.error)
    const updated = await updatePayPeriod(ctx.organization.id, ctx.user.id, id, parsed.input)
    if (!updated) return notFoundResponse('Pay period not found')
    return NextResponse.json({ period: updated })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to update pay period')
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const ctx = await authorizePayPeriod(request)
    const deleted = await deletePayPeriod(ctx.organization.id, id)
    if (!deleted) return notFoundResponse('Pay period not found')
    return NextResponse.json({ ok: true })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to delete pay period')
  }
}
