# Saffron Table — Architecture and design system

## Application layout

~~~mermaid
flowchart LR
  Guest[Customer PWA] -->|table QR token + cart| API[Express API]
  Staff[Admin / Kitchen / Cashier] -->|JWT role| API
  API --> DB[(MongoDB)]
  API <--> SIO[Socket.IO]
  SIO --> Staff
  API -->|session order status| Guest
  Admin[QR management] -->|unique table token| Guest
~~~

## Data relationships

~~~mermaid
erDiagram
  USER ||--o{ PAYMENT : collects
  TABLE ||--o{ ORDER : serves
  MENU_ITEM ||--o{ ORDER : snapshots
  ORDER ||--o| PAYMENT : settles
  CATEGORY ||--o{ MENU_ITEM : groups
  USER { ObjectId id string name string email string role }
  TABLE { ObjectId id string number string qrToken boolean active }
  ORDER { ObjectId id string orderId ObjectId tableId string diningSession string status string paymentStatus int total }
  PAYMENT { ObjectId id ObjectId order string method int amount Date paidAt }
~~~

Order line items store the menu name and paise price at order time. Payment is a separate record; an order can be served while its payment status is unpaid. Table QR tokens are random, unique, and verified by the API.

## UI design system

- Palette: forest green #164b3b, warm ivory #f7f8f5, charcoal #181c18, aged gold #bd9652.
- Type: DM Sans for operational UI; Playfair Display for hospitality headlines.
- Surfaces: quiet 1px borders, low shadows, compact dashboard density; generous mobile menu cards.
- Motion: short status and hover transitions; walkthrough motion stops when reduced motion is requested.
- Responsive behavior: phone-first customer flow, scrollable tablet order columns, desktop admin navigation; 3D uses low-power renderer settings and a reduced-motion notice.

## Main routes

- / — restaurant landing and 3D walkthrough
- /menu?table=T01&qr=<token> — guest menu and table session
- /staff — role-based team sign-in and admin workspace
- /kitchen — kitchen order board

## Local services

- Vite client: port 5173
- Express + Socket.IO API: port 4000
- MongoDB: MONGODB_URI
- GST: GST_RATE (percentage, default 5)

See README.md for local setup and API.md for request shapes.
