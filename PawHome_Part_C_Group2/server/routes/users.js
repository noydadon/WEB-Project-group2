/* =========================================================
   routes/users.js
   The logged-in user's profile and password.
   ========================================================= */

const express = require("express");
const bcrypt = require("bcryptjs");
const validate = require("../validation");
const userModel = require("../models/userModel");
const { requireUser } = require("../middleware/auth");
const { HttpError, conflict } = require("../errors");

const router = express.Router();

// PUT /api/users/me - updates the personal details (and home details / publisher kind)
router.put("/me", requireUser(), async (req, res, next) => {
    try {
        const details = validate.profile(req, req.user);
        if (await userModel.isEmailTaken(details.email, req.user.id)) {
            throw conflict("EMAIL_TAKEN", "כתובת הדואר האלקטרוני כבר רשומה למשתמש אחר.");
        }
        const user = await userModel.update(req.user.id, details);
        res.json({ user });
    } catch (error) {
        next(error);
    }
});

// PUT /api/users/me/password
router.put("/me/password", requireUser(), async (req, res, next) => {
    try {
        const { current, next: newPassword } = validate.passwordChange(req);
        const hash = await userModel.getPasswordHash(req.user.id);
        if (!(await bcrypt.compare(current, hash))) {
            throw new HttpError(400, "BAD_PASSWORD", "הסיסמה הנוכחית שגויה.");
        }
        if (current === newPassword) {
            throw new HttpError(400, "SAME_PASSWORD", "הסיסמה החדשה זהה לסיסמה הנוכחית.");
        }
        await userModel.updatePassword(req.user.id, await bcrypt.hash(newPassword, 10));
        res.json({ ok: true });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
