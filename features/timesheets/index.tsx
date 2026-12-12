'use client'

import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Plus } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Avatar } from '@/components/common/avatar'
import { Button } from '@/components/common/button'
import { PayPeriodCombobox } from '@/components/common/combobox/pay-period-combobox'
import { Input } from '@/components/common/input'
import { PageHeader } from '@/components/common/page-header'
import { SlidePanel } from '@/components/common/slide-panel'
import { usePayPeriods, useTimesheetSummary } from '@/hooks/use-timesheets'
import { DayStrip } from './components/day-strip'
import { PayPeriodForm } from './components/pay-period-form'
import { TimeLogForm } from './components/time-log-form'
import { TimesheetBodySkeleton, TimesheetFiltersSkeleton } from './components/timesheet-skeletons'

export function Timesheets() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const periodId = searchParams.get('period') ?? ''
  const periods = usePayPeriods()
  const summary = useTimesheetSummary(periodId)
  const [search, setSearch] = useState('')
  const [editOpen, setEditOpen] = useState(false)
  const [logOpen, setLogOpen] = useState(false)

  useEffect(() => {
    const list = periods.data
    if (!list) return
    const active = list.filter((period) => period.status === 'active')
    if (periodId && active.some((period) => period.id === periodId)) return
    const params = new URLSearchParams(searchParams.toString())
    if (active.length === 0) {
      if (!periodId) return
      params.delete('period')
      const next = params.toString()
      router.replace(next ? `${pathname}?${next}` : pathname)
      return
    }
    const today = format(new Date(), 'yyyy-MM-dd')
    const current =
      active.find((period) => period.startDate <= today && period.endDate >= today) ?? active[0]
    params.set('period', current.id)
    router.replace(`${pathname}?${params.toString()}`)
  }, [pathname, periodId, periods.data, router, searchParams])

  const selectPeriod = (id: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('period', id)
    router.replace(`${pathname}?${params.toString()}`)
  }

  const period =
    periods.data?.find((item) => item.id === periodId && item.status === 'active') ?? null
  const query = search.trim().toLowerCase()
  const employees = (summary.data?.employees ?? []).filter((employee) => {
    if (!query) return true
    return (
      employee.name.toLowerCase().includes(query) || employee.code.toLowerCase().includes(query)
    )
  })

  return (
    <>
      <PageHeader
        title='Time & Attendance'
        description='Employee hours for a pay period. One work date can include more than one project.'
        actions={
          period ? (
            <Button onClick={() => setLogOpen(true)}>
              <span>Add time log</span> <Plus size={18} />
            </Button>
          ) : undefined
        }
      />

      {periods.isLoading ? (
        <div className='grid gap-4'>
          <TimesheetFiltersSkeleton />
          <TimesheetBodySkeleton />
        </div>
      ) : periods.isError ? (
        <p className='text-sm text-destructive'>Pay periods could not be loaded.</p>
      ) : (
        <div className='grid gap-4'>
          <div className='flex flex-wrap items-center gap-2'>
            <div className='w-full sm:w-72'>
              <PayPeriodCombobox value={periodId} onValueChange={selectPeriod} />
            </div>
            {period && (
              <Button variant='outline' onClick={() => setEditOpen(true)}>
                Edit period
              </Button>
            )}
          </div>

          {!period ? (
            <div className='rounded-xl border border-dashed px-6 py-10 text-center'>
              <p className='text-sm text-muted-foreground'>
                Add a pay period before recording time logs.
              </p>
            </div>
          ) : summary.isError ? (
            <p className='text-sm text-destructive'>This pay period could not be loaded.</p>
          ) : !summary.data ? (
            <TimesheetBodySkeleton />
          ) : (
            <>
              <DayStrip
                start={summary.data.period.startDate}
                end={summary.data.period.endDate}
                loggedDates={summary.data.loggedDates}
              />
              <p className='text-sm text-muted-foreground'>
                Each time log stores its own regular hours, up to the payroll cap saved with that
                log. The current cap is {summary.data.maxRegularShiftHours} hours.
              </p>
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder='Search employee'
                className='max-w-sm'
              />
              <div className='overflow-hidden rounded-xl border'>
                <table className='w-full text-sm'>
                  <thead className='border-b bg-muted/40 text-left text-muted-foreground'>
                    <tr>
                      <th className='px-4 py-3 font-medium'>Name</th>
                      <th className='px-4 py-3 text-right font-medium'>Regular</th>
                      <th className='px-4 py-3 text-right font-medium'>Overtime</th>
                      <th className='px-4 py-3 text-right font-medium'>Total hours</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employees.length === 0 ? (
                      <tr>
                        <td colSpan={4} className='px-4 py-8 text-center text-muted-foreground'>
                          {summary.data.employees.length === 0
                            ? 'No time logs in this pay period.'
                            : 'No employees match that search.'}
                        </td>
                      </tr>
                    ) : (
                      employees.map((employee) => (
                        <tr
                          key={employee.id}
                          className='cursor-pointer border-b last:border-0 hover:bg-muted/40'
                          onClick={() =>
                            router.push(`/timesheets/${employee.id}?period=${periodId}`)
                          }
                        >
                          <td className='px-4 py-3'>
                            <div className='flex items-center gap-3'>
                              <Avatar name={employee.name} src={employee.imageUrl} size={36} />
                              <span>
                                <span className='block font-medium'>{employee.name}</span>
                                <span className='text-xs text-muted-foreground'>
                                  {employee.code}
                                </span>
                              </span>
                            </div>
                          </td>
                          <td className='px-4 py-3 text-right tabular-nums'>
                            {employee.regularHours} hrs
                          </td>
                          <td className='px-4 py-3 text-right tabular-nums'>
                            {employee.overtimeHours} hrs
                          </td>
                          <td className='px-4 py-3 text-right font-medium tabular-nums'>
                            {employee.totalHours} hrs
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      <SlidePanel
        open={editOpen}
        onOpenChange={setEditOpen}
        title='Edit pay period'
        showDefaultActions={false}
        className='w-full sm:max-w-xl'
        contentClassName='flex flex-col overflow-hidden p-0 min-h-0'
      >
        {editOpen && period && (
          <PayPeriodForm
            period={period}
            onClose={() => setEditOpen(false)}
            onSaved={(saved) => selectPeriod(saved.id)}
          />
        )}
      </SlidePanel>

      {period && (
        <SlidePanel
          open={logOpen}
          onOpenChange={setLogOpen}
          title='Add time log'
          showDefaultActions={false}
          className='w-full sm:max-w-xl'
        >
          {logOpen && (
            <TimeLogForm period={period} log={null} onClose={() => setLogOpen(false)} />
          )}
        </SlidePanel>
      )}
    </>
  )
}
