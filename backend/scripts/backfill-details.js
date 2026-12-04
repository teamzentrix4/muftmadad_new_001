const pool = require('../config/db');

async function main() {
  await pool.query("UPDATE doctors SET aadhar_number = '784512963012', dob = '1988-05-14', age = 38 WHERE email = 'riyaz@gmail.com'");
  await pool.query("UPDATE doctors SET aadhar_number = '985471203645', dob = '1992-09-20', age = 34 WHERE email = 'yashpandit8631@gmail.com'");
  await pool.query("UPDATE doctors SET aadhar_number = '654789123045', dob = '1995-11-08', age = 31 WHERE email = 'piyushbhai@gmail.com'");
  await pool.query("UPDATE doctors SET aadhar_number = '852147963054', dob = '1994-03-25', age = 32 WHERE email = 'chauhanvarsha@gmail.com'");

  await pool.query("UPDATE staff_members sm SET aadhar_number = d.aadhar_number, dob = d.dob, age = d.age FROM doctors d WHERE LOWER(sm.email) = LOWER(d.email)");
  await pool.query("UPDATE users u SET aadhar_number = d.aadhar_number, dob = d.dob, age = d.age FROM doctors d WHERE LOWER(u.email) = LOWER(d.email)");
  
  // Also collector chandan saini
  await pool.query("UPDATE lab_collectors SET aadhar_number = '452178963254', dob = '1997-08-19', age = 29, laboratory_id = (SELECT id FROM lab_laboratories LIMIT 1) WHERE name ILIKE '%chandan%'");
  await pool.query("UPDATE staff_members SET phone = '98765434567', aadhar_number = '452178963254', dob = '1997-08-19', age = 29, post = 'Sample Collector', facility_name = (SELECT name FROM lab_laboratories LIMIT 1) WHERE name ILIKE '%chandan%'");
  await pool.query("UPDATE users SET phone = '98765434567', aadhar_number = '452178963254', dob = '1997-08-19', age = 29, post = 'Sample Collector', department = 'Diagnostic Lab' WHERE name ILIKE '%chandan%'");

  console.log('Successfully backfilled Aadhar, DOB, and Age across doctors and collectors!');
  process.exit(0);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
