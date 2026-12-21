# PawHome: installation and running

PawHome is a dog adoption web app (Web course project, group 2):
Noy Dadon, Noam Barak, Shahar Matalon.

The app has three parts:

* **public/**: the client (HTML, CSS and JavaScript from Part B)
* **server/**: the server (Node.js and Express)
* **database/**: the MySQL database (tables and demo data)

## What you need

* Node.js 18 or newer: https://nodejs.org
* MySQL Server 8 (MariaDB 10.6 or newer also works), running on your computer

## Installation (one time)

1. Unzip the project and open the folder **PawHome_Part_C_Group2** in VS Code.
2. Open a terminal in this folder and install the packages:

   ```
   npm install
   ```

3. Create the settings file: copy **.env.example** to a new file named **.env**
   and fill in your MySQL user and password:

   ```
   DB_USER=root
   DB_PASSWORD=your MySQL password
   SESSION_SECRET=any long random text
   ```

   The .env file holds passwords, so it is not part of the submission.

4. Create the database, the tables and the demo data:

   ```
   npm run db:setup
   ```

   (Another option: in MySQL Workbench, open and run **database/schema.sql**,
   and then **database/seed.sql**.)

## Running

```
npm start
```

Then open http://localhost:3000 in the browser.
To stop the server, press Ctrl+C in the terminal.

## Demo users

| Type | Email | Password |
|---|---|---|
| Adopter | adopter@pawhome.co.il | Adopt1234 |
| Publisher (organization) | friends4@pawhome.co.il | Paws1234 |
| Publisher (organization) | negev@pawhome.co.il | Negev1234 |
| Adopter | dani.katz@pawhome.co.il | Dani1234 |

The login page also has "fill in" buttons for the first two users.

## Server tests

With the server running, open a second terminal and run:

```
npm run db:setup
npm test
```

The tests send real HTTP requests to the server (valid input, missing and
wrong input, data that does not exist, and edge cases of the app) and
print the expected and the actual result of each one.

## Back to the original demo data

```
npm run db:setup
```

This deletes the tables and creates them again with the demo data.

## Common problems

| Message | What to do |
|---|---|
| `Could not connect to MySQL` | Check that MySQL is running and that DB_USER and DB_PASSWORD in .env are correct. |
| `Unknown database 'pawhome'` | Run `npm run db:setup`. |
| `EADDRINUSE: address already in use :::3000` | The server is already running in another terminal, or change PORT in .env. |
| The site opens but nothing loads | Open the site through http://localhost:3000, not by double clicking the HTML file. |

## Project structure

```
PawHome_Part_C_Group2/
├── package.json          dependencies and npm scripts
├── .env.example          settings template (copy to .env)
├── README.md             this file
├── database/
│   ├── schema.sql        creates the database and the 3 tables
│   ├── seed.sql          demo data
│   └── setup.js          runs both files (npm run db:setup)
├── server/
│   ├── server.js         Express app: static files, session, routes
│   ├── db.js             MySQL connection pool, query(), transaction()
│   ├── validation.js     server side checks of every input
│   ├── errors.js         HttpError (status + code + message)
│   ├── images.js         saves uploaded dog photos to public/uploads
│   ├── middleware/
│   │   ├── auth.js       who is logged in, requireUser(type)
│   │   └── errors.js     404 for unknown routes, safe error answers
│   ├── models/           all the SQL, one file per table
│   │   ├── userModel.js
│   │   ├── dogModel.js
│   │   └── requestModel.js
│   └── routes/           the API, one file per subject
│       ├── auth.js       /api/auth
│       ├── users.js      /api/users
│       ├── dogs.js       /api/dogs
│       ├── requests.js   /api/requests
│       └── publisher.js  /api/publisher
├── tests/
│   └── api-tests.js      the server tests (npm test)
└── public/               the client
    ├── *.html            the pages
    ├── css/style.css
    ├── js/               page scripts; api.js sends the requests to the server
    ├── images/           logo and demo dog photos
    └── uploads/          photos that publishers upload
```
