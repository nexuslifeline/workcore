import { sql } from "drizzle-orm";
import { check, date, index, numeric, pgTable, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { authUsers } from "./auth-users";
import { departments } from "./departments";
import { designations } from "./designations";
import { employeeAssignmentStatusEnum } from "./enums";
import { employees } from "./employees";
import { organizations } from "./organizations";

export const employeeAssignments = pgTable(
    "employee_assignments",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: uuid("organization_id")
            .notNull()
            .references(() => organizations.id, { onDelete: "cascade" }),
        employeeId: uuid("employee_id")
            .notNull()
            .references(() => employees.id, { onDelete: "cascade" }),
        departmentId: uuid("department_id")
            .notNull()
            .references(() => departments.id, { onDelete: "restrict" }),
        designationId: uuid("designation_id")
            .notNull()
            .references(() => designations.id, { onDelete: "restrict" }),
        hourlyRate: numeric("hourly_rate", { precision: 12, scale: 2 }).notNull(),
        startDate: date("start_date").notNull(),
        endDate: date("end_date"),
        status: employeeAssignmentStatusEnum("status").default("inactive").notNull(),
        createdBy: uuid("created_by").references(() => authUsers.id, { onDelete: "set null" }),
        updatedBy: uuid("updated_by").references(() => authUsers.id, { onDelete: "set null" }),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
    },
    (t) => ({
        orgIdx: index("employee_assignments_organization_id_idx").on(t.organizationId),
        employeeIdx: index("employee_assignments_employee_id_idx").on(t.employeeId),
        oneActive: uniqueIndex("employee_assignments_one_active_idx")
            .on(t.employeeId)
            .where(sql`${t.status} = 'active'`),
        rateNonNegative: check(
            "employee_assignments_hourly_rate_non_negative",
            sql`${t.hourlyRate} >= 0`
        ),
        endOnOrAfterStart: check(
            "employee_assignments_end_on_or_after_start",
            sql`${t.endDate} IS NULL OR ${t.endDate} >= ${t.startDate}`
        ),
    })
);
