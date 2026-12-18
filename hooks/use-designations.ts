import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createDesignation,
  getDesignations,
} from '@/services/client/designations/designation-service'
import type { DesignationInput } from '@/types/designation'

export function useDesignations(params?: { page?: number; pageSize?: number; search?: string }) {
  return useQuery({
    queryKey: ['designations', params],
    queryFn: () => getDesignations(params),
  })
}

export function useCreateDesignation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: DesignationInput) => createDesignation(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['designations'] })
    },
  })
}
