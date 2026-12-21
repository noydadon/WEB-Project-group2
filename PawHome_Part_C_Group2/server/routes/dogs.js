/* =========================================================
   routes/dogs.js
   Searching dogs, the dog page, publishing / editing /
   deleting a listing, sending an adoption request and the
   end of an adoption process.
   ========================================================= */

const express = require("express");
const validate = require("../validation");
const dogModel = require("../models/dogModel");
const requestModel = require("../models/requestModel");
const userModel = require("../models/userModel");
const { transaction } = require("../db");
const { requireUser } = require("../middleware/auth");
const { saveDogImage, removeUploadedImage } = require("../images");
const { notFound, forbidden, conflict, badRequest } = require("../errors");
const { checkMatch } = require("../../public/js/match.js");

const router = express.Router();

/* ---------- helpers ---------- */

// Adds the compatibility check for the logged-in adopter (guests and publishers get "unknown")
function withMatch(dog, viewer) {
    const home = viewer && viewer.type === "adopter" ? viewer.home : null;
    return Object.assign({}, dog, { match: checkMatch(dog, home) });
}

// Loads a dog by the :id in the address, or answers 404
async function loadDog(req) {
    const dog = await dogModel.findById(validate.id(req.params.id, "מזהה הכלב"));
    if (!dog) {
        throw notFound("הכלב המבוקש לא נמצא. ייתכן שהמודעה נמחקה.");
    }
    return dog;
}

// Only the publisher who posted the dog may change it
function checkOwner(dog, user, action) {
    if (dog.publisherId !== user.id) {
        throw forbidden(`אפשר ${action} רק כלבים שפרסמת בעצמך.`);
    }
}

/* ---------- reading ---------- */

/**
 * GET /api/dogs?city=&sizes=&ages=&gender=&kids=1&dogs=1&apartment=1&sort=
 * Search: the filters become a parameterized SELECT; for "match" sorting the
 * dogs that fit the adopter's home come first.
 */
router.get("/", async (req, res, next) => {
    try {
        const filters = validate.search(req.query);
        const dogs = (await dogModel.search(filters)).map((dog) => withMatch(dog, req.user));
        if (filters.sort === "match") {
            // fewer problems first; equal dogs keep the newest-first order from SQL
            dogs.sort((a, b) => a.match.reasons.length - b.match.reasons.length);
        }
        res.json({ dogs, total: dogs.length });
    } catch (error) {
        next(error);
    }
});

// GET /api/dogs/longest-waiting?count=4 (home page)
router.get("/longest-waiting", async (req, res, next) => {
    try {
        const dogs = await dogModel.longestWaiting(validate.count(req.query.count, 4));
        res.json({ dogs, totalAvailable: await dogModel.countAvailable() });
    } catch (error) {
        next(error);
    }
});

/**
 * GET /api/dogs/:id - the dog page.
 * Public publisher details only (no phone or email), the viewer's own request,
 * and for the owner the number of requests that wait for an answer.
 */
router.get("/:id", async (req, res, next) => {
    try {
        const dog = await loadDog(req);
        const viewer = req.user;
        res.json({
            dog: withMatch(dog, viewer),
            publisher: await userModel.findPublicPublisher(dog.publisherId),
            isOwner: Boolean(viewer && viewer.id === dog.publisherId),
            myRequest: viewer && viewer.type === "adopter" ? await requestModel.findLatestOfAdopter(dog.id, viewer.id) : null,
            pendingCount: await requestModel.countPending(dog.id)
        });
    } catch (error) {
        next(error);
    }
});

// GET /api/dogs/:id/similar?count=3
router.get("/:id/similar", async (req, res, next) => {
    try {
        const dog = await loadDog(req);
        res.json({ dogs: await dogModel.similar(dog, validate.count(req.query.count, 3)) });
    } catch (error) {
        next(error);
    }
});

/* ---------- publishing ---------- */

// POST /api/dogs - a publisher posts a new dog
router.post("/", requireUser("publisher"), async (req, res, next) => {
    let savedImage = null;
    try {
        const data = validate.dog(req, true);
        savedImage = await saveDogImage(data.image, null);
        data.image = savedImage;
        const dog = await dogModel.create(req.user.id, data);
        res.status(201).json({ dog });
    } catch (error) {
        await removeUploadedImage(savedImage);   // the dog was not saved: do not keep its photo
        next(error);
    }
});

