import { api } from '@/lib/api'
import type {
  EmployeeAssignment,
  EmployeeAssignmentInput,
  EmployeeAssignmentUpdateInput,
} from '@/types/employee-assignment'

type ListResponse = {
  assignments: EmployeeAssignment[]
  pagination: {
    page: number
    pageSize: number
    total: number
    totalPages: number
  }
}

export async function getEmployeeAssignments(
  employeeId: string,
  params?: { page?: number; pageSize?: number }
): Promise<ListResponse> {
  const searchParams = new URLSearchParams()
  const page = params?.page ?? 1
  const pageSize = params?.pageSize ?? 100
  if (page > 1) searchParams.set('page', String(page))
  if (pageSize !== 10) searchParams.set('pageSize', String(pageSize))
  const query = searchParams.toString()
  const { data } = await api.get<ListResponse>(
    query
      ? `/employees/${employeeId}/assignments?${query}`
      : `/employees/${employeeId}/assignments`
  )
  return data
}

export async function createEmployeeAssignment(
  employeeId: string,
  input: EmployeeAssignmentInput
): Promise<EmployeeAssignment> {
  const { data } = await api.post<{ assignment: EmployeeAssignment }>(
    `/employees/${employeeId}/assignments`,
    input,
    { skipErrorToast: true }
  )
  return data.assignment
}

export async function updateEmployeeAssignment(
  employeeId: string,
  assignmentId: string,
  input: EmployeeAssignmentUpdateInput
): Promise<EmployeeAssignment> {
  const { data } = await api.patch<{ assignment: EmployeeAssignment }>(
    `/employees/${employeeId}/assignments/${assignmentId}`,
    input,
    { skipErrorToast: true }
  )
  return data.assignment
}
