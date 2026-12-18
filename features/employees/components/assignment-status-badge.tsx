'use client'

import { useState } from 'react'
import { ChevronDown, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/common/badges/badge'
import { ConfirmDialog } from '@/components/confirm-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/common/dropdown-menu'
import { useUpdateEmployeeAssignment } from '@/hooks/use-employee-assignments'
import { cn } from '@/lib/utils'
import type { EmployeeAssignment, EmployeeAssignmentStatus } from '@/types/employee-assignment'
import { employeeStatuses } from '../data/data'

function statusConfig(status: string) {
  return employeeStatuses.find((item) => item.value === status) ?? employeeStatuses[0]
}

function errorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'response' in error) {
    const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
    if (message) return message
  }
  return error instanceof Error ? error.message : 'Failed to update assignment status'
}

function toUpdateInput(assignment: EmployeeAssignment, status: EmployeeAssignmentStatus) {
  return {
    departmentId: assignment.departmentId,
    designationId: assignment.designationId,
    hourlyRate: assignment.hourlyRate,
    startDate: assignment.startDate.slice(0, 10),
    endDate: assignment.endDate ? assignment.endDate.slice(0, 10) : null,
    status,
  }
}

export function AssignmentStatusBadge({
  employeeId,
  assignment,
  activeAssignment,
}: {
  employeeId: string
  assignment: EmployeeAssignment
  activeAssignment: EmployeeAssignment | null
}) {
  const updateAssignment = useUpdateEmployeeAssignment(employeeId)
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const current = statusConfig(assignment.status)
  const StatusIcon = current.icon
  const isUpdating = updateAssignment.isPending
  const otherActive =
    activeAssignment && activeAssignment.id !== assignment.id ? activeAssignment : null

  const selectStatus = async (next: EmployeeAssignmentStatus) => {
    if (next === assignment.status || isUpdating) return
    try {
      await updateAssignment.mutateAsync({
        assignmentId: assignment.id,
        input: toUpdateInput(assignment, next),
      })
      toast.success(`Assignment marked ${statusConfig(next).label.toLowerCase()}`)
      setOpen(false)
      setConfirming(false)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  const requestStatus = (next: EmployeeAssignmentStatus) => {
    if (next === 'active' && otherActive) {
      setOpen(false)
      setConfirming(true)
      return
    }
    void selectStatus(next)
  }

  return (
    <>
      <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
        <DropdownMenuTrigger asChild>
          <button
            type='button'
            disabled={isUpdating}
            className='inline-flex min-w-0 max-w-full cursor-pointer items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50'
            aria-haspopup='menu'
            aria-expanded={open}
            aria-label='Update assignment status'
            onClick={(event) => event.stopPropagation()}
          >
            <Badge
              variant='outline'
              className={cn(
                'max-w-full min-w-0 gap-1 capitalize transition-all hover:scale-[1.02] hover:shadow-sm',
                current.colorClasses,
                isUpdating && 'opacity-70'
              )}
            >
              {isUpdating ? (
                <Loader2 className='size-3 shrink-0 animate-spin' />
              ) : (
                <>
                  {StatusIcon ? <StatusIcon className='size-3 shrink-0' aria-hidden /> : null}
                  <span className='truncate font-medium'>{current.label}</span>
                  <ChevronDown className='size-3 shrink-0 opacity-50' aria-hidden />
                </>
              )}
            </Badge>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align='start'
          className='w-44'
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          {employeeStatuses.map((option) => {
            const value = option.value as EmployeeAssignmentStatus
            const OptionIcon = option.icon
            const selected = value === assignment.status
            return (
              <DropdownMenuItem
                key={value}
                disabled={selected || isUpdating}
                className={selected ? 'cursor-default opacity-100' : 'cursor-pointer'}
                onSelect={() => {
                  requestStatus(value)
                }}
              >
                {OptionIcon ? <OptionIcon className='size-4 shrink-0' aria-hidden /> : null}
                <span className='font-medium'>{option.label}</span>
                {selected ? (
                  <span className='ms-auto text-xs text-muted-foreground'>Current</span>
                ) : null}
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      <ConfirmDialog
        open={confirming}
        title='Activate this assignment?'
        desc={
          otherActive
            ? `Activating this assignment will inactivate ${otherActive.designationName}.`
            : 'Activating this assignment will inactivate the current active assignment.'
        }
        confirmText='Activate'
        isLoading={isUpdating}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !isUpdating) setConfirming(false)
        }}
        handleConfirm={() => {
          void selectStatus('active')
        }}
      />
    </>
  )
}
