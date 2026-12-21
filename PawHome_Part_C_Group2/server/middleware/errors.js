/* =========================================================
   middleware/errors.js
   The last stop of every request that failed.
   Known errors (HttpError) are sent as they are. Any other
   error is written to the server log only, and the user gets
   a general message: no SQL, table names or stack traces.
   ========================================================= */

const { HttpError } = require("../errors");

// An /api address that no route handles
function apiNotFound(req, res, next) {
    next(new HttpError(404, "NOT_FOUND", "הכתובת המבוקשת לא קיימת."));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
    // the JSON body could not be read (broken JSON)
    if (error.type === "entity.parse.failed") {
        error = new HttpError(400, "INVALID", "הנתונים שנשלחו אינם בפורמט תקין.");
    }
    // the body is bigger than the limit (for example a huge image)
    if (error.type === "entity.too.large") {
        error = new HttpError(413, "TOO_LARGE", "הנתונים שנשלחו גדולים מדי. נסו תמונה קטנה יותר.");
    }

    if (error instanceof HttpError) {
        return res.status(error.status).json({ error: { code: error.code, message: error.message, fields: error.fields } });
    }

    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, error);
    res.status(500).json({ error: { code: "SERVER_ERROR", message: "אירעה שגיאה בשרת. נסו שוב בעוד כמה רגעים." } });
}

module.exports = { apiNotFound, errorHandler };
