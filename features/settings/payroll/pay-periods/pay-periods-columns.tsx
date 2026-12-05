'use client'

import { type ColumnDef } from '@tanstack/react-table'
import { ListEditNameLink } from '@/components/common/list-edit-name-link'
import { DataTableColumnHeader } from '@/components/data-table'
import { formatPeriodDate } from '@/features/timesheets/format'
import { payPeriodTitle } from '@/features/timesheets/pay-period'
import { cn } from '@/lib/utils'
import type { PayPeriod } from '@/types/timesheet'
import { PayPeriodStatusBadge } from './pay-period-status-badge'
import { PayPeriodsRowActions } from './pay-periods-row-actions'

export const payPeriodColumns: ColumnDef<PayPeriod>[] = [
  {
    id: 'period',
    accessorFn: (row) => `${row.startDate} ${row.endDate}`,
    header: ({ column }) => <DataTableColumnHeader column={column} title='Period' />,
    cell: ({ row }) => {
      const range = `${formatPeriodDate(row.original.startDate)} – ${formatPeriodDate(row.original.endDate)}`
      return (
        <div className='flex w-full items-center gap-2 ps-3'>
          <ListEditNameLink
            id={row.original.id}
            name={range}
            listPath='/settings/payroll/pay-periods'
            className='min-w-0'
          />
          <div className='ms-auto shrink-0'>
            <PayPeriodsRowActions row={row} />
          </div>
        </div>
      )
    },
    meta: {
      className: cn(
        'drop-shadow-[0_1px_2px_rgb(0_0_0_/_0.1)] dark:drop-shadow-[0_1px_2px_rgb(255_255_255_/_0.1)]',
        'ps-0.5 sticky start-0 z-10 rounded-tl-[inherit]'
      ),
      tdClassName: 'pe-0',
    },
    enableHiding: false,
  },
  {
    id: 'monthYear',
    accessorFn: (row) => payPeriodTitle(row),
    header: ({ column }) => <DataTableColumnHeader column={column} title='Month year' />,
    cell: ({ row }) => payPeriodTitle(row.original),
  },
  {
    accessorKey: 'status',
    header: ({ column }) => <DataTableColumnHeader column={column} title='Status' />,
    cell: ({ row }) => (
      <PayPeriodStatusBadge id={row.original.id} status={row.original.status} />
    ),
    filterFn: (row, id, value) => value.includes(row.getValue(id)),
  },
]
