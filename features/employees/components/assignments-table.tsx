'use client'

import { useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/common/button'
import { DataTable } from '@/components/common/data-table'
import { DataTableToolbar } from '@/components/common/data-table-toolbar'
import { FallbackSection } from '@/components/common/fallback-section'
import { useEmployeeAssignments } from '@/hooks/use-employee-assignments'
import type { EmployeeAssignment } from '@/types/employee-assignment'
import { employeeStatuses } from '../data/data'
import { AssignmentPanel } from './assignment-panel'
import { assignmentColumns } from './assignments-columns'

export function AssignmentsTable({ employeeId }: { employeeId: string }) {
  const query = useEmployeeAssignments(employeeId)
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Record<string, string | string[]>>({})
  const [editing, setEditing] = useState<EmployeeAssignment | null>(null)
  const [creating, setCreating] = useState(false)

  const assignments = query.data?.assignments ?? []
  const activeAssignment = assignments.find((item) => item.status === 'active') ?? null
  const statusFilter = filters.status
  const statusValues = Array.isArray(statusFilter) ? statusFilter : statusFilter ? [statusFilter] : []
  const term = search.trim().toLowerCase()
  const rows = assignments.filter((assignment) => {
    const matchesSearch =
      !term ||
      assignment.designationName.toLowerCase().includes(term) ||
      assignment.departmentName.toLowerCase().includes(term)
    const matchesStatus = statusValues.length === 0 || statusValues.includes(assignment.status)
    return matchesSearch && matchesStatus
  })
  const filtering = term.length > 0 || statusValues.length > 0
  const columns = useMemo(
    () =>
      assignmentColumns({
        employeeId,
        activeAssignment,
        onEdit: (assignment) => {
          setCreating(false)
          setEditing(assignment)
        },
      }),
    [activeAssignment, employeeId]
  )

  if (query.error) {
    return (
      <FallbackSection
        title='Failed to load assignments'
        message='An error occurred while fetching assignments. Please try again.'
        showBackButton={false}
      />
    )
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex flex-wrap items-start gap-2'>
        <div className='min-w-0 flex-1'>
          <DataTableToolbar
            searchPlaceholder='Search assignments'
            search={search}
            setSearch={setSearch}
            setFilters={setFilters}
            filters={filters}
            onFacetedFiltersChange={setFilters}
            facetedFilterOptions={[
              {
                columnId: 'status',
                title: 'Status',
                options: employeeStatuses,
              },
            ]}
          />
        </div>
        <Button
          className='shrink-0 space-x-1'
          onClick={() => {
            setEditing(null)
            setCreating(true)
          }}
        >
          <span>Add assignment</span> <Plus size={18} />
        </Button>
      </div>
      <DataTable
        columns={columns}
        data={rows}
        pageCount={1}
        isLoading={query.isLoading}
        enableSorting={false}
        enableRowSelection={false}
        emptyMessage={filtering ? 'No results.' : 'No assignments yet.'}
      />
      <AssignmentPanel
        employeeId={employeeId}
        assignment={editing ?? undefined}
        open={creating || Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) {
            setCreating(false)
            setEditing(null)
          }
        }}
      />
    </div>
  )
}
