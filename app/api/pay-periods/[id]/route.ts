import { NextResponse } from 'next/server'
import { authorizeTimesheet, timesheetErrorResponse } from '@/app/api/timesheets/http'
import { badRequestResponse, notFoundResponse } from '@/lib/api-helpers'
import {
  deletePayPeriod,
  getPayPeriod,
  updatePayPeriod,
} from '@/services/server/timesheets/timesheet-service'

function parsePeriodBody(body: Record<string, unknown>) {
  const startDate = typeof body.startDate === 'string' ? body.startDate.trim() : ''
  const endDate = typeof body.endDate === 'string' ? body.endDate.trim() : ''
  if (!startDate || !endDate) return { error: 'Start date and end date are required' as const }
  return { input: { startDate, endDate } }
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const ctx = await authorizeTimesheet(request)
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
    const ctx = await authorizeTimesheet(request)
    const body = await request.json()
    const parsed = parsePeriodBody(body)
    if ('error' in parsed) return badRequestResponse(parsed.error)
    const period = await updatePayPeriod(ctx.organization.id, ctx.user.id, id, parsed.input)
    if (!period) return notFoundResponse('Pay period not found')
    return NextResponse.json({ period })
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
    const ctx = await authorizeTimesheet(request)
    const deleted = await deletePayPeriod(ctx.organization.id, id)
    if (!deleted) return notFoundResponse('Pay period not found')
    return NextResponse.json({ ok: true })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to delete pay period')
  }
}
