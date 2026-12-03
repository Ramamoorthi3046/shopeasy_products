# Documentation index

Everything that is not code lives here. The root **[`README.md`](../README.md)** is the entry
point; this page is the map.

## 1. Start here

| I want to… | Read |
|---|---|
| understand what the project is and run it | [`../README.md`](../README.md) |
| see what the app looks like | [Screenshots in the README](../README.md#screenshots), PNGs in [`assets/screenshots/`](./assets/screenshots/) |
| understand how the code is put together | [`architecture/ARCHITECTURE.md`](./architecture/ARCHITECTURE.md) |
| understand what the app does and how the main flows work | [`PROJECT_SUMMARY.md`](./PROJECT_SUMMARY.md) |
| find which file does what | [`FILE_GUIDE.md`](./FILE_GUIDE.md) |
| know what changed, what was verified, and the trade-offs | [`CHANGES_AND_STATUS.md`](./CHANGES_AND_STATUS.md) |

## 2. Documents

| Document | Contents |
|---|---|
| [`architecture/ARCHITECTURE.md`](./architecture/ARCHITECTURE.md) | System diagram, repository layout, how a request travels through the backend, the data model (ER diagram), how the client handles state, data and the URL, uploads, configuration and boot order, cross-cutting decisions |
| [`PROJECT_SUMMARY.md`](./PROJECT_SUMMARY.md) | What the app does, the big picture, key flows (create, edit, delete, browse), security model, tech choices |
| [`FILE_GUIDE.md`](./FILE_GUIDE.md) | One line per file for the backend and the frontend |
| [`CHANGES_AND_STATUS.md`](./CHANGES_AND_STATUS.md) | What was changed from the two original codebases, verification status, what was deliberately not built, known trade-offs |

## 3. Screenshots

All images are in [`assets/screenshots/`](./assets/screenshots/) and were captured from the
running app with a headless browser, using the seeded demo catalogue.

| File | Shows |
|---|---|
| `storefront-desktop.png` | Storefront at 1440 px: filter sidebar, search, sort, product grid |
| `storefront-mobile.png` | Storefront at 390 px: collapsible filters, two-column grid |
| `product-detail.png` | Product detail: image, price, stock status, SKU, category, quantity and add to cart |
| `cart.png` | Cart with quantity steppers, remove, clear and subtotal |
| `login.png` | Sign-in screen |
| `admin-product-form.png` | Admin product form with brand and category dropdowns and a live image preview (filled in, not saved) |
| `admin-products.png` | Admin management table: thumbnail, title, SKU, brand, category, price, inventory, status, edit and delete |
| `admin-brands.png` | Brand management (add, rename, delete) |
| `admin-categories.png` | Category management (add, rename, delete) |

## 4. Conventions

- Paths in these documents are relative to the repository root.
- The demo admin login (`admin@shopeasy.com` / `Admin@123`) exists only after `npm run seed` and
  is for local use. Never use it in a real deployment.
