# Architecture

> **Status of this document.** Written from the code as it stands today (routes, middleware,
> models, controllers, contexts, pages). It describes the implementation, not test results. For
> what was actually executed, see [`../CHANGES_AND_STATUS.md`](../CHANGES_AND_STATUS.md).

---

## 1. Shape of the system

One REST API, one single-page app, one repository. No microservices, no message broker, no
server-side rendering, no container requirement.

```mermaid
flowchart LR
  subgraph Browser
    SPA["React 18 SPA<br/>storefront · cart · /admin"]
    LS[("localStorage<br/>JWT · cart")]
  end

  subgraph Node["Node.js 18+ process (backend/server.js)"]
    EXP["Express 4 app<br/>/api"]
    MW["middleware<br/>cors · json · auth · upload<br/>validate · error handler"]
    CTRL["controllers<br/>auth · products · brands · categories"]
    ORM["Sequelize models<br/>User · Brand · Category · Product"]
  end

  subgraph Storage
    DB[("MySQL 8<br/>InnoDB · utf8mb4")]
    FS[("backend/uploads/images<br/>product images")]
  end

  SPA <--> LS
  SPA -- "axios · Bearer JWT<br/>{status, message, data}" --> EXP
  EXP --> MW --> CTRL --> ORM --> DB
  CTRL --> FS
  EXP -- "/uploads (static)" --> SPA
```

Two facts explain most of the design decisions:

1. **The backend is a flat, readable layout.** One folder per job (`config`, `models`,
   `controllers`, `routes`, `middleware`). A route file lists every step a request goes through,
   so you can read the pipeline without opening anything else.
2. **The frontend talks to one helper.** Every request goes through `Axios({ method, url, ... })`
   in `frontend/src/api/axios.js`, with the URLs in one map (`backendroutes`) and plain async
   functions in `hooks/*apihooks.jsx`. Pages load data with `useEffect` and `try/catch/finally`.

---

## 2. Repository layout

```
shopeasy/                      two apps and the docs
├── package.json               shortcuts: install:all, seed, backend, frontend, build, preview
├── README.md
├── docs/
│   ├── README.md              documentation index
│   ├── architecture/ARCHITECTURE.md
│   ├── assets/screenshots/    PNGs used by the README
│   ├── PROJECT_SUMMARY.md     what it does, key flows, security model
│   ├── FILE_GUIDE.md          one line per file
│   └── CHANGES_AND_STATUS.md  what changed, what was verified, trade-offs
├── backend/
│   ├── server.js              app setup, routes, error handlers, DB connect, listen
│   ├── schema.sql             the same tables as sequelize.sync(), for manual setup
│   ├── config/db.js           Sequelize connection (MySQL)
│   ├── models/                User, Brand, Category, Product, index (relations)
│   ├── controllers/           auth, product, brand, category
│   ├── routes/                index (mounts all), auth, product, brand, category
│   ├── middleware/            auth, validate, upload, error
│   ├── seed/                  seed.js, pngPlaceholder.js
│   └── uploads/images/        uploaded files (git-ignored)
└── frontend/
    └── src/
        ├── api/axios.js       the Axios helper and error-message helpers
        ├── constants/         config.js (URL map), validations.js
        ├── hooks/             product / user / brand / category API functions
        ├── context/           AuthContext, CartContext, ToastContext
        ├── components/        Navbar, ProductCard, FilterSidebar, ImageUploader, ...
        ├── pages/             Storefront, ProductDetail, Cart, Login, Signup, admin/*
        └── utils/             format, stockStatus, getImageUrl
```

---

## 3. Server: how a request travels

`backend/server.js` registers, in this order:

1. `cors()` and `express.json()`
2. a one-line request logger
3. `/uploads` as static files
4. `/api` → `routes/index.js`, which mounts `/health`, `/auth`, `/products`, `/brands`, `/categories`
5. `routeNotFound` (404 JSON for unknown URLs)
6. `errorHandler` (always last)

A write route reads left to right. For example, creating a product:

```js
router.post('/', protect, adminOnly, uploadImage.single('imageFile'), checkImage, validateNewProduct, createProduct);
```

