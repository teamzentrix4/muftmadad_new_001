-- Migration 014: Add aadhar_number, age, dob to users table

ALTER TABLE users 
ADD COLUMN IF NOT EXISTS aadhar_number VARCHAR(20),
ADD COLUMN IF NOT EXISTS age INT,
ADD COLUMN IF NOT EXISTS dob VARCHAR(20);
