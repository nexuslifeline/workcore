import { api } from '@/lib/api'
import type {
  EmployeeTimecard,
  PayPeriod,
  PayPeriodInput,
  PayPeriodStatus,
  TimeLogInput,
  TimesheetEmployeeOption,
  TimesheetProjectOption,
  TimesheetRangeSummary,
  TimesheetSummary,
  TimesheetTaskOption,
} from '@/types/timesheet'

function apiError(error: unknown, fallback: string): Error {
  if (error && typeof error === 'object' && 'response' in error) {
    const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
    if (message) return new Error(message)
  }
  return error instanceof Error ? error : new Error(fallback)
}

export async function getPayPeriods(): Promise<PayPeriod[]> {
  const { data } = await api.get<{ periods: PayPeriod[] }>('/pay-periods')
  return data.periods
}

type PayPeriodPage = {
  periods: PayPeriod[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export async function getPayPeriodPage(params?: {
  page?: number
  pageSize?: number
  search?: string
  status?: string[]
}): Promise<PayPeriodPage> {
  const searchParams = new URLSearchParams()
  searchParams.set('page', String(params?.page ?? 1))
  const pageSize = params?.pageSize ?? 10
  if (pageSize !== 10) searchParams.set('pageSize', String(pageSize))
  if (params?.search) searchParams.set('search', params.search)
  params?.status?.filter(Boolean).forEach((value) => searchParams.append('status', value))
  const { data } = await api.get<PayPeriodPage>(`/pay-periods?${searchParams.toString()}`)
  return data
}

export async function getPayPeriod(id: string): Promise<PayPeriod> {
  const { data } = await api.get<{ period: PayPeriod }>(`/pay-periods/${id}`)
  return data.period
}

export async function createPayPeriod(input: PayPeriodInput): Promise<PayPeriod> {
  try {
    const { data } = await api.post<{ period: PayPeriod }>('/pay-periods', input, {
      skipErrorToast: true,
    })
    return data.period
  } catch (error) {
    throw apiError(error, 'Failed to create pay period')
  }
}

export async function updatePayPeriod(id: string, input: PayPeriodInput): Promise<PayPeriod> {
  try {
    const { data } = await api.patch<{ period: PayPeriod }>(`/pay-periods/${id}`, input, {
      skipErrorToast: true,
    })
    return data.period
  } catch (error) {
    throw apiError(error, 'Failed to update pay period')
  }
}

export async function updatePayPeriodStatus(id: string, status: PayPeriodStatus): Promise<PayPeriod> {
  try {
    const { data } = await api.patch<{ period: PayPeriod }>(
      `/pay-periods/${id}`,
      { status },
      { skipErrorToast: true }
    )
    return data.period
  } catch (error) {
    throw apiError(error, 'Failed to update pay period')
  }
}

export async function deletePayPeriod(id: string): Promise<void> {
  try {
    await api.delete(`/pay-periods/${id}`, { skipErrorToast: true })
  } catch (error) {
    throw apiError(error, 'Failed to delete pay period')
  }
}

export async function getTimesheetSummary(periodId: string): Promise<TimesheetSummary> {
  const { data } = await api.get<TimesheetSummary>(`/pay-periods/${periodId}/summary`)
  return data
}

export async function getTimesheetRange(from: string, to: string): Promise<TimesheetRangeSummary> {
  const params = new URLSearchParams({ from, to })
  const { data } = await api.get<TimesheetRangeSummary>(`/timesheets/range?${params.toString()}`)
  return data
}

export async function getEmployeeTimecard(
  employeeId: string,
  periodId: string
): Promise<EmployeeTimecard> {
  const { data } = await api.get<EmployeeTimecard>(
    `/timesheets/${employeeId}?periodId=${encodeURIComponent(periodId)}`
  )
  return data
}

export async function createTimeLog(input: TimeLogInput): Promise<{ id: string }> {
  try {
    const { data } = await api.post<{ timeLog: { id: string } }>('/time-logs', input, {
      skipErrorToast: true,
    })
    return data.timeLog
  } catch (error) {
    throw apiError(error, 'Failed to create time log')
  }
}

export async function updateTimeLog(id: string, input: TimeLogInput): Promise<{ id: string }> {
  try {
    const { data } = await api.patch<{ timeLog: { id: string } }>(`/time-logs/${id}`, input, {
      skipErrorToast: true,
    })
    return data.timeLog
  } catch (error) {
    throw apiError(error, 'Failed to update time log')
  }
}

export async function deleteTimeLog(id: string): Promise<void> {
  try {
    await api.delete(`/time-logs/${id}`, { skipErrorToast: true })
  } catch (error) {
    throw apiError(error, 'Failed to delete time log')
  }
}

export async function getTimesheetEmployees(search: string): Promise<TimesheetEmployeeOption[]> {
  const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''
  const { data } = await api.get<{ employees: TimesheetEmployeeOption[] }>(
    `/timesheets/options/employees${query}`
  )
  return data.employees
}

export async function getTimesheetProjects(search: string): Promise<TimesheetProjectOption[]> {
  const query = search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''
  const { data } = await api.get<{ projects: TimesheetProjectOption[] }>(
    `/timesheets/options/projects${query}`
  )
  return data.projects
}

export async function getTimesheetTasks(projectId: string): Promise<TimesheetTaskOption[]> {
  const { data } = await api.get<{ tasks: TimesheetTaskOption[] }>(
    `/timesheets/options/projects/${projectId}/tasks`
  )
  return data.tasks
}
