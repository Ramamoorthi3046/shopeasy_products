# Changes and Current Status

## What changed compared with the two original projects

| Area | Original | Now |
|---|---|---|
| Database | MongoDB (Mongoose) | **MySQL 8 + Sequelize**, with real foreign keys and indexes |
| Data model | One `Product` with a free-text category | `users`, `brands`, `categories`, `products` |
| Products | List, get one, create | Plus **update (replace image)**, **delete**, **SKU**, `is_active` |
| Brands and categories | none | Full CRUD, with 409 when still in use |
| Roles | none | `admin` and `customer`. Dashboard and write endpoints are admin-only. |
| Storefront | Behind login | **Public**. Cards link to a new **detail page**. |
| Admin UI | A "post product" form | Dashboard with tabs, edit mode, management table, instant delete |
| Images | Optional URL or file | File upload is the main path. Live preview. Magic-byte check. |
| Layout | Two loose folders | One repo: `backend/` + `frontend/` |
| Docs | none | README, `.env.example` files, this folder |

## Bugs from the original code that are fixed
- Both apps used port 5000. Now the backend uses **5000** and the frontend uses **5173**.
- Success was detected with `status !== 200` while the body's `status` is a boolean. The API layer now checks the boolean once, in `unwrap()`.
- Signup did not save the token. It now logs the user in.
- Login enforced the password-strength rule. Now only signup does.
- The error handler reported "Email is already registered" for every unique violation. It now names the actual field.
- Removed the debug `console.log` calls (some printed passwords), the stray `;`, and the commented-out code.
- Replaced the fragile image-URL hack with `getImageUrl()`.
- Replaced the scroll listener with an `IntersectionObserver` and a 400 ms debounce with request cancellation.
- Added the missing `seed` script. The old `package.json` pointed at a file that did not exist.

## Issues found in the self-audit and fixed
1. An empty `stock` value is now treated as "not provided". Before, it reached the database as `''`.
2. Production now rejects the placeholder `JWT_SECRET`.
3. Prices like `.5` are accepted.
4. The admin table stays consistent after creating or deleting when filtered or on a later page.
5. A network error no longer logs the user out. Only a 401 does.
6. The image uploader's old error message no longer lingers after a successful save.
7. Seed image names include a content hash, so the browser cache cannot serve stale copies.
8. `?page=` is capped.
9. Uploads are checked by file signature, not just the mimetype the browser claims.
10. (Later simplified, see "Simplified backend" below.)
11. Removed the empty stray folders. Initialised git.

## Verification status (honest)

| Item | Status |
|---|---|
| `npm run build` in `frontend` | Passed, no warnings, admin code split into its own chunk |
| Backend boots; health, 404, 401, 400 responses | Verified without a database |
| Validators (price, stock, name, `is_active`) | Verified with edge-case input |
| Production env check (JWT secret) | Verified |
| Everything that needs MySQL (tables, keys, seed, all endpoints incl. 409/413/415/403) | Verified against a live MySQL 8 |
| Storefront filters, sort, search, price validation, URL state, "Back to results", deep links, bad-URL handling | Verified in headless Chrome (39 of 40 checks; the 40th was a wrong expectation: sign-out goes to `/login`) |
| Infinite scroll (12 per page, no duplicates, end marker) | Verified with 15 products |
| Admin create (live preview, SKU), edit, delete with confirm dialog, brand/category 409, access control, mobile layout | Verified in headless Chrome, no console errors |

## Latest redesign ("Ink & Gold")
- New storefront layout: filter sidebar (brand, category, price range), search, sort, status badges on cards, breadcrumb on the detail page.
- Admin now has a sidebar shell with a user chip and Sign out.
- Backend: `minPrice`, `maxPrice`, `sort` on `GET /products` and the new `GET /products/facets`.
- Seed images were regenerated to match the theme.

## Simplified backend
The backend now follows the flat layout of the reference project: `server.js`, `config/`, `models/`, `controllers/`, `routes/`, `middleware/` (plus `seed/`). Still MySQL with Sequelize, and the API envelope `{status, message, data}` is unchanged, so the frontend needed no changes.
- Removed: `src/`, `utils/`, `validators/`, `config/env.js`, the `lookupController` factory, the response helper and the unit tests.
- Validation and uploads are steps listed in the route files (`validate…`, `uploadImage.single('imageFile')`, `checkImage`), with the checks in `middleware/validate.js`. The controllers only do the database work.
- The SKU generator moved into `models/Product.js`. The file-signature check moved into `middleware/upload.js`. Error helpers moved into `middleware/error.js`.
- Dropped packages: `helmet`, `compression`, `express-rate-limit`, `express-validator`, `morgan`. CORS is now open.
- Dropped the unused `slug` column on brands and categories (run `ALTER TABLE brands DROP COLUMN slug;` and the same for `categories` on an old database).
- `sequelize.sync()` now always runs on start (the `DB_SYNC` setting is gone). `.env` keeps only `PORT`, `DB_*`, `JWT_*`.
- The server prints `MySQL connected` on start, and exits with a clear message if the connection fails.
- Checked with 77 API checks against live MySQL (auth, roles, every product and brand/category endpoint, filters, sorting, pagination, validation, uploads of 415/413 cases, image file cleanup): all passed.

## Shopping cart
- Client-side cart (`localStorage`, shared by all tabs) with stock-capped quantities, a navbar badge, a `/cart` page and re-validation against the API on open. 27 of 27 browser checks passed (stock caps, reload persistence, stale-data reconciliation, corrupt storage, mobile fit).
- Product cards are now `<article>`s: the link wraps the image and title, and the Add to cart button sits outside it.

## Deliberately not built
Checkout and orders (the cart has no "place order" step, and there is no orders table or API), an admin "Overview" tab, slug-based product URLs, automatic image resizing.

## Known trade-offs
- The JWT is kept in `localStorage`. This is simple, but an XSS bug could expose it.
- `sequelize.sync()` creates missing tables but never alters existing ones. After model changes, update the database by hand or recreate it.
- Public sign-up can only create customers. There is no UI to promote a user to admin.
- Images are stored on local disk. A cloud store would be needed for multiple servers.
- Delete is a hard delete. A soft delete with `is_active` and a `deleted_at` column would be safer in production.
- `npm audit` shows a moderate `uuid` advisory inside Sequelize 6. It is not reachable in this app.

## Next steps
1. Run `npm run seed` in `backend`, then `npm run dev` in both folders.
2. Open `http://localhost:5173` and walk through the storefront, the detail page and `/admin`.
3. Before production: set a real `JWT_SECRET` and `SEED_ADMIN_PASSWORD`.
