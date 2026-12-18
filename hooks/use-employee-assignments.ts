import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createEmployeeAssignment,
  getEmployeeAssignments,
  updateEmployeeAssignment,
} from '@/services/client/employees/employee-assignment-service'
import type {
  EmployeeAssignmentInput,
  EmployeeAssignmentUpdateInput,
} from '@/types/employee-assignment'

export function useEmployeeAssignments(employeeId: string) {
  return useQuery({
    queryKey: ['employee-assignments', employeeId],
    queryFn: () => getEmployeeAssignments(employeeId, { pageSize: 100 }),
    enabled: Boolean(employeeId),
  })
}

export function useCreateEmployeeAssignment(employeeId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: EmployeeAssignmentInput) => createEmployeeAssignment(employeeId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-assignments', employeeId] })
    },
  })
}

export function useUpdateEmployeeAssignment(employeeId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      assignmentId,
      input,
    }: {
      assignmentId: string
      input: EmployeeAssignmentUpdateInput
    }) => updateEmployeeAssignment(employeeId, assignmentId, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-assignments', employeeId] })
    },
  })
}
