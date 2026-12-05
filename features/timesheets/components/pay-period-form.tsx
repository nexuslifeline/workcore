'use client'

import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/common/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/common/form'
import { Input } from '@/components/common/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/common/select'
import { useCreatePayPeriod, useUpdatePayPeriod } from '@/hooks/use-timesheets'
import { payPeriodMonths, type PayPeriod } from '@/types/timesheet'
import { payPeriodMonthLabel } from '../pay-period'

const periodSchema = z
  .object({
    month: z.enum(payPeriodMonths, 'Month is required'),
    year: z
      .number('Year is required')
      .int('Year must be a whole number')
      .min(2000, 'Year must be between 2000 and 2100')
      .max(2100, 'Year must be between 2000 and 2100'),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date is required'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date is required'),
  })
  .refine((values) => values.endDate >= values.startDate, {
    message: 'End date must be on or after the start date',
    path: ['endDate'],
  })

type PeriodValues = z.infer<typeof periodSchema>

function defaultValues(period: PayPeriod | null): PeriodValues {
  const now = new Date()
  return {
    month: period?.month ?? payPeriodMonths[now.getMonth()],
    year: period?.year ?? now.getFullYear(),
    startDate: period?.startDate ?? '',
    endDate: period?.endDate ?? '',
  }
}

export function PayPeriodForm({
  period,
  onClose,
  onSaved,
}: {
  period: PayPeriod | null
  onClose: () => void
  onSaved?: (period: PayPeriod) => void
}) {
  const createPeriod = useCreatePayPeriod()
  const updatePeriod = useUpdatePayPeriod()
  const form = useForm<PeriodValues>({
    resolver: zodResolver(periodSchema),
    defaultValues: defaultValues(period),
  })

  const isSaving = createPeriod.isPending || updatePeriod.isPending

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const input = { ...values, status: period?.status ?? 'active' }
      const saved = period
        ? await updatePeriod.mutateAsync({ id: period.id, input })
        : await createPeriod.mutateAsync(input)
      toast.success(period ? 'Pay period updated' : 'Pay period added')
      onSaved?.(saved)
      onClose()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save pay period')
    }
  })

  return (
    <Form {...form}>
      <form onSubmit={onSubmit} className='flex min-h-0 flex-1 flex-col'>
        <div className='flex-1 space-y-4 overflow-y-auto px-6 py-4'>
          <FormField
            control={form.control}
            name='month'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Month</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className='w-full'>
                      <SelectValue placeholder='Month' />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {payPeriodMonths.map((month) => (
                      <SelectItem key={month} value={month}>
                        {payPeriodMonthLabel(month)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='year'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Year</FormLabel>
                <FormControl>
                  <Input
                    type='number'
                    min={2000}
                    max={2100}
                    step={1}
                    name={field.name}
                    ref={field.ref}
                    onBlur={field.onBlur}
                    value={Number.isFinite(field.value) ? field.value : ''}
                    onChange={(event) => {
                      const next = event.target.value
                      field.onChange(next === '' ? Number.NaN : event.target.valueAsNumber)
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='startDate'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Start date</FormLabel>
                <FormControl>
                  <Input type='date' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='endDate'
            render={({ field }) => (
              <FormItem>
                <FormLabel>End date</FormLabel>
                <FormControl>
                  <Input type='date' {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <p className='text-sm text-muted-foreground'>
            Time logs land in this period when their work date is inside these dates. Periods
            for the organization cannot overlap.
          </p>
        </div>
        <div className='flex justify-end gap-2 border-t px-6 py-4'>
          <Button type='button' variant='outline' onClick={onClose} disabled={isSaving}>
            Cancel
          </Button>
          <Button type='submit' disabled={isSaving}>
            {isSaving ? <Loader2 className='size-4 animate-spin' /> : null}
            {period ? 'Save pay period' : 'Add pay period'}
          </Button>
        </div>
      </form>
    </Form>
  )
}
