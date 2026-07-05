const sql = require("mssql");
const path = require("path");

require("dotenv").config({
  path: path.resolve(__dirname, "../../.env")
});

const requiredEnv = [
  "DB_SERVER",
  "DB_DATABASE",
  "DB_USER",
  "DB_PASSWORD"
];

for (const envName of requiredEnv) {
  if (!process.env[envName]) {
    throw new Error(`Thiếu biến môi trường: ${envName}`);
  }
}

const dbConfig = {
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  server: process.env.DB_SERVER,
  database: process.env.DB_DATABASE,
  port: Number(process.env.DB_PORT) || 1433,
  options: {
    encrypt: process.env.DB_ENCRYPT === "true",
    trustServerCertificate: process.env.DB_TRUST_SERVER_CERTIFICATE === "true"
  },
  pool: {
    max: 10,
    min: 0,
    idleTimeoutMillis: 30000
  }
};

let pool;

async function connectDB() {
  try {
    if (!pool) {
      pool = await sql.connect(dbConfig);

      if (process.env.NODE_ENV === "development") {
        console.log("Kết nối SQL Server thành công");
      }
    }

    return pool;
  } catch (error) {
    console.error("Lỗi kết nối SQL Server:", error.message);
    throw error;
  }
}

async function closeDB() {
  try {
    if (pool) {
      await pool.close();
      pool = null;
    }
  } catch (error) {
    console.error("Lỗi đóng kết nối SQL Server:", error.message);
  }
}

module.exports = {
  sql,
  connectDB,
  closeDB
};