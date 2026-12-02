-- Pay periods and attendance time logs.
-- A work date can have several time logs when an employee splits the day
-- across projects. Regular and overtime are not stored. They are allocated
-- in clock order when the day is read, using payroll_setup.max_regular_shift_hours.
-- A log belongs to the period whose dates contain work_date. Periods for one
-- organization cannot overlap, so a date matches at most one period.

CREATE TABLE public.pay_periods (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL REFERENCES public.organizations (id) ON DELETE CASCADE,
  start_date date NOT NULL,
  end_date date NOT NULL,
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT pay_periods_end_on_or_after_start CHECK (end_date >= start_date)
);

CREATE INDEX pay_periods_organization_id_start_date_idx
  ON public.pay_periods (organization_id, start_date);

CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE public.pay_periods
  ADD CONSTRAINT pay_periods_no_overlap
  EXCLUDE USING gist (
    organization_id WITH =,
    daterange(start_date, end_date, '[]') WITH &&
  );

CREATE TABLE public.time_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  employee_id uuid NOT NULL REFERENCES public.employees (id) ON DELETE RESTRICT,
  project_id uuid NOT NULL,
  project_task_id uuid NOT NULL,
  work_date date NOT NULL,
  clock_in timestamptz NOT NULL,
  clock_out timestamptz NOT NULL,
  break_minutes integer NOT NULL,
  hourly_rate numeric(12, 2) NOT NULL,
  total_hours numeric(14, 2) GENERATED ALWAYS AS (
    ROUND(
      GREATEST(
        0,
        (EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600.0) - (break_minutes / 60.0)
      )::numeric,
      2
    )
  ) STORED,
  notes text,
  created_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users (id) ON DELETE SET NULL,
  created_at timestamp NOT NULL DEFAULT now(),
  updated_at timestamp NOT NULL DEFAULT now(),
  CONSTRAINT time_logs_task_project_fk
    FOREIGN KEY (project_task_id, project_id)
    REFERENCES public.project_tasks (id, project_id)
    ON DELETE CASCADE,
  CONSTRAINT time_logs_end_after_start CHECK (clock_out > clock_in),
  CONSTRAINT time_logs_work_date_within_shift CHECK (
    work_date >= (clock_in AT TIME ZONE 'Asia/Manila')::date
    AND work_date <= (clock_out AT TIME ZONE 'Asia/Manila')::date
  ),
  CONSTRAINT time_logs_break_minutes_within_shift CHECK (
    break_minutes >= 0
    AND break_minutes * 60 <= EXTRACT(EPOCH FROM (clock_out - clock_in))
  ),
  CONSTRAINT time_logs_hourly_rate_non_negative CHECK (hourly_rate >= 0)
);

CREATE INDEX time_logs_employee_work_date_idx ON public.time_logs (employee_id, work_date);
CREATE INDEX time_logs_project_id_idx ON public.time_logs (project_id);
CREATE INDEX time_logs_project_task_id_idx ON public.time_logs (project_task_id);

ALTER TABLE public.time_logs
  ADD CONSTRAINT time_logs_no_overlap
  EXCLUDE USING gist (
    employee_id WITH =,
    tstzrange(clock_in, clock_out, '[)') WITH &&
  );

INSERT INTO public.permissions (code, name, description, "group", parent_code)
VALUES
  (
    'timesheets',
    'Timesheets',
    'View and record employee time logs for pay periods.',
    null,
    null
  )
ON CONFLICT (code) DO NOTHING;
