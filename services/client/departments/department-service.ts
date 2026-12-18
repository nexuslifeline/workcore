import { api } from '@/lib/api'
import type { Department, DepartmentInput } from '@/types/department'

type ListResponse = {
  departments: Department[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export async function getDepartments(params?: {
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
  const { data } = await api.get<ListResponse>(query ? `/departments?${query}` : '/departments')
  return data
}

export async function createDepartment(input: DepartmentInput): Promise<Department> {
  const { data } = await api.post<{ department: Department }>('/departments', input, {
    skipErrorToast: true,
  })
  return data.department
}
