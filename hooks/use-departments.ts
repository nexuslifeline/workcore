import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createDepartment, getDepartments } from '@/services/client/departments/department-service'
import type { DepartmentInput } from '@/types/department'

export function useDepartments(params?: { page?: number; pageSize?: number; search?: string }) {
  return useQuery({
    queryKey: ['departments', params],
    queryFn: () => getDepartments(params),
  })
}

export function useCreateDepartment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: DepartmentInput) => createDepartment(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['departments'] })
    },
  })
}
