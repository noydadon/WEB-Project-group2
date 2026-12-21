/* =========================================================
   models/dogModel.js
   All the SQL of the dogs table.
   ========================================================= */

const { query } = require("../db");

// The columns the site needs, renamed to the names the browser uses
const DOG_COLUMNS = `
    d.id, d.publisher_id, d.name, d.image_path, d.age, d.gender, d.size, d.breed,
    d.city, d.energy, d.good_with_kids, d.good_with_dogs, d.needs_yard,
    d.description, d.status, d.created_at`;

function toDog(row) {
    if (!row) return null;
    return {
        id: String(row.id),
        publisherId: String(row.publisher_id),
        name: row.name,
        image: row.image_path,
        age: row.age,
        gender: row.gender,
        size: row.size,
        breed: row.breed || "",
        city: row.city,
        energy: row.energy,
        goodWithKids: Boolean(row.good_with_kids),
        goodWithDogs: Boolean(row.good_with_dogs),
        needsYard: Boolean(row.needs_yard),
        description: row.description,
        status: row.status,
        createdAt: new Date(row.created_at).toISOString()
    };
}

// Age groups of the search filter, as ranges of years (the same as getAgeGroup in match.js)
const AGE_RANGES = {
    puppy: "d.age < 1",
    young: "d.age BETWEEN 1 AND 3",
    adult: "d.age BETWEEN 4 AND 7",
    senior: "d.age >= 8"
};

// ORDER BY can not take ? parameters, so only these fixed texts are ever used
const ORDER_BY = {
    newest: "d.created_at DESC",
    oldest: "d.created_at ASC",
    ageAsc: "d.age ASC, d.created_at DESC",
    match: "d.created_at DESC"      // the match order is done in the route, after the check
};

/**
 * GET /api/dogs: available dogs that pass the filters.
 * The WHERE part is built from fixed pieces; every value goes in params.
 */
async function search(filters) {
    const where = ["d.status = 'available'"];
    const params = [];

    if (filters.city) {
        where.push("d.city = ?");
        params.push(filters.city);
    }
    if (filters.sizes.length > 0) {
        where.push(`d.size IN (${filters.sizes.map(() => "?").join(", ")})`);
        params.push(...filters.sizes);
    }
    if (filters.ages.length > 0) {
        where.push("(" + filters.ages.map((group) => AGE_RANGES[group]).join(" OR ") + ")");
    }
    if (filters.gender) {
        where.push("d.gender = ?");
        params.push(filters.gender);
    }
    if (filters.kids) where.push("d.good_with_kids = TRUE");
    if (filters.dogs) where.push("d.good_with_dogs = TRUE");
    if (filters.apartment) where.push("d.needs_yard = FALSE");

    const rows = await query(
        `SELECT ${DOG_COLUMNS} FROM dogs d WHERE ${where.join(" AND ")} ORDER BY ${ORDER_BY[filters.sort]}`,
        params
    );
    return rows.map(toDog);
}

async function longestWaiting(count) {
    // LIMIT gets a number that the route already checked (1 to 12)
    const rows = await query(
        `SELECT ${DOG_COLUMNS} FROM dogs d WHERE d.status = 'available' ORDER BY d.created_at ASC LIMIT ${Number(count)}`
    );
    return rows.map(toDog);
}

async function countAvailable() {
    const rows = await query("SELECT COUNT(*) AS total FROM dogs WHERE status = 'available'");
    return rows[0].total;
}

async function findById(id) {
    const rows = await query(`SELECT ${DOG_COLUMNS} FROM dogs d WHERE d.id = ?`, [id]);
    return toDog(rows[0]);
}

// Same size, same city first
async function similar(dog, count) {
    const rows = await query(
        `SELECT ${DOG_COLUMNS} FROM dogs d
          WHERE d.id <> ? AND d.status = 'available' AND d.size = ?
          ORDER BY (d.city = ?) DESC, d.created_at DESC
          LIMIT ${Number(count)}`,
        [dog.id, dog.size, dog.city]
    );
    return rows.map(toDog);
}

async function listByPublisher(publisherId) {
    const rows = await query(
        `SELECT ${DOG_COLUMNS} FROM dogs d WHERE d.publisher_id = ? ORDER BY d.created_at DESC`,
        [publisherId]
    );
    return rows.map(toDog);
}

async function create(publisherId, dog) {
    const result = await query(
        `INSERT INTO dogs (publisher_id, name, image_path, age, gender, size, breed, city, energy,
                           good_with_kids, good_with_dogs, needs_yard, description)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [publisherId, dog.name, dog.image, dog.age, dog.gender, dog.size, dog.breed || null, dog.city,
         dog.energy, dog.goodWithKids, dog.goodWithDogs, dog.needsYard, dog.description]
    );
    return findById(result.insertId);
}

// Only the form fields change; status, owner and date stay as they are
async function update(id, dog) {
    await query(
        `UPDATE dogs
            SET name = ?, image_path = ?, age = ?, gender = ?, size = ?, breed = ?, city = ?, energy = ?,
                good_with_kids = ?, good_with_dogs = ?, needs_yard = ?, description = ?
          WHERE id = ?`,
        [dog.name, dog.image, dog.age, dog.gender, dog.size, dog.breed || null, dog.city, dog.energy,
         dog.goodWithKids, dog.goodWithDogs, dog.needsYard, dog.description, id]
    );
    return findById(id);
}

module.exports = { toDog, search, longestWaiting, countAvailable, findById, similar, listByPublisher, create, update };
