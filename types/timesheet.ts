export const payPeriodMonths = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
] as const

export type PayPeriodMonth = (typeof payPeriodMonths)[number]

export const payPeriodStatuses = ['active', 'inactive', 'closed'] as const

export type PayPeriodStatus = (typeof payPeriodStatuses)[number]

export type PayPeriod = {
  id: string
  organizationId: string
  startDate: string
  endDate: string
  month: PayPeriodMonth
  year: number
  status: PayPeriodStatus
  createdBy: string | null
  updatedBy: string | null
  createdAt: string
  updatedAt: string
}

export type PayPeriodInput = {
  startDate: string
  endDate: string
  month: PayPeriodMonth
  year: number
  status: PayPeriodStatus
}

export type TimesheetEmployeeSummary = {
  id: string
  name: string
  code: string
  imageUrl: string | null
  regularHours: string
  overtimeHours: string
  totalHours: string
}

export type TimesheetSummary = {
  period: PayPeriod
  maxRegularShiftHours: number
  loggedDates: string[]
  employees: TimesheetEmployeeSummary[]
}

export type TimesheetRangeLog = TimeLogSegment & {
  employeeId: string
  employeeName: string
  employeeCode: string
  employeeImageUrl: string | null
}

export type TimesheetRangeDay = {
  workDate: string
  logs: TimesheetRangeLog[]
}

export type TimesheetRangeSummary = {
  startDate: string
  endDate: string
  maxRegularShiftHours: number
  loggedDates: string[]
  days: TimesheetRangeDay[]
}

export type TimeLogSegment = {
  id: string
  workDate: string
  projectId: string | null
  projectCode: string | null
  projectName: string | null
  projectTaskId: string | null
  taskName: string | null
  clockIn: string
  clockOut: string
  breakMinutes: number
  notes: string | null
  hourlyRate: string
  totalHours: string
  regularHours: string
  overtimeHours: string
  nightDifferentialHours: string
  isRestDay: boolean
}

export type TimesheetDay = {
  workDate: string
  totalHours: string
  regularHours: string
  overtimeHours: string
  logs: TimeLogSegment[]
}

export type EmployeeTimecard = {
  period: PayPeriod
  maxRegularShiftHours: number
  employee: {
    id: string
    name: string
    code: string
    imageUrl: string | null
  }
  totalHours: string
  regularHours: string
  overtimeHours: string
  days: TimesheetDay[]
}

export type TimeLogInput = {
  employeeId: string
  projectId?: string | null
  projectTaskId?: string | null
  workDate: string
  clockIn: string
  clockOut: string
  breakMinutes: number
  isRestDay?: boolean
  notes?: string | null
}

export type TimesheetEmployeeOption = {
  id: string
  name: string
  code: string
  imageUrl: string | null
}

export type TimesheetProjectOption = {
  id: string
  code: string
  name: string
}

export type TimesheetTaskOption = {
  id: string
  name: string
}
