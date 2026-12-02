import { NextResponse } from 'next/server'
import { authorizeTimesheet, timesheetErrorResponse } from '@/app/api/timesheets/http'
import { badRequestResponse, notFoundResponse } from '@/lib/api-helpers'
import { getEmployeeTimecard } from '@/services/server/timesheets/timesheet-service'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ employeeId: string }> }
) {
  try {
    const { employeeId } = await params
    const ctx = await authorizeTimesheet(request)
    const periodId = new URL(request.url).searchParams.get('periodId') ?? ''
    if (!periodId) return badRequestResponse('A pay period is required')
    const timecard = await getEmployeeTimecard(ctx.organization.id, periodId, employeeId)
    if (!timecard) return notFoundResponse('Employee or pay period not found')
    return NextResponse.json(timecard)
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to fetch timecard')
  }
}
