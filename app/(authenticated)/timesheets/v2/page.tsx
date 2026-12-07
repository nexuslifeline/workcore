import { Suspense } from 'react'
import { TimesheetsV2 } from '@/features/timesheets/v2'

export default function TimesheetsV2Page() {
  return (
    <Suspense fallback={<p className='text-sm text-muted-foreground'>Loading timesheet…</p>}>
      <TimesheetsV2 />
    </Suspense>
  )
}
