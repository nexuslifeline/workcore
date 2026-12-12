import { NextResponse } from 'next/server'
import { authorizeTimesheet, timesheetErrorResponse } from '@/app/api/timesheets/http'
import { badRequestResponse, notFoundResponse } from '@/lib/api-helpers'
import { deleteTimeLog, updateTimeLog } from '@/services/server/timesheets/timesheet-service'
import type { TimeLogInput } from '@/types/timesheet'

function parseBreakMinutes(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value >= 0) return value
  if (typeof value === 'string' && /^\d+$/.test(value.trim())) return Number(value.trim())
  return null
}

function parseLogBody(body: Record<string, unknown>): { input: TimeLogInput } | { error: string } {
  const employeeId = typeof body.employeeId === 'string' ? body.employeeId.trim() : ''
  const projectId = typeof body.projectId === 'string' ? body.projectId.trim() : ''
  const projectTaskId = typeof body.projectTaskId === 'string' ? body.projectTaskId.trim() : ''
  const workDate = typeof body.workDate === 'string' ? body.workDate.trim() : ''
  const clockIn = typeof body.clockIn === 'string' ? body.clockIn.trim() : ''
  const clockOut = typeof body.clockOut === 'string' ? body.clockOut.trim() : ''
  const breakMinutes = parseBreakMinutes(body.breakMinutes)
  if (!employeeId) return { error: 'Employee is required' }
  if (Boolean(projectId) !== Boolean(projectTaskId)) {
    return { error: 'Project and task are both required' }
  }
  if (!workDate) return { error: 'Work date is required' }
  if (!clockIn) return { error: 'Clock in is required' }
  if (!clockOut) return { error: 'Clock out is required' }
  if (breakMinutes === null) return { error: 'Break must be zero or more' }
  return {
    input: {
      employeeId,
      projectId: projectId || null,
      projectTaskId: projectTaskId || null,
      workDate,
      clockIn,
      clockOut,
      breakMinutes,
      isRestDay: body.isRestDay === true,
      notes: typeof body.notes === 'string' ? body.notes : null,
    },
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
    const parsed = parseLogBody(body)
    if ('error' in parsed) return badRequestResponse(parsed.error)
    const timeLog = await updateTimeLog(ctx.organization.id, ctx.user.id, id, parsed.input)
    if (!timeLog) return notFoundResponse('Time log not found')
    return NextResponse.json({ timeLog })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to update time log')
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const ctx = await authorizeTimesheet(request)
    const deleted = await deleteTimeLog(ctx.organization.id, id)
    if (!deleted) return notFoundResponse('Time log not found')
    return NextResponse.json({ ok: true })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to delete time log')
  }
}
