-- ============================================================
-- Create the event_registrations table + RLS policies
-- Run this in Supabase Dashboard → SQL Editor
-- ============================================================

-- ── 1. CREATE TABLE ──

CREATE TABLE IF NOT EXISTS public.event_registrations (
  id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id    uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  user_id     uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status      text NOT NULL DEFAULT 'confirmed'
                CHECK (status IN ('confirmed', 'pending', 'cancelled')),
  created_at  timestamptz DEFAULT now(),

  -- Prevent duplicate registrations for the same event+user
  UNIQUE (event_id, user_id)
);

-- ── 2. INDEXES ──

CREATE INDEX IF NOT EXISTS idx_event_registrations_event_id
  ON public.event_registrations(event_id);

CREATE INDEX IF NOT EXISTS idx_event_registrations_user_id
  ON public.event_registrations(user_id);

-- ── 3. ENABLE RLS ──

ALTER TABLE public.event_registrations ENABLE ROW LEVEL SECURITY;

-- ── 4. RLS POLICIES ──

-- Allow authenticated users to register (insert) themselves for events
DROP POLICY IF EXISTS "Users can register for events" ON public.event_registrations;
CREATE POLICY "Users can register for events"
  ON public.event_registrations
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Allow users to view their own registrations
DROP POLICY IF EXISTS "Users can view own registrations" ON public.event_registrations;
CREATE POLICY "Users can view own registrations"
  ON public.event_registrations
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Allow club admins to view registrations for their club's events
DROP POLICY IF EXISTS "Club admins can view event registrations" ON public.event_registrations;
CREATE POLICY "Club admins can view event registrations"
  ON public.event_registrations
  FOR SELECT
  TO authenticated
  USING (
    event_id IN (
      SELECT e.id FROM public.events e
      JOIN public.clubs c ON c.id = e.club_id
      WHERE c.creator_id = auth.uid()
    )
  );

-- Allow users to cancel (update) their own registrations
DROP POLICY IF EXISTS "Users can update own registrations" ON public.event_registrations;
CREATE POLICY "Users can update own registrations"
  ON public.event_registrations
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Allow users to delete their own registrations
DROP POLICY IF EXISTS "Users can delete own registrations" ON public.event_registrations;
CREATE POLICY "Users can delete own registrations"
  ON public.event_registrations
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());
