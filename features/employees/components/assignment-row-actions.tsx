'use client'

import { type Row } from '@tanstack/react-table'
import { Pencil } from 'lucide-react'
import { DataTableRowActions, type RowAction } from '@/components/data-table/row-actions'
import type { EmployeeAssignment } from '@/types/employee-assignment'

export function AssignmentRowActions({
  row,
  onEdit,
}: {
  row: Row<EmployeeAssignment>
  onEdit: (assignment: EmployeeAssignment) => void
}) {
  const actions: RowAction<EmployeeAssignment>[] = [
    {
      label: 'Edit',
      icon: Pencil,
      onClick: () => onEdit(row.original),
    },
  ]

  return <DataTableRowActions row={row} actions={actions} />
}
