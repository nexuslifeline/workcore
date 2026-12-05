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
import { PayPeriodForm } from '@/features/timesheets/components/pay-period-form'
import { formatPeriodDate } from '@/features/timesheets/format'
import { payPeriodTitle } from '@/features/timesheets/pay-period'
import { usePayPeriods } from '@/hooks/use-timesheets'
import type { PayPeriod } from '@/types/timesheet'
import { Combobox, type ComboboxOption } from '../combobox'

type PayPeriodComboboxProps = {
  value?: string
  onValueChange: (value: string) => void
  placeholder?: string
  searchPlaceholder?: string
  emptyMessage?: string
  className?: string
  buttonClassName?: string
  disabled?: boolean
  /** When true, shows + Add pay period in the dropdown footer. */
  allowCreate?: boolean
  onPeriodCreated?: (period: PayPeriod) => void
}

function periodOption(period: PayPeriod): ComboboxOption {
  const title = payPeriodTitle(period)
  const range = `${formatPeriodDate(period.startDate)} – ${formatPeriodDate(period.endDate)}`
  return {
    value: period.id,
    label: `${title} ${range}`,
    display: (
      <div className='min-w-0'>
        <div className='truncate font-medium'>{range}</div>
        <div className='truncate text-xs text-muted-foreground'>{title}</div>
      </div>
    ),
    triggerDisplay: <span className='truncate text-left'>{range}</span>,
  }
}

export function PayPeriodCombobox({
  value,
  onValueChange,
  placeholder = 'Select pay period...',
  searchPlaceholder = 'Search pay period...',
  emptyMessage = 'No pay period found.',
  className,
  buttonClassName,
  disabled = false,
  allowCreate = true,
  onPeriodCreated,
}: PayPeriodComboboxProps) {
  const [createOpen, setCreateOpen] = React.useState(false)
  const [pinned, setPinned] = React.useState<ComboboxOption | null>(null)
  const periods = usePayPeriods()
  const active = React.useMemo(
    () => (periods.data ?? []).filter((period) => period.status === 'active'),
    [periods.data]
  )

  const loaded = React.useMemo(() => active.map(periodOption), [active])

  React.useEffect(() => {
    const match = loaded.find((option) => option.value === value)
    if (match) setPinned(match)
  }, [loaded, value])

  const options =
    pinned && pinned.value === value && !loaded.some((option) => option.value === pinned.value)
      ? [pinned, ...loaded]
      : loaded

  const handleCreated = React.useCallback(
    (period: PayPeriod) => {
      if (period.status === 'active') setPinned(periodOption(period))
      onValueChange(period.id)
      onPeriodCreated?.(period)
      setCreateOpen(false)
    },
    [onPeriodCreated, onValueChange]
  )

  const listLoading = periods.isLoading && loaded.length === 0
  const footer = allowCreate ? (
    <Button
      type='button'
      variant='ghost'
      size='sm'
      className='h-auto w-full justify-start rounded-none px-3 py-3'
      onClick={() => setCreateOpen(true)}
    >
      <Plus className='mr-2 h-4 w-4' />
      Add pay period
    </Button>
  ) : undefined

  return (
    <>
      <Combobox
        options={options}
        value={value}
        onValueChange={onValueChange}
        placeholder={placeholder}
        searchPlaceholder={searchPlaceholder}
        emptyMessage={periods.isError ? 'Pay periods could not be loaded.' : emptyMessage}
        className={className}
        buttonClassName={buttonClassName}
        disabled={disabled}
        allowClear={false}
        isLoading={periods.isLoading}
        listLoading={listLoading}
        footer={footer}
      />
      {allowCreate ? (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className='flex max-h-[min(85vh,720px)] flex-col gap-0 overflow-hidden p-0 sm:max-w-md'>
            <DialogHeader className='px-6 pt-6 pe-12'>
              <DialogTitle>Add pay period</DialogTitle>
            </DialogHeader>
            {createOpen ? (
              <PayPeriodForm
                period={null}
                onClose={() => setCreateOpen(false)}
                onSaved={handleCreated}
              />
            ) : null}
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  )
}
