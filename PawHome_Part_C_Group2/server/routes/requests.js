/* =========================================================
   routes/requests.js
   The adopter's requests (list, cancel) and the publisher's
   answer to a request (approve, decline).
   ========================================================= */

const express = require("express");
const validate = require("../validation");
const requestModel = require("../models/requestModel");
const dogModel = require("../models/dogModel");
const userModel = require("../models/userModel");
const { transaction } = require("../db");
const { requireUser } = require("../middleware/auth");
const { notFound, forbidden, badRequest, conflict } = require("../errors");

const router = express.Router();

/**
 * GET /api/requests/mine - every request of the logged-in adopter.
 * The publisher's phone and email are sent only after approval.
 */
router.get("/mine", requireUser("adopter"), async (req, res, next) => {
    try {
        const rows = await requestModel.listForAdopter(req.user.id);
        const requests = rows.map((row) => {
            const request = requestModel.toRequest(row);
            const showContact = ["approved", "adopted"].includes(row.status) && row.p_name;
            return Object.assign(request, {
                // a deleted listing has no dog: the card uses dogName from the request itself
                dog: row.d_name ? { id: String(row.dog_id), name: row.d_name, image: row.d_image, city: row.d_city } : null,
                publisherName: row.p_name || "",
                publisherContact: showContact ? { name: row.p_name, phone: row.p_phone, email: row.p_email } : null
            });
        });
        res.json({ requests });
    } catch (error) {
        next(error);
    }
});

// Loads a request by :id (404 if there is none)
async function loadRequest(req) {
    const request = await requestModel.findById(validate.id(req.params.id, "מזהה הבקשה"));
    if (!request) throw notFound("הבקשה לא נמצאה.");
    return request;
}

// PUT /api/requests/:id/cancel - the adopter cancels a request that is still pending
router.put("/:id/cancel", requireUser("adopter"), async (req, res, next) => {
    try {
        const request = await loadRequest(req);
        // someone else's request answers like a missing one, so ids can not be guessed
        if (request.adopterId !== req.user.id) throw notFound("הבקשה לא נמצאה.");
        if (request.status !== "pending") throw badRequest("אפשר לבטל רק בקשה שממתינה לתשובה.");
        await requestModel.updateStatus(request.id, "pending", "cancelled");
        res.json({ request: Object.assign(request, { status: "cancelled" }) });
    } catch (error) {
        next(error);
    }
});

// Shared checks for approve / decline: the request is pending and is for one of my dogs
async function loadRequestOfMyDog(req, action) {
    const request = await loadRequest(req);
    const dog = request.dogId ? await dogModel.findById(request.dogId) : null;
    if (!dog) throw notFound("הבקשה לא נמצאה.");
    if (dog.publisherId !== req.user.id) throw forbidden(`אפשר ${action} רק בקשות לכלבים שלך.`);
    if (request.status !== "pending") throw badRequest("הבקשה כבר טופלה.");
    return { request, dog };
}

/**
 * PUT /api/requests/:id/approve
 * The dog moves to "inProcess" and the contact details are revealed to both sides.
 * The UPDATE has "AND status = 'available'", so if two requests are approved at the
 * same moment only the first one succeeds.
 */
router.put("/:id/approve", requireUser("publisher"), async (req, res, next) => {
    try {
        const { request, dog } = await loadRequestOfMyDog(req, "לאשר");
        const approved = await transaction(async (run) => {
            const dogUpdate = await run("UPDATE dogs SET status = 'inProcess' WHERE id = ? AND status = 'available'", [dog.id]);
            if (dogUpdate.affectedRows === 0) return false;
            await run("UPDATE adoption_requests SET status = 'approved' WHERE id = ?", [request.id]);
            return true;
        });
        if (!approved) {
            throw conflict("IN_PROCESS", `${dog.name} כבר בתהליך אימוץ עם מאמץ אחר. אפשר לאשר בקשה נוספת רק אם התהליך לא יושלם.`);
        }
        const adopter = await userModel.findById(request.adopterId);
        res.json({
            dogName: dog.name,
            onHoldCount: await requestModel.countPending(dog.id),
            adopterContact: adopter ? { name: adopter.name, phone: adopter.phone, email: adopter.email } : null
        });
    } catch (error) {
        next(error);
    }
});

// PUT /api/requests/:id/decline
router.put("/:id/decline", requireUser("publisher"), async (req, res, next) => {
    try {
        const { request } = await loadRequestOfMyDog(req, "לדחות");
        await requestModel.updateStatus(request.id, "pending", "declined");
        res.json({ ok: true });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
