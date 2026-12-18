export type EmployeeAssignmentStatus = 'active' | 'inactive'

export type EmployeeAssignment = {
  id: string
  organizationId: string
  employeeId: string
  departmentId: string
  departmentName: string
  designationId: string
  designationName: string
  hourlyRate: string
  startDate: string
  endDate: string | null
  status: EmployeeAssignmentStatus
  createdBy: string | null
  updatedBy: string | null
  createdAt: string | Date
  updatedAt: string | Date
}

export type EmployeeAssignmentInput = {
  departmentId: string
  designationId: string
  hourlyRate: string
  startDate: string
  endDate?: string | null
}

export type EmployeeAssignmentUpdateInput = EmployeeAssignmentInput & {
  status: EmployeeAssignmentStatus
}
