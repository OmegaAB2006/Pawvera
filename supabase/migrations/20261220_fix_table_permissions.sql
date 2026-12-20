-- Fix "permission denied for table ..." errors in Supabase (PostgreSQL 42501)
-- Run this script in: Supabase Dashboard -> SQL Editor -> New Query -> Run

-- 1. Schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated;

-- 2. Table grants
-- Publicly readable tables (used on the landing page before sign-in)
GRANT SELECT ON TABLE
  public.rescue_centers,
  public.adoption_posts,
  public.job_vacancies
TO anon, authenticated;

-- Authenticated app users can read staff & rescue cases and write data
GRANT SELECT ON TABLE
  public.shelter_staff,
  public.rescue_cases
TO authenticated;

GRANT INSERT, UPDATE, DELETE ON TABLE
  public.rescue_centers,
  public.adoption_posts,
  public.shelter_staff,
  public.rescue_cases,
  public.job_vacancies
TO authenticated;

-- Sequence usage (in case any table uses serial/identity sequences)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;

-- 3. Enable Row Level Security (RLS) and create matching policies
ALTER TABLE public.rescue_centers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.adoption_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shelter_staff ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rescue_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.job_vacancies ENABLE ROW LEVEL SECURITY;

-- Public read policies for landing-page tables
DROP POLICY IF EXISTS "public read rescue_centers" ON public.rescue_centers;
CREATE POLICY "public read rescue_centers"
  ON public.rescue_centers FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public read adoption_posts" ON public.adoption_posts;
CREATE POLICY "public read adoption_posts"
  ON public.adoption_posts FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "public read job_vacancies" ON public.job_vacancies;
CREATE POLICY "public read job_vacancies"
  ON public.job_vacancies FOR SELECT
  TO anon, authenticated
  USING (true);

-- Authenticated read policies for operational tables
DROP POLICY IF EXISTS "authenticated read shelter_staff" ON public.shelter_staff;
CREATE POLICY "authenticated read shelter_staff"
  ON public.shelter_staff FOR SELECT
  TO authenticated
  USING (true);

DROP POLICY IF EXISTS "authenticated read rescue_cases" ON public.rescue_cases;
CREATE POLICY "authenticated read rescue_cases"
  ON public.rescue_cases FOR SELECT
  TO authenticated
  USING (true);

-- Authenticated write policies
DROP POLICY IF EXISTS "authenticated write rescue_centers" ON public.rescue_centers;
CREATE POLICY "authenticated write rescue_centers"
  ON public.rescue_centers FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated write adoption_posts" ON public.adoption_posts;
CREATE POLICY "authenticated write adoption_posts"
  ON public.adoption_posts FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated write shelter_staff" ON public.shelter_staff;
CREATE POLICY "authenticated write shelter_staff"
  ON public.shelter_staff FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated write rescue_cases" ON public.rescue_cases;
CREATE POLICY "authenticated write rescue_cases"
  ON public.rescue_cases FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

DROP POLICY IF EXISTS "authenticated write job_vacancies" ON public.job_vacancies;
CREATE POLICY "authenticated write job_vacancies"
  ON public.job_vacancies FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);
