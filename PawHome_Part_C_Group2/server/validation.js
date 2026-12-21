/* =========================================================
   validation.js (server)
   Checks every input that reaches the server, even though the
   browser already checked it: a request can be sent without
   the site at all (for example with Postman or fetch from the
   console), so the server never trusts the client.

   The field rules are the same file the browser uses
   (public/js/validation.js), so both sides give the same
   messages. Each function returns clean data or throws a 400
   error with the message of every invalid field.
   ========================================================= */

const { rules, normalizePhone } = require("../public/js/validation.js");
const { CITIES } = require("../public/js/data.js");
const { badRequest } = require("./errors");

// Fixed lists (the same values the forms offer)
const ALLOWED = {
    userType: ["adopter", "publisher"],
    publisherKind: ["org", "private"],
    homeType: ["apartment", "house"],
    hoursAway: ["upTo4", "4to8", "over8"],
    gender: ["male", "female"],
    size: ["small", "medium", "large"],
    energy: ["low", "medium", "high"],
    contactTime: ["morning", "afternoon", "evening"],
    ageGroup: ["puppy", "young", "adult", "senior"],
    sort: ["match", "newest", "oldest", "ageAsc"]
};

const MESSAGE_MIN = 20;
const MESSAGE_MAX = 500;
const DESCRIPTION_MIN = 20;
const DESCRIPTION_MAX = 1000;

/* ---------- small helpers ---------- */

// Only real text is accepted: an object or an array becomes "" and fails the check
function text(value) {
    return typeof value === "string" ? value.trim() : "";
}

function oneOf(value, list, label) {
    return list.includes(value) ? "" : `יש לבחור ${label} מתוך האפשרויות.`;
}

// true / false only (not "yes", 1 or "true")
function boolean(value, label) {
    return typeof value === "boolean" ? "" : `יש לבחור כן או לא עבור ${label}.`;
}

/**
 * Runs a map of checks { field: errorMessage }.
 * If any check failed, throws one 400 error that lists all of them.
 */
function finish(errors) {
    const failed = Object.keys(errors).filter((key) => errors[key]);
    if (failed.length > 0) {
        const fields = {};
        failed.forEach((key) => { fields[key] = errors[key]; });
        throw badRequest(errors[failed[0]], fields);
    }
}

// Makes sure the body is a JSON object (and not missing, an array or a string)
function body(req) {
    const data = req.body;
    if (!data || typeof data !== "object" || Array.isArray(data)) {
        throw badRequest("לא התקבלו נתונים בבקשה.");
    }
    return data;
}

/* ---------- ids in the address ---------- */

// "/api/dogs/abc" or "/api/dogs/-3" -> 400, so the SQL always gets a real number
function id(value, label = "המזהה") {
    const number = Number(value);
    if (!/^\d+$/.test(String(value)) || !Number.isSafeInteger(number) || number <= 0) {
        throw badRequest(`${label} אינו תקין.`);
    }
    return number;
}

/* ---------- users ---------- */

function home(data) {
    const h = data.home && typeof data.home === "object" ? data.home : {};
    finish({
        homeType: oneOf(h.homeType, ALLOWED.homeType, "סוג מגורים"),
        hasKids: boolean(h.hasKids, "ילדים בבית"),
        hasDogs: boolean(h.hasDogs, "כלבים נוספים בבית"),
        hoursAway: oneOf(h.hoursAway, ALLOWED.hoursAway, "שעות מחוץ לבית")
    });
    return { homeType: h.homeType, hasKids: h.hasKids, hasDogs: h.hasDogs, hoursAway: h.hoursAway };
}

// The details shared by sign up and profile editing
function personalDetails(data) {
    const details = {
        name: text(data.name),
        email: text(data.email).toLowerCase(),
        phone: normalizePhone(text(data.phone)),
        city: text(data.city)
    };
    finish({
        name: rules.fullName(details.name),
        email: rules.email(details.email),
        phone: rules.phone(details.phone),
        city: CITIES.includes(details.city) ? "" : "יש לבחור עיר מתוך הרשימה."
    });
    return details;
}

function register(req) {
    const data = body(req);
    finish({ type: oneOf(data.type, ALLOWED.userType, "סוג משתמש") });
    const user = personalDetails(data);
    user.type = data.type;
    const password = typeof data.password === "string" ? data.password : "";
    finish({ password: rules.password(password) });
    user.password = password;
    if (user.type === "adopter") {
        user.home = home(data);
    } else {
        finish({ publisherKind: oneOf(data.publisherKind, ALLOWED.publisherKind, "סוג מפרסם") });
        user.publisherKind = data.publisherKind;
    }
    return user;
}

