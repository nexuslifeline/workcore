import { api } from '@/lib/api'
import type { Designation, DesignationInput } from '@/types/designation'

type ListResponse = {
  designations: Designation[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export async function getDesignations(params?: {
  page?: number
  pageSize?: number
  search?: string
}): Promise<ListResponse> {
  const searchParams = new URLSearchParams()
  const page = params?.page ?? 1
  const pageSize = params?.pageSize ?? 10
  if (page > 1) searchParams.set('page', String(page))
  if (pageSize !== 10) searchParams.set('pageSize', String(pageSize))
  if (params?.search) searchParams.set('search', params.search)
  const query = searchParams.toString()
  const { data } = await api.get<ListResponse>(query ? `/designations?${query}` : '/designations')
  return data
}

export async function createDesignation(input: DesignationInput): Promise<Designation> {
  const { data } = await api.post<{ designation: Designation }>('/designations', input, {
    skipErrorToast: true,
  })
  return data.designation
}
