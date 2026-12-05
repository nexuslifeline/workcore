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
import { useUpdatePayPeriodStatus } from '@/hooks/use-timesheets'
import { cn } from '@/lib/utils'
import { payPeriodStatuses, type PayPeriodStatus } from '@/types/timesheet'
import { payPeriodStatusOptions } from './data'

function statusConfig(status: string) {
  return payPeriodStatusOptions.find((item) => item.value === status) ?? payPeriodStatusOptions[0]
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'Failed to update pay period'
}

export function PayPeriodStatusBadge({
  id,
  status,
}: {
  id: string
  status: PayPeriodStatus
}) {
  const updateStatus = useUpdatePayPeriodStatus()
  const [open, setOpen] = useState(false)
  const current = statusConfig(status)
  const StatusIcon = current.icon
  const isUpdating = updateStatus.isPending

  const selectStatus = async (next: PayPeriodStatus) => {
    if (next === status || isUpdating) return
    try {
      await updateStatus.mutateAsync({ id, status: next })
      toast.success(`Pay period marked ${statusConfig(next).label.toLowerCase()}`)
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
          className='inline-flex min-w-0 max-w-full cursor-pointer items-center rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50'
          aria-haspopup='menu'
          aria-expanded={open}
          onClick={(event) => event.stopPropagation()}
        >
          <Badge
            variant='outline'
            className={cn(
              'max-w-full min-w-0 gap-1 transition-all hover:scale-[1.02] hover:shadow-sm',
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
        {payPeriodStatuses.map((value) => {
          const option = statusConfig(value)
          const OptionIcon = option.icon
          const selected = value === status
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
