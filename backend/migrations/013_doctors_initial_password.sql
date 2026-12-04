-- Migration 013: Add initial_password to doctors table if not exists
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS initial_password VARCHAR(100);
