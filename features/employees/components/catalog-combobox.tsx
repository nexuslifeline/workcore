'use client'

import { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Plus } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/common/button'
import { Combobox, type ComboboxOption } from '@/components/common/combobox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/common/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/common/form'
import { Input } from '@/components/common/input'
import { Textarea } from '@/components/common/textarea'
import { useCreateDepartment, useDepartments } from '@/hooks/use-departments'
import { useCreateDesignation, useDesignations } from '@/hooks/use-designations'

const catalogSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
})

type CatalogFormValues = z.infer<typeof catalogSchema>

type CatalogComboboxProps = {
  value?: string
  onValueChange: (value: string) => void
  disabled?: boolean
  initialOptions?: ComboboxOption[]
}

function errorMessage(error: unknown, fallback: string) {
  if (error && typeof error === 'object' && 'response' in error) {
    const message = (error as { response?: { data?: { error?: string } } }).response?.data?.error
    if (message) return message
  }
  return error instanceof Error ? error.message : fallback
}

function CatalogCreateDialog({
  open,
  onOpenChange,
  title,
  pending,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  pending: boolean
  onSubmit: (values: CatalogFormValues) => Promise<void>
}) {
  const form = useForm<CatalogFormValues>({
    resolver: zodResolver(catalogSchema),
    defaultValues: { name: '', description: '' },
  })

  const submit = async (values: CatalogFormValues) => {
    await onSubmit(values)
    form.reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) form.reset()
        onOpenChange(next)
      }}
    >
      <DialogContent className='sm:max-w-md'>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form
            className='space-y-4'
            onSubmit={(event) => {
              event.stopPropagation()
              void form.handleSubmit(submit)(event)
            }}
          >
            <FormField
              control={form.control}
              name='name'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name='description'
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea rows={3} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className='flex justify-end gap-2'>
              <Button type='button' variant='outline' onClick={() => onOpenChange(false)} disabled={pending}>
                Cancel
              </Button>
              <Button type='submit' disabled={pending}>
                Create
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}

function CatalogCombobox({
  value,
  onValueChange,
  disabled,
  initialOptions,
  noun,
  items,
  isLoading,
  isCreating,
  onCreate,
}: CatalogComboboxProps & {
  noun: string
  items: { id: string; name: string }[]
  isLoading: boolean
  isCreating: boolean
  onCreate: (input: { name: string; description: string | null }) => Promise<{ id: string; name: string }>
}) {
  const [createOpen, setCreateOpen] = useState(false)
  const [pinned, setPinned] = useState<ComboboxOption | null>(null)
  const loaded = new Map<string, ComboboxOption>()
  initialOptions?.forEach((option) => loaded.set(option.value, option))
  items.forEach((item) => loaded.set(item.id, { label: item.name, value: item.id }))
  if (pinned && pinned.value === value && !loaded.has(pinned.value)) {
    loaded.set(pinned.value, pinned)
  }
  const options = Array.from(loaded.values())
  const label = noun.charAt(0).toUpperCase() + noun.slice(1)

  return (
    <>
      <Combobox
        options={options}
        value={value}
        onValueChange={onValueChange}
        placeholder={`Select ${noun}...`}
        searchPlaceholder={`Search ${noun}...`}
        emptyMessage={`No ${noun} found.`}
        disabled={disabled}
        isLoading={isLoading}
        listLoading={isLoading && options.length === 0}
        footer={
          <Button
            type='button'
            variant='ghost'
            size='sm'
            className='h-auto w-full justify-start rounded-none px-3 py-3'
            onMouseDown={(event) => {
              event.preventDefault()
              event.stopPropagation()
            }}
            onClick={(event) => {
              event.preventDefault()
              event.stopPropagation()
              setCreateOpen(true)
            }}
          >
            <Plus className='mr-2 h-4 w-4' />
            Add {noun}
          </Button>
        }
      />
      <CatalogCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={`Add ${noun}`}
        pending={isCreating}
        onSubmit={async (values) => {
          try {
            const created = await onCreate({
              name: values.name.trim(),
              description: values.description?.trim() ? values.description : null,
            })
            setPinned({ label: created.name, value: created.id })
            onValueChange(created.id)
            toast.success(`${label} created`)
            setCreateOpen(false)
          } catch (error) {
            toast.error(errorMessage(error, `Failed to create ${noun}`))
          }
        }}
      />
    </>
  )
}

export function DepartmentCombobox(props: CatalogComboboxProps) {
  const list = useDepartments({ pageSize: 100 })
  const create = useCreateDepartment()
  return (
    <CatalogCombobox
      {...props}
      noun='department'
      items={list.data?.departments ?? []}
      isLoading={list.isLoading}
      isCreating={create.isPending}
      onCreate={(input) => create.mutateAsync(input)}
    />
  )
}

export function DesignationCombobox(props: CatalogComboboxProps) {
  const list = useDesignations({ pageSize: 100 })
  const create = useCreateDesignation()
  return (
    <CatalogCombobox
      {...props}
      noun='designation'
      items={list.data?.designations ?? []}
      isLoading={list.isLoading}
      isCreating={create.isPending}
      onCreate={(input) => create.mutateAsync(input)}
    />
  )
}
