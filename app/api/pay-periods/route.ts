import { NextResponse } from 'next/server'
import { authorizePayPeriod, timesheetErrorResponse } from '@/app/api/timesheets/http'
import { parsePayPeriodInput } from '@/features/timesheets/pay-period'
import { badRequestResponse } from '@/lib/api-helpers'
import { createPaginationResponse, parseArrayFilterParam, parseListQuery } from '@/lib/pagination-helpers'
import {
  createPayPeriod,
  listPayPeriods,
  listPayPeriodsPage,
} from '@/services/server/timesheets/timesheet-service'

export async function GET(request: Request) {
  try {
    const ctx = await authorizePayPeriod(request)
    const { searchParams } = new URL(request.url)
    const paged =
      searchParams.has('page') ||
      searchParams.has('pageSize') ||
      searchParams.has('search') ||
      searchParams.has('status')
    if (!paged) {
      const periods = await listPayPeriods(ctx.organization.id)
      return NextResponse.json({ periods })
    }
    const { page, pageSize, search } = parseListQuery(searchParams)
    const { periods, total } = await listPayPeriodsPage({
      organizationId: ctx.organization.id,
      page,
      pageSize,
      search: search || undefined,
      statuses: parseArrayFilterParam(searchParams, 'status'),
    })
    return NextResponse.json({
      periods,
      pagination: createPaginationResponse(page, pageSize, total),
    })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to fetch pay periods')
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await authorizePayPeriod(request)
    const body = await request.json()
    const parsed = parsePayPeriodInput(body)
    if ('error' in parsed) return badRequestResponse(parsed.error)
    const period = await createPayPeriod(ctx.organization.id, ctx.user.id, parsed.input)
    return NextResponse.json({ period }, { status: 201 })
  } catch (error) {
    return timesheetErrorResponse(error, 'Failed to create pay period')
  }
}
