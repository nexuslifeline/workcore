'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { SlidePanel } from '@/components/common/slide-panel'
import { Skeleton } from '@/components/common/skeleton'
import { PayPeriodForm } from '@/features/timesheets/components/pay-period-form'
import { formatPeriodDate } from '@/features/timesheets/format'
import { usePayPeriod } from '@/hooks/use-timesheets'

export function PayPeriodPanel() {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const [isOpen, setIsOpen] = useState(false)
  const [periodId, setPeriodId] = useState<string | null>(null)
  const [action, setAction] = useState<string | null>(null)

  useEffect(() => {
    const actionParam = searchParams.get('action')
    const idParam = searchParams.get('id')
    if ((actionParam === 'new' || actionParam === 'edit') && (actionParam === 'new' || idParam)) {
      setIsOpen(true)
      setAction(actionParam)
      setPeriodId(actionParam === 'edit' ? idParam : null)
    } else {
      setIsOpen(false)
      setAction(null)
      setPeriodId(null)
    }
  }, [searchParams])

  const handleOpenChange = (open: boolean) => {
    if (open) return
    setIsOpen(false)
    const params = new URLSearchParams(searchParams.toString())
    params.delete('action')
    params.delete('id')
    const nextSearch = params.toString()
    router.push(nextSearch ? `${pathname}?${nextSearch}` : pathname)
  }

  const { data: period, isLoading } = usePayPeriod(periodId ?? '')
  const isEdit = action === 'edit' && !!periodId
  const isAdd = action === 'new'

  if (!isOpen || (!isAdd && !isEdit)) return null

  const range = period
    ? `${formatPeriodDate(period.startDate)} – ${formatPeriodDate(period.endDate)}`
    : ''

  return (
    <SlidePanel
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={isEdit ? `Edit pay period${range ? ` - ${range}` : ''}` : 'Add pay period'}
      showDefaultActions={false}
      className='w-full sm:max-w-xl'
      contentClassName='flex flex-col overflow-hidden p-0 min-h-0'
    >
      {isEdit && isLoading ? (
        <div className='grid gap-4 px-6 py-4'>
          <Skeleton className='h-10 w-full' />
          <Skeleton className='h-10 w-full' />
          <Skeleton className='h-10 w-full' />
          <Skeleton className='h-10 w-full' />
        </div>
      ) : isEdit && !period ? (
        <p className='px-6 py-4 text-sm text-muted-foreground'>
          This pay period is not in the current organization.
        </p>
      ) : (
        <PayPeriodForm
          key={isEdit ? period?.id ?? periodId : 'new'}
          period={isEdit ? (period ?? null) : null}
          onClose={() => handleOpenChange(false)}
        />
      )}
    </SlidePanel>
  )
}
