# Saffron Table

QR ordering and hotel service dashboard built with React, Express, Socket.IO and MongoDB.

## Run locally

1. Install Node.js 20+ and MongoDB.
2. Run `npm install` at the repository root, then run `npm install` inside both `client` and `server`.
3. Copy `server/.env.example` to `server/.env`; set `MONGODB_URI` and a long random `JWT_SECRET`.
4. Start MongoDB, then run `npm run seed --prefix server` to create sample menu items, tables, categories, and staff accounts.
5. Run `npm run dev` from the root. Restaurant landing: http://localhost:5173. Staff UI: http://localhost:5173/staff. Customer ordering: scan a printed table QR or select a table from the landing page. API: http://localhost:4000.

Demo staff: `admin@saffrontable.test` / `Hotel123!` (change before deployment).

Demo staff accounts use `Hotel123!` with `admin@saffrontable.test`, `meera@saffrontable.test`, and `vikram@saffrontable.test` (administrator, kitchen, and cashier). Change these before deployment.

Each table QR opens `/menu?table=T01` with its table identified. Create and download a separate QR for each table in Table Management. Orders are priced and taxed by the API in paise, stay unpaid until the kitchen marks them served and the cashier records a payment, and are protected by staff roles. Configure the GST rate with `GST_RATE` in the server environment.
