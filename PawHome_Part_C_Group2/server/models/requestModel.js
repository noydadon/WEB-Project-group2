/* =========================================================
   models/requestModel.js
   All the SQL of the adoption_requests table.
   ========================================================= */

const { query } = require("../db");

function toRequest(row) {
    return {
        id: String(row.id),
        dogId: row.dog_id === null ? null : String(row.dog_id),
        dogName: row.dog_name,
        adopterId: String(row.adopter_id),
        message: row.message,
        contactTime: row.contact_time,
        status: row.status,
        createdAt: new Date(row.created_at).toISOString()
    };
}

async function findById(id) {
    const rows = await query("SELECT * FROM adoption_requests WHERE id = ?", [id]);
    return rows[0] ? toRequest(rows[0]) : null;
}

// The adopter's latest request for one dog (cancelled requests are not shown)
async function findLatestOfAdopter(dogId, adopterId) {
    const rows = await query(
        `SELECT * FROM adoption_requests
          WHERE dog_id = ? AND adopter_id = ? AND status <> 'cancelled'
          ORDER BY created_at DESC, id DESC LIMIT 1`,
        [dogId, adopterId]
    );
    return rows[0] ? toRequest(rows[0]) : null;
}

async function hasPending(dogId, adopterId) {
    const rows = await query(
        "SELECT id FROM adoption_requests WHERE dog_id = ? AND adopter_id = ? AND status = 'pending'",
        [dogId, adopterId]
    );
    return rows.length > 0;
}

async function countPending(dogId) {
    const rows = await query(
        "SELECT COUNT(*) AS total FROM adoption_requests WHERE dog_id = ? AND status = 'pending'",
        [dogId]
    );
    return rows[0].total;
}

async function create(dog, adopterId, request) {
    const result = await query(
        `INSERT INTO adoption_requests (dog_id, dog_name, adopter_id, message, contact_time)
         VALUES (?, ?, ?, ?, ?)`,
        [dog.id, dog.name, adopterId, request.message, request.contactTime]
    );
    return findById(result.insertId);
}

// Changes the status only if it is still `fromStatus` (returns false if someone changed it first)
async function updateStatus(id, fromStatus, toStatus) {
    const result = await query(
        "UPDATE adoption_requests SET status = ? WHERE id = ? AND status = ?",
        [toStatus, id, fromStatus]
    );
    return result.affectedRows > 0;
}

/**
 * The adopter's requests with the dog and the publisher (JOIN).
 * LEFT JOIN keeps requests whose dog was deleted (dog_id is NULL).
 */
async function listForAdopter(adopterId) {
    return query(
        `SELECT r.*, d.name AS d_name, d.image_path AS d_image, d.city AS d_city,
                p.full_name AS p_name, p.phone AS p_phone, p.email AS p_email
           FROM adoption_requests r
           LEFT JOIN dogs d ON d.id = r.dog_id
           LEFT JOIN users p ON p.id = d.publisher_id
          WHERE r.adopter_id = ?
          ORDER BY r.created_at DESC, r.id DESC`,
        [adopterId]
    );
}

// Every request for the publisher's dogs, with the adopter's details
async function listForPublisher(publisherId) {
    return query(
        `SELECT r.*, a.full_name AS a_name, a.city AS a_city, a.phone AS a_phone, a.email AS a_email,
                a.home_type, a.has_kids, a.has_dogs, a.hours_away
           FROM adoption_requests r
           JOIN dogs d ON d.id = r.dog_id
           JOIN users a ON a.id = r.adopter_id
          WHERE d.publisher_id = ?
          ORDER BY r.created_at ASC, r.id ASC`,
        [publisherId]
    );
}

module.exports = { toRequest, findById, findLatestOfAdopter, hasPending, countPending, create, updateStatus, listForAdopter, listForPublisher };
