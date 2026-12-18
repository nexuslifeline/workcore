'use client'

import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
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
import { NumberInput } from '@/components/common/number-input'
import { useCreateEmployeeAssignment, useUpdateEmployeeAssignment } from '@/hooks/use-employee-assignments'
import type { EmployeeAssignment } from '@/types/employee-assignment'
import { DepartmentCombobox, DesignationCombobox } from './catalog-combobox'

const assignmentSchema = z
  .object({
    departmentId: z.string().min(1, 'Department is required'),
    designationId: z.string().min(1, 'Designation is required'),
    hourlyRate: z
      .string()
      .min(1, 'Hourly rate is required')
      .refine((value) => {
        const num = Number(value)
        return Number.isFinite(num) && num >= 0
      }, 'Hourly rate must be zero or more'),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date is required'),
    endDate: z.string(),
  })
  .refine((values) => !values.endDate || values.endDate >= values.startDate, {
    message: 'End date must be on or after the start date',
    path: ['endDate'],
  })

type AssignmentFormValues = z.infer<typeof assignmentSchema>

function errorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'response' in error) {
    const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
    if (message) return message
  }
  return error instanceof Error ? error.message : fallback
}

export function AssignmentForm({
  employeeId,
  assignment,
  onClose,
}: {
  employeeId: string
  assignment?: EmployeeAssignment
  onClose: () => void
}) {
  const createAssignment = useCreateEmployeeAssignment(employeeId)
  const updateAssignment = useUpdateEmployeeAssignment(employeeId)
  const isEdit = Boolean(assignment)
  const pending = createAssignment.isPending || updateAssignment.isPending
  const form = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: {
      departmentId: assignment?.departmentId ?? '',
      designationId: assignment?.designationId ?? '',
      hourlyRate: assignment?.hourlyRate ?? '0',
      startDate: assignment?.startDate.slice(0, 10) ?? '',
      endDate: assignment?.endDate?.slice(0, 10) ?? '',
    },
  })

  const onSubmit = async (values: AssignmentFormValues) => {
    const endDate = values.endDate.trim() ? values.endDate : null
    const input = {
      departmentId: values.departmentId,
      designationId: values.designationId,
      hourlyRate: values.hourlyRate,
      startDate: values.startDate,
      endDate,
    }
    try {
      if (assignment) {
        await updateAssignment.mutateAsync({
          assignmentId: assignment.id,
          input: { ...input, status: assignment.status },
        })
        toast.success('Assignment updated')
      } else {
        await createAssignment.mutateAsync(input)
        toast.success('Assignment created')
      }
      onClose()
    } catch (error) {
      toast.error(errorMessage(error, 'Failed to save assignment'))
    }
  }

  return (
    <Form {...form}>
      <form
        className='flex h-full min-h-0 flex-col'
        onSubmit={(event) => {
          if (event.target !== event.currentTarget) {
            event.preventDefault()
            event.stopPropagation()
            return
          }
          void form.handleSubmit(onSubmit)(event)
        }}
      >
        <div className='min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4'>
          <FormField
            control={form.control}
            name='departmentId'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Department</FormLabel>
                <DepartmentCombobox
                  value={field.value}
                  onValueChange={field.onChange}
                  initialOptions={
                    assignment
                      ? [{ label: assignment.departmentName, value: assignment.departmentId }]
                      : undefined
                  }
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='designationId'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Designation</FormLabel>
                <DesignationCombobox
                  value={field.value}
                  onValueChange={field.onChange}
                  initialOptions={
                    assignment
                      ? [{ label: assignment.designationName, value: assignment.designationId }]
                      : undefined
                  }
                />
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name='hourlyRate'
            render={({ field }) => (
              <FormItem>
                <FormLabel>Hourly rate</FormLabel>
                <FormControl>
                  <NumberInput
                    value={field.value}
                    onValueChange={field.onChange}
                    decimalScale={2}
                    fixedDecimalScale
                    thousandSeparator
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
        </div>
        <div className='flex-none border-t bg-background px-6 py-3'>
          <div className='flex justify-end gap-4'>
            <Button type='button' variant='outline' onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button type='submit' disabled={pending}>
              {pending ? <Loader2 className='me-2 h-4 w-4 animate-spin' /> : null}
              {isEdit ? 'Update' : 'Create'}
            </Button>
          </div>
        </div>
      </form>
    </Form>
  )
}
