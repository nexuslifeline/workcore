'use client'

import { Plus } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/common/button'
import { PayPeriodPanel } from './pay-period-panel'
import { PayPeriodsTable } from './pay-periods-table'

export function SettingsPayPeriods() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const openCreate = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('action', 'new')
    params.delete('id')
    router.push(`${pathname}?${params.toString()}`)
  }

  return (
    <div className='flex min-h-0 flex-1 flex-col gap-4'>
      <div className='flex flex-none items-start justify-between gap-4'>
        <div>
          <h3 className='text-lg font-medium'>Pay Period</h3>
          <p className='text-sm text-muted-foreground'>
            Pay periods for this organization. Only active periods appear on timesheets.
          </p>
        </div>
        <Button className='space-x-1' onClick={openCreate}>
          <span>Add pay period</span> <Plus size={18} />
        </Button>
      </div>
      <PayPeriodsTable />
      <PayPeriodPanel />
    </div>
  )
}
