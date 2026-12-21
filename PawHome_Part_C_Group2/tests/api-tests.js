/* =========================================================
   tests/api-tests.js
   Sends real HTTP requests to the running server and checks
   the answers (the four test scenarios of the report, and a
   few more). Run the server first (npm start), then in a
   second terminal: npm test
   The tests change the demo data, so run "npm run db:setup"
   before them to start from the original data.
   ========================================================= */

const BASE = process.env.TEST_URL || "http://localhost:3000";
let passed = 0;
let failed = 0;

// A tiny client that keeps the login cookie between requests, like a browser
function client() {
    let cookie = "";
    return async function send(method, path, body) {
        const response = await fetch(BASE + path, {
            method,
            headers: Object.assign({ "Content-Type": "application/json" }, cookie ? { Cookie: cookie } : {}),
            body: body === undefined ? undefined : (typeof body === "string" ? body : JSON.stringify(body))
        });
        const setCookie = response.headers.get("set-cookie");
        if (setCookie) cookie = setCookie.split(";")[0];
        let data = null;
        try { data = await response.json(); } catch (error) { data = null; }
        return { status: response.status, data };
    };
}

function check(name, sent, expected, result, ok) {
    const actual = `${result.status} ${result.data && result.data.error ? result.data.error.code + ": " + result.data.error.message : "OK"}`;
    console.log(`\n${ok ? "PASS" : "FAIL"}  ${name}`);
    console.log(`      sent:     ${sent}`);
    console.log(`      expected: ${expected}`);
    console.log(`      actual:   ${actual}`);
    if (ok) passed++; else failed++;
}

async function run() {
    const adopter = client();
    const publisher = client();
    const guest = client();
    await adopter("POST", "/api/auth/login", { email: "adopter@pawhome.co.il", password: "Adopt1234" });
    await publisher("POST", "/api/auth/login", { email: "friends4@pawhome.co.il", password: "Paws1234" });

    // ---------- 1. a valid request that succeeds ----------
    const message = "שלום, אנחנו גרים בדירה עם מרפסת גדולה ונשמח מאוד להכיר את רוקי.";
    let r = await adopter("POST", "/api/dogs/5/requests", { message, contactTime: "evening" });
    check("1. valid adoption request", 'POST /api/dogs/5/requests {message: 63 chars, contactTime: "evening"}',
        "201 Created, the request is saved with status pending", r,
        r.status === 201 && r.data.request.status === "pending");

    // ---------- 2. missing / wrong data, sent without the browser form ----------
    r = await adopter("POST", "/api/dogs/9/requests", { message: "hi", contactTime: "night" });
    check("2a. invalid data sent directly to the server (bypassing the form)",
        'POST /api/dogs/9/requests {message: "hi", contactTime: "night"}',
        "400, nothing is saved, both fields are listed", r,
        r.status === 400 && r.data.error.fields.message && r.data.error.fields.contactTime);

    r = await guest("POST", "/api/auth/register", { type: "admin", name: "x", email: "not-an-email", phone: "123", city: "Paris", password: "123" });
    check("2b. sign up with wrong values", 'POST /api/auth/register {type: "admin", email: "not-an-email", phone: "123", ...}',
        "400 with an error for every invalid field", r,
        r.status === 400 && r.data.error.fields.type);

    r = await guest("POST", "/api/auth/register", "{broken json");
    check("2c. broken JSON", "POST /api/auth/register  body: {broken json", "400, a clear message (no stack trace)", r,
        r.status === 400 && !JSON.stringify(r.data).includes("at "));

    // ---------- 3. data that does not exist ----------
    r = await guest("GET", "/api/dogs/9999");
    check("3a. a dog that does not exist", "GET /api/dogs/9999", "404 NOT_FOUND", r, r.status === 404);

    r = await publisher("PUT", "/api/requests/9999/approve");
    check("3b. approving a request that does not exist", "PUT /api/requests/9999/approve", "404 NOT_FOUND", r, r.status === 404);

    r = await guest("GET", "/api/dogs/abc");
    check("3c. an id that is not a number", "GET /api/dogs/abc", "400 INVALID", r, r.status === 400);

    // ---------- 4. edge cases of the app ----------
    r = await adopter("POST", "/api/dogs/5/requests", { message, contactTime: "evening" });
    check("4a. the same adopter asks for the same dog twice", "POST /api/dogs/5/requests (again)",
        "409 DUPLICATE, only one pending request is kept", r, r.status === 409 && r.data.error.code === "DUPLICATE");

    r = await adopter("POST", "/api/dogs/7/requests", { message, contactTime: "morning" });
    check("4b. a request for a dog that is in an adoption process", "POST /api/dogs/7/requests (dog 7 is inProcess)",
        "409 DOG_IN_PROCESS", r, r.status === 409 && r.data.error.code === "DOG_IN_PROCESS");

    r = await adopter("POST", "/api/dogs", { name: "Test" });
    check("4c. an adopter tries to publish a dog", "POST /api/dogs as an adopter", "403 FORBIDDEN", r, r.status === 403);

    r = await guest("POST", "/api/auth/login", { email: "' OR '1'='1", password: "' OR '1'='1" });
    check("4d. SQL injection in the login form", `POST /api/auth/login {email: "' OR '1'='1", password: "' OR '1'='1"}`,
        "401, the text is only a value in a parameterized query", r, r.status === 401);

    r = await guest("GET", "/api/dogs?city=" + encodeURIComponent("' OR 1=1 --"));
    const all = await guest("GET", "/api/dogs");
    check("4e. SQL injection in a search filter", "GET /api/dogs?city=' OR 1=1 --",
        "200, the value is not in the city list and is ignored", r,
        r.status === 200 && r.data.total === all.data.total);

    // the edge case from the Part B feedback: deleting a dog that is in an adoption process
    r = await publisher("DELETE", "/api/dogs/25");
    const mine = await adopter("GET", "/api/requests/mine");
    const nala = mine.data.requests.find((request) => request.dogName === "נלה");
    check("4f. deleting a dog that is in an adoption process", "DELETE /api/dogs/25 (dog 25 is inProcess), then GET /api/requests/mine as the adopter",
        '200; the approved request becomes "dogRemoved" and keeps the dog name', r,
        r.status === 200 && nala && nala.status === "dogRemoved" && nala.dog === null);
    console.log(`      adopter now sees: status=${nala && nala.status}, dogName=${nala && nala.dogName}, dog=${nala && nala.dog}`);

    console.log(`\n${passed} passed, ${failed} failed`);
    process.exit(failed ? 1 : 0);
}

run().catch((error) => {
    console.error("Could not run the tests. Is the server running? (npm start)", error.message);
    process.exit(1);
});
