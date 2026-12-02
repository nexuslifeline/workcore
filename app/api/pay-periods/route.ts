import { NextResponse } from 'next/server'
import { authorizeTimesheet, timesheetErrorResponse } from '@/app/api/timesheets/http'
import { badRequestResponse } from '@/lib/api-helpers'
import { createPayPeriod, listPayPeriods } from '@/services/server/timesheets/timesheet-service'

function parsePeriodBody(body: Record<string, unknown>) {
  const startDate = typeof body.startDate === 'string' ? body.startDate.trim() : ''
  const endDate = typeof body.endDate === 'string' ? body.endDate.trim() : ''
  if (!startDate || !endDate) return { error: 'Start date and end date are required' as const }
  return { input: { startDate, endDate } }
}

export async function GET(request: Request) {
  try {
    const ctx = await authorizeTimesheet(request)
    const periods = await listPayPeriods(ctx.organization.id)
    return NextResponse.json({ periods })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to fetch pay periods')
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await authorizeTimesheet(request)
    const body = await request.json()
    const parsed = parsePeriodBody(body)
    if ('error' in parsed) return badRequestResponse(parsed.error)
    const period = await createPayPeriod(ctx.organization.id, ctx.user.id, parsed.input)
    return NextResponse.json({ period }, { status: 201 })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to create pay period')
  }
}
