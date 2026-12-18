import { relations } from "drizzle-orm";
import { appNotificationReads, appNotifications } from "./app-notifications";
import { authUsers } from "./auth-users";
import { departments } from "./departments";
import { designations } from "./designations";
import { driverRouteLogs } from "./driver-route-logs";
import { employeeAssignments } from "./employee-assignments";
import { employees } from "./employees";
import { projectExpenses } from "./project-expenses";
import { projectTaskAssignees } from "./project-task-assignees";
import { projectTasks } from "./project-tasks";
import { projectWorkLogs } from "./project-work-logs";
import { projects } from "./projects";
import { internalUserRoles } from "./internal-user-roles";
import { invitations } from "./invitations";
import { organizationUsers } from "./organization-users";
import { organizations } from "./organizations";
import { holidays } from "./holidays";
import { payPeriods } from "./pay-periods";
import { payrollSetup } from "./payroll-setup";
import { timeLogs } from "./time-logs";
import { permissions } from "./permissions";
import { profiles } from "./profiles";
import { rolePermissions } from "./role-permissions";
import { roles } from "./roles";
import { vehicles } from "./vehicles";

export const organizationsRelations = relations(organizations, ({ many, one }) => ({
    users: many(organizationUsers),
    invitations: many(invitations),
    roles: many(roles),
    employees: many(employees),
    departments: many(departments),
    designations: many(designations),
    employeeAssignments: many(employeeAssignments),
    projects: many(projects),
    vehicles: many(vehicles),
    driverRouteLogs: many(driverRouteLogs),
    appNotifications: many(appNotifications),
    payrollSetup: one(payrollSetup, {
        fields: [organizations.id],
        references: [payrollSetup.organizationId],
    }),
    holidays: many(holidays),
    payPeriods: many(payPeriods),
}));

export const organizationUsersRelations = relations(organizationUsers, ({ one }) => ({
    organization: one(organizations, {
        fields: [organizationUsers.organizationId],
        references: [organizations.id],
    }),
    role: one(roles, {
        fields: [organizationUsers.roleId],
        references: [roles.id],
    }),
    user: one(authUsers, {
        fields: [organizationUsers.userId],
        references: [authUsers.id],
    }),
}));

export const rolesRelations = relations(roles, ({ one, many }) => ({
    organization: one(organizations, {
        fields: [roles.organizationId],
        references: [organizations.id],
    }),
    permissions: many(rolePermissions),
    members: many(organizationUsers),
    invitations: many(invitations),
}));

export const rolePermissionsRelations = relations(rolePermissions, ({ one }) => ({
    role: one(roles, {
        fields: [rolePermissions.roleId],
        references: [roles.id],
    }),
    permission: one(permissions, {
        fields: [rolePermissions.permissionId],
        references: [permissions.id],
    }),
}));

export const invitationsRelations = relations(invitations, ({ one }) => ({
    organization: one(organizations, {
        fields: [invitations.organizationId],
        references: [organizations.id],
    }),
    role: one(roles, {
        fields: [invitations.roleId],
        references: [roles.id],
    }),
}));

export const profilesRelations = relations(profiles, ({ one }) => ({
    user: one(authUsers, {
        fields: [profiles.userId],
        references: [authUsers.id],
    }),
}));

export const internalUserRolesRelations = relations(internalUserRoles, ({ one }) => ({
    user: one(authUsers, {
        fields: [internalUserRoles.userId],
        references: [authUsers.id],
    }),
}));

export const holidaysRelations = relations(holidays, ({ one }) => ({
    organization: one(organizations, {
        fields: [holidays.organizationId],
        references: [organizations.id],
    }),
    createdByUser: one(authUsers, {
        fields: [holidays.createdBy],
        references: [authUsers.id],
        relationName: "holidayCreatedBy",
    }),
    updatedByUser: one(authUsers, {
        fields: [holidays.updatedBy],
        references: [authUsers.id],
        relationName: "holidayUpdatedBy",
    }),
}));

export const payrollSetupRelations = relations(payrollSetup, ({ one }) => ({
    organization: one(organizations, {
        fields: [payrollSetup.organizationId],
        references: [organizations.id],
    }),
}));

export const employeesRelations = relations(employees, ({ one, many }) => ({
    organization: one(organizations, {
        fields: [employees.organizationId],
        references: [organizations.id],
    }),
    taskAssignments: many(projectTaskAssignees),
    workLogs: many(projectWorkLogs),
    driverRouteLogs: many(driverRouteLogs),
    supervisedProjects: many(projects, { relationName: "projectSupervisor" }),
    timeLogs: many(timeLogs),
    assignments: many(employeeAssignments),
}));

export const departmentsRelations = relations(departments, ({ one, many }) => ({
    organization: one(organizations, {
        fields: [departments.organizationId],
        references: [organizations.id],
    }),
    assignments: many(employeeAssignments),
    createdByUser: one(authUsers, {
        fields: [departments.createdBy],
        references: [authUsers.id],
        relationName: "departmentCreatedBy",
    }),
    updatedByUser: one(authUsers, {
        fields: [departments.updatedBy],
        references: [authUsers.id],
        relationName: "departmentUpdatedBy",
    }),
}));

export const designationsRelations = relations(designations, ({ one, many }) => ({
    organization: one(organizations, {
        fields: [designations.organizationId],
        references: [organizations.id],
    }),
    assignments: many(employeeAssignments),
    createdByUser: one(authUsers, {
        fields: [designations.createdBy],
        references: [authUsers.id],
        relationName: "designationCreatedBy",
    }),
    updatedByUser: one(authUsers, {
        fields: [designations.updatedBy],
        references: [authUsers.id],
        relationName: "designationUpdatedBy",
    }),
}));

