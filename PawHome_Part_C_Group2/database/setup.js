/* =========================================================
   database/setup.js
   Creates the database, the tables and the demo data by
   running schema.sql and then seed.sql.
   Run with: npm run db:setup
   (The same can be done by running the two files in MySQL Workbench.)
   ========================================================= */

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const mysql = require("mysql2/promise");

async function run() {
    // no "database" here: schema.sql creates it
    const connection = await mysql.createConnection({
        host: process.env.DB_HOST || "localhost",
        port: Number(process.env.DB_PORT) || 3306,
        user: process.env.DB_USER || "root",
        password: process.env.DB_PASSWORD || "",
        charset: "utf8mb4",
        multipleStatements: true      // allowed here only: these files are ours, not user input
    });
    for (const file of ["schema.sql", "seed.sql"]) {
        await connection.query(fs.readFileSync(path.join(__dirname, file), "utf8"));
        console.log(`${file} - done`);
    }
    await connection.end();
    console.log("The pawhome database is ready.");
}

run().catch((error) => {
    console.error("Database setup failed:", error.message);
    process.exit(1);
});
