'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { DotsVerticalIcon } from '@radix-ui/react-icons'
import { format } from 'date-fns'
import {
  AlignLeft,
  Banknote,
  Calendar,
  ChevronDown,
  CircleDot,
  Clock,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react'
import { toast } from 'sonner'
import { Avatar } from '@/components/common/avatar'
import { Button } from '@/components/common/button'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/common/collapsible'
import { getDateRangeForPreset } from '@/components/common/date-range-combobox'
import { DateRangeFilter } from '@/components/common/date-range-filter'
import { DeleteDialog } from '@/components/common/delete-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/common/dropdown-menu'
import { FallbackSection } from '@/components/common/fallback-section'
import { Input } from '@/components/common/input'
import { Skeleton } from '@/components/common/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/common/select'
import { SlidePanel } from '@/components/common/slide-panel'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/common/tabs'
import { TablePagination } from '@/components/common/table-pagination'
import {
  TwoPaneWorkspaceLayout,
  TwoPaneWorkspaceLeftColumn,
} from '@/components/common/two-pane-workspace'
import { useDeleteProjectTask, useProject, useUpdateProject } from '@/hooks/use-projects'
import { cn } from '@/lib/utils'
import { toCurrency } from '@/lib/utils/currency'
import { useCurrencyStore } from '@/stores/currency-store'
import { PROJECT_STATUSES, type ProjectStatus, type ProjectTaskListItem } from '@/types/project'
import type { TimesheetRangeLog } from '@/types/timesheet'
import { TimeLogForm } from '@/features/timesheets/components/time-log-form'
import {
  groupLogsByWorkDateAndEmployee,
  matchesEmployeeSearch,
  TimeLogTable,
} from '@/features/timesheets/v2/time-log-table'
import { projectStatuses } from '../data/data'
import { ProjectEditForm } from './project-edit-form'
import { ProjectTaskCreateForm } from './project-task-create-form'
import { ProjectTaskEditForm } from './project-task-edit-form'
import { ProjectTaskStatusBadge } from './project-task-status-badge'

function errorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'response' in error) {
    const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
    if (message) return message
  }
  return error instanceof Error ? error.message : fallback
}

function formatDateOnly(value: string | null) {
  if (!value) return '-'
  const [year, month, day] = value.slice(0, 10).split('-').map(Number)
  if (!year || !month || !day) return '-'
  return format(new Date(year, month - 1, day), 'MMM dd, yyyy')
}

function money(amount: number) {
  const { activeCurrency } = useCurrencyStore.getState()
  return toCurrency(amount, activeCurrency.code)
}

