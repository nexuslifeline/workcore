'use client'

import { Settings } from '@/features/settings'
import { payrollSidebarItems } from '@/features/settings/config/sidebar-items'
import { SettingsPayPeriods } from '@/features/settings/payroll/pay-periods'

export default function SettingsPayPeriodsPage() {
  return (
    <Settings sidebarItems={payrollSidebarItems}>
      <SettingsPayPeriods />
    </Settings>
  )
}
