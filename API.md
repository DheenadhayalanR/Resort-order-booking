# API reference

All amounts are integer paise. Staff routes use Authorization: Bearer <JWT>. Socket.IO staff clients connect with auth.token.

## Public

- GET /api/health
- GET /api/config/public → { gstRate }
- GET /api/menu → currently available menu items
- GET /api/categories
- GET /api/tables/public → active table number and QR token (used to select a table on the demo landing page)
- POST /api/orders → { table, qrToken, diningSession, items: [{ itemId, qty }], notes }. Server reads current prices, computes GST and total, and returns the created unpaid order.
- GET /api/orders/:orderId → status lookup for a guest order.
- GET /api/orders/session/:sessionId?table=T01&qr=<token> → previous orders for the verified table and anonymous dining session.

## Staff

- POST /api/auth/login → { email, password }
- GET /api/orders → optional status, table, from, to filters
- PATCH /api/orders/:id/status → { status, reason? } (admin or kitchen; cancellation requires a reason and is written to the audit log)
- GET /api/menu/all, POST /api/menu, PATCH /api/menu/:id, DELETE /api/menu/:id (admin)
- GET /api/tables, POST /api/tables, PATCH /api/tables/:id (admin)
- POST /api/categories (admin)
- GET /api/users, POST /api/users (admin)
- POST /api/payments → { orderId, method } or { orderIds, method } for same-session combined bills (admin or cashier; orders must be served and unpaid)
- GET /api/bills → optional status and query (admin or cashier)
- GET /api/payments (admin or cashier)
- GET /api/reports/summary?from=<ISO date>&to=<ISO date>, GET /api/reports/items?from=<ISO date>&to=<ISO date> (admin)

Socket events: order:new, order:update. Persisted REST state remains authoritative after refresh or reconnection.
