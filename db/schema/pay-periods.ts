import { sql } from "drizzle-orm";
import { check, date, index, integer, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { authUsers } from "./auth-users";
import { payPeriodMonthEnum, payPeriodStatusEnum } from "./enums";
import { organizations } from "./organizations";

export const payPeriods = pgTable(
    "pay_periods",
    {
        id: uuid("id").primaryKey().defaultRandom(),
        organizationId: uuid("organization_id")
            .notNull()
            .references(() => organizations.id, { onDelete: "cascade" }),
        startDate: date("start_date").notNull(),
        endDate: date("end_date").notNull(),
        month: payPeriodMonthEnum("month").notNull(),
        year: integer("year").notNull(),
        status: payPeriodStatusEnum("status").default("active").notNull(),
        createdBy: uuid("created_by").references(() => authUsers.id, { onDelete: "set null" }),
        updatedBy: uuid("updated_by").references(() => authUsers.id, { onDelete: "set null" }),
        createdAt: timestamp("created_at").defaultNow().notNull(),
        updatedAt: timestamp("updated_at").defaultNow().notNull().$onUpdate(() => new Date()),
    },
    (t) => ({
        orgStartIdx: index("pay_periods_organization_id_start_date_idx").on(
            t.organizationId,
            t.startDate
        ),
        endOnOrAfterStart: check(
            "pay_periods_end_on_or_after_start",
            sql`${t.endDate} >= ${t.startDate}`
        ),
        yearRange: check(
            "pay_periods_year_range",
            sql`${t.year} >= 2000 AND ${t.year} <= 2100`
        ),
    })
);
