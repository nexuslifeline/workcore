'use client'

import { createListTableQueryShell } from '@/components/common/list-table-shell'
import { usePayPeriodPage } from '@/hooks/use-timesheets'
import type { PaginatedTableQueryParams } from '@/hooks/use-table-state'
import type { PayPeriod } from '@/types/timesheet'
import { payPeriodStatusOptions } from './data'
import { payPeriodColumns } from './pay-periods-columns'

function listFilter(value: string | string[] | undefined) {
  if (!value) return []
  return (Array.isArray(value) ? value : [value]).filter(Boolean)
}

function usePayPeriodsListQuery(params: PaginatedTableQueryParams) {
  const query = usePayPeriodPage({
    page: params.page,
    pageSize: params.pageSize,
    search: params.search,
    status: listFilter(params.filters.status),
  })
  return {
    rows: query.data?.periods ?? [],
    isLoading: query.isLoading,
    error: query.error,
    totalPages: query.data?.pagination.totalPages ?? 0,
  }
}

const PayPeriodsListTableShell = createListTableQueryShell<PayPeriod>(usePayPeriodsListQuery)

export function PayPeriodsTable() {
  return (
    <PayPeriodsListTableShell
      name='pay-periods'
      toolbar={{
        searchPlaceholder: 'Search pay periods',
        facetedFilterOptions: [
          {
            columnId: 'status',
            title: 'Status',
            options: payPeriodStatusOptions,
          },
        ],
      }}
      columns={payPeriodColumns}
      dataTableProps={{
        enableSorting: false,
      }}
    />
  )
}
