-- Month, year, and status on pay periods.
-- Existing rows take month and year from start_date and stay active.

CREATE TYPE public.pay_period_month AS ENUM (
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december'
);

CREATE TYPE public.pay_period_status AS ENUM (
  'active',
  'inactive',
  'closed'
);

ALTER TABLE public.pay_periods
  ADD COLUMN month public.pay_period_month,
  ADD COLUMN year integer,
  ADD COLUMN status public.pay_period_status NOT NULL DEFAULT 'active';

UPDATE public.pay_periods
SET
  month = (
    ARRAY[
      'january',
      'february',
      'march',
      'april',
      'may',
      'june',
      'july',
      'august',
      'september',
      'october',
      'november',
      'december'
    ]
  )[EXTRACT(MONTH FROM start_date)::integer]::public.pay_period_month,
  year = EXTRACT(YEAR FROM start_date)::integer;

ALTER TABLE public.pay_periods
  ALTER COLUMN month SET NOT NULL,
  ALTER COLUMN year SET NOT NULL;

ALTER TABLE public.pay_periods
  ADD CONSTRAINT pay_periods_year_range CHECK (year >= 2000 AND year <= 2100);
