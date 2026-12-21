/* =========================================================
   data.js
   The fixed lists of the site (cities) and the Hebrew labels
   for every value that is stored in English in the database.
   The demo data that lived here in Part B moved to the MySQL
   database (database/seed.sql).
   ========================================================= */

(function () {
    "use strict";

    // Fixed lists used by every form (no free text for these fields)
    const CITIES = [
        "באר שבע", "אופקים", "עומר", "להבים", "מיתר",
        "אשדוד", "ראשון לציון", "תל אביב", "ירושלים", "חיפה"
    ];

    const LABELS = {
        size: { small: "קטן", medium: "בינוני", large: "גדול" },
        gender: { male: "זכר", female: "נקבה" },
        energy: { low: "נמוכה", medium: "בינונית", high: "גבוהה" },
        homeType: { apartment: "דירה", house: "בית עם חצר" },
        hoursAway: { upTo4: "עד 4 שעות", "4to8": "4 עד 8 שעות", over8: "יותר מ־8 שעות" },
        contactTime: { morning: "בוקר", afternoon: "צהריים", evening: "ערב" },
        publisherKind: { org: "עמותה", private: "אדם פרטי" },
        requestStatus: { pending: "ממתינה", approved: "אושרה, בתהליך אימוץ", adopted: "האימוץ הושלם",
                         notCompleted: "האימוץ לא יצא לפועל", declined: "נדחתה", cancelled: "בוטלה",
                         dogRemoved: "המודעה הוסרה" },
        // available: open for requests; inProcess: a request was approved and the sides are meeting;
        // closed: the adoption was completed (shown as "אומץ")
        dogStatus: { available: "זמין לאימוץ", inProcess: "בתהליך אימוץ", closed: "אומץ" },
        ageGroup: { puppy: "גור", young: "צעיר", adult: "בוגר", senior: "מבוגר" }
    };

    const PawHomeData = { CITIES, LABELS };

    // Shared with the Node.js server, which checks the same fixed lists
    if (typeof module !== "undefined" && module.exports) {
        module.exports = PawHomeData;
    } else {
        window.PawHomeData = PawHomeData;
    }
})();
