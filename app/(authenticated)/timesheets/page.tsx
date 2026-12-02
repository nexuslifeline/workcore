import { Suspense } from 'react'
import { Timesheets } from '@/features/timesheets'

export default function TimesheetsPage() {
  return (
    <Suspense fallback={<p className='text-sm text-muted-foreground'>Loading timesheet…</p>}>
      <Timesheets />
    </Suspense>
  )
}
