import { pgEnum } from "drizzle-orm/pg-core";

export const profileStatusEnum = pgEnum("profile_status", [
    "active",
    "suspended",
    "inactive",
    "pending"
]);

export const invitationStatusEnum = pgEnum("invitation_status", [
    "pending",
    "accepted",
    "revoked",
    "expired"
]);

export const internalUserRoleStatusEnum = pgEnum("internal_user_role_status", [
    "pending",
    "active",
    "suspended",
]);

export const internalUserRoleEnum = pgEnum("internal_user_role", [
    "admin",
    "partner",
]);

export const employeeGenderEnum = pgEnum("employee_gender", [
    "male",
    "female",
]);

export const employeeStatusEnum = pgEnum("employee_status", [
    "active",
    "inactive",
]);

export const projectStatusEnum = pgEnum("project_status", [
    "draft",
    "approved",
    "in_progress",
    "cancelled",
    "completed",
]);

export const projectTaskStatusEnum = pgEnum("project_task_status", [
    "pending",
    "in_progress",
    "paused",
    "completed",
    "cancelled",
]);

export const driverRouteLogStatusEnum = pgEnum("driver_route_log_status", [
    "scheduled",
    "in_transit",
    "completed",
    "cancelled",
]);

export const holidayTypeEnum = pgEnum("holiday_type", [
    "regular_holiday",
    "special_holiday",
]);

export const payPeriodMonthEnum = pgEnum("pay_period_month", [
    "january",
    "february",
    "march",
    "april",
    "may",
    "june",
    "july",
    "august",
    "september",
    "october",
    "november",
    "december",
]);

export const payPeriodStatusEnum = pgEnum("pay_period_status", [
    "active",
    "inactive",
    "closed",
]);

export const employeeAssignmentStatusEnum = pgEnum("employee_assignment_status", [
    "active",
    "inactive",
]);
