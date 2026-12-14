'use client'

import { useState } from 'react'
import { ChevronDown, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Badge } from '@/components/common/badges/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/common/dropdown-menu'
import { useUpdateEmployee } from '@/hooks/use-employees'
import { cn } from '@/lib/utils'
import type { Employee, EmployeeInput, EmployeeStatus } from '@/types/employee'
import { employeeStatuses } from '../data/data'

function statusConfig(status: string) {
  return employeeStatuses.find((item) => item.value === status) ?? employeeStatuses[0]
}

function errorMessage(error: unknown) {
  if (error && typeof error === 'object' && 'response' in error) {
    const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
    if (message) return message
  }
  return error instanceof Error ? error.message : 'Failed to update employee status'
}

function toEmployeeInput(employee: Employee, status: EmployeeStatus): EmployeeInput {
  return {
    code: employee.code,
    name: employee.name,
    imageUrl: employee.imageUrl,
    birthdate: employee.birthdate ? employee.birthdate.slice(0, 10) : null,
    tin: employee.tin,
    gender: employee.gender,
    currentAddress: employee.currentAddress,
    homeAddress: employee.homeAddress,
    contactNumber: employee.contactNumber,
    sssNumber: employee.sssNumber,
    philhealthNumber: employee.philhealthNumber,
    status,
  }
}

export function EmployeeStatusBadge({ employee }: { employee: Employee }) {
  const updateEmployee = useUpdateEmployee()
  const [open, setOpen] = useState(false)
  const current = statusConfig(employee.status)
  const StatusIcon = current.icon
  const isUpdating = updateEmployee.isPending

  const selectStatus = async (next: EmployeeStatus) => {
    if (next === employee.status || isUpdating) return
    try {
      await updateEmployee.mutateAsync({
        id: employee.id,
        input: toEmployeeInput(employee, next),
      })
      toast.success(`Employee marked ${statusConfig(next).label.toLowerCase()}`)
      setOpen(false)
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type='button'
          disabled={isUpdating}
          className='mt-1 inline-flex min-w-0 max-w-full cursor-pointer items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50'
          aria-haspopup='menu'
          aria-expanded={open}
          aria-label='Update employee status'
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
          const value = option.value as EmployeeStatus
          const OptionIcon = option.icon
          const selected = value === employee.status
          return (
            <DropdownMenuItem
              key={value}
              disabled={selected || isUpdating}
              className={selected ? 'cursor-default opacity-100' : 'cursor-pointer'}
              onSelect={() => {
                void selectStatus(value)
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
  )
}
