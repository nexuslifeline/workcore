ALTER TABLE public.project_work_logs
  ADD COLUMN IF NOT EXISTS is_rest_day boolean NOT NULL DEFAULT false;
