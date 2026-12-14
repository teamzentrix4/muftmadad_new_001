// const { Pool } = require("pg");

// const pool = new Pool({
//   connectionString: process.env.DATABASE_URL, // full Neon URL
//   ssl: {
//     rejectUnauthorized: false, // required for Neon
//   },
// });

// pool.on("connect", () => {
//   console.log("Database connected successfully");
// });

// pool.on("error", (err) => {
//   console.error("Database error:", err);
// });

// module.exports = pool;




//const { Pool } = require('pg');

//const pool = new Pool({
    //user: 'postgres',
    //host: 'localhost',
    //database: 'muftmadad',
    //password: process.env.DB_PASSWORD,
  //  port: 5432,
//})

//pool.on('connect', () => {
  //  console.log("the database connected successfully ")
//})
//pool.on('error', () => {
  //  console.log('the error is occur at db.js file ', err);
//})

//module.exports = pool;


require("dotenv").config({ path: __dirname + "/../.env" });

const { Pool } = require("pg");

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL,
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
  connectionTimeoutMillis: 10000,
});

pool.on('error', error => {
  console.error('Idle database connection failed:', error.code || error.message);
});

module.exports = pool;
