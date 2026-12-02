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
import { ProjectCreateForm } from '@/features/projects/components/project-create-form'
import { useProjectsInfinite } from '@/hooks/use-projects-infinite'
import type { Project } from '@/types/project'
import { Combobox, type ComboboxOption } from '../combobox'

const openProjectStatuses = ['draft', 'approved', 'in_progress', 'completed']

type ProjectComboboxProps = {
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
  /** When true, shows + Add project in the dropdown footer. */
  allowCreate?: boolean
  onProjectCreated?: (project: Project) => void
}

function isForbidden(error: unknown) {
  return (
    error &&
    typeof error === 'object' &&
    'response' in error &&
    (error as { response?: { status?: number } }).response?.status === 403
  )
}

export function ProjectCombobox({
  value,
  onValueChange,
  placeholder = 'Select project...',
  searchPlaceholder = 'Search project...',
  emptyMessage = 'No project found.',
  className,
  buttonClassName,
  disabled = false,
  enabled = true,
  pageSize = 20,
  initialOptions,
  allowClear = true,
  allowCreate = true,
  onProjectCreated,
}: ProjectComboboxProps) {
  const [searchInput, setSearchInput] = React.useState('')
  const [createOpen, setCreateOpen] = React.useState(false)
  const [pinned, setPinned] = React.useState<ComboboxOption | null>(null)

  const {
    projects,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isPending,
    isFetching,
    fetchNextPage,
    error,
  } = useProjectsInfinite({
    search: searchInput,
    filters: { status: openProjectStatuses },
    enabled,
    pageSize,
  })

  const noPermission = isForbidden(error)

  const loaded = React.useMemo(() => {
    const map = new Map<string, ComboboxOption>()
    initialOptions?.forEach((option) => map.set(option.value, option))
    projects.forEach((project) => {
      map.set(project.id, {
        label: `${project.code} - ${project.name}`,
        value: project.id,
      })
    })
    return Array.from(map.values())
  }, [projects, initialOptions])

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
    (project: Project) => {
      setPinned({ label: `${project.code} - ${project.name}`, value: project.id })
      onValueChange(project.id)
      onProjectCreated?.(project)
      setCreateOpen(false)
    },
    [onProjectCreated, onValueChange]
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
        Add project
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
        isLoadingMore={enabled && isFetchingNextPage && projects.length > 0}
        isLoading={enabled && isLoading}
        listLoading={listLoading}
        footer={footer}
      />
      {allowCreate ? (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className='flex max-h-[min(85vh,720px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl'>
            <DialogHeader className='px-6 pt-6 pe-12'>
              <DialogTitle>Add project</DialogTitle>
            </DialogHeader>
            <ProjectCreateForm onClose={() => setCreateOpen(false)} onCreated={handleCreated} />
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  )
}
