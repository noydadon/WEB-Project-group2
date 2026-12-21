/* =========================================================
   routes/publisher.js
   The publisher's dashboard: counters, the requests that wait
   for an answer, and all the publisher's dogs.
   ========================================================= */

const express = require("express");
const dogModel = require("../models/dogModel");
const requestModel = require("../models/requestModel");
const { requireUser } = require("../middleware/auth");
const { checkMatch } = require("../../public/js/match.js");

const router = express.Router();

// GET /api/publisher/dashboard
router.get("/dashboard", requireUser("publisher"), async (req, res, next) => {
    try {
        const dogs = await dogModel.listByPublisher(req.user.id);
        const rows = await requestModel.listForPublisher(req.user.id);
        const dogById = new Map(dogs.map((dog) => [dog.id, dog]));

        // requests that wait for an answer, oldest first
        const pending = rows
            .filter((row) => row.status === "pending")
            .map((row) => {
                const request = requestModel.toRequest(row);
                const dog = dogById.get(request.dogId);
                const home = { homeType: row.home_type, hasKids: Boolean(row.has_kids), hasDogs: Boolean(row.has_dogs), hoursAway: row.hours_away };
                return Object.assign(request, {
                    dogName: dog ? dog.name : request.dogName,
                    // while the dog is in process the other requests wait and can not be approved
                    onHold: dog ? dog.status === "inProcess" : false,
                    // home details are shared before approval; phone and email are not
                    adopter: { name: row.a_name, city: row.a_city, home },
                    match: dog ? checkMatch(dog, home) : null
                });
            });

        // every dog with its number of pending requests and, after approval, the adopter's contact details
        const myDogs = dogs.map((dog) => {
            const approved = rows.find((row) => String(row.dog_id) === dog.id && ["approved", "adopted"].includes(row.status));
            return Object.assign({}, dog, {
                pendingCount: pending.filter((r) => r.dogId === dog.id).length,
                adopterContact: approved ? { name: approved.a_name, phone: approved.a_phone, email: approved.a_email } : null
            });
        });

        res.json({
            publisherName: req.user.name,
            stats: {
                available: dogs.filter((d) => d.status === "available").length,
                pending: pending.length,
                inProcess: dogs.filter((d) => d.status === "inProcess").length,
                closed: dogs.filter((d) => d.status === "closed").length
            },
            pending,
            dogs: myDogs
        });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
