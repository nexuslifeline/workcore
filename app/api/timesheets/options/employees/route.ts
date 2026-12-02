import { NextResponse } from 'next/server'
import { authorizeTimesheet, timesheetErrorResponse } from '@/app/api/timesheets/http'
import { listTimesheetEmployees } from '@/services/server/timesheets/timesheet-service'

export async function GET(request: Request) {
  try {
    const ctx = await authorizeTimesheet(request)
    const search = new URL(request.url).searchParams.get('search') ?? ''
    const employees = await listTimesheetEmployees(ctx.organization.id, search)
    return NextResponse.json({ employees })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to fetch employees')
  }
}
