import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createPayPeriod,
  createTimeLog,
  deletePayPeriod,
  deleteTimeLog,
  getEmployeeTimecard,
  getPayPeriod,
  getPayPeriodPage,
  getPayPeriods,
  getTimesheetEmployees,
  getTimesheetProjects,
  getTimesheetRange,
  getTimesheetSummary,
  getTimesheetTasks,
  updatePayPeriod,
  updatePayPeriodStatus,
  updateTimeLog,
} from '@/services/client/timesheets/timesheet-service'
import type { PayPeriodInput, PayPeriodStatus, TimeLogInput } from '@/types/timesheet'

function useInvalidateTimesheets() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: ['pay-periods'] })
    queryClient.invalidateQueries({ queryKey: ['pay-period'] })
    queryClient.invalidateQueries({ queryKey: ['timesheet-summary'] })
    queryClient.invalidateQueries({ queryKey: ['timesheet-range'] })
    queryClient.invalidateQueries({ queryKey: ['timesheet-timecard'] })
    queryClient.invalidateQueries({ queryKey: ['project'] })
    queryClient.invalidateQueries({ queryKey: ['projects'] })
  }
}

export function usePayPeriods() {
  return useQuery({
    queryKey: ['pay-periods'],
    queryFn: getPayPeriods,
  })
}

export function usePayPeriodPage(params?: {
  page?: number
  pageSize?: number
  search?: string
  status?: string[]
}) {
  return useQuery({
    queryKey: ['pay-periods', 'page', params],
    queryFn: () => getPayPeriodPage(params),
  })
}

export function usePayPeriod(id: string) {
  return useQuery({
    queryKey: ['pay-period', id],
    queryFn: () => getPayPeriod(id),
    enabled: Boolean(id),
  })
}

export function useTimesheetSummary(periodId: string) {
  return useQuery({
    queryKey: ['timesheet-summary', periodId],
    queryFn: () => getTimesheetSummary(periodId),
    enabled: Boolean(periodId),
  })
}

export function useTimesheetRange(from: string, to: string) {
  return useQuery({
    queryKey: ['timesheet-range', from, to],
    queryFn: () => getTimesheetRange(from, to),
    enabled: Boolean(from && to),
  })
}

export function useEmployeeTimecard(employeeId: string, periodId: string) {
  return useQuery({
    queryKey: ['timesheet-timecard', periodId, employeeId],
    queryFn: () => getEmployeeTimecard(employeeId, periodId),
    enabled: Boolean(employeeId && periodId),
  })
}

export function useTimesheetEmployees(search: string, enabled = true) {
  return useQuery({
    queryKey: ['timesheet-employees', search],
    queryFn: () => getTimesheetEmployees(search),
    enabled,
  })
}

export function useTimesheetProjects(search: string) {
  return useQuery({
    queryKey: ['timesheet-projects', search],
    queryFn: () => getTimesheetProjects(search),
  })
}

export function useTimesheetTasks(projectId: string) {
  return useQuery({
    queryKey: ['timesheet-tasks', projectId],
    queryFn: () => getTimesheetTasks(projectId),
    enabled: Boolean(projectId),
  })
}

export function useCreatePayPeriod() {
  const invalidate = useInvalidateTimesheets()
  return useMutation({
    mutationFn: (input: PayPeriodInput) => createPayPeriod(input),
    onSuccess: invalidate,
  })
}

export function useUpdatePayPeriod() {
  const invalidate = useInvalidateTimesheets()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: PayPeriodInput }) =>
      updatePayPeriod(id, input),
    onSuccess: invalidate,
  })
}

export function useUpdatePayPeriodStatus() {
  const invalidate = useInvalidateTimesheets()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: PayPeriodStatus }) =>
      updatePayPeriodStatus(id, status),
    onSuccess: invalidate,
  })
}

export function useDeletePayPeriod() {
  const invalidate = useInvalidateTimesheets()
  return useMutation({
    mutationFn: (id: string) => deletePayPeriod(id),
    onSuccess: invalidate,
  })
}

export function useCreateTimeLog() {
  const invalidate = useInvalidateTimesheets()
  return useMutation({
    mutationFn: (input: TimeLogInput) => createTimeLog(input),
    onSuccess: invalidate,
  })
}

export function useUpdateTimeLog() {
  const invalidate = useInvalidateTimesheets()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TimeLogInput }) => updateTimeLog(id, input),
    onSuccess: invalidate,
  })
}

export function useDeleteTimeLog() {
  const invalidate = useInvalidateTimesheets()
  return useMutation({
    mutationFn: (id: string) => deleteTimeLog(id),
    onSuccess: invalidate,
  })
}
