export type Designation = {
  id: string
  organizationId: string
  name: string
  description: string | null
  createdBy: string | null
  updatedBy: string | null
  createdAt: string | Date
  updatedAt: string | Date
}

export type DesignationInput = {
  name: string
  description?: string | null
}
