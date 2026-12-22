# Zahi Rent Cars
Offline rent-a-car business system by Zahi Tech. Separate from Zahi Cars: own database, logins and files.

`npm ci`, `npm run demo` (test data, port 4280), `npm start` (port 4270), `npm test`.
`TEST_DATABASE_URL=postgres://... npm test` runs the tests on a PostgreSQL server and **wipes that database**.

- `server/rules.js` day, rent and balance rules. `server/app.js` API. `server/migrations` database.
- Environment: `DATABASE_URL`, `DATA_DIR`, `PORT`, `HOST`, `TRUST_PROXY`, `DOCUMENT_KEY`, `SETUP_CODE`.
- Pictures and CNIC scans are encrypted on disk. CNIC numbers in the database are not, so protect the `data` folder.

Not built yet: licence keys for selling, public online booking, Android app, SMS.
