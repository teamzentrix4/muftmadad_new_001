-- Migration 012: Add email, aadhar_number, age, dob to lab_collectors and doctors

ALTER TABLE lab_collectors 
ADD COLUMN IF NOT EXISTS email VARCHAR(255),
ADD COLUMN IF NOT EXISTS aadhar_number VARCHAR(20),
ADD COLUMN IF NOT EXISTS age INT,
ADD COLUMN IF NOT EXISTS dob VARCHAR(20);

ALTER TABLE doctors 
ADD COLUMN IF NOT EXISTS aadhar_number VARCHAR(20),
ADD COLUMN IF NOT EXISTS age INT,
ADD COLUMN IF NOT EXISTS dob VARCHAR(20);
