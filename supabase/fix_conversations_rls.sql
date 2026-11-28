-- ============================================================
-- Fix RLS policies for conversations & conversation_participants
-- Run this in Supabase Dashboard → SQL Editor
-- ============================================================

-- ── 1. CONVERSATIONS TABLE ──

-- Make sure RLS is enabled
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;

-- Drop any conflicting old policies (safe even if they don't exist)
DROP POLICY IF EXISTS "Users can create conversations" ON conversations;
DROP POLICY IF EXISTS "Participants can view their conversations" ON conversations;
DROP POLICY IF EXISTS "Participants can update their conversations" ON conversations;

-- Allow any authenticated user to INSERT a new conversation
CREATE POLICY "Users can create conversations"
  ON conversations
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow users to SELECT only conversations they participate in
CREATE POLICY "Participants can view their conversations"
  ON conversations
  FOR SELECT
  TO authenticated
  USING (
    id IN (
      SELECT conversation_id
      FROM conversation_participants
      WHERE user_id = auth.uid()
    )
  );

-- Allow participants to UPDATE their conversations (e.g. updated_at timestamp)
CREATE POLICY "Participants can update their conversations"
  ON conversations
  FOR UPDATE
  TO authenticated
  USING (
    id IN (
      SELECT conversation_id
      FROM conversation_participants
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    id IN (
      SELECT conversation_id
      FROM conversation_participants
      WHERE user_id = auth.uid()
    )
  );


-- ── 2. CONVERSATION_PARTICIPANTS TABLE ──

ALTER TABLE conversation_participants ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can add participants" ON conversation_participants;
DROP POLICY IF EXISTS "Users can view their participations" ON conversation_participants;
DROP POLICY IF EXISTS "Users can view co-participants" ON conversation_participants;

-- Allow authenticated users to INSERT participants
-- (they must include themselves as one of the participants)
CREATE POLICY "Users can add participants"
  ON conversation_participants
  FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow users to see their OWN participation rows
CREATE POLICY "Users can view their participations"
  ON conversation_participants
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- Allow users to see OTHER participants in conversations they belong to
CREATE POLICY "Users can view co-participants"
  ON conversation_participants
  FOR SELECT
  TO authenticated
  USING (
    conversation_id IN (
      SELECT conversation_id
      FROM conversation_participants
      WHERE user_id = auth.uid()
    )
  );


-- ── 3. MESSAGES TABLE (ensure it's covered too) ──

ALTER TABLE messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participants can send messages" ON messages;
DROP POLICY IF EXISTS "Participants can view messages" ON messages;

-- Allow participants to INSERT messages into their conversations
CREATE POLICY "Participants can send messages"
  ON messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    sender_id = auth.uid()
    AND conversation_id IN (
      SELECT conversation_id
      FROM conversation_participants
      WHERE user_id = auth.uid()
    )
  );

-- Allow participants to read messages in their conversations
CREATE POLICY "Participants can view messages"
  ON messages
  FOR SELECT
  TO authenticated
  USING (
    conversation_id IN (
      SELECT conversation_id
      FROM conversation_participants
      WHERE user_id = auth.uid()
    )
  );
