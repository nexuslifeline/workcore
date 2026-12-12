-- Time logs are the employee attendance record. Project and task are optional.
-- Regular, overtime, night differential, and amount are stored on the row from
-- the payroll rules snapshotted at insert, matching project work logs.
-- Existing project work logs are copied here. The project_work_logs table stays.

ALTER TABLE public.time_logs
  ALTER COLUMN project_id DROP NOT NULL,
  ALTER COLUMN project_task_id DROP NOT NULL;

ALTER TABLE public.time_logs
  ADD CONSTRAINT time_logs_project_task_pair CHECK (
    (project_id IS NULL AND project_task_id IS NULL)
    OR (project_id IS NOT NULL AND project_task_id IS NOT NULL)
  );

ALTER TABLE public.time_logs
  ADD COLUMN is_rest_day boolean NOT NULL DEFAULT false,
  ADD COLUMN max_regular_shift_hours integer,
  ADD COLUMN nsd_start_time time,
  ADD COLUMN nsd_end_time time;

UPDATE public.time_logs AS tl
SET
  max_regular_shift_hours = COALESCE(ps.max_regular_shift_hours, 8),
  nsd_start_time = COALESCE(ps.night_shift_differential_start_time, TIME '22:00:00'),
  nsd_end_time = COALESCE(ps.night_shift_differential_end_time, TIME '06:00:00')
FROM public.employees AS e
LEFT JOIN public.payroll_setup AS ps ON ps.organization_id = e.organization_id
WHERE tl.employee_id = e.id;

ALTER TABLE public.time_logs
  ALTER COLUMN max_regular_shift_hours SET NOT NULL,
  ALTER COLUMN nsd_start_time SET NOT NULL,
  ALTER COLUMN nsd_end_time SET NOT NULL;

ALTER TABLE public.time_logs
  ADD CONSTRAINT time_logs_max_regular_shift_hours_range CHECK (
    max_regular_shift_hours >= 1
    AND max_regular_shift_hours <= 24
  );

ALTER TABLE public.time_logs
  ADD COLUMN total_regular_hours numeric(14, 2) GENERATED ALWAYS AS (
    ROUND(
      LEAST(
        GREATEST(
          0,
          (EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600.0) - (break_minutes / 60.0)
        ),
        max_regular_shift_hours
      )::numeric,
      2
    )
  ) STORED,
  ADD COLUMN total_overtime_hours numeric(14, 2) GENERATED ALWAYS AS (
    ROUND(
      GREATEST(
        0,
        (EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600.0)
          - (break_minutes / 60.0)
          - max_regular_shift_hours
      )::numeric,
      2
    )
  ) STORED,
  ADD COLUMN total_night_shift_differential_hours numeric(14, 2) GENERATED ALWAYS AS (
    ROUND(
      LEAST(
        GREATEST(
          0,
          (EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600.0) - (break_minutes / 60.0)
        ),
        GREATEST(
          0,
          EXTRACT(EPOCH FROM (
            LEAST(
              clock_out,
              ((work_date + 1) + nsd_end_time) AT TIME ZONE 'Asia/Manila'
            )
            - GREATEST(
              clock_in,
              (work_date + nsd_start_time) AT TIME ZONE 'Asia/Manila'
            )
          )) / 3600.0
        )
      )::numeric,
      2
    )
  ) STORED,
  ADD COLUMN total_amount numeric(14, 2) GENERATED ALWAYS AS (
    ROUND(
      hourly_rate * GREATEST(
        0,
        (EXTRACT(EPOCH FROM (clock_out - clock_in)) / 3600.0) - (break_minutes / 60.0)
      )::numeric,
      2
    )
  ) STORED;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.project_work_logs AS wl
    JOIN public.time_logs AS tl
      ON tl.employee_id = wl.employee_id
     AND tstzrange(tl.clock_in, tl.clock_out, '[)')
         && tstzrange(wl.start_datetime, wl.end_datetime, '[)')
  ) THEN
    RAISE EXCEPTION 'A project work log overlaps an existing time log';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.project_work_logs AS a
    JOIN public.project_work_logs AS b
      ON a.employee_id = b.employee_id
     AND a.id < b.id
     AND tstzrange(a.start_datetime, a.end_datetime, '[)')
         && tstzrange(b.start_datetime, b.end_datetime, '[)')
  ) THEN
    RAISE EXCEPTION 'Project work logs overlap each other and cannot be copied into time logs';
  END IF;
END $$;

INSERT INTO public.time_logs (
  employee_id,
  project_id,
  project_task_id,
  work_date,
  clock_in,
  clock_out,
  break_minutes,
  hourly_rate,
  notes,
  is_rest_day,
  max_regular_shift_hours,
  nsd_start_time,
  nsd_end_time,
  created_by,
  updated_by,
  created_at,
  updated_at
)
SELECT
  employee_id,
  project_id,
  project_task_id,
  work_date,
  start_datetime,
  end_datetime,
  break_minutes,
  hourly_rate,
  notes,
  is_rest_day,
  max_regular_shift_hours,
  nsd_start_time,
  nsd_end_time,
  created_by,
  updated_by,
  created_at,
  updated_at
FROM public.project_work_logs;
