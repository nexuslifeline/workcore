'use client'

import { ArrowLeft } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Button } from './button'
import { Separator } from './separator'

type PageHeaderProps = {
  title: React.ReactNode
  description: React.ReactNode
  /** Sits in the title row, before the title text. */
  leading?: React.ReactNode
  actions?: React.ReactNode
  showBackButton?: boolean
  backHref?: string
  className?: string
}

export function PageHeader({
  title,
  description,
  leading,
  actions,
  showBackButton = false,
  backHref,
  className,
}: PageHeaderProps) {
  const router = useRouter()

  const handleBack = () => {
    if (backHref) {
      router.push(backHref)
    } else {
      router.back()
    }
  }

  return (
    <div className={className}>
      <div className='flex flex-wrap items-end justify-between gap-2'>
        <div className='flex min-w-0 items-center gap-2'>
          {showBackButton && (
            <Button
              variant='ghost'
              size='icon'
              className='h-8 w-8 shrink-0 -ms-2'
              onClick={handleBack}
              aria-label='Go back'
            >
              <ArrowLeft className='h-4 w-4' />
            </Button>
          )}
          {leading}
          <div className='min-w-0'>
            {typeof title === 'string' ? (
              <h3 className='truncate text-lg font-medium'>{title}</h3>
            ) : (
              <div className='text-lg font-medium'>{title}</div>
            )}
            {typeof description === 'string' ? (
              <p className='truncate text-sm text-muted-foreground'>{description}</p>
            ) : (
              <div className='text-sm'>{description}</div>
            )}
          </div>
        </div>
        {actions && <div className='ms-auto flex max-w-full shrink-0 justify-end'>{actions}</div>}
      </div>
      {!className && <Separator className='my-4 flex-none' />}
    </div>
  )
}