export function ProjectEditor({ projectId }: { projectId: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data, isLoading, error } = useProject(projectId)
  const updateProject = useUpdateProject()
  const [editOpen, setEditOpen] = useState(false)
  const [taskOpen, setTaskOpen] = useState(false)
  const [activeTaskId, setActiveTaskId] = useState<string | null>(null)
  const previousTaskIdsRef = useRef<string[]>([])
  const pendingTaskNameRef = useRef<string | null | undefined>(undefined)
  const project = data?.project
  const tasks = data?.tasks ?? []
  const taskIdsKey = tasks.map((task) => task.id).join('\0')
  const taskNamesKey = tasks.map((task) => task.name).join('\0')
  const taskParam = searchParams.get('task')
  const searchParamsString = searchParams.toString()

  const writeTaskParam = useCallback(
    (name: string | null) => {
      const params = new URLSearchParams(searchParamsString)
      const current = params.has('task') ? params.get('task') : null
      if (current === name || pendingTaskNameRef.current === name) return
      pendingTaskNameRef.current = name
      if (name) params.set('task', name)
      else params.delete('task')
      const query = params.toString()
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false })
    },
    [pathname, router, searchParamsString]
  )

  useEffect(() => {
    if ((taskParam ?? null) === (pendingTaskNameRef.current ?? null)) {
      pendingTaskNameRef.current = undefined
    }
    if (isLoading || !data) return

    const ids = taskIdsKey ? taskIdsKey.split('\0') : []
    const previousIds = previousTaskIdsRef.current
    previousTaskIdsRef.current = ids

    const taskFromUrl = taskParam ? tasks.find((task) => task.name === taskParam) : undefined
    const selectedStillExists = Boolean(activeTaskId && ids.includes(activeTaskId))
    const removed = Boolean(
      activeTaskId && previousIds.includes(activeTaskId) && !ids.includes(activeTaskId)
    )
    const pendingCreate = Boolean(activeTaskId && !selectedStillExists && !removed)

    if (pendingCreate) return

    const nextId = selectedStillExists
      ? activeTaskId
      : removed
        ? (ids[0] ?? null)
        : (taskFromUrl?.id ?? ids[0] ?? null)
    if (nextId !== activeTaskId) setActiveTaskId(nextId)

    const selected = tasks.find((task) => task.id === nextId)
    if (!selected) {
      if (taskParam) writeTaskParam(null)
      return
    }
    if (taskParam !== selected.name) writeTaskParam(selected.name)
  }, [
    activeTaskId,
    data,
    isLoading,
    taskIdsKey,
    taskNamesKey,
    taskParam,
    tasks,
    writeTaskParam,
  ])

  const selectTask = (taskId: string) => {
    setActiveTaskId(taskId)
    const task = tasks.find((item) => item.id === taskId)
    if (task) writeTaskParam(task.name)
  }

  const planned = Number(project?.budget ?? 0)
  const spent = Number(project?.spent ?? 0)
  const balance = (Number.isFinite(planned) ? planned : 0) - spent

  const onStatusChange = async (status: ProjectStatus) => {
    if (!project || status === project.status) return
    try {
      await updateProject.mutateAsync({
        id: project.id,
        input: {
          code: project.code,
          name: project.name,
          description: project.description,
          startDate: project.startDate,
          dueDate: project.dueDate,
          budget: project.budget,
          status,
          supervisorEmployeeId: project.supervisorEmployeeId,
        },
      })
    } catch (submitError) {
      toast.error(errorMessage(submitError, 'Failed to update status'))
    }
  }

  return (
    <TwoPaneWorkspaceLayout
      title={project?.name || 'Project'}
      description={
        project ? (
          <span className='inline-flex items-center gap-1.5'>
            <span>Supervisor</span>
            <Avatar
              src={project.supervisorImageUrl}
              name={project.supervisorName?.trim() || 'Supervisor'}
              size={20}
              square
            />
            <span className='font-medium text-foreground'>
              {project.supervisorName?.trim() || 'Unassigned'}
            </span>
          </span>
        ) : undefined
      }
      backUrl='/projects'
      collapseSidebar={false}
      headerActions={
        <Button
          type='button'
          variant='outline'
          size='icon'
          aria-label='Edit project'
          disabled={!project}
          onClick={() => setEditOpen(true)}
        >
          <Pencil />
        </Button>
      }
    >
      <TwoPaneWorkspaceLeftColumn innerClassName='max-w-none'>
        {isLoading ? (
          <ProjectEditorSkeleton />
        ) : error || !project ? (
          <FallbackSection
            title='Project not found'
            message={error?.message || 'This project does not exist or you do not have access to it.'}
          />
        ) : (
          <div className='space-y-8'>
              <div className='flex flex-wrap items-stretch justify-between gap-y-4 rounded-lg border bg-card shadow-sm'>
                <div className='flex flex-col justify-center gap-1 px-5 py-3'>
                  <Select
                    value={project.status}
                    onValueChange={(value) => onStatusChange(value as ProjectStatus)}
                    disabled={updateProject.isPending}
                  >
                    <SelectTrigger className='h-8 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0'>
                      <span className={cn('size-2 shrink-0 rounded-full', statusDotClass[project.status])} />
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PROJECT_STATUSES.map((status) => (
                        <SelectItem key={status} value={status}>
                          {projectStatuses.find((item) => item.value === status)?.label ?? status}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className='text-[11px] font-medium tracking-wide text-muted-foreground uppercase'>
                    Current status
                  </p>
                </div>
                <div className='ml-auto flex items-stretch'>
                  <Metric
                    label='Planned'
                    value={money(Number.isFinite(planned) ? planned : 0)}
                    labelClassName='text-blue-600 dark:text-blue-400'
                  />
                  <Metric
                    label='Actual'
                    value={money(spent)}
                    valueClassName='text-emerald-600 dark:text-emerald-400'
                    labelClassName='text-emerald-600 dark:text-emerald-400'
                  />
                  <Metric
                    label='Budget balance'
                    value={money(balance)}
                    valueClassName={balance < 0 ? 'text-destructive' : undefined}
                    labelClassName='text-muted-foreground'
                  />
                  <Metric
                    label='Progress'
                    value={`${project.progress}%`}
                    labelClassName='text-muted-foreground'
                  />
                </div>
              </div>

              {tasks.length === 0 ? (
                <div className='flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-4 py-10 text-center'>
                  <div className='space-y-1'>
                    <p className='text-sm text-muted-foreground'>No tasks added yet.</p>
                    <p className='text-sm text-muted-foreground'>
                      Add a task to plan the schedule.
                    </p>
                  </div>
                  <Button type='button' variant='outline' onClick={() => setTaskOpen(true)}>
                    <Plus className='size-4' />
                    Add task
                  </Button>
                </div>
              ) : (
                <Tabs
                  value={
                    activeTaskId && tasks.some((task) => task.id === activeTaskId)
                      ? activeTaskId
                      : (tasks[0]?.id ?? '')
                  }
                  onValueChange={selectTask}
                  className='gap-4'
                >
                  <TabsList className='w-full min-w-0 gap-0 overflow-x-auto'>
                    {tasks.map((task) => (
                      <TabsTrigger key={task.id} value={task.id} className='max-w-56 shrink-0'>
                        <span className='truncate'>{task.name}</span>
                      </TabsTrigger>
                    ))}
                    <button
                      type='button'
                      onClick={() => setTaskOpen(true)}
                      className='relative inline-flex shrink-0 items-center justify-center gap-1.5 px-4 py-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground'
                    >
                      <Plus className='size-4' />
                      Add task
                    </button>
                  </TabsList>
                  {tasks.map((task) => (
                    <TabsContent key={task.id} value={task.id}>
                      <TaskPanel
                        projectId={project.id}
                        projectCode={project.code}
                        projectName={project.name}
                        task={task}
                      />
                    </TabsContent>
                  ))}
                </Tabs>
              )}
          </div>
        )}
      </TwoPaneWorkspaceLeftColumn>
      {project && taskOpen ? (
        <SlidePanel
          open={taskOpen}
          onOpenChange={setTaskOpen}
          title='Add task'
          showDefaultActions={false}
          className='w-full sm:max-w-xl'
          contentClassName='flex flex-col overflow-hidden p-0 min-h-0'
        >
          <ProjectTaskCreateForm
            projectId={project.id}
            onClose={() => setTaskOpen(false)}
            onCreated={selectTask}
          />
        </SlidePanel>
      ) : null}
      {project && editOpen ? (
        <SlidePanel
          open={editOpen}
          onOpenChange={setEditOpen}
          title='Edit project'
          showDefaultActions={false}
          className='w-full sm:max-w-xl'
          contentClassName='flex flex-col overflow-hidden p-0 min-h-0'
        >
          <ProjectEditForm project={project} onClose={() => setEditOpen(false)} />
        </SlidePanel>
      ) : null}
    </TwoPaneWorkspaceLayout>
  )
}

const statusDotClass: Record<ProjectStatus, string> = {
  draft: 'bg-neutral-400',
  approved: 'bg-sky-500',
  in_progress: 'bg-blue-500',
  completed: 'bg-green-500',
  cancelled: 'bg-red-500',
}

function ProjectEditorSkeleton() {
  return (
    <div className='space-y-8'>
      <div className='flex flex-wrap items-stretch justify-between gap-y-4 rounded-lg border bg-card shadow-sm'>
        <div className='flex flex-col justify-center gap-2 px-5 py-3'>
          <Skeleton className='h-5 w-28' />
          <Skeleton className='h-3 w-24' />
        </div>
        <div className='ml-auto flex items-stretch'>
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className='flex min-w-36 flex-col items-end justify-center gap-2 border-l px-6 py-3'
            >
              <Skeleton className='h-6 w-24' />
              <Skeleton className='h-3 w-16' />
            </div>
          ))}
        </div>
      </div>
      <div className='space-y-4'>
        <div className='flex gap-2 border-b pb-3'>
          <Skeleton className='h-5 w-28' />
          <Skeleton className='h-5 w-24' />
          <Skeleton className='h-5 w-20' />
        </div>
        <Skeleton className='h-40 w-full' />
      </div>
    </div>
  )
}