| Step | File | What it does |
|---|---|---|
| `protect` | `middleware/auth.js` | Reads `Authorization: Bearer <token>`, verifies the JWT, loads the user (`401` otherwise) |
| `adminOnly` | `middleware/auth.js` | Only role `admin` continues (`403` otherwise) |
| `uploadImage.single('imageFile')` | `middleware/upload.js` | multer saves one image under a random UUID name (5 MB limit, image types only) |
| `checkImage` | `middleware/upload.js` | Compares the file's first bytes with the declared type, so a renamed text file is refused (`415`) |
| `validateNewProduct` | `middleware/validate.js` | Checks every field, confirms the brand and category exist, stores cleaned values in `req.body` (`400` with a per-field `errors` list) |
| `createProduct` | `controllers/productController.js` | Generates the SKU, writes the row, answers `201` with the product and its brand and category |

**Errors.** Controllers use `try/catch` and `next(err)`, or `return next(notFound('Product'))`.
`middleware/error.js` holds the small error helpers (`badRequest`, `unauthorized`, `forbidden`,
`notFound`, `conflict`) and the single `errorHandler`. The handler also deletes any image multer
already saved for the failed request, and translates Sequelize and multer errors into clean
messages and status codes.

**Response envelope.** Every reply is `{ status: boolean, message: string, data?: any }`.
Validation errors add `errors: [{ field, message }]`.

### 3.1 Mounted surface

| Prefix | Routes | Who |
|---|---|---|
| `/api/health` | `GET` | public |
| `/api/auth` | `POST /signup`, `POST /login`, `GET /me` | public, public, signed in |
| `/api/products` | `GET /`, `GET /facets`, `GET /:id` | public (admins also see inactive products) |
| `/api/products` | `POST /`, `PUT /:id`, `PATCH /:id`, `DELETE /:id` | admin |
| `/api/brands`, `/api/categories` | `GET /` | public |
| `/api/brands`, `/api/categories` | `POST /`, `PUT /:id`, `DELETE /:id` | admin |
| `/uploads/images/<uuid>.<ext>` | static files | public |

---

## 4. Data model

```mermaid
erDiagram
  USERS ||--o{ PRODUCTS : "created_by (SET NULL)"
  BRANDS ||--o{ PRODUCTS : "brand_id (RESTRICT)"
  CATEGORIES ||--o{ PRODUCTS : "category_id (RESTRICT)"

  USERS {
    int id PK
    string name
    string email UK
    string password "bcrypt hash"
    enum role "admin | customer"
  }
  BRANDS {
    int id PK
    string name UK "case-insensitive"
  }
  CATEGORIES {
    int id PK
    string name UK "case-insensitive"
  }
  PRODUCTS {
    int id PK
    string name
    text description
    decimal price "10,2"
    int stock
    string sku UK
    string image "path under /uploads/images"
    bool is_active
    int brand_id FK
    int category_id FK
    int created_by FK
  }
```

- **Relations** are declared in `models/index.js`. A brand or category that still has products
  cannot be deleted (`ON DELETE RESTRICT`); the controllers answer `409` with a readable message.
- **Case-insensitive uniqueness** comes from the `utf8mb4_unicode_ci` collation on the unique
  index, so "Nike" and "nike" are the same brand.
- **Passwords** are hashed with bcrypt in a model hook. The `User` default scope leaves the hash
  out of every query; only login asks for it with `User.scope('withPassword')`.
- **Price** is `DECIMAL(10,2)` and is turned into a number for the API.
- **Tables** are created by `sequelize.sync()` when the server starts. `schema.sql` is the same
  schema for a manual setup. `sync()` never alters an existing table.

### SKU

`generateSku()` in `models/Product.js` builds `BRAND3-CATEGORY3-NAME3-RANDOM6`, for example
`NIK-SHO-AIR-7F3K9Q`. The random part comes from `crypto.randomBytes` and uses an alphabet
without `0`, `O`, `1` and `I`. The `UNIQUE` index is the real guarantee: if an insert collides,
`createProduct` draws a new random part and retries (up to 5 times). The SKU is never updated.

---

## 5. Client: state, data, and the URL

