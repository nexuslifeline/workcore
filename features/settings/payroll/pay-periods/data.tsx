import { CheckCircle2, Lock, PauseCircle } from 'lucide-react'
import type { StatusConfig } from '@/components/common/badges/status-badge'

export const payPeriodStatusOptions: StatusConfig[] = [
  {
    value: 'active',
    label: 'Active',
    icon: CheckCircle2,
    colorClasses:
      'bg-green-500/10 text-green-700 dark:text-green-400 border-green-500/20 dark:border-green-500/30',
  },
  {
    value: 'inactive',
    label: 'Inactive',
    icon: PauseCircle,
    colorClasses:
      'bg-neutral-100/50 text-neutral-700 dark:bg-neutral-800/50 dark:text-neutral-300 border-neutral-300 dark:border-neutral-700',
  },
  {
    value: 'closed',
    label: 'Closed',
    icon: Lock,
    colorClasses:
      'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20 dark:border-slate-500/30',
  },
]
