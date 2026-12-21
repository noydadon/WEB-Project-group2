/* =========================================================
   routes/auth.js
   Sign up, log in, log out and "who am I".
   ========================================================= */

const express = require("express");
const bcrypt = require("bcryptjs");
const validate = require("../validation");
const userModel = require("../models/userModel");
const { HttpError, conflict } = require("../errors");

const router = express.Router();

// Saves the user id in the session (a new session id, so an old cookie can not be reused)
function startSession(req, userId) {
    return new Promise((resolve, reject) => {
        req.session.regenerate((error) => {
            if (error) return reject(error);
            req.session.userId = Number(userId);
            resolve();
        });
    });
}

// GET /api/auth/me - the logged-in user, or null for a guest
router.get("/me", (req, res) => {
    res.json({ user: req.user });
});

// POST /api/auth/register - creates an adopter or a publisher and logs them in
router.post("/register", async (req, res, next) => {
    try {
        const data = validate.register(req);
        if (await userModel.isEmailTaken(data.email)) {
            throw conflict("EMAIL_TAKEN", "כתובת הדואר האלקטרוני כבר רשומה במערכת.");
        }
        const passwordHash = await bcrypt.hash(data.password, 10);
        const user = await userModel.create(data, passwordHash);
        await startSession(req, user.id);
        res.status(201).json({ user });
    } catch (error) {
        // two sign ups with the same email at the same moment: the UNIQUE key stops the second
        if (error.code === "ER_DUP_ENTRY") {
            return next(conflict("EMAIL_TAKEN", "כתובת הדואר האלקטרוני כבר רשומה במערכת."));
        }
        next(error);
    }
});

// POST /api/auth/login
router.post("/login", async (req, res, next) => {
    try {
        const { email, password } = validate.login(req);
        const found = await userModel.findForLogin(email);
        const ok = found && await bcrypt.compare(password, found.passwordHash);
        if (!ok) {
            // one message for both cases, so we do not reveal which emails exist
            throw new HttpError(401, "BAD_CREDENTIALS", "הדואר האלקטרוני או הסיסמה שגויים.");
        }
        await startSession(req, found.user.id);
        res.json({ user: found.user });
    } catch (error) {
        next(error);
    }
});

// POST /api/auth/logout
router.post("/logout", (req, res, next) => {
    req.session.destroy((error) => {
        if (error) return next(error);
        res.clearCookie("pawhome.sid");
        res.json({ ok: true });
    });
});

module.exports = router;
