/* =========================================================
   middleware/auth.js
   Checks who is logged in before a route runs.
   The user id is kept in the session (a signed cookie),
   so the browser cannot pretend to be another user.
   ========================================================= */

const { HttpError } = require("../errors");
const userModel = require("../models/userModel");

/**
 * Loads the logged-in user (if any) into req.user.
 * Runs on every /api request; guests simply get req.user = null.
 */
async function loadUser(req, res, next) {
    try {
        req.user = req.session.userId ? await userModel.findById(req.session.userId) : null;
        // the user was deleted from the database: forget the session
        if (req.session.userId && !req.user) delete req.session.userId;
        next();
    } catch (error) {
        next(error);
    }
}

/**
 * Allows the route only for a logged-in user, and optionally only for one type.
 * Example: router.post("/", requireUser("publisher"), ...)
 */
function requireUser(type) {
    return (req, res, next) => {
        if (!req.user) {
            return next(new HttpError(401, "NOT_LOGGED_IN", "יש להתחבר כדי לבצע פעולה זו."));
        }
        if (type && req.user.type !== type) {
            return next(new HttpError(403, "FORBIDDEN", "אין לך הרשאה לבצע פעולה זו."));
        }
        next();
    };
}

module.exports = { loadUser, requireUser };
