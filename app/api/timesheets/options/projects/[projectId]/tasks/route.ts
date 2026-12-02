import { NextResponse } from 'next/server'
import { authorizeTimesheet, timesheetErrorResponse } from '@/app/api/timesheets/http'
import { listTimesheetTasks } from '@/services/server/timesheets/timesheet-service'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  try {
    const { projectId } = await params
    const ctx = await authorizeTimesheet(request)
    const tasks = await listTimesheetTasks(ctx.organization.id, projectId)
    return NextResponse.json({ tasks })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to fetch tasks')
  }
}