function login(req) {
    const data = body(req);
    const email = text(data.email).toLowerCase();
    const password = typeof data.password === "string" ? data.password : "";
    finish({
        email: email ? "" : "יש למלא כתובת דואר אלקטרוני.",
        password: password ? "" : "יש למלא סיסמה."
    });
    return { email, password };
}

function profile(req, currentUser) {
    const data = body(req);
    const details = personalDetails(data);
    if (currentUser.type === "adopter") {
        details.home = home(data);
    } else {
        finish({ publisherKind: oneOf(data.publisherKind, ALLOWED.publisherKind, "סוג מפרסם") });
        details.publisherKind = data.publisherKind;
    }
    return details;
}

function passwordChange(req) {
    const data = body(req);
    const current = typeof data.currentPassword === "string" ? data.currentPassword : "";
    const next = typeof data.newPassword === "string" ? data.newPassword : "";
    finish({
        currentPassword: current ? "" : "יש למלא את הסיסמה הנוכחית.",
        newPassword: rules.password(next)
    });
    return { current, next };
}

/* ---------- dogs ---------- */

function dog(req, isNew) {
    const data = body(req);
    const result = {
        name: text(data.name),
        age: data.age,
        gender: data.gender,
        size: data.size,
        breed: text(data.breed),
        city: text(data.city),
        energy: data.energy,
        goodWithKids: data.goodWithKids,
        goodWithDogs: data.goodWithDogs,
        needsYard: data.needsYard,
        description: text(data.description),
        image: text(data.image)
    };
    finish({
        name: rules.dogName(result.name),
        age: typeof result.age === "number" ? rules.dogAge(result.age) : "יש להזין גיל במספרים.",
        gender: oneOf(result.gender, ALLOWED.gender, "מין"),
        size: oneOf(result.size, ALLOWED.size, "גודל"),
        breed: rules.breed(result.breed),
        city: CITIES.includes(result.city) ? "" : "יש לבחור עיר מתוך הרשימה.",
        energy: oneOf(result.energy, ALLOWED.energy, "רמת אנרגיה"),
        goodWithKids: boolean(result.goodWithKids, "מסתדר עם ילדים"),
        goodWithDogs: boolean(result.goodWithDogs, "מסתדר עם כלבים"),
        needsYard: boolean(result.needsYard, "זקוק לחצר"),
        description: rules.textLength(result.description, DESCRIPTION_MIN, DESCRIPTION_MAX, "התיאור"),
        image: isNew && !result.image ? "יש להעלות תמונה של הכלב." : ""
    });
    return result;
}

/**
 * Search filters from the query string: ?city=&sizes=small,large&ages=&gender=&kids=1&dogs=1&apartment=1&sort=
 * A value that is not in the allowed lists is ignored (it does not fail the search).
 */
function search(query) {
    const list = (value, allowed) => text(value).split(",").filter((item) => allowed.includes(item));
    return {
        city: CITIES.includes(text(query.city)) ? text(query.city) : "",
        sizes: list(query.sizes, ALLOWED.size),
        ages: list(query.ages, ALLOWED.ageGroup),
        gender: ALLOWED.gender.includes(query.gender) ? query.gender : "",
        kids: query.kids === "1",
        dogs: query.dogs === "1",
        apartment: query.apartment === "1",
        sort: ALLOWED.sort.includes(query.sort) ? query.sort : "match"
    };
}

// ?count= for short lists, between 1 and 12
function count(value, fallback) {
    const number = Number(value);
    return Number.isInteger(number) && number >= 1 && number <= 12 ? number : fallback;
}

/* ---------- adoption requests ---------- */

function adoptionRequest(req) {
    const data = body(req);
    const message = text(data.message);
    finish({
        message: rules.textLength(message, MESSAGE_MIN, MESSAGE_MAX, "ההודעה"),
        contactTime: oneOf(data.contactTime, ALLOWED.contactTime, "זמן נוח ליצירת קשר")
    });
    return { message, contactTime: data.contactTime };
}

module.exports = {
    ALLOWED, id, register, login, profile, passwordChange, dog, search, count, adoptionRequest
};
