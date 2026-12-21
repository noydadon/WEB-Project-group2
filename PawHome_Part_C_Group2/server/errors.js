/* =========================================================
   errors.js
   HttpError carries an HTTP status, a short code that the
   client can check (for example "DUPLICATE") and a clear
   Hebrew message that is safe to show to the user.
   ========================================================= */

class HttpError extends Error {
    constructor(status, code, message, fields) {
        super(message);
        this.status = status;
        this.code = code;
        this.fields = fields;   // field name -> message, for form errors
    }
}

const badRequest = (message, fields) => new HttpError(400, "INVALID", message, fields);
const notFound = (message) => new HttpError(404, "NOT_FOUND", message);
const forbidden = (message) => new HttpError(403, "FORBIDDEN", message);
const conflict = (code, message) => new HttpError(409, code, message);

module.exports = { HttpError, badRequest, notFound, forbidden, conflict };
