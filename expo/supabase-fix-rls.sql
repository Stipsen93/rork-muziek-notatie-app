-- ============================================
-- FIX: Allow authenticated users to browse all songs/folders
-- Run this in the Supabase SQL Editor
-- ============================================

-- Drop old restrictive policies on songs
DROP POLICY IF EXISTS "Users can view own songs" ON public.songs;
DROP POLICY IF EXISTS "Anyone can view public songs" ON public.songs;

-- Allow any authenticated user to read all songs (for explore feature)
CREATE POLICY "Authenticated users can view all songs"
  ON public.songs FOR SELECT
  USING (auth.role() = 'authenticated');

-- Drop old restrictive policy on folders
DROP POLICY IF EXISTS "Users can view own folders" ON public.folders;

-- Allow any authenticated user to read all folders (for explore feature)
CREATE POLICY "Authenticated users can view all folders"
  ON public.folders FOR SELECT
  USING (auth.role() = 'authenticated');