function TaskPanel({
  projectId,
  projectCode,
  projectName,
  task,
}: {
  projectId: string
  projectCode: string
  projectName: string
  task: ProjectTaskListItem
}) {
  const deleteTask = useDeleteProjectTask(projectId)
  const [taskEditOpen, setTaskEditOpen] = useState(false)
  const [taskDeleteOpen, setTaskDeleteOpen] = useState(false)
  const [workLogOpen, setWorkLogOpen] = useState(false)

  return (
    <>
      <TaskDetails
        projectId={projectId}
        task={task}
        onEditTask={() => setTaskEditOpen(true)}
        onDeleteTask={() => setTaskDeleteOpen(true)}
        onAddWorkLog={() => setWorkLogOpen(true)}
      />
      {taskEditOpen ? (
        <SlidePanel
          open={taskEditOpen}
          onOpenChange={setTaskEditOpen}
          title='Edit task'
          showDefaultActions={false}
          className='w-full sm:max-w-xl'
          contentClassName='flex flex-col overflow-hidden p-0 min-h-0'
        >
          <ProjectTaskEditForm
            projectId={projectId}
            task={task}
            onClose={() => setTaskEditOpen(false)}
          />
        </SlidePanel>
      ) : null}
      {workLogOpen ? (
        <SlidePanel
          open={workLogOpen}
          onOpenChange={setWorkLogOpen}
          title='Add time log'
          showDefaultActions={false}
          className='w-full sm:max-w-xl'
        >
          <TimeLogForm
            key='new'
            log={null}
            projectId={projectId}
            projectTaskId={task.id}
            projectLabel={`${projectCode} - ${projectName}`}
            taskLabel={task.name}
            lockAssignment
            onClose={() => setWorkLogOpen(false)}
          />
        </SlidePanel>
      ) : null}
      <DeleteDialog
        open={taskDeleteOpen}
        onOpenChange={setTaskDeleteOpen}
        id={task.id}
        displayName={task.name}
        entityName='Task'
        entityNameLower='task'
        onDelete={async (id) => {
          await deleteTask.mutateAsync(id)
        }}
      />
    </>
  )
}

