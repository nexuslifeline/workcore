import { NextResponse } from 'next/server'
import { authorizeTimesheet, timesheetErrorResponse } from '@/app/api/timesheets/http'
import { getTimesheetRange } from '@/services/server/timesheets/timesheet-service'

export async function GET(request: Request) {
  try {
    const ctx = await authorizeTimesheet(request)
    const params = new URL(request.url).searchParams
    const summary = await getTimesheetRange(
      ctx.organization.id,
      params.get('from') ?? '',
      params.get('to') ?? ''
    )
    return NextResponse.json(summary)
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to fetch timesheet')
  }
}
