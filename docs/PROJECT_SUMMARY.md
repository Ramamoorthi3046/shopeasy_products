# ShopEasy: Project Summary

A product catalogue web app with three views, built from two earlier codebases (`shopeasybackend-main`, `shopeasy-frontend-main`) and reworked to meet a full-stack assessment.

## What it does

| View | URL | Who | What happens |
|---|---|---|---|
| **1. Admin dashboard** | `/admin` | admin only | Create, edit and delete products. Manage brands and categories. Upload an image with a live preview. A unique SKU is generated for every new product. |
| **2. Storefront** | `/` | everyone | Responsive grid of **active** products, with search, brand and category filters, and infinite scroll. |
| **3. Product detail** | `/product/:id` | everyone | Large image, description, price, stock status, brand, category and SKU. |

Also: `/login` and `/signup`. Anyone who signs up becomes a `customer`. Only the seeded `admin` can open the dashboard.

## Big picture

```
 Browser (React, Vite, :5173)                    Server (Express, :5000)                    MySQL 8
┌───────────────────────────┐   JSON / multipart  ┌──────────────────────────────┐        ┌────────────────┐
│ Storefront / Detail       │ ──────────────────▶ │ routes → auth → upload       │        │ users          │
│ Admin dashboard           │                     │   → validate → controller    │ ─────▶ │ brands         │
│ AuthContext (JWT)         │ ◀────────────────── │   → Sequelize models         │        │ categories     │
└───────────────────────────┘  {status,message,   └──────────────┬───────────────┘        │ products       │
            ▲                   data}                            │ writes files           └────────────────┘
            │  <img src=…/uploads/images/<uuid>.jpg>             ▼
            └──────────────────────────────────────  backend/uploads/images/  (served statically)
```

- Every API reply uses one envelope: `{ status: boolean, message: string, data?: any }`.
- Images live on disk. The database stores only the relative path, e.g. `/uploads/images/<uuid>.jpg`.
- The frontend turns that path into a full URL with one helper, `getImageUrl()`.

## Key flows

### Creating a product (admin)
1. The admin fills `ProductForm`. The browser checks the image type and size and shows a preview.
2. The form posts `multipart/form-data` to `POST /api/products`.
3. The server runs checks in this order: **JWT → admin role → multer saves the file → file-signature check → field checks (`validateNewProduct`) → brand and category exist**.
4. `generateSku()` builds `BRAND-CAT-NAME-RANDOM6`, for example `NIK-SHO-AIR-7F3K9Q`. The database `UNIQUE` index guarantees uniqueness. On a collision the server draws a new random part, up to 5 times.
5. The reply carries the product with its brand and category. The table adds the row directly, with no refetch.
6. If any step fails, the uploaded file is deleted again.

### Editing and replacing an image
`PUT /api/products/:id` with an optional new image. The **old file is deleted only after the database update succeeds**. The SKU never changes.

### Deleting
Confirm dialog → the row disappears at once (optimistic) → `DELETE /api/products/:id` → if the server refuses, the row comes back and an error toast appears. No page reload.

### Storefront browsing
Typing in the search box waits 1 second (debounce), ignores any older response, and fetches page 1 (6 products per page). An `IntersectionObserver` on an invisible element below the grid loads the next page when you scroll near it. Customers only ever get products with `is_active = true`.

## Security model
- Passwords are hashed with bcrypt. They are never returned by the API, because the `password` column is excluded by default.
- JWT in the `Authorization: Bearer` header. Roles are re-read from the database on every request.
- CORS is open (`cors()`), which is fine for local development. Restrict it to your site's address before deploying.
- Uploads: allow-list of mimetypes, a 5 MB limit, random UUID file names, extension derived from the mimetype, and a **magic-byte check** of the real file content.
- Sequelize uses parameterised queries. `LIKE` search input is escaped.

## Tech choices (and why)
- **MySQL 8 + Sequelize**: the assessment requires a relational database.
- **Express 4 + ES modules** in a flat folder layout (`config`, `models`, `controllers`, `routes`, `middleware`), like the reference backend.
- **Plain validation middleware** (`middleware/validate.js`): each route lists the checks it needs, so you can read the steps in the route file.
- **React 18 + Vite + plain CSS**: no heavy UI libraries, as requested.
- **Vite pinned to 6.x**: it supports Node 18, while Vite 8 needs Node 20.19 or newer.

See `FILE_GUIDE.md` for what each file does and `CHANGES_AND_STATUS.md` for what changed and what is still unverified.
