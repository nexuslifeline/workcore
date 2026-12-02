import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createPayPeriod,
  createTimeLog,
  deletePayPeriod,
  deleteTimeLog,
  getEmployeeTimecard,
  getPayPeriods,
  getTimesheetEmployees,
  getTimesheetProjects,
  getTimesheetSummary,
  getTimesheetTasks,
  updatePayPeriod,
  updateTimeLog,
} from '@/services/client/timesheets/timesheet-service'
import type { PayPeriodInput, TimeLogInput } from '@/types/timesheet'

function useInvalidateTimesheets() {
  const queryClient = useQueryClient()
  return () => {
    queryClient.invalidateQueries({ queryKey: ['pay-periods'] })
    queryClient.invalidateQueries({ queryKey: ['timesheet-summary'] })
    queryClient.invalidateQueries({ queryKey: ['timesheet-timecard'] })
  }
}

export function usePayPeriods() {
  return useQuery({
    queryKey: ['pay-periods'],
    queryFn: getPayPeriods,
  })
}

export function useTimesheetSummary(periodId: string) {
  return useQuery({
    queryKey: ['timesheet-summary', periodId],
    queryFn: () => getTimesheetSummary(periodId),
    enabled: Boolean(periodId),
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
