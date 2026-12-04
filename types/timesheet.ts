export type PayPeriod = {
  id: string
  organizationId: string
  startDate: string
  endDate: string
  createdBy: string | null
  updatedBy: string | null
  createdAt: string
  updatedAt: string
}

export type PayPeriodInput = {
  startDate: string
  endDate: string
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

export type TimeLogSegment = {
  id: string
  workDate: string
  projectId: string
  projectCode: string
  projectName: string
  projectTaskId: string
  taskName: string
  clockIn: string
  clockOut: string
  breakMinutes: number
  notes: string | null
  hourlyRate: string
  totalHours: string
  regularHours: string
  overtimeHours: string
  nightDifferentialHours: string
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
  projectId: string
  projectTaskId: string
  workDate: string
  clockIn: string
  clockOut: string
  breakMinutes: number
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
