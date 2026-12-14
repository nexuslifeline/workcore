'use client'

import { type Row } from '@tanstack/react-table'
import { UserPen } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { DataTableRowActions, type RowAction } from '@/components/data-table/row-actions'
import type { Employee } from '@/types/employee'
import { employeeRecordHref } from '../employee-href'

export function EmployeesRowActions({ row }: { row: Row<Employee> }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const actions: RowAction<Employee>[] = [
    {
      label: 'Edit',
      icon: UserPen,
      onClick: () => {
        router.push(employeeRecordHref(pathname, searchParams.toString(), row.original.id))
      },
    },
  ]

  return <DataTableRowActions row={row} actions={actions} />
}
