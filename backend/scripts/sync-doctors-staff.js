const pool = require('../config/db');
const bcrypt = require('bcryptjs');

async function sync() {
  console.log('--- Step 1: Running migration 013 ---');
  await pool.query('ALTER TABLE doctors ADD COLUMN IF NOT EXISTS initial_password VARCHAR(100)');
  console.log('Added initial_password to doctors table.');

  console.log('--- Step 2: Syncing Doctors to Users & Staff Members ---');
  const doctorsRes = await pool.query('SELECT * FROM doctors WHERE deleted_at IS NULL');
  console.log(`Found ${doctorsRes.rows.length} active doctors.`);

  for (const doc of doctorsRes.rows) {
    const password = doc.initial_password || `Doc@${Math.floor(1000 + Math.random() * 9000)}`;
    const hashedPassword = await bcrypt.hash(password, 10);
    const cleanEmail = (doc.email || '').toLowerCase().trim();
    const cleanPhone = (doc.phone || '').replace(/[\s\-\(\)\+]/g, '') || `DOC${Math.floor(10000000 + Math.random() * 90000000)}`;
    const servingFacility = Array.isArray(doc.serving_in_hospitals) && doc.serving_in_hospitals.length > 0
      ? doc.serving_in_hospitals[0]
      : (doc.currently_serving || 'MuftMadad Care Network');

    // Update doctor's own initial_password if not set
    if (!doc.initial_password) {
      await pool.query('UPDATE doctors SET initial_password = $1 WHERE id = $2', [password, doc.id]);
    }

    if (cleanEmail || cleanPhone) {
      // Upsert into users
      let userId = null;
      const userCheck = await pool.query(
        'SELECT id FROM users WHERE email = $1 OR phone = $2',
        [cleanEmail, cleanPhone]
      );

      if (userCheck.rows.length > 0) {
        userId = userCheck.rows[0].id;
        await pool.query(
          `UPDATE users
           SET hash_password = $1, name = $2, role = COALESCE(role, 'doctor'),
               aadhar_number = COALESCE($3, aadhar_number), age = COALESCE($4, age), dob = COALESCE($5, dob),
               updated_at = NOW()
           WHERE id = $6`,
          [hashedPassword, doc.name.trim(), doc.aadhar_number, doc.age, doc.dob, userId]
        );
      } else {
        const userInsert = await pool.query(
          `INSERT INTO users (uuid, name, email, phone, hash_password, role, status, aadhar_number, age, dob, created_at, updated_at)
           VALUES (gen_random_uuid(), $1, $2, $3, $4, 'doctor', 'active', $5, $6, $7, NOW(), NOW())
           RETURNING id`,
          [doc.name.trim(), cleanEmail, cleanPhone, hashedPassword, doc.aadhar_number, doc.age, doc.dob]
        );
        userId = userInsert.rows[0].id;
      }

      // Upsert into staff_members
      if (userId) {
        await pool.query(
          `INSERT INTO staff_members (user_id, name, email, phone, post, department, status, initial_password, facility_type, facility_id, facility_name, aadhar_number, age, dob, updated_at)
           VALUES ($1, $2, $3, $4, 'Doctor', 'Consultation', 'active', $5, 'hospital', NULL, $6, $7, $8, $9, NOW())
           ON CONFLICT (user_id) DO UPDATE
           SET name = EXCLUDED.name,
               email = EXCLUDED.email,
               phone = EXCLUDED.phone,
               initial_password = EXCLUDED.initial_password,
               facility_name = EXCLUDED.facility_name,
               aadhar_number = COALESCE(EXCLUDED.aadhar_number, staff_members.aadhar_number),
               age = COALESCE(EXCLUDED.age, staff_members.age),
               dob = COALESCE(EXCLUDED.dob, staff_members.dob),
               updated_at = NOW()`,
          [userId, doc.name.trim(), cleanEmail, cleanPhone, password, servingFacility, doc.aadhar_number, doc.age, doc.dob]
        );
      }
    }
    console.log(`Synced doctor: ${doc.name} (password: ${password})`);
  }

  console.log('--- Step 3: Checking Lab Collectors ---');
  const collectorsRes = await pool.query('SELECT * FROM lab_collectors');
  for (const col of collectorsRes.rows) {
    if (!col.initial_password) {
      const colPass = `Col@${Math.floor(1000 + Math.random() * 9000)}`;
      await pool.query('UPDATE lab_collectors SET initial_password = $1 WHERE id = $2', [colPass, col.id]);
      console.log(`Updated collector ${col.name} with password ${colPass}`);
    }
  }

  console.log('Sync completed successfully!');
  process.exit(0);
}

sync().catch(err => {
  console.error('Sync failed:', err);
  process.exit(1);
});
