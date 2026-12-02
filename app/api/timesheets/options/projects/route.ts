import { NextResponse } from 'next/server'
import { authorizeTimesheet, timesheetErrorResponse } from '@/app/api/timesheets/http'
import { listTimesheetProjects } from '@/services/server/timesheets/timesheet-service'

export async function GET(request: Request) {
  try {
    const ctx = await authorizeTimesheet(request)
    const search = new URL(request.url).searchParams.get('search') ?? ''
    const projects = await listTimesheetProjects(ctx.organization.id, search)
    return NextResponse.json({ projects })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to fetch projects')
  }
}
