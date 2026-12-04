-- 1. Create table for Staff Login Tracking
CREATE TABLE IF NOT EXISTS staff_login_logs (
    id SERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE CASCADE,
    staff_name VARCHAR(150) NOT NULL,
    staff_phone VARCHAR(50),
    staff_email VARCHAR(255),
    facility_type VARCHAR(50) NOT NULL, -- 'hospital', 'laboratory', 'collector'
    facility_name VARCHAR(255) NOT NULL, -- Hospital name or Laboratory name
    post VARCHAR(150) DEFAULT '-',
    login_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    ip_address VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_staff_login_logs_login_time ON staff_login_logs(login_time DESC);
CREATE INDEX IF NOT EXISTS idx_staff_login_logs_facility_type ON staff_login_logs(facility_type);
CREATE INDEX IF NOT EXISTS idx_staff_login_logs_user_id ON staff_login_logs(user_id);

-- 2. Add KYC and facility info columns to staff_members & users
ALTER TABLE staff_members ADD COLUMN IF NOT EXISTS age INTEGER;
ALTER TABLE staff_members ADD COLUMN IF NOT EXISTS dob VARCHAR(50);
ALTER TABLE staff_members ADD COLUMN IF NOT EXISTS aadhar_number VARCHAR(30);
ALTER TABLE staff_members ADD COLUMN IF NOT EXISTS initial_password VARCHAR(255);
ALTER TABLE staff_members ADD COLUMN IF NOT EXISTS facility_type VARCHAR(50);
ALTER TABLE staff_members ADD COLUMN IF NOT EXISTS facility_id BIGINT;
ALTER TABLE staff_members ADD COLUMN IF NOT EXISTS facility_name VARCHAR(255);

ALTER TABLE users ADD COLUMN IF NOT EXISTS age INTEGER;
ALTER TABLE users ADD COLUMN IF NOT EXISTS dob VARCHAR(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS aadhar_number VARCHAR(30);
