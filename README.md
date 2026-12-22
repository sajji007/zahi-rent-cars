# Zahi Rent Cars (زاہی رینٹ کارز)
Customers ask for a trip with or without driver, car owners in that city send prices, the customer books. By Zahi Tech.

- `src/` rules and database, `web/` screens, `static/` styles, `android/` phone app, `test/` tests.
- `npm run demo` test copy on this computer (port 4380). `npm test` tests. `TEST_URL=... ADMIN_CODE=... npm test` runs them against an empty deployed copy.
- Online: Cloudflare Workers + D1 + KV. `npx wrangler deploy`, or connect this repository in the Cloudflare dashboard (Workers > Create > Import a repository). The database and tables are made on first use. Then open `/setup` with the owner code.
- `manager/` is the older offline system for one rent-a-car business (bookings, agreement, accounts). It comes back later.
