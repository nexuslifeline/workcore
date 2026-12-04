import { AvatarSkeleton, Skeleton } from '@/components/common/skeletons'

export function TimesheetFiltersSkeleton() {
  return (
    <div className='flex flex-wrap items-center gap-2'>
      <Skeleton className='h-9 w-full sm:w-72' />
      <Skeleton className='h-9 w-28' />
    </div>
  )
}

export function TimesheetBodySkeleton() {
  return (
    <>
      <div className='rounded-xl border bg-card px-4 py-4'>
        <div className='mb-3 flex items-center justify-between gap-2'>
          <Skeleton className='h-4 w-36' />
          <Skeleton className='h-4 w-36' />
        </div>
        <div className='flex gap-1 overflow-hidden'>
          {Array.from({ length: 14 }).map((_, index) => (
            <Skeleton key={index} className='h-8 w-8 shrink-0' />
          ))}
        </div>
        <Skeleton className='mt-2 h-3 w-40' />
      </div>
      <Skeleton className='h-4 w-full max-w-xl' />
      <Skeleton className='h-9 w-full max-w-sm' />
      <div className='overflow-hidden rounded-xl border'>
        <div className='grid grid-cols-[minmax(0,1.4fr)_5.5rem_5.5rem_6.5rem] gap-4 border-b bg-muted/40 px-4 py-3'>
          <Skeleton className='h-4 w-14' />
          <Skeleton className='ms-auto h-4 w-14' />
          <Skeleton className='ms-auto h-4 w-16' />
          <Skeleton className='ms-auto h-4 w-20' />
        </div>
        {Array.from({ length: 5 }).map((_, index) => (
          <div
            key={index}
            className='grid grid-cols-[minmax(0,1.4fr)_5.5rem_5.5rem_6.5rem] items-center gap-4 border-b px-4 py-3 last:border-0'
          >
            <div className='flex items-center gap-3'>
              <AvatarSkeleton size={36} />
              <span className='grid gap-1.5'>
                <Skeleton className='h-4 w-32' />
                <Skeleton className='h-3 w-16' />
              </span>
            </div>
            <Skeleton className='ms-auto h-4 w-14' />
            <Skeleton className='ms-auto h-4 w-14' />
            <Skeleton className='ms-auto h-4 w-16' />
          </div>
        ))}
      </div>
    </>
  )
}

export function TimecardBodySkeleton() {
  return (
    <div className='grid gap-4'>
      <div className='grid gap-3 sm:grid-cols-3'>
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className='rounded-xl border px-4 py-3'>
            <Skeleton className='h-4 w-16' />
            <Skeleton className='mt-2 h-8 w-20' />
            <Skeleton className='mt-2 h-3 w-8' />
          </div>
        ))}
      </div>
      <Skeleton className='h-4 w-full max-w-2xl' />
      <div className='overflow-hidden rounded-xl border'>
        <div className='grid grid-cols-[8.5rem_minmax(0,1.3fr)_minmax(0,1.4fr)_4.5rem_4.5rem_4.5rem_3rem_2.5rem_2.5rem] items-center gap-3 border-b bg-muted/40 px-3 py-3'>
          <Skeleton className='h-4 w-10' />
          <Skeleton className='h-4 w-16' />
          <Skeleton className='h-4 w-20' />
          <Skeleton className='h-4 w-10' />
          <Skeleton className='h-4 w-14' />
          <Skeleton className='h-4 w-14' />
          <Skeleton className='h-4 w-8' />
          <Skeleton className='h-4 w-8' />
          <span />
        </div>
        <TimecardRowSkeleton showDate divider='light' />
        <TimecardRowSkeleton divider='strong' />
        <TimecardRowSkeleton showDate divider='strong' />
      </div>
    </div>
  )
}

function TimecardRowSkeleton({
  showDate = false,
  divider,
}: {
  showDate?: boolean
  divider: 'light' | 'strong'
}) {
  return (
    <div
      className={
        divider === 'strong'
          ? 'grid grid-cols-[8.5rem_minmax(0,1.3fr)_minmax(0,1.4fr)_4.5rem_4.5rem_4.5rem_3rem_2.5rem_2.5rem] items-center gap-3 border-b-2 px-3 py-3 last:border-b-0'
          : 'grid grid-cols-[8.5rem_minmax(0,1.3fr)_minmax(0,1.4fr)_4.5rem_4.5rem_4.5rem_3rem_2.5rem_2.5rem] items-center gap-3 border-b border-border/40 px-3 py-3'
      }
    >
      {showDate ? (
        <span className='flex items-center gap-2'>
          <Skeleton className='h-5 w-10' />
          <Skeleton className='h-4 w-20' />
        </span>
      ) : (
        <span />
      )}
      <span className='grid gap-1.5'>
        <Skeleton className='h-4 w-32 max-w-full' />
        <Skeleton className='h-3 w-24' />
      </span>
      <span className='flex items-center gap-2'>
        <Skeleton className='h-4 w-16' />
        <Skeleton className='h-4 w-8' />
        <Skeleton className='h-4 w-10' />
        <Skeleton className='h-4 w-8' />
        <Skeleton className='h-4 w-16' />
      </span>
      <Skeleton className='h-4 w-6' />
      <Skeleton className='h-4 w-8' />
      <Skeleton className='h-4 w-8' />
      <Skeleton className='h-4 w-8' />
      <Skeleton className='h-8 w-8' />
      <Skeleton className='h-8 w-8' />
    </div>
  )
}
