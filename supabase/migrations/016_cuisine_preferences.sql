-- Migration 016: Add cuisine_preferences to user_preferences
-- Stores the user's selected cuisine types (e.g. ['indian', 'italian']).
-- Defaults to ['indian'] for existing rows.

ALTER TABLE user_preferences
  ADD COLUMN IF NOT EXISTS cuisine_preferences TEXT[] DEFAULT ARRAY['indian']::TEXT[];

-- Ensure existing rows get the default
UPDATE user_preferences
  SET cuisine_preferences = ARRAY['indian']::TEXT[]
  WHERE cuisine_preferences IS NULL;
