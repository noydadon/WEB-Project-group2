/* =========================================================
   db.js
   One connection pool to the MySQL database, shared by all
   the models. The connection details come from the .env
   file, so no password is written in the code.
   ========================================================= */

const mysql = require("mysql2/promise");

const pool = mysql.createPool({
    host: process.env.DB_HOST || "localhost",
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "pawhome",
    charset: "utf8mb4",
    waitForConnections: true,
    connectionLimit: 10,
    dateStrings: false
});

/**
 * Runs a parameterized query and returns the rows.
 * Every value from the user goes in `params` (the ? marks),
 * never inside the SQL text itself, to prevent SQL injection.
 */
async function query(sql, params = []) {
    const [rows] = await pool.execute(sql, params);
    return rows;
}

/**
 * Runs several queries as one transaction: either all of them
 * are saved or none of them (used when one action changes a dog
 * and its requests together).
 */
async function transaction(work) {
    const connection = await pool.getConnection();
    try {
        await connection.beginTransaction();
        const run = async (sql, params = []) => (await connection.execute(sql, params))[0];
        const result = await work(run);
        await connection.commit();
        return result;
    } catch (error) {
        await connection.rollback();
        throw error;
    } finally {
        connection.release();
    }
}

module.exports = { pool, query, transaction };
