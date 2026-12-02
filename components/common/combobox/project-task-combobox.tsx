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
import { ProjectTaskCreateForm } from '@/features/projects/components/project-task-create-form'
import { useProject } from '@/hooks/use-projects'
import { Combobox, type ComboboxOption } from '../combobox'

type ProjectTaskComboboxProps = {
  projectId?: string
  value?: string
  onValueChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  className?: string
  buttonClassName?: string
  disabled?: boolean
  initialOptions?: ComboboxOption[]
  allowClear?: boolean
  /** When true, shows + Add task in the dropdown footer. */
  allowCreate?: boolean
  onTaskCreated?: (taskId: string) => void
}

function isForbidden(error: unknown) {
  return (
    error &&
    typeof error === 'object' &&
    'response' in error &&
    (error as { response?: { status?: number } }).response?.status === 403
  )
}

export function ProjectTaskCombobox({
  projectId,
  value,
  onValueChange,
  placeholder = 'Select task...',
  searchPlaceholder = 'Search task...',
  emptyMessage = 'No task found.',
  className,
  buttonClassName,
  disabled = false,
  initialOptions,
  allowClear = true,
  allowCreate = true,
  onTaskCreated,
}: ProjectTaskComboboxProps) {
  const [createOpen, setCreateOpen] = React.useState(false)
  const [pinned, setPinned] = React.useState<ComboboxOption | null>(null)
  const enabled = Boolean(projectId)
  const { data, isLoading, isPending, isFetching, error } = useProject(projectId ?? '')
  const noPermission = isForbidden(error)

  const loaded = React.useMemo(() => {
    const map = new Map<string, ComboboxOption>()
    initialOptions?.forEach((option) => map.set(option.value, option))
    ;(data?.tasks ?? []).forEach((task) => {
      if (task.status === 'cancelled' && task.id !== value) return
      map.set(task.id, { label: task.name, value: task.id })
    })
    return Array.from(map.values())
  }, [data?.tasks, initialOptions, value])

  React.useEffect(() => {
    const match = loaded.find((option) => option.value === value)
    if (match) setPinned(match)
  }, [loaded, value])

  const options =
    pinned && pinned.value === value && !loaded.some((option) => option.value === pinned.value)
      ? [pinned, ...loaded]
      : loaded

  const handleCreated = React.useCallback(
    (taskId: string) => {
      onValueChange(taskId)
      onTaskCreated?.(taskId)
      setCreateOpen(false)
    },
    [onTaskCreated, onValueChange]
  )

  const listLoading = enabled && !noPermission && loaded.length === 0 && (isPending || isFetching)

  const footer =
    allowCreate && enabled && !noPermission ? (
      <Button
        type='button'
        variant='ghost'
        size='sm'
        className='h-auto w-full justify-start rounded-none px-3 py-3'
        onClick={() => setCreateOpen(true)}
      >
        <Plus className='mr-2 h-4 w-4' />
        Add task
      </Button>
    ) : undefined

  return (
    <>
      <Combobox
        options={enabled ? options : []}
        value={value}
        onValueChange={onValueChange}
        placeholder={
          noPermission ? 'No permission access' : enabled ? placeholder : 'Choose a project first'
        }
        searchPlaceholder={searchPlaceholder}
        emptyMessage={emptyMessage}
        className={className}
        buttonClassName={buttonClassName}
        disabled={disabled || !enabled || noPermission}
        allowClear={allowClear}
        isLoading={enabled && isLoading}
        listLoading={listLoading}
        footer={footer}
      />
      {allowCreate && projectId ? (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className='flex max-h-[min(85vh,720px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-xl'>
            <DialogHeader className='px-6 pt-6 pe-12'>
              <DialogTitle>Add task</DialogTitle>
            </DialogHeader>
            <ProjectTaskCreateForm
              projectId={projectId}
              onClose={() => setCreateOpen(false)}
              onCreated={handleCreated}
            />
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  )
}
