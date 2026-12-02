'use client'

import * as React from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/common/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/common/dialog'
import { EmployeeForm } from '@/features/employees/components/employee-form'
import { useEmployeesInfinite } from '@/hooks/use-employees-infinite'
import type { Employee } from '@/types/employee'
import { Combobox, type ComboboxOption } from '../combobox'

type EmployeeComboboxProps = {
  value?: string
  onValueChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  className?: string
  buttonClassName?: string
  disabled?: boolean
  enabled?: boolean
  pageSize?: number
  initialOptions?: ComboboxOption[]
  allowClear?: boolean
  /** When true, shows + Add employee in the dropdown footer. */
  allowCreate?: boolean
  onEmployeeCreated?: (employee: Employee) => void
}

function isForbidden(error: unknown) {
  return (
    error &&
    typeof error === 'object' &&
    'response' in error &&
    (error as { response?: { status?: number } }).response?.status === 403
  )
}

export function EmployeeCombobox({
  value,
  onValueChange,
  placeholder = 'Select employee...',
  searchPlaceholder = 'Search employee...',
  emptyMessage = 'No employee found.',
  className,
  buttonClassName,
  disabled = false,
  enabled = true,
  pageSize = 20,
  initialOptions,
  allowClear = true,
  allowCreate = true,
  onEmployeeCreated,
}: EmployeeComboboxProps) {
  const [searchInput, setSearchInput] = React.useState('')
  const [createOpen, setCreateOpen] = React.useState(false)
  const [pinned, setPinned] = React.useState<ComboboxOption | null>(null)

  const {
    employees,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isPending,
    isFetching,
    fetchNextPage,
    error,
  } = useEmployeesInfinite({
    search: searchInput,
    filters: { status: ['active'] },
    enabled,
    pageSize,
  })

  const noPermission = isForbidden(error)

  const loaded = React.useMemo(() => {
    const map = new Map<string, ComboboxOption>()
    initialOptions?.forEach((option) => map.set(option.value, option))
    employees.forEach((employee) => {
      map.set(employee.id, {
        label: `${employee.code} - ${employee.name}`,
        value: employee.id,
      })
    })
    return Array.from(map.values())
  }, [employees, initialOptions])

  React.useEffect(() => {
    const match = loaded.find((option) => option.value === value)
    if (match) setPinned(match)
  }, [loaded, value])

  const options =
    pinned && pinned.value === value && !loaded.some((option) => option.value === pinned.value)
      ? [pinned, ...loaded]
      : loaded

  const handleLoadMore = React.useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  const handleCreated = React.useCallback(
    (employee: Employee) => {
      const option = { label: `${employee.code} - ${employee.name}`, value: employee.id }
      setPinned(option)
      onValueChange(employee.id)
      onEmployeeCreated?.(employee)
      setCreateOpen(false)
    },
    [onEmployeeCreated, onValueChange]
  )

  const listLoading = enabled && !noPermission && loaded.length === 0 && (isPending || isFetching)

  const footer =
    allowCreate && !noPermission ? (
      <Button
        type='button'
        variant='ghost'
        size='sm'
        className='h-auto w-full justify-start rounded-none px-3 py-3'
        onClick={() => setCreateOpen(true)}
      >
        <Plus className='mr-2 h-4 w-4' />
        Add employee
      </Button>
    ) : undefined

  return (
    <>
      <Combobox
        options={options}
        value={value}
        onValueChange={onValueChange}
        placeholder={noPermission ? 'No permission access' : placeholder}
        searchPlaceholder={searchPlaceholder}
        emptyMessage={emptyMessage}
        className={className}
        buttonClassName={buttonClassName}
        disabled={disabled || noPermission}
        allowClear={allowClear}
        onSearchChange={enabled ? setSearchInput : undefined}
        onLoadMore={enabled && hasNextPage ? handleLoadMore : undefined}
        isLoadingMore={enabled && isFetchingNextPage && employees.length > 0}
        isLoading={enabled && isLoading}
        listLoading={listLoading}
        footer={footer}
      />
      {allowCreate ? (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className='flex h-[min(85vh,720px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl'>
            <DialogHeader className='px-6 pt-6 pe-12'>
              <DialogTitle>Add employee</DialogTitle>
            </DialogHeader>
            <div className='min-h-0 flex-1'>
              <EmployeeForm onClose={() => setCreateOpen(false)} onCreated={handleCreated} />
            </div>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  )
}
