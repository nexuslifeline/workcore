'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/common/button'
import { DeleteDialog } from '@/components/common/delete-dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/common/form'
import { Input } from '@/components/common/input'
import { useCreatePayPeriod, useDeletePayPeriod, useUpdatePayPeriod } from '@/hooks/use-timesheets'
import type { PayPeriod } from '@/types/timesheet'
import { formatPeriodDate } from '../format'

const periodSchema = z
  .object({
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date is required'),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date is required'),
  })
  .refine((values) => values.endDate >= values.startDate, {
    message: 'End date must be on or after the start date',
    path: ['endDate'],
  })

type PeriodValues = z.infer<typeof periodSchema>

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
  const deletePeriod = useDeletePayPeriod()
  const [confirmDelete, setConfirmDelete] = useState(false)
  const form = useForm<PeriodValues>({
    resolver: zodResolver(periodSchema),
    defaultValues: {
      startDate: period?.startDate ?? '',
      endDate: period?.endDate ?? '',
    },
  })

  const isSaving = createPeriod.isPending || updatePeriod.isPending

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      const saved = period
        ? await updatePeriod.mutateAsync({ id: period.id, input: values })
        : await createPeriod.mutateAsync(values)
      toast.success(period ? 'Pay period updated' : 'Pay period added')
      onSaved?.(saved)
      onClose()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save pay period')
    }
  })

  return (
    <>
      <Form {...form}>
        <form onSubmit={onSubmit} className='grid gap-4'>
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
          <div className='flex flex-wrap items-center gap-2'>
            <Button type='submit' disabled={isSaving}>
              {isSaving && <Loader2 className='animate-spin' />}
              {period ? 'Save period' : 'Add period'}
            </Button>
            <Button type='button' variant='outline' onClick={onClose}>
              Cancel
            </Button>
            {period && (
              <Button
                type='button'
                variant='destructive'
                className='ms-auto'
                onClick={() => setConfirmDelete(true)}
              >
                Delete
              </Button>
            )}
          </div>
        </form>
      </Form>
      {period && (
        <DeleteDialog
          open={confirmDelete}
          onOpenChange={setConfirmDelete}
          id={period.id}
          displayName={`${formatPeriodDate(period.startDate)} – ${formatPeriodDate(period.endDate)}`}
          entityName='pay period'
          entityNameLower='pay period'
          destructive
          onDelete={(id) => deletePeriod.mutateAsync(id)}
          onSuccess={onClose}
        />
      )}
    </>
  )
}
