'use client'

import { SlidePanel } from '@/components/common/slide-panel'
import type { EmployeeAssignment } from '@/types/employee-assignment'
import { AssignmentForm } from './assignment-form'

export function AssignmentPanel({
  employeeId,
  assignment,
  open,
  onOpenChange,
}: {
  employeeId: string
  assignment?: EmployeeAssignment
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const isEdit = Boolean(assignment)
  return (
    <SlidePanel
      open={open}
      onOpenChange={onOpenChange}
      title={isEdit ? 'Edit assignment' : 'Add assignment'}
      showDefaultActions={false}
      className='w-full sm:max-w-xl'
      contentClassName='flex flex-col overflow-hidden p-0 min-h-0'
    >
      {open ? (
        <AssignmentForm
          key={assignment?.id ?? 'new'}
          employeeId={employeeId}
          assignment={assignment}
          onClose={() => onOpenChange(false)}
        />
      ) : null}
    </SlidePanel>
  )
}
