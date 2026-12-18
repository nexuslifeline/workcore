'use client'

import { type ColumnDef } from '@tanstack/react-table'
import { DataTableColumnHeader } from '@/components/data-table'
import { formatShortDate } from '@/lib/utils'
import { toCurrency } from '@/lib/utils/currency'
import { useCurrencyStore } from '@/stores/currency-store'
import type { EmployeeAssignment } from '@/types/employee-assignment'
import { AssignmentRowActions } from './assignment-row-actions'
import { AssignmentStatusBadge } from './assignment-status-badge'

function displayDate(value: string | null) {
  if (!value) return '—'
  const formatted = formatShortDate(value)
  return formatted === '-' ? '—' : formatted
}

function formatRate(amount: string) {
  const { activeCurrency } = useCurrencyStore.getState()
  const numAmount = Number(amount)
  return Number.isNaN(numAmount) ? '—' : toCurrency(numAmount, activeCurrency.code)
}

export function assignmentColumns(options: {
  employeeId: string
  activeAssignment: EmployeeAssignment | null
  onEdit: (assignment: EmployeeAssignment) => void
}): ColumnDef<EmployeeAssignment>[] {
  return [
    {
      accessorKey: 'designationName',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Designation' />,
      cell: ({ row }) => (
        <div className='flex w-full items-center gap-2'>
          <span className='min-w-0 flex-1 truncate font-medium'>{row.original.designationName}</span>
          <AssignmentRowActions row={row} onEdit={options.onEdit} />
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: 'departmentName',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Department' />,
      cell: ({ row }) => row.original.departmentName,
      enableSorting: false,
    },
    {
      accessorKey: 'startDate',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Start date' />,
      cell: ({ row }) => displayDate(row.original.startDate),
      enableSorting: false,
    },
    {
      accessorKey: 'endDate',
      header: ({ column }) => <DataTableColumnHeader column={column} title='End date' />,
      cell: ({ row }) => displayDate(row.original.endDate),
      enableSorting: false,
    },
    {
      accessorKey: 'hourlyRate',
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title='Hourly rate' className='w-full text-end' />
      ),
      cell: ({ row }) => formatRate(row.original.hourlyRate),
      meta: { className: 'text-end' },
      enableSorting: false,
    },
    {
      accessorKey: 'status',
      header: ({ column }) => <DataTableColumnHeader column={column} title='Status' />,
      cell: ({ row }) => (
        <AssignmentStatusBadge
          employeeId={options.employeeId}
          assignment={row.original}
          activeAssignment={options.activeAssignment}
        />
      ),
      enableSorting: false,
    },
  ]
}