function TaskDetails({
  projectId,
  task,
  onEditTask,
  onDeleteTask,
  onAddWorkLog,
}: {
  projectId: string
  task: ProjectTaskListItem
  onEditTask: () => void
  onDeleteTask: () => void
  onAddWorkLog: () => void
}) {
  const description = task.description?.trim()
  return (
    <div className='space-y-4'>
      <TaskSection title='Details'>
        <dl className='grid grid-cols-1 text-sm sm:grid-cols-2'>
          <DetailItem
            icon={CircleDot}
            label='Status'
            className='sm:border-e'
            action={
              <TaskActions
                canDelete={task.status === 'cancelled'}
                onEdit={onEditTask}
                onDelete={onDeleteTask}
              />
            }
          >
            <ProjectTaskStatusBadge projectId={projectId} taskId={task.id} status={task.status} />
          </DetailItem>
          <div className='hidden border-b sm:block' aria-hidden />
          <DetailItem icon={Calendar} label='Start date' className='sm:border-e'>
            {formatDateOnly(task.plannedStartDate)}
          </DetailItem>
          <DetailItem icon={Calendar} label='Due date'>
            {formatDateOnly(task.plannedEndDate)}
          </DetailItem>
          <DetailItem icon={Clock} label='Labor hours' className='sm:border-e'>
            {task.laborHours}
          </DetailItem>
          <DetailItem icon={Banknote} label='Labor spent'>
            {money(Number(task.laborSpent))}
          </DetailItem>
          {description ? (
            <DetailItem icon={AlignLeft} label='Description' className='sm:col-span-2'>
              {description}
            </DetailItem>
          ) : null}
        </dl>
      </TaskSection>
      <TaskSection title='Work logs'>
        <TaskWorkLogs logs={task.workLogs} onAdd={onAddWorkLog} />
      </TaskSection>
    </div>
  )
}

function TaskSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Collapsible defaultOpen className='group/section'>
      <CollapsibleTrigger className='flex w-full items-center justify-between gap-3 py-2 text-left'>
        <span className='text-sm font-medium'>{title}</span>
        <ChevronDown className='size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=closed]/section:-rotate-90' />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <div className='overflow-hidden border bg-card'>{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function DetailItem({
  icon: Icon,
  label,
  children,
  action,
  className,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  children: React.ReactNode
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('flex items-center gap-3 border-b px-4 py-3', className)}>
      <Icon className='size-4 shrink-0 text-muted-foreground' />
      <dt className='w-32 shrink-0 text-muted-foreground'>{label}</dt>
      <dd className='min-w-0 flex-1 font-medium'>{children}</dd>
      {action}
    </div>
  )
}

function TaskActions({
  canDelete,
  onEdit,
  onDelete,
}: {
  canDelete: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant='ghost'
          className='flex size-8 shrink-0 p-0 text-muted-foreground data-[state=open]:bg-muted'
        >
          <DotsVerticalIcon className='h-4 w-4' />
          <span className='sr-only'>Open menu</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-[160px]'>
        <DropdownMenuItem onClick={onEdit}>
          <Pencil className='mr-2 h-4 w-4 flex-shrink-0' />
          <span className='flex-1'>Edit</span>
        </DropdownMenuItem>
        {canDelete ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant='destructive' className='text-red-500!' onClick={onDelete}>
              <Trash2 className='mr-2 h-4 w-4 flex-shrink-0' />
              <span className='flex-1'>Delete</span>
            </DropdownMenuItem>
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function TaskWorkLogs({ logs, onAdd }: { logs: TimesheetRangeLog[]; onAdd: () => void }) {
  const [preset, setPreset] = useState('this_week')
  const [from, setFrom] = useState(() => getDateRangeForPreset('this_week')?.from ?? '')
  const [to, setTo] = useState(() => getDateRangeForPreset('this_week')?.to ?? '')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const query = search.trim().toLowerCase()

  const orderedRows = useMemo(() => {
    const filtered = logs.filter((log) => {
      const date = log.workDate.slice(0, 10)
      return date >= from && date <= to && matchesEmployeeSearch(log, query)
    })
    return groupLogsByWorkDateAndEmployee(filtered)
  }, [from, logs, query, to])

  const totalPages = Math.max(1, Math.ceil(orderedRows.length / pageSize))
  const currentPage = Math.min(page, totalPages)
  const pageLogs = orderedRows
    .slice((currentPage - 1) * pageSize, currentPage * pageSize)
    .flatMap((row) => row.logs)
  const rangeHasLogs = logs.some((log) => {
    const date = log.workDate.slice(0, 10)
    return date >= from && date <= to
  })

  useEffect(() => {
    setPage(1)
  }, [from, query, to])

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const handleDateRangeChange = (nextPreset: string, nextFrom: string, nextTo: string) => {
    setPreset(nextPreset)
    setFrom(nextFrom)
    setTo(nextTo)
  }

  return (
    <div className='grid gap-4 p-4'>
      <div className='flex flex-wrap items-center justify-between gap-2'>
        <DateRangeFilter
          value={preset}
          from={from}
          to={to}
          onDateRangeChange={handleDateRangeChange}
        />
        <Button type='button' size='sm' className='shrink-0' onClick={onAdd}>
          <Plus className='size-4' />
          Add time log
        </Button>
      </div>
      <Input
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        placeholder='Search employee'
        className='max-w-sm'
      />
      <TimeLogTable
        logs={pageLogs}
        groupBy='date'
        showProject={false}
        lockAssignment
        emptyMessage={
          rangeHasLogs ? 'No employees match that search.' : 'No time logs in this range.'
        }
      />
      {orderedRows.length > 0 ? (
        <TablePagination
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          onPageChange={setPage}
          onPageSizeChange={(nextPageSize) => {
            setPageSize(nextPageSize)
            setPage(1)
          }}
        />
      ) : null}
    </div>
  )
}

function Metric({
  label,
  value,
  valueClassName,
  labelClassName,
}: {
  label: string
  value: string
  valueClassName?: string
  labelClassName?: string
}) {
  return (
    <div className='flex min-w-36 flex-col items-end justify-center border-l px-6 py-3 text-right'>
      <p className={cn('text-lg font-semibold tabular-nums tracking-tight', valueClassName)}>{value}</p>
      <p className={cn('mt-1 text-[11px] font-medium tracking-wide uppercase', labelClassName)}>{label}</p>
    </div>
  )
}
