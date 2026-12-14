'use client'

import { ArrowLeft, Briefcase, ChevronLeft, ChevronRight, FileText, Pencil, User } from 'lucide-react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Avatar } from '@/components/common/avatar'
import { Button } from '@/components/common/button'
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/common/card'
import { Skeleton } from '@/components/common/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/common/tabs'
import { useEmployee } from '@/hooks/use-employees'
import { formatShortDate } from '@/lib/utils'
import type { Employee } from '@/types/employee'
import { EmployeeStatusBadge } from './employee-status-badge'

const RECORD_TABS = ['basic', 'employment', 'documents'] as const
type RecordTab = (typeof RECORD_TABS)[number]

function isRecordTab(value: string | null): value is RecordTab {
  return RECORD_TABS.some((tab) => tab === value)
}

function displayValue(value: string | null | undefined) {
  const trimmed = value?.trim()
  return trimmed ? trimmed : '—'
}

function formatBirthdate(value: string | null) {
  if (!value) return '—'
  const formatted = formatShortDate(value)
  return formatted === '-' ? '—' : formatted
}

function genderLabel(gender: Employee['gender']) {
  return gender === 'male' ? 'Male' : 'Female'
}

export function EmployeeRecord({ employeeId }: { employeeId: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { data, isLoading } = useEmployee(employeeId)
  const employee = data?.employee
  const navigation = data?.navigation
  const requestedTab = searchParams.get('tab')
  const activeTab: RecordTab = isRecordTab(requestedTab) ? requestedTab : 'basic'

  const replaceParams = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString())
    mutate(params)
    const next = params.toString()
    router.replace(next ? `${pathname}?${next}` : pathname)
  }

  const goBack = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.delete('id')
    params.delete('action')
    params.delete('tab')
    const next = params.toString()
    router.push(next ? `${pathname}?${next}` : pathname)
  }

  const setTab = (value: string) => {
    replaceParams((params) => {
      if (value === 'basic') params.delete('tab')
      else params.set('tab', value)
    })
  }

  const openEmployee = (nextId: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('id', nextId)
    params.delete('action')
    const next = params.toString()
    router.push(`${pathname}?${next}`)
  }

  const openEdit = () => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('id', employeeId)
    params.set('action', 'edit')
    router.push(`${pathname}?${params.toString()}`)
  }

  if (isLoading) return <EmployeeRecordSkeleton />

  if (!employee || !navigation) {
    return (
      <p className='text-sm text-muted-foreground'>
        This employee is not in the current organization.
      </p>
    )
  }

  const rows = [
    { label: 'Gender', value: genderLabel(employee.gender) },
    { label: 'Birthdate', value: formatBirthdate(employee.birthdate) },
    { label: 'Contact number', value: displayValue(employee.contactNumber) },
    { label: 'Current address', value: displayValue(employee.currentAddress) },
    { label: 'Home address', value: displayValue(employee.homeAddress) },
    { label: 'SSS number', value: displayValue(employee.sssNumber) },
    { label: 'PhilHealth number', value: displayValue(employee.philhealthNumber) },
    { label: 'TIN', value: displayValue(employee.tin) },
  ]

  return (
    <div className='space-y-4'>
      <div className='flex flex-wrap items-center gap-4'>
        <Button
          type='button'
          variant='outline'
          size='icon'
          className='size-9 rounded-full'
          aria-label='Back to employees'
          onClick={goBack}
        >
          <ArrowLeft />
        </Button>
        <Avatar src={employee.imageUrl} name={employee.name} size={40} />
        <div className='min-w-0'>
          <h1 className='truncate text-lg font-semibold'>{employee.name}</h1>
          <EmployeeStatusBadge employee={employee} />
        </div>
        <div className='hidden h-10 w-px bg-border sm:block' aria-hidden />
        <div className='min-w-0'>
          <p className='text-xs text-muted-foreground'>Employee ID</p>
          <p className='truncate font-medium'>{employee.code}</p>
        </div>
        <div className='ms-auto flex items-center gap-2'>
          <Button
            type='button'
            variant='outline'
            size='icon'
            className='size-8 rounded-full'
            aria-label='Previous employee'
            disabled={!navigation.previousId}
            onClick={() => {
              if (navigation.previousId) openEmployee(navigation.previousId)
            }}
          >
            <ChevronLeft />
          </Button>
          <Button
            type='button'
            variant='outline'
            size='icon'
            className='size-8 rounded-full'
            aria-label='Next employee'
            disabled={!navigation.nextId}
            onClick={() => {
              if (navigation.nextId) openEmployee(navigation.nextId)
            }}
          >
            <ChevronRight />
          </Button>
          <span className='text-sm text-muted-foreground tabular-nums'>
            {navigation.index} of {navigation.total}
          </span>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setTab}>
        <TabsList className='w-full'>
          <TabsTrigger value='basic'>
            <User />
            Basic
          </TabsTrigger>
          <TabsTrigger value='employment'>
            <Briefcase />
            Employment
          </TabsTrigger>
          <TabsTrigger value='documents'>
            <FileText />
            Documents
          </TabsTrigger>
        </TabsList>
        <TabsContent value='basic' className='pt-2'>
          <Card className='gap-0 overflow-hidden py-0'>
            <CardHeader className='border-b px-6 py-4'>
              <CardTitle className='text-base'>Basic information</CardTitle>
              <CardAction>
                <Button
                  type='button'
                  variant='ghost'
                  size='icon'
                  className='size-8'
                  aria-label='Edit basic information'
                  onClick={openEdit}
                >
                  <Pencil />
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent className='px-0'>
              <dl>
                {rows.map((row) => (
                  <div
                    key={row.label}
                    className='grid grid-cols-1 gap-1 border-b px-6 py-3 last:border-b-0 sm:grid-cols-[minmax(9rem,14rem)_1fr] sm:items-baseline sm:gap-6'
                  >
                    <dt className='text-sm text-muted-foreground'>{row.label}</dt>
                    <dd className='text-sm font-medium whitespace-pre-wrap'>{row.value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value='employment'>
          <p className='px-1 py-8 text-sm text-muted-foreground'>Nothing here yet.</p>
        </TabsContent>
        <TabsContent value='documents'>
          <p className='px-1 py-8 text-sm text-muted-foreground'>Nothing here yet.</p>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function EmployeeRecordSkeleton() {
  return (
    <div className='space-y-4'>
      <div className='flex items-center gap-4'>
        <Skeleton className='size-9 rounded-full' />
        <Skeleton className='size-10 rounded-full' />
        <div className='space-y-2'>
          <Skeleton className='h-5 w-40' />
          <Skeleton className='h-5 w-16' />
        </div>
        <Skeleton className='ms-auto h-8 w-36' />
      </div>
      <Skeleton className='h-10 w-full' />
      <Skeleton className='h-64 w-full' />
    </div>
  )
}
