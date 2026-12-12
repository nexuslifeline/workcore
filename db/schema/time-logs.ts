import { sql } from "drizzle-orm";
import {
    boolean,
    check,
    date,
    foreignKey,
    index,
    integer,
    numeric,
    pgTable,
    text,
    time,
    timestamp,
    uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "./auth-users";
import { employees } from "./employees";
import { projectTasks } from "./project-tasks";

const hoursExpression = sql`ROUND(GREATEST(0, (EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600.0) - (break_minutes / 60.0))::numeric, 2)`;
const amountExpression = sql`ROUND(hourly_rate * GREATEST(0, (EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600.0) - (break_minutes / 60.0))::numeric, 2)`;
const overtimeExpression = sql`ROUND(GREATEST(0, (EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600.0) - (break_minutes / 60.0) - max_regular_shift_hours)::numeric, 2)`;
const regularExpression = sql`ROUND(LEAST(GREATEST(0, (EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600.0) - (break_minutes / 60.0)), max_regular_shift_hours)::numeric, 2)`;
const nightDifferentialExpression = sql`ROUND(LEAST(GREATEST(0, (EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600.0) - (break_minutes / 60.0)), GREATEST(0, EXTRACT(EPOCH FROM (LEAST(clock_out, ((work_date + 1) + nsd_end_time) AT TIME ZONE 'Asia/Manila') - GREATEST(clock_in, (work_date + nsd_start_time) AT TIME ZONE 'Asia/Manila'))) / 3600.0))::numeric, 2)`;

export const timeLogs = pgTable(
    "time_logs",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        employeeId: uuid("employee_id")
            .notNull()
            .references(() => employees.id, { onDelete: "restrict" }),
        projectId: uuid("project_id"),
        projectTaskId: uuid("project_task_id"),
        workDate: date("work_date").notNull(),
        clockIn: timestamp("clock_in", { withTimezone: true, mode: "date" }).notNull(),
        clockOut: timestamp("clock_out", { withTimezone: true, mode: "date" }).notNull(),
        breakMinutes: integer("break_minutes").notNull(),
        maxRegularShiftHours: integer("max_regular_shift_hours").notNull(),
        nsdStartTime: time("nsd_start_time").notNull(),
        nsdEndTime: time("nsd_end_time").notNull(),
        hourlyRate: numeric("hourly_rate", { precision: 12, scale: 2 }).notNull(),
        totalHours: numeric("total_hours", { precision: 14, scale: 2 }).generatedAlwaysAs(hoursExpression),
        totalRegularHours: numeric("total_regular_hours", { precision: 14, scale: 2 }).generatedAlwaysAs(
            regularExpression
        ),
        totalOvertimeHours: numeric("total_overtime_hours", { precision: 14, scale: 2 }).generatedAlwaysAs(
            overtimeExpression
        ),
        totalNightShiftDifferentialHours: numeric("total_night_shift_differential_hours", {
            precision: 14,
            scale: 2,
        }).generatedAlwaysAs(nightDifferentialExpression),
        totalAmount: numeric("total_amount", { precision: 14, scale: 2 }).generatedAlwaysAs(amountExpression),
        isRestDay: boolean("is_rest_day").default(false).notNull(),
        notes: text("notes"),
        createdBy: uuid("created_by").references(() => authUsers.id, { onDelete: "set null" }),
        updatedBy: uuid("updated_by").references(() => authUsers.id, { onDelete: "set null" }),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
    },
    (t) => ({
        taskProjectFk: foreignKey({
            name: "time_logs_task_project_fk",
            columns: [t.projectTaskId, t.projectId],
            foreignColumns: [projectTasks.id, projectTasks.projectId],
        }).onDelete("cascade"),
        employeeWorkDateIdx: index("time_logs_employee_work_date_idx").on(t.employeeId, t.workDate),
        projectIdx: index("time_logs_project_id_idx").on(t.projectId),
        taskIdx: index("time_logs_project_task_id_idx").on(t.projectTaskId),
        endAfterStart: check(
            "time_logs_end_after_start",
            sql`${t.clockOut} > ${t.clockIn}`
        ),
        workDateWithinShift: check(
            "time_logs_work_date_within_shift",
            sql`${t.workDate} >= (${t.clockIn} AT TIME ZONE 'Asia/Manila')::date AND ${t.workDate} <= (${t.clockOut} AT TIME ZONE 'Asia/Manila')::date`
        ),
        breakWithinShift: check(
            "time_logs_break_minutes_within_shift",
            sql`${t.breakMinutes} >= 0 AND ${t.breakMinutes} * 60 <= EXTRACT(EPOCH FROM (${t.clockOut} - ${t.clockIn}))`
        ),
        rateNonNegative: check(
            "time_logs_hourly_rate_non_negative",
            sql`${t.hourlyRate} >= 0`
        ),
        projectTaskPair: check(
            "time_logs_project_task_pair",
            sql`(${t.projectId} IS NULL AND ${t.projectTaskId} IS NULL) OR (${t.projectId} IS NOT NULL AND ${t.projectTaskId} IS NOT NULL)`
        ),
        regularShiftHoursRange: check(
            "time_logs_max_regular_shift_hours_range",
            sql`${t.maxRegularShiftHours} >= 1 AND ${t.maxRegularShiftHours} <= 24`
        ),
    })
);
