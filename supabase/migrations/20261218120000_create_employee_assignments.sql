-- Employment history for an employee: department, designation, rate, and dates.
-- departments and designations are organization catalogs.
-- An employee may have many assignments, but only one with status active.
-- Uses the existing employees permission. No new permission rows.

CREATE TYPE public.employee_assignment_status AS ENUM ('active', 'inactive');

CREATE TABLE public.departments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT departments_organization_name_unique UNIQUE (organization_id, name)
);

CREATE INDEX departments_organization_id_idx
  ON public.departments (organization_id);

CREATE TABLE public.designations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  name text NOT NULL,
  description text,
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT designations_organization_name_unique UNIQUE (organization_id, name)
);

CREATE INDEX designations_organization_id_idx
  ON public.designations (organization_id);

CREATE TABLE public.employee_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees (id) ON DELETE CASCADE,
  department_id uuid NOT NULL REFERENCES public.departments (id) ON DELETE RESTRICT,
  designation_id uuid NOT NULL REFERENCES public.designations (id) ON DELETE RESTRICT,
  hourly_rate numeric(12, 2) NOT NULL,
  start_date date NOT NULL,
  end_date date,
  status public.employee_assignment_status NOT NULL DEFAULT 'inactive',
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT employee_assignments_hourly_rate_non_negative CHECK (hourly_rate >= 0),
  CONSTRAINT employee_assignments_end_on_or_after_start CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE INDEX employee_assignments_organization_id_idx
  ON public.employee_assignments (organization_id);

CREATE INDEX employee_assignments_employee_id_idx
  ON public.employee_assignments (employee_id);

CREATE UNIQUE INDEX employee_assignments_one_active_idx
  ON public.employee_assignments (employee_id)
  WHERE status = 'active';