// PUT /api/dogs/:id - edits a dog (status, owner and date can not be changed here)
router.put("/:id", requireUser("publisher"), async (req, res, next) => {
    try {
        const dog = await loadDog(req);
        checkOwner(dog, req.user, "לערוך");
        const data = validate.dog(req, false);
        data.image = await saveDogImage(data.image || dog.image, dog.image);
        const updated = await dogModel.update(dog.id, data);
        if (data.image !== dog.image) {
            await removeUploadedImage(dog.image);   // the old photo is no longer used
        }
        res.json({ dog: updated });
    } catch (error) {
        next(error);
    }
});

/**
 * DELETE /api/dogs/:id
 * Open requests are closed with the status "dogRemoved" (also a request that was
 * approved and in process), so the adopter sees one clear message. The requests stay
 * in the table: dog_id becomes NULL (ON DELETE SET NULL) and dog_name keeps the name.
 */
router.delete("/:id", requireUser("publisher"), async (req, res, next) => {
    try {
        const dog = await loadDog(req);
        checkOwner(dog, req.user, "למחוק");
        const closed = await transaction(async (run) => {
            const result = await run(
                "UPDATE adoption_requests SET status = 'dogRemoved' WHERE dog_id = ? AND status IN ('pending', 'approved')",
                [dog.id]
            );
            await run("DELETE FROM dogs WHERE id = ?", [dog.id]);
            return result.affectedRows;
        });
        await removeUploadedImage(dog.image);
        res.json({ dogName: dog.name, closedRequests: closed });
    } catch (error) {
        next(error);
    }
});

/* ---------- adoption requests ---------- */

/**
 * POST /api/dogs/:id/requests - an adopter asks to adopt.
 * The server checks again everything the form checked, and also what only the
 * server knows: the dog still exists, is still available, and there is no
 * pending request of this adopter for it.
 */
router.post("/:id/requests", requireUser("adopter"), async (req, res, next) => {
    try {
        const dog = await loadDog(req);
        const data = validate.adoptionRequest(req);
        if (dog.status === "inProcess") {
            throw conflict("DOG_IN_PROCESS", `${dog.name} נמצא/ת כרגע בתהליך אימוץ, ולכן המודעה לא מקבלת בקשות חדשות. אם התהליך לא יושלם, המודעה תחזור להיות זמינה.`);
        }
        if (dog.status !== "available") {
            throw conflict("DOG_CLOSED", `מצטערים, ${dog.name} כבר מצא/ה בית והמודעה סגורה לפניות.`);
        }
        if (await requestModel.hasPending(dog.id, req.user.id)) {
            throw conflict("DUPLICATE", "כבר שלחת בקשה לכלב הזה, והיא ממתינה לתשובה.");
        }
        const request = await requestModel.create(dog, req.user.id, data);
        res.status(201).json({ request });
    } catch (error) {
        next(error);
    }
});

/* ---------- the end of an adoption process ---------- */

// Shared checks: the dog exists, belongs to the publisher and is in process
async function loadDogInProcess(req) {
    const dog = await loadDog(req);
    checkOwner(dog, req.user, "לעדכן");
    if (dog.status !== "inProcess") {
        throw badRequest("הכלב אינו בתהליך אימוץ.");
    }
    return dog;
}

/**
 * POST /api/dogs/:id/complete - the meeting went well and the dog was adopted.
 * dog -> closed, approved request -> adopted, requests on hold -> declined.
 */
router.post("/:id/complete", requireUser("publisher"), async (req, res, next) => {
    try {
        const dog = await loadDogInProcess(req);
        const declinedCount = await transaction(async (run) => {
            await run("UPDATE dogs SET status = 'closed' WHERE id = ?", [dog.id]);
            await run("UPDATE adoption_requests SET status = 'adopted' WHERE dog_id = ? AND status = 'approved'", [dog.id]);
            const declined = await run("UPDATE adoption_requests SET status = 'declined' WHERE dog_id = ? AND status = 'pending'", [dog.id]);
            return declined.affectedRows;
        });
        res.json({ dogName: dog.name, declinedCount });
    } catch (error) {
        next(error);
    }
});

/**
 * POST /api/dogs/:id/reopen - the adoption did not happen.
 * dog -> available again, approved request -> notCompleted; requests on hold can be approved.
 */
router.post("/:id/reopen", requireUser("publisher"), async (req, res, next) => {
    try {
        const dog = await loadDogInProcess(req);
        await transaction(async (run) => {
            await run("UPDATE dogs SET status = 'available' WHERE id = ?", [dog.id]);
            await run("UPDATE adoption_requests SET status = 'notCompleted' WHERE dog_id = ? AND status = 'approved'", [dog.id]);
        });
        res.json({ dogName: dog.name, waitingCount: await requestModel.countPending(dog.id) });
    } catch (error) {
        next(error);
    }
});

module.exports = router;
