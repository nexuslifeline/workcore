import { Suspense } from 'react'
import { TimesheetTimecard } from '@/features/timesheets/timecard'

export default async function TimesheetEmployeePage({
  params,
}: {
  params: Promise<{ employeeId: string }>
}) {
  const { employeeId } = await params
  return (
    <Suspense fallback={<p className='text-sm text-muted-foreground'>Loading timecard…</p>}>
      <TimesheetTimecard employeeId={employeeId} />
    </Suspense>
  )
}
