'use client'

import { useState } from 'react'
import { type Row } from '@tanstack/react-table'
import { Pencil, Trash2 } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { DeleteDialog } from '@/components/common/delete-dialog'
import { DataTableRowActions, type RowAction } from '@/components/data-table/row-actions'
import { formatPeriodDate } from '@/features/timesheets/format'
import { useDeletePayPeriod } from '@/hooks/use-timesheets'
import type { PayPeriod } from '@/types/timesheet'

export function PayPeriodsRowActions({ row }: { row: Row<PayPeriod> }) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const deletePeriod = useDeletePayPeriod()
  const period = row.original
  const range = `${formatPeriodDate(period.startDate)} – ${formatPeriodDate(period.endDate)}`

  const actions: RowAction<PayPeriod>[] = [
    {
      label: 'Edit',
      icon: Pencil,
      onClick: () => {
        const params = new URLSearchParams(searchParams.toString())
        params.set('action', 'edit')
        params.set('id', period.id)
        router.push(`${pathname}?${params.toString()}`)
      },
    },
    {
      label: 'Delete',
      icon: Trash2,
      variant: 'destructive',
      separatorBefore: true,
      onClick: () => setDeleteOpen(true),
    },
  ]

  return (
    <>
      <DataTableRowActions row={row} actions={actions} />
      <DeleteDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        id={period.id}
        displayName={range}
        entityName='Pay period'
        entityNameLower='pay period'
        destructive
        onDelete={(id) => deletePeriod.mutateAsync(id)}
      />
    </>
  )
}
