-- Migration 015: Add laboratory_id and initial_password to lab_collectors table

ALTER TABLE lab_collectors 
ADD COLUMN IF NOT EXISTS laboratory_id BIGINT REFERENCES lab_laboratories(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS initial_password VARCHAR(255);
