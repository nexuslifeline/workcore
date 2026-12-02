'use client'

import { useEffect, useState } from 'react'
import { format } from 'date-fns'
import { Plus } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Avatar } from '@/components/common/avatar'
import { Button } from '@/components/common/button'
import { Input } from '@/components/common/input'
import { PageHeader } from '@/components/common/page-header'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/common/select'
import { SlidePanel } from '@/components/common/slide-panel'
import { usePayPeriods, useTimesheetSummary } from '@/hooks/use-timesheets'
import { DayStrip } from './components/day-strip'
import { PayPeriodForm } from './components/pay-period-form'
import { TimeLogForm } from './components/time-log-form'
import { TimesheetBodySkeleton, TimesheetFiltersSkeleton } from './components/timesheet-skeletons'
import { formatPeriodDate } from './format'

export function Timesheets() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const periodId = searchParams.get('period') ?? ''
  const periods = usePayPeriods()
  const summary = useTimesheetSummary(periodId)
  const [search, setSearch] = useState('')
  const [periodPanel, setPeriodPanel] = useState<'new' | 'edit' | null>(null)
  const [logOpen, setLogOpen] = useState(false)

  useEffect(() => {
    const list = periods.data
    if (!list || list.length === 0) return
    if (periodId && list.some((period) => period.id === periodId)) return
    const today = format(new Date(), 'yyyy-MM-dd')
    const current =
      list.find((period) => period.startDate <= today && period.endDate >= today) ?? list[0]
    const params = new URLSearchParams(searchParams.toString())
    params.set('period', current.id)
    router.replace(`${pathname}?${params.toString()}`)
  }, [pathname, periodId, periods.data, router, searchParams])

  const selectPeriod = (id: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('period', id)
    router.replace(`${pathname}?${params.toString()}`)
  }

  const period = periods.data?.find((item) => item.id === periodId) ?? null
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
          <div className='flex flex-wrap gap-2'>
            <Button variant='outline' onClick={() => setPeriodPanel('new')}>
              Add pay period
            </Button>
            {period && (
              <Button onClick={() => setLogOpen(true)}>
                <span>Add time log</span> <Plus size={18} />
              </Button>
            )}
          </div>
        }
      />

      {periods.isLoading ? (
        <div className='grid gap-4'>
          <TimesheetFiltersSkeleton />
          <TimesheetBodySkeleton />
        </div>
      ) : periods.isError ? (
        <p className='text-sm text-destructive'>Pay periods could not be loaded.</p>
      ) : !periods.data?.length ? (
        <div className='rounded-xl border border-dashed px-6 py-10 text-center'>
          <p className='text-sm text-muted-foreground'>
            Add a pay period before recording time logs.
          </p>
          <Button className='mt-4' onClick={() => setPeriodPanel('new')}>
            Add pay period
          </Button>
        </div>
      ) : (
        <div className='grid gap-4'>
          <div className='flex flex-wrap items-center gap-2'>
            <Select value={periodId || undefined} onValueChange={selectPeriod}>
              <SelectTrigger className='w-full sm:w-72'>
                <SelectValue placeholder='Pay period' />
              </SelectTrigger>
              <SelectContent>
                {periods.data.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {formatPeriodDate(item.startDate)} – {formatPeriodDate(item.endDate)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {period && (
              <Button variant='outline' onClick={() => setPeriodPanel('edit')}>
                Edit period
              </Button>
            )}
          </div>

          {summary.isError ? (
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
                Regular hours are the first {summary.data.maxRegularShiftHours} hours of each work
                date. Later projects on that date carry the overtime.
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
        open={periodPanel !== null}
        onOpenChange={(open) => {
          if (!open) setPeriodPanel(null)
        }}
        title={periodPanel === 'edit' ? 'Edit pay period' : 'Add pay period'}
        showDefaultActions={false}
      >
        {periodPanel && (
          <PayPeriodForm
            period={periodPanel === 'edit' ? period : null}
            onClose={() => setPeriodPanel(null)}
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
