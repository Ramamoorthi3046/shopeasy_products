# ShopEasy

A **product catalogue platform**: a Node.js / Express REST API with a MySQL database, and a React
single-page app that serves a customer storefront, a product detail page, a shopping cart and an
administrative dashboard.

The aim is a project that is easy to read end to end: a flat backend where each route file shows
every step a request goes through, one small data layer on the frontend, a relational schema with
real constraints, and server-side validation that does not trust the browser.

|                     |                                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| **Runtime**         | Node.js 18+ · ESM everywhere (no transpiler on the server) · two apps, `backend` and `frontend`                                       |
| **API**             | Express 4 · REST under `/api` · one response envelope `{ status, message, data }` · CORS                                              |
| **Data access**     | MySQL 8 (InnoDB, utf8mb4) through Sequelize 6 and `mysql2` · foreign keys with `RESTRICT` · case-insensitive unique names             |
| **Auth & security** | JWT (Bearer header) · bcrypt password hashes · roles `admin` / `customer` · server-side validation · image content check              |
| **Frontend**        | React 18 · Vite 6 · React Router 7 · axios · plain context for session and cart                                                       |
| **Styling**         | Hand-written CSS with design tokens ("Ink & Gold") — no UI kit, no CDN                                                                |
| **Uploads**         | multer: UUID file names, 5 MB limit, image types only, first-bytes check, old files removed on replace and delete                     |
| **Verification**    | API and browser checks were run against a live MySQL while building (see [Testing and verification](#testing-and-verification))       |

---

## Contents

- [Architecture](#architecture)
- [Features](#features)
- [Screenshots](#screenshots)
- [Quick start — Linux / macOS](#quick-start--linux--macos)
- [Quick start — Windows](#quick-start--windows)
- [Environment variables](#environment-variables)
- [Demo accounts and the admin dashboard](#demo-accounts-and-the-admin-dashboard)
- [API reference](#api-reference)
- [SKU generation](#sku-generation)
- [Validation and upload rules](#validation-and-upload-rules)
- [Scripts and commands](#scripts-and-commands)
- [Project structure](#project-structure)
- [Testing and verification](#testing-and-verification)
- [Limitations and intentional exclusions](#limitations-and-intentional-exclusions)
- [Troubleshooting](#troubleshooting)
- [Documentation](#documentation)
- [Project status](#project-status)

---

## Architecture

```mermaid
flowchart LR
  subgraph Browser
    SPA["React 18 SPA<br/>storefront · cart · /admin"]
    LS[("localStorage<br/>JWT · cart")]
  end

  subgraph API["Express 4 API (/api)"]
    MW["cors · json · auth · upload<br/>validate · error handler"]
    CTRL["controllers<br/>auth · products · brands · categories"]
    ORM["Sequelize models"]
  end

  DB[("MySQL 8")]
  FS[("backend/uploads/images")]

  SPA <--> LS
  SPA -- "axios · Bearer JWT" --> MW
  MW --> CTRL --> ORM --> DB
  CTRL --> FS
```

- **Flat backend.** `backend/` has one folder per job: `config`, `models`, `controllers`,
  `routes`, `middleware`. `routes/index.js` is the only file that knows the URL layout, and each
  route file lists its steps, for example
  `router.post('/', protect, adminOnly, uploadImage.single('imageFile'), checkImage, validateNewProduct, createProduct)`.
- **Checks before the controller.** `middleware/validate.js` validates and cleans `req.body`;
  controllers only do the database work. Every error ends up in one `errorHandler` that also
  deletes an image that was uploaded for a failed request.
- **One data layer in the SPA.** Every request goes through a single `Axios({...})` helper, with
  the URLs in one map (`constants/config.js`) and plain async functions in `hooks/*apihooks.jsx`.
- **The URL is the filter state.** Search, brand, category, price range and sort are mirrored in
  the address bar, so a shared link reproduces the view and "Back to results" keeps it.

Full write-up, request lifecycle and the data model:
**[`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md)**.

## Features

**Storefront** (`/`)

- Responsive product grid with image, title, brand, price and stock badge. A card opens the
  product detail page.
- Filters: brand and category (with counts), price range, search by name or SKU, and sort
  (newest, price low to high, price high to low, name).
- **Debounced search** (one second after you stop typing) and **infinite scroll** (6 products per
  page, the next page loads as you reach the bottom).
- The whole filter set is stored in the URL: shareable links, and Back from a product returns to
  the same filtered grid.
- Product detail (`/product/:id`): image, description, price, stock status, brand, category, SKU.
- Loading, empty and error states; layout works down to 390 px.

**Shopping cart** (`/cart`)

- Add to cart on cards and on the detail page (with a quantity), a navbar badge, and a cart page
  with quantity steppers, remove, clear (with confirmation) and a subtotal.
- Quantities can never exceed stock. The cart lives in the browser (`localStorage`, shared by tabs)
  and is re-checked against the API when the cart page opens: changed prices, reduced stock and
  removed products are corrected and explained.

**Admin dashboard** (`/admin`, admin role only)

- Product form: name, brand and category dropdowns (with quick add), price, stock, description,
  active flag and an image with **live preview**.
- Management table: thumbnail, title, SKU, brand, category, price, inventory status, status,
  edit and delete.
- Edit, including replacing the image. Delete asks for confirmation and the row disappears at
  once (restored if the server refuses). No page reloads.
- A **unique SKU** is generated on the server for every new product.
- Brands and categories: add, rename, delete. Deleting one that products still use is refused.

**Platform**

- REST API: products (list, one, create, update with PUT or PATCH, delete), facets, brands and
  categories (CRUD), signup, login and "who am I".
- Server-side validation: required fields, numeric price, image type, maximum file size, with a
  per-field `errors` list in the `400` response.
- Role-based access: public browsing, signed-in cart, admin-only catalogue changes. Signup always
  creates a customer.
- `npm run seed` creates demo data: an admin, 4 brands, 4 categories and 10 products with
  generated images (safe to run again).

## Screenshots

Captured from the running app with a headless browser, using the seeded demo catalogue.

|                                                                          |                                                                               |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| ![Storefront, desktop](docs/assets/screenshots/storefront-desktop.png)   | ![Product detail](docs/assets/screenshots/product-detail.png)                 |
| **Storefront** — filters, search, sort, grid                             | **Product detail** — price, stock, SKU, add to cart                           |
| ![Shopping cart](docs/assets/screenshots/cart.png)                       | ![Admin products](docs/assets/screenshots/admin-products.png)                 |
| **Cart** — steppers, remove, subtotal                                    | **Admin products** — management table                                         |
| ![Admin product form](docs/assets/screenshots/admin-product-form.png)    | ![Admin brands](docs/assets/screenshots/admin-brands.png)                     |
| **Admin product form** — dropdowns and live image preview                | **Admin brands** — add, rename, delete                                        |

Mobile layout, sign-in and categories:

|                                                                          |                                                                               |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| ![Storefront, mobile](docs/assets/screenshots/storefront-mobile.png)     | ![Login](docs/assets/screenshots/login.png)                                   |
| **Storefront, 390 px** — collapsible filters                             | **Sign in**                                                                   |
| ![Admin categories](docs/assets/screenshots/admin-categories.png)        |                                                                               |
| **Admin categories**                                                     |                                                                               |

Index of every screenshot: [`docs/README.md`](docs/README.md#3-screenshots).

---

## Quick start — Linux / macOS

### 0. Prerequisites

| Requirement   | Notes                                                    |
| ------------- | -------------------------------------------------------- |
| **Node.js 18 or newer** | `node -v`. npm ships with Node.                |
| **MySQL 8**   | Running locally. `mysql --version`                       |

### 1. Create the database (once)

The app never creates the database for you:

```bash
mysql -u root -p -e "CREATE DATABASE shopeasy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
```

### 2. Install and configure

```bash
git clone <your-repo-url> shopeasy
cd shopeasy

# backend/.env and frontend/.env are already included. Edit DB_USER / DB_PASS in backend/.env if your MySQL login is not root with no password.

npm run install:all                      # installs backend and frontend packages
npm run seed                             # admin, brands, categories, 10 products
```

### 3. Run it (two terminals)

```bash
npm run backend       # API on http://localhost:5000  (prints "MySQL connected")
npm run frontend      # app on http://localhost:5173
```

Check the API: `curl http://localhost:5000/api/health` returns `{"status":true,"message":"ok"}`.

Open <http://localhost:5173>. For the admin dashboard, see
[Demo accounts and the admin dashboard](#demo-accounts-and-the-admin-dashboard).

> The tables are created automatically when the server starts (`sequelize.sync()`). Prefer plain
> SQL? Run `mysql -u root -p shopeasy < backend/schema.sql` instead.

## Quick start — Windows

Native Windows setup. No Docker and no WSL are needed. Every project command is plain Node
behind npm, so the same `npm run ...` commands work in PowerShell, `cmd` and bash.

1. Install **Node.js 18+** (nodejs.org) and **MySQL 8** (the official *MySQL Installer*, "Server only"
   is enough, default port `3306`).
2. Make sure the MySQL service is running:

   ```powershell
   Get-Service -Name 'MySQL80'
   Start-Service -Name 'MySQL80'      # elevated PowerShell, only if it is stopped
   ```

3. Create the database, copy the settings files and install:

   ```powershell
   mysql -u root -p -e "CREATE DATABASE shopeasy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

   git clone <your-repo-url> shopeasy
   cd shopeasy
   # backend\.env and frontend\.env are already included. Edit DB_USER / DB_PASS in backend\.env if needed.

   npm run install:all
   npm run seed
   ```

4. Run it in two terminals: `npm run backend` and `npm run frontend`.

> The Windows steps were written to use only cross-platform commands, but they have **not been run
> on Windows** by the author.

---

## Environment variables

**Backend (`backend/.env`)**

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `5000` | API port |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_NAME` | required | Database name (`shopeasy`) |
| `DB_USER` | required | MySQL user |
| `DB_PASS` | empty | MySQL password |
| `JWT_SECRET` | required | Signing key. Use a long random value. |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `SEED_ADMIN_PASSWORD` | `Admin@123` | Password of the admin created by `npm run seed` |

**Frontend (`frontend/.env`)**

| Variable | Default | Meaning |
|---|---|---|
| `VITE_API_URL` | `http://localhost:5000/api` | Backend base URL. Image URLs are built from its origin. |

Ready-to-run `.env` files are committed for this assessment, so you can skip the "copy the template"
step. The only thing you may need to change is `DB_USER` / `DB_PASS` in `backend/.env` (they default
to `root` with an empty password: use your own local MySQL login). `JWT_SECRET` is a demo value;
use a long random string anywhere real.

## Demo accounts and the admin dashboard

| Role | Email | Password |
|---|---|---|
| Admin | `admin@shopeasy.com` | `Admin@123` |

Created by `npm run seed`. **Demo use only**: set `SEED_ADMIN_PASSWORD` for anything real.

**How to open the dashboard:** go to <http://localhost:5173/login>, sign in with the admin
account and you land on `/admin`. A **Dashboard** link also appears in the navbar. Accounts
created on the Sign up page are always customers and see "Admins only" on `/admin`. To make an
existing user an admin:

```sql
UPDATE users SET role = 'admin' WHERE email = 'you@example.com';
```

Then sign out and back in.

## API reference

Base URL `http://localhost:5000/api`. Every response is `{ status, message, data? }`. Validation
errors (`400`) also carry `errors: [{ field, message }]`.

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | `/health` | public | |
| POST | `/auth/signup` | public | `{name,email,password}`, returns `{token,user}` (201) |
| POST | `/auth/login` | public | `{email,password}`, returns `{token,user}` |
| GET | `/auth/me` | user | |
| GET | `/products` | public | Query: `search, brand, category, minPrice, maxPrice, sort (newest, price-asc, price-desc, name), page, limit (max 50), status`. Returns `{items,page,pages,total}`. Public callers see only active products. Admins may pass `status=all` or `inactive`. |
| GET | `/products/facets` | public | Brand and category counts (active products only) plus the catalogue price `min` / `max`. Feeds the filter sidebar. |
| GET | `/products/:id` | public | Inactive products return 404 for non-admins |
| POST | `/products` | admin | `multipart/form-data`, image field `imageFile`. Generates the SKU. |
| PUT / PATCH | `/products/:id` | admin | Multipart, every field optional. The SKU never changes. |
| DELETE | `/products/:id` | admin | Removes the row and the image file |
| GET | `/brands`, `/categories` | public | Sorted by name |
| POST | `/brands`, `/categories` | admin | `{name}` |
| PUT | `/brands/:id`, `/categories/:id` | admin | `{name}` |
| DELETE | `/brands/:id`, `/categories/:id` | admin | 409 if products still use it |

Status codes: 200, 201, 400 (validation), 401, 403, 404, 409 (duplicate or in use), 413 (file too
large), 415 (bad file type).

**Example: log in, then create a product**

```bash
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@shopeasy.com","password":"Admin@123"}' | node -pe 'JSON.parse(require("fs").readFileSync(0)).data.token')

curl -X POST http://localhost:5000/api/products \
  -H "Authorization: Bearer $TOKEN" \
  -F name='Air Zoom Pegasus' \
  -F description='Responsive everyday running shoe' \
  -F price=11495.50 \
  -F stock=20 \
  -F brand_id=1 \
  -F category_id=1 \
  -F is_active=true \
  -F imageFile=@./shoe.jpg
```

The response contains the new product, including its generated `sku`.

## SKU generation

Format: `{BRAND3}-{CATEGORY3}-{NAME3}-{RANDOM6}`, for example `NIK-SHO-AIR-7F3K9Q`.

- The three prefixes are the first 3 letters or digits of the brand, category and product name,
  uppercased and padded with `X`.
- `RANDOM6` is 6 characters from `crypto.randomBytes`, using an alphabet without `0`, `O`, `1`
  and `I`.
- Uniqueness comes from the database `UNIQUE` index. If an insert collides on `sku`, the server
  draws a new random part and retries, up to 5 times.
- The SKU is created on the server when the product is created, and it cannot be changed afterwards.

## Validation and upload rules

- **Product:** name 2 to 150 characters. Description required. Price is a number of 0 or more with
  at most 2 decimals (up to 8 digits before the point). Stock is a whole number of 0 or more
  (empty means 0). `brand_id` and `category_id` must exist. `is_active` is true or false.
- **Image:** required when creating, optional when editing. JPEG, PNG, GIF or WebP only. Maximum
  5 MB. One file. The file's real content is checked, not just its declared type. If anything
  fails, the uploaded file is deleted again.
- **Brand and category:** name 2 to 60 characters, unique ignoring case (409 on duplicates).
- **Auth:** valid email. On signup only, the password needs 8 or more characters with upper case,
  lower case and a number.

## Scripts and commands

### First-time setup (once)

| Where | Command | What it does |
|---|---|---|
| anywhere | `mysql -u root -p -e "CREATE DATABASE shopeasy CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"` | Creates the empty database |
| `backend/` | `cp .env.example .env` | Creates your settings file (then edit `DB_USER`, `DB_PASS`, `JWT_SECRET`) |
| `frontend/` | `cp .env.example .env` | Creates the frontend settings file |
| project folder | `npm run install:all` | Installs backend and frontend packages |
| project folder | `npm run seed` | Creates the admin user, brands, categories and 10 sample products |

### Every day

| Where | Command | What it does |
|---|---|---|
| project folder | `npm run backend` | Backend with auto-reload on http://localhost:5000 |
| project folder | `npm run frontend` | Frontend on http://localhost:5173 |

### Other shortcuts and per-folder scripts

| Command | Same as | What it does |
|---|---|---|
| `npm run backend:start` | `cd backend && npm start` | Backend without auto-reload |
| `npm run build` | `cd frontend && npm run build` | Production build into `frontend/dist/` |
| `npm run preview` | `cd frontend && npm run preview` | Serve the production build on 5173 |
| `npm run dev` / `npm start` / `npm run seed` | inside `backend/` | Auto-reload, normal start, seed |
| `npm run dev` / `npm run build` / `npm run preview` | inside `frontend/` | Dev server, build, preview |

The backend reads `backend/.env` from the folder it is started in, so use the shortcuts above (or
`cd backend`) to start it.

### Handy checks and database commands

| Command | What it does |
|---|---|
| `curl http://localhost:5000/api/health` | Is the API up? |
| `mysql -u root -p shopeasy < backend/schema.sql` | Create the tables by SQL instead of `sync()` |
| `mysql -u root -p shopeasy -e "SHOW TABLES;"` | List the tables |
| `mysql -u root -p shopeasy -e "SELECT id, name, sku, price, stock FROM products;"` | See the products |
| `mysql -u root -p shopeasy -e "SELECT email, role FROM users;"` | See the users and roles |
| `mysql -u root -p -e "DROP DATABASE shopeasy;"` | Delete everything (then create it again and seed) |

## Project structure

```
shopeasy/
├── README.md
├── package.json               shortcuts: install:all, seed, backend, frontend, build, preview
├── docs/                      index, architecture, screenshots, summaries
├── backend/
│   ├── server.js              app setup, routes, error handlers, DB connect, listen
│   ├── schema.sql             same tables as sequelize.sync(), for manual setup
│   ├── .env.example
│   ├── config/db.js           MySQL connection
│   ├── models/                User, Brand, Category, Product, index (relations)
│   ├── controllers/           auth, product, brand, category
│   ├── routes/                index (mounts all), auth, product, brand, category
│   ├── middleware/            auth, validate, upload, error
│   ├── seed/                  seed.js, pngPlaceholder.js
│   └── uploads/images/        uploaded files (git-ignored)
└── frontend/
    ├── .env.example
    ├── vite.config.js         port 5173
    └── src/
        ├── api/               axios.js (the Axios helper)
        ├── constants/         config.js (URL map), validations.js
        ├── hooks/             product, user, brand and category API functions
        ├── context/           AuthContext, CartContext, ToastContext
        ├── components/        Navbar, ProductCard, FilterSidebar, ImageUploader, ...
        ├── pages/             Storefront, ProductDetail, Cart, Login, Signup, admin/*
        └── utils/             format, stockStatus, getImageUrl
```

One line per file: [`docs/FILE_GUIDE.md`](docs/FILE_GUIDE.md).

## Testing and verification

Stated plainly, because it matters:

- **No automated test suite is committed.** The project was checked with throwaway scripts that
  were not kept in the repository.
- **Executed while building** (against a live MySQL 8, with the app running):
  - a 77-check API run covering auth and roles, every product, brand and category endpoint,
    filters, sorting, pagination, validation errors, upload rejections (`415`, `413`, fake image
    content) and image file cleanup — all passed;
  - a headless-browser run through the storefront, filters, search, detail page, cart, login,
    session restore, a `401` logout, and the admin create / edit / delete and brand / category
    flows — 27 of 28 passed, the 28th being a mistake in the test, not the app;
  - `npm run build` for the frontend.
- **Not verified:** Windows, macOS, browsers other than Chrome, and any deployment setup. There is
  no CI workflow, so nothing runs automatically on push.

Details: [`docs/CHANGES_AND_STATUS.md`](docs/CHANGES_AND_STATUS.md).

## Limitations and intentional exclusions

These are **scope decisions**, not defects.

- **No checkout, payment or orders.** The cart is client-side only; there is no orders table or API.
- **JWT in `localStorage`.** Simple, but an XSS bug could expose it. A httpOnly cookie with CSRF
  protection would be stronger.
- **CORS is open and there is no rate limiting or security-header middleware.** Fine for local
  use; add `express-rate-limit`, `helmet` and an exact CORS origin before any public deployment.
- **Images live on local disk.** A cloud store would be needed for several servers.
- **Hard delete** for products; `is_active` is the reversible "hide" option.
- **`sequelize.sync()` never alters existing tables.** After a model change, update the table by
  hand or recreate the database. A migration tool would replace this in production.
- **No UI to manage user roles.** Promote a user with the SQL shown above.
- **Demo settings only.** The committed `.env` files hold demo values (no real password). For a real deployment, keep `.env` out of git and use a random `JWT_SECRET`.
  The demo admin password is public by design: change it or do not seed in any real environment.

## Troubleshooting

| Symptom | Fix |
|---|---|
| `Failed to start API: connect ECONNREFUSED` | Start the MySQL server (`sudo systemctl start mysql`). Check `DB_HOST` and `DB_PORT`. |
| `Access denied for user ...` | Fix `DB_USER` and `DB_PASS` in `backend/.env`. |
| `Unknown database` or `Access denied ... to database` | Create the database (see Quick start) and check `DB_NAME`. |
| `caching_sha2_password ... RSA public key` | Handled in `backend/config/db.js` (`allowPublicKeyRetrieval`). Update the backend code and restart. |
| `JWT_SECRET is missing` | Run `cp .env.example .env` in `backend/` and fill it in. Start the backend from inside `backend/` (the `npm run backend` shortcut does). |
| `Port 5000 is already in use` | Change `PORT` in `backend/.env` and `VITE_API_URL` in `frontend/.env`. |
| Vite says port 5173 is in use | Stop the other process. The port is fixed on purpose. |
| Uploads fail with a permission error | Make sure `backend/uploads/images/` is writable by the user running Node. |
| Images do not show on the storefront | `VITE_API_URL` must point at the running API. Its origin serves `/uploads`. |
| A model changed but the table did not | `sync()` never alters existing tables. Update the table yourself or recreate the database. |
| "Admins only" on `/admin` | You are signed in as a customer. Use the admin account, or promote the user with the SQL above. |

## Documentation

| Document | Contents |
|---|---|
| [`docs/README.md`](docs/README.md) | Index and reading order for everything below |
| [`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md) | System diagram, repository layout, request lifecycle, data model (ER diagram), client state and URL, uploads, configuration, decisions |
| [`docs/PROJECT_SUMMARY.md`](docs/PROJECT_SUMMARY.md) | What the app does, key flows, security model, tech choices |
| [`docs/FILE_GUIDE.md`](docs/FILE_GUIDE.md) | One line per file |
| [`docs/CHANGES_AND_STATUS.md`](docs/CHANGES_AND_STATUS.md) | What changed, verification status, trade-offs, what was not built |

## Project status

|                                   |                                                                                                                              |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| **Implemented scope**             | Complete: admin dashboard (products, brands, categories, image upload, unique SKU), storefront with filters, detail page, cart, REST API, MySQL schema, validation |
| **Not implemented (by decision)** | Checkout, payment, orders, role-management UI                                                                                |
| **Verification**                  | API and browser checks were run while building; no automated suite or CI is committed — see [Testing and verification](#testing-and-verification) |
| **Intended use**                  | Assessment and portfolio project, and a readable base to extend. Not a production deployment out of the box: open CORS, no rate limiting, JWT in `localStorage` |
