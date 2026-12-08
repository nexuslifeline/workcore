'use client'

import { type Row } from '@tanstack/react-table'
import { Pencil } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { DataTableRowActions, type RowAction } from '@/components/data-table/row-actions'
import type { Project } from '@/types/project'

export function ProjectsRowActions({ row }: { row: Row<Project> }) {
  const router = useRouter()

  const actions: RowAction<Project>[] = [
    {
      label: 'Edit',
      icon: Pencil,
      onClick: () => {
        router.push(`/projects/${row.original.id}/edit`)
      },
    },
  ]

  return <DataTableRowActions row={row} actions={actions} />
}
