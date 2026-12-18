export type Department = {
  id: string
  organizationId: string
  name: string
  description: string | null
  createdBy: string | null
  updatedBy: string | null
  createdAt: string | Date
  updatedAt: string | Date
}

export type DepartmentInput = {
  name: string
  description?: string | null
}