export const employeeAssignmentsRelations = relations(employeeAssignments, ({ one }) => ({
    organization: one(organizations, {
        fields: [employeeAssignments.organizationId],
        references: [organizations.id],
    }),
    employee: one(employees, {
        fields: [employeeAssignments.employeeId],
        references: [employees.id],
    }),
    department: one(departments, {
        fields: [employeeAssignments.departmentId],
        references: [departments.id],
    }),
    designation: one(designations, {
        fields: [employeeAssignments.designationId],
        references: [designations.id],
    }),
    createdByUser: one(authUsers, {
        fields: [employeeAssignments.createdBy],
        references: [authUsers.id],
        relationName: "employeeAssignmentCreatedBy",
    }),
    updatedByUser: one(authUsers, {
        fields: [employeeAssignments.updatedBy],
        references: [authUsers.id],
        relationName: "employeeAssignmentUpdatedBy",
    }),
}));

export const vehiclesRelations = relations(vehicles, ({ one, many }) => ({
    organization: one(organizations, {
        fields: [vehicles.organizationId],
        references: [organizations.id],
    }),
    driverRouteLogs: many(driverRouteLogs),
    createdByUser: one(authUsers, {
        fields: [vehicles.createdBy],
        references: [authUsers.id],
        relationName: "vehicleCreatedBy",
    }),
    updatedByUser: one(authUsers, {
        fields: [vehicles.updatedBy],
        references: [authUsers.id],
        relationName: "vehicleUpdatedBy",
    }),
}));

export const driverRouteLogsRelations = relations(driverRouteLogs, ({ one }) => ({
    organization: one(organizations, {
        fields: [driverRouteLogs.organizationId],
        references: [organizations.id],
    }),
    vehicle: one(vehicles, {
        fields: [driverRouteLogs.vehicleId],
        references: [vehicles.id],
    }),
    employee: one(employees, {
        fields: [driverRouteLogs.employeeId],
        references: [employees.id],
    }),
}));

export const projectsRelations = relations(projects, ({ one, many }) => ({
    organization: one(organizations, {
        fields: [projects.organizationId],
        references: [organizations.id],
    }),
    tasks: many(projectTasks),
    expenses: many(projectExpenses),
    workLogs: many(projectWorkLogs),
    timeLogs: many(timeLogs),
    supervisor: one(employees, {
        fields: [projects.supervisorEmployeeId],
        references: [employees.id],
        relationName: "projectSupervisor",
    }),
    createdByUser: one(authUsers, {
        fields: [projects.createdBy],
        references: [authUsers.id],
        relationName: "projectCreatedBy",
    }),
    updatedByUser: one(authUsers, {
        fields: [projects.updatedBy],
        references: [authUsers.id],
        relationName: "projectUpdatedBy",
    }),
}));

export const projectTasksRelations = relations(projectTasks, ({ one, many }) => ({
    project: one(projects, {
        fields: [projectTasks.projectId],
        references: [projects.id],
    }),
    assignees: many(projectTaskAssignees),
    workLogs: many(projectWorkLogs),
    timeLogs: many(timeLogs),
}));

export const projectTaskAssigneesRelations = relations(projectTaskAssignees, ({ one }) => ({
    task: one(projectTasks, {
        fields: [projectTaskAssignees.projectTaskId],
        references: [projectTasks.id],
    }),
    employee: one(employees, {
        fields: [projectTaskAssignees.employeeId],
        references: [employees.id],
    }),
}));

export const projectWorkLogsRelations = relations(projectWorkLogs, ({ one }) => ({
    project: one(projects, {
        fields: [projectWorkLogs.projectId],
        references: [projects.id],
    }),
    task: one(projectTasks, {
        fields: [projectWorkLogs.projectTaskId],
        references: [projectTasks.id],
    }),
    employee: one(employees, {
        fields: [projectWorkLogs.employeeId],
        references: [employees.id],
    }),
}));

export const payPeriodsRelations = relations(payPeriods, ({ one }) => ({
    organization: one(organizations, {
        fields: [payPeriods.organizationId],
        references: [organizations.id],
    }),
}));

export const timeLogsRelations = relations(timeLogs, ({ one }) => ({
    employee: one(employees, {
        fields: [timeLogs.employeeId],
        references: [employees.id],
    }),
    project: one(projects, {
        fields: [timeLogs.projectId],
        references: [projects.id],
    }),
    task: one(projectTasks, {
        fields: [timeLogs.projectTaskId],
        references: [projectTasks.id],
    }),
}));

export const projectExpensesRelations = relations(projectExpenses, ({ one }) => ({
    project: one(projects, {
        fields: [projectExpenses.projectId],
        references: [projects.id],
    }),
}));

export const appNotificationsRelations = relations(appNotifications, ({ one, many }) => ({
    organization: one(organizations, {
        fields: [appNotifications.organizationId],
        references: [organizations.id],
    }),
    reads: many(appNotificationReads),
}));

export const appNotificationReadsRelations = relations(appNotificationReads, ({ one }) => ({
    notification: one(appNotifications, {
        fields: [appNotificationReads.notificationId],
        references: [appNotifications.id],
    }),
    user: one(authUsers, {
        fields: [appNotificationReads.userId],
        references: [authUsers.id],
    }),
}));
