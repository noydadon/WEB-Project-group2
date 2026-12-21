/* =========================================================
   models/userModel.js
   All the SQL of the users table.
   ========================================================= */

const { query } = require("../db");

// Turns a database row into the object the browser uses.
// The password hash never leaves this file.
function toUser(row) {
    if (!row) return null;
    const user = {
        id: String(row.id),
        type: row.user_type,
        name: row.full_name,
        email: row.email,
        phone: row.phone,
        city: row.city
    };
    if (row.user_type === "adopter") {
        user.home = {
            homeType: row.home_type,
            hasKids: Boolean(row.has_kids),
            hasDogs: Boolean(row.has_dogs),
            hoursAway: row.hours_away
        };
    } else {
        user.publisherKind = row.publisher_kind;
    }
    return user;
}

async function findById(id) {
    const rows = await query("SELECT * FROM users WHERE id = ?", [id]);
    return toUser(rows[0]);
}

// Returns the user together with the password hash (for login only)
async function findForLogin(email) {
    const rows = await query("SELECT * FROM users WHERE email = ?", [email]);
    return rows[0] ? { user: toUser(rows[0]), passwordHash: rows[0].password_hash } : null;
}

// What every visitor may see about a publisher (no phone or email before approval)
async function findPublicPublisher(id) {
    const rows = await query("SELECT full_name, publisher_kind, city FROM users WHERE id = ?", [id]);
    return rows[0] ? { name: rows[0].full_name, kind: rows[0].publisher_kind, city: rows[0].city } : null;
}

async function getPasswordHash(id) {
    const rows = await query("SELECT password_hash FROM users WHERE id = ?", [id]);
    return rows[0] ? rows[0].password_hash : null;
}

// true when another user already uses this email
async function isEmailTaken(email, exceptUserId = 0) {
    const rows = await query("SELECT id FROM users WHERE email = ? AND id <> ?", [email, exceptUserId]);
    return rows.length > 0;
}

async function create(user, passwordHash) {
    const home = user.home || {};
    const result = await query(
        `INSERT INTO users (user_type, full_name, email, phone, city, password_hash,
                            publisher_kind, home_type, has_kids, has_dogs, hours_away)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [user.type, user.name, user.email, user.phone, user.city, passwordHash,
         user.publisherKind || null, home.homeType || null,
         home.hasKids === undefined ? null : home.hasKids,
         home.hasDogs === undefined ? null : home.hasDogs,
         home.hoursAway || null]
    );
    return findById(result.insertId);
}

async function update(id, details) {
    const home = details.home || {};
    await query(
        `UPDATE users
            SET full_name = ?, email = ?, phone = ?, city = ?,
                publisher_kind = COALESCE(?, publisher_kind),
                home_type = COALESCE(?, home_type),
                has_kids = COALESCE(?, has_kids),
                has_dogs = COALESCE(?, has_dogs),
                hours_away = COALESCE(?, hours_away)
          WHERE id = ?`,
        [details.name, details.email, details.phone, details.city,
         details.publisherKind || null, home.homeType || null,
         home.hasKids === undefined ? null : home.hasKids,
         home.hasDogs === undefined ? null : home.hasDogs,
         home.hoursAway || null, id]
    );
    return findById(id);
}

async function updatePassword(id, passwordHash) {
    await query("UPDATE users SET password_hash = ? WHERE id = ?", [passwordHash, id]);
}

module.exports = { toUser, findById, findForLogin, findPublicPublisher, getPasswordHash, isEmailTaken, create, update, updatePassword };