| Concern | Where | Notes |
|---|---|---|
| Server data | `hooks/*apihooks.jsx` | Plain async functions: `const response = await Axios({...}); return response.data.data;` |
| URLs | `constants/config.js` | `backendroutes` map and `API_URL` (from `VITE_API_URL`) |
| Session | `context/AuthContext.jsx` | Token in `localStorage`; restores the user with `GET /auth/me`; a `401` response logs out |
| Cart | `context/CartContext.jsx` | `localStorage` (`shopeasy_cart`), shared by tabs; quantities capped at stock |
| Toasts | `context/ToastContext.jsx` | Success and error popups |
| Filters | `pages/Storefront.jsx` | Search, brand, category, price range and sort live in the **URL** |
| Routing | `App.jsx`, `ProtectedRoute.jsx` | `/admin` is lazy-loaded and admin only |

**The URL is the filter state.** `useSearchParams` holds `?q=&brand=&category=&minPrice=&maxPrice=&sort=`,
so a shared link reproduces the view and "Back to results" from a product returns to the same
filters. The page number is not in the URL.

**Search is debounced.** Typing updates the URL one second after you stop, then page 1 is fetched
(6 products per page). An older response that arrives late is ignored (`let ignore = false`).

**Infinite scroll.** An `IntersectionObserver` watches an invisible element below the grid and
loads the next page as it nears the viewport, until the last page.

**Admin table updates without reloads.** Delete removes the row at once, then calls the API and
puts the row back with an error toast if the server refuses. Create and edit insert or replace
the returned product directly.

**Cart reconciliation.** Opening `/cart` re-reads each product from the API and fixes changed
prices, caps quantities to current stock and drops removed products, telling the user what changed.

---

## 6. Uploads

- **Field name:** `imageFile`, one file, up to 5 MB, JPEG, PNG, GIF or WebP.
- **Storage:** `backend/uploads/images/<uuid>.<ext>`. The extension comes from the verified type,
  never from the client's file name. The database stores the path (`/uploads/images/...`).
- **Safety:** the type is checked twice (declared MIME type, then the file's first bytes). A failed
  request deletes the file that was just written.
- **Replacing and deleting:** the old file is removed only after the database update succeeds.
  Deleting a product deletes its image file.
- **Serving:** `/uploads` is served statically; the frontend builds full URLs with `getImageUrl()`.

---

## 7. Configuration and boot order

`backend/.env` (loaded by `dotenv/config` from the folder the server is started in):

| Variable | Meaning |
|---|---|
| `PORT` | API port (default 5000) |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASS` | MySQL connection |
| `JWT_SECRET`, `JWT_EXPIRES_IN` | Token signing key and lifetime |

Boot order in `server.js`: check `JWT_SECRET` → `sequelize.authenticate()` (prints
`MySQL connected: <db> on <host>`) → `sequelize.sync()` → `app.listen`. Any failure prints the
reason and exits with a non-zero code.

`frontend/.env` has one value, `VITE_API_URL` (default `http://localhost:5000/api`). Image URLs
are built from its origin.

---

## 8. Cross-cutting decisions worth knowing before changing code

- **Flat over layered.** No service or repository layer: controllers talk to the models. That is
  enough for this size, and it keeps every request easy to follow.
- **Validation lives in middleware, used by the route.** Controllers assume the data was checked.
- **Admin-only writes, public reads.** Customers can browse and use the cart; only admins can
  change catalogue data. Signup always creates a customer.
- **Hard delete** for products; `is_active` is the reversible "hide" option.
- **JWT in `localStorage`** is simple but readable by injected scripts; a httpOnly cookie plus
  CSRF protection would be stronger.
- **CORS is open** (`cors()`), which suits local work. Restrict it before deploying.
- **No checkout or orders.** The cart is client-side only and there is no orders API or table.

---

## 9. Where the evidence lives

- **Screenshots:** [`../assets/screenshots/`](../assets/screenshots/), captured from the running app.
- **What was verified, and how:** [`../CHANGES_AND_STATUS.md`](../CHANGES_AND_STATUS.md).
- **Per-file descriptions:** [`../FILE_GUIDE.md`](../FILE_GUIDE.md).
- **Key flows and the security model:** [`../PROJECT_SUMMARY.md`](../PROJECT_SUMMARY.md).
