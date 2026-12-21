/* =========================================================
   api.js
   Every call to the Express server goes through this file.
   In Part B these functions simulated a server with
   localStorage; now each one sends a real HTTP request with
   fetch to a route in server/routes. The function names and
   what they return did not change, so the pages work as before.
   ========================================================= */

(function () {
    "use strict";

    /* ---------- errors from the server ---------- */

    // code: a short name the page can check (e.g. "DUPLICATE"); message: Hebrew text for the user
    class ApiError extends Error {
        constructor(code, message, status, fields) {
            super(message);
            this.code = code;
            this.status = status;
            this.fields = fields || {};
        }
    }

    /**
     * Sends one request to the server and returns the JSON answer.
     * - the login cookie is sent automatically (same origin)
     * - an answer with status 4xx / 5xx becomes an ApiError with the server's message
     * - no connection at all becomes a clear "server not reachable" error
     */
    async function request(method, url, body) {
        const options = { method, headers: { Accept: "application/json" }, credentials: "same-origin" };
        if (body !== undefined) {
            options.headers["Content-Type"] = "application/json";
            options.body = JSON.stringify(body);
        }

        let response;
        try {
            response = await fetch(url, options);
        } catch (networkError) {
            throw new ApiError("NETWORK", "אין חיבור לשרת. בדקו שהשרת פועל ונסו שוב.", 0);
        }

        let data = null;
        try {
            data = await response.json();
        } catch (parseError) {
            data = null;   // an empty or non-JSON answer
        }

        if (!response.ok) {
            const error = data && data.error ? data.error : {};
            throw new ApiError(
                error.code || "SERVER_ERROR",
                error.message || "אירעה שגיאה בשרת. נסו שוב בעוד כמה רגעים.",
                response.status,
                error.fields
            );
        }
        return data;
    }

    // Builds "?a=1&b=2" from an object, skipping empty values
    function queryString(params) {
        const search = new URLSearchParams();
        Object.keys(params).forEach((key) => {
            const value = params[key];
            if (value !== undefined && value !== null && value !== "" && value !== false) {
                search.set(key, value === true ? "1" : String(value));
            }
        });
        const text = search.toString();
        return text ? `?${text}` : "";
    }

    /* ---------- users: routes/auth.js and routes/users.js ---------- */

    // GET /api/auth/me - the logged-in user (from the session cookie) or null
    async function getCurrentUser() {
        try {
            return (await request("GET", "/api/auth/me")).user;
        } catch (error) {
            return null;   // the page still opens as a guest if the server did not answer
        }
    }

    // POST /api/auth/login
    async function login(email, password) {
        return (await request("POST", "/api/auth/login", { email, password })).user;
    }

    // POST /api/auth/logout
    async function logout() {
        await request("POST", "/api/auth/logout");
    }

    // POST /api/auth/register (the server also logs the new user in)
    async function register(data) {
        return (await request("POST", "/api/auth/register", data)).user;
    }

    // PUT /api/users/me
    async function updateProfile(data) {
        return (await request("PUT", "/api/users/me", data)).user;
    }

    // PUT /api/users/me/password
    async function changePassword(currentPassword, newPassword) {
        await request("PUT", "/api/users/me/password", { currentPassword, newPassword });
        return true;
    }

    /* ---------- dogs: routes/dogs.js ---------- */

    // GET /api/dogs?city=&sizes=&ages=&gender=&kids=&dogs=&apartment=&sort=
    async function searchDogs(filters) {
        const f = filters || {};
        const params = {
            city: f.city,
            sizes: (f.sizes || []).join(","),
            ages: (f.ages || []).join(","),
            gender: f.gender,
            kids: Boolean(f.kids),
            dogs: Boolean(f.dogs),
            apartment: Boolean(f.apartment),
            sort: f.sort
        };
        return (await request("GET", "/api/dogs" + queryString(params))).dogs;
    }

    // GET /api/dogs/longest-waiting?count=
    async function getLongestWaiting(count) {
        return (await request("GET", "/api/dogs/longest-waiting" + queryString({ count }))).dogs;
    }

    // GET /api/dogs/:id
    async function getDog(dogId) {
        return request("GET", `/api/dogs/${encodeURIComponent(dogId)}`);
    }

    // GET /api/dogs/:id/similar?count=
    async function getSimilarDogs(dogId, count) {
        try {
            return (await request("GET", `/api/dogs/${encodeURIComponent(dogId)}/similar` + queryString({ count }))).dogs;
        } catch (error) {
            return [];   // the similar dogs are extra: without them the page still works
        }
    }

    // POST /api/dogs
    async function createDog(data) {
        return (await request("POST", "/api/dogs", data)).dog;
    }

    // PUT /api/dogs/:id
    async function updateDog(dogId, data) {
        return (await request("PUT", `/api/dogs/${encodeURIComponent(dogId)}`, data)).dog;
    }

    // DELETE /api/dogs/:id
    async function deleteDog(dogId) {
        return request("DELETE", `/api/dogs/${encodeURIComponent(dogId)}`);
    }

    // POST /api/dogs/:id/complete
    async function completeAdoption(dogId) {
        return request("POST", `/api/dogs/${encodeURIComponent(dogId)}/complete`);
    }

    // POST /api/dogs/:id/reopen
    async function reopenDog(dogId) {
        return request("POST", `/api/dogs/${encodeURIComponent(dogId)}/reopen`);
    }

    /* ---------- adoption requests: routes/dogs.js, routes/requests.js ---------- */

    // POST /api/dogs/:id/requests
    async function sendRequest(dogId, message, contactTime) {
        return (await request("POST", `/api/dogs/${encodeURIComponent(dogId)}/requests`, { message, contactTime })).request;
    }

    // GET /api/requests/mine
    async function getMyRequests() {
        return (await request("GET", "/api/requests/mine")).requests;
    }

    // PUT /api/requests/:id/cancel
    async function cancelRequest(requestId) {
        return (await request("PUT", `/api/requests/${encodeURIComponent(requestId)}/cancel`)).request;
    }

    // PUT /api/requests/:id/approve
    async function approveRequest(requestId) {
        return request("PUT", `/api/requests/${encodeURIComponent(requestId)}/approve`);
    }

    // PUT /api/requests/:id/decline
    async function declineRequest(requestId) {
        await request("PUT", `/api/requests/${encodeURIComponent(requestId)}/decline`);
        return true;
    }

    /* ---------- publisher: routes/publisher.js ---------- */

    // GET /api/publisher/dashboard
    async function getPublisherDashboard() {
        return request("GET", "/api/publisher/dashboard");
    }

    window.PawHomeApi = {
        ApiError,
        getCurrentUser, login, logout, register, updateProfile, changePassword,
        searchDogs, getLongestWaiting, getDog, getSimilarDogs, createDog, updateDog, deleteDog,
        sendRequest, getMyRequests, cancelRequest, getPublisherDashboard, approveRequest, declineRequest,
        completeAdoption, reopenDog
    };
})();
