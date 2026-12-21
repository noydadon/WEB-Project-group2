/* =========================================================
   server.js
   The entry point: creates the Express app, serves the
   client files from /public and connects the API routes.
   Run with: npm start
   ========================================================= */

require("dotenv").config();

const path = require("path");
const express = require("express");
const session = require("express-session");
const { pool } = require("./db");
const { loadUser } = require("./middleware/auth");
const { apiNotFound, errorHandler } = require("./middleware/errors");

const app = express();
const PORT = Number(process.env.PORT) || 3000;

if (!process.env.SESSION_SECRET) {
    console.warn("SESSION_SECRET is missing in .env - using a temporary secret (fine for local testing only).");
}

/* ---------- general middleware ---------- */

// JSON bodies; 3MB is enough for a 2MB photo sent as base64
app.use(express.json({ limit: "3mb" }));

// The login session: only a random id is stored in the cookie, the data stays on the server
app.use(session({
    name: "pawhome.sid",
    secret: process.env.SESSION_SECRET || require("crypto").randomBytes(32).toString("hex"),
    resave: false,
    saveUninitialized: false,
    cookie: {
        httpOnly: true,          // JavaScript in the page can not read the cookie
        sameSite: "lax",
        maxAge: 1000 * 60 * 60 * 24 * 7   // a week
    }
}));

/* ---------- client files (HTML, CSS, JS, images) ---------- */

app.use(express.static(path.join(__dirname, "..", "public")));

/* ---------- API ---------- */

app.use("/api", loadUser);
app.use("/api/auth", require("./routes/auth"));
app.use("/api/users", require("./routes/users"));
app.use("/api/dogs", require("./routes/dogs"));
app.use("/api/requests", require("./routes/requests"));
app.use("/api/publisher", require("./routes/publisher"));
app.use("/api", apiNotFound);

// a page that does not exist
app.use((req, res) => {
    res.status(404).sendFile(path.join(__dirname, "..", "public", "404.html"));
});

app.use(errorHandler);

/* ---------- start ---------- */

// Checks the database connection first, so a wrong password in .env gives a clear message
pool.query("SELECT 1")
    .then(() => {
        app.listen(PORT, () => {
            console.log(`PawHome is running: http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.error("Could not connect to MySQL. Check the DB_ settings in the .env file.");
        console.error(error.message);
        process.exit(1);
    });
