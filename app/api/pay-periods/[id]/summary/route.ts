import { NextResponse } from 'next/server'
import { authorizeTimesheet, timesheetErrorResponse } from '@/app/api/timesheets/http'
import { notFoundResponse } from '@/lib/api-helpers'
import { getTimesheetSummary } from '@/services/server/timesheets/timesheet-service'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const ctx = await authorizeTimesheet(request)
    const summary = await getTimesheetSummary(ctx.organization.id, id)
    if (!summary) return notFoundResponse('Pay period not found')
    return NextResponse.json(summary)
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to fetch timesheet summary')
  }
}
