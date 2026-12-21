/* =========================================================
   images.js
   The dog form sends the photo as a data URL (a JPEG that the
   browser already resized). The server checks it, saves it as
   a file in public/uploads and keeps only the path in MySQL.
   ========================================================= */

const fs = require("fs/promises");
const path = require("path");
const crypto = require("crypto");
const { badRequest } = require("./errors");

const UPLOAD_DIR = path.join(__dirname, "..", "public", "uploads");
const MAX_BYTES = 2 * 1024 * 1024;   // 2MB, the same limit as the form
const DATA_URL = /^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/;

// The first bytes of a real JPEG / PNG file (so a text file renamed to .jpg is refused)
function looksLikeImage(buffer, type) {
    if (type === "jpeg") return buffer[0] === 0xff && buffer[1] === 0xd8;
    return buffer.slice(0, 4).toString("hex") === "89504e47";
}

/**
 * Returns the path to save in the database.
 * - the same path as before (the photo did not change): kept as is
 * - a new data URL: checked, written to a file, and the new path is returned
 */
async function saveDogImage(image, currentPath) {
    if (currentPath && image === currentPath) {
        return currentPath;
    }
    const match = DATA_URL.exec(image || "");
    if (!match) {
        throw badRequest("התמונה שנשלחה אינה תקינה. אפשר להעלות JPG או PNG בלבד.", { image: "התמונה אינה תקינה." });
    }
    const buffer = Buffer.from(match[2], "base64");
    if (buffer.length > MAX_BYTES) {
        throw badRequest("גודל התמונה יכול להיות עד 2MB.", { image: "גודל התמונה יכול להיות עד 2MB." });
    }
    if (!looksLikeImage(buffer, match[1])) {
        throw badRequest("הקובץ שנשלח אינו תמונה.", { image: "הקובץ שנשלח אינו תמונה." });
    }
    const fileName = `dog-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${match[1] === "png" ? "png" : "jpg"}`;
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    await fs.writeFile(path.join(UPLOAD_DIR, fileName), buffer);
    return `uploads/${fileName}`;
}

// Deletes a photo that was uploaded through the site (the demo photos in images/ are kept)
async function removeUploadedImage(imagePath) {
    if (!imagePath || !imagePath.startsWith("uploads/")) return;
    try {
        await fs.unlink(path.join(UPLOAD_DIR, path.basename(imagePath)));
    } catch (error) {
        // the file is already gone: nothing to do
    }
}

module.exports = { saveDogImage, removeUploadedImage };
