# File Guide

One line per file, so you can find things quickly. Paths are relative to the repo root.

## Backend (`backend/`)

The layout is flat and simple: one folder per job, no `src/`.

### Entry and config
| File | Purpose |
|---|---|
| `server.js` | Creates the Express app (CORS, JSON, static `/uploads`, `routes/index.js` at `/api`, error handlers), connects to MySQL (prints `MySQL connected`), runs `sequelize.sync()` and starts listening. |
| `config/db.js` | The Sequelize connection to MySQL (values from `.env`). |
| `.env.example` | Template for `backend/.env`. |
| `schema.sql` | Manual alternative to `sequelize.sync()`. Creates the same four tables. |

### Models (`models/`)
| File | Purpose |
|---|---|
| `User.js` | Users with a `role` (`admin` or `customer`). Hashes the password on save and hides it by default. |
| `Brand.js`, `Category.js` | Lookup tables. The name is unique, ignoring case. |
| `Product.js` | The product: name, description, price `DECIMAL(10,2)`, stock, `sku`, `image`, `is_active`. Also holds `generateSku()`. |
| `index.js` | Declares the relations (brand, category, creator). Deleting a brand or category that has products is blocked (`RESTRICT`). |

### Routes, controllers, middleware
| File | Purpose |
|---|---|
| `routes/index.js` | Collects every route group in one place: `/health`, `/auth`, `/products`, `/brands`, `/categories`. `server.js` mounts it once at `/api`. |
| `routes/authRoutes.js` | `/api/auth`: signup, login, me. Each route lists its steps, e.g. `validateSignup, signup`. |
| `routes/productRoutes.js` | `/api/products`: list, facets, get one, create, update (PUT and PATCH), delete. A write route reads left to right: `protect, adminOnly, uploadImage.single('imageFile'), checkImage, validateNewProduct, createProduct`. |
| `routes/brandRoutes.js`, `categoryRoutes.js` | `/api/brands` and `/api/categories`: list, create, rename, delete. |
| `controllers/authController.js` | Signup, login, me. |
| `controllers/productController.js` | List with filters and pagination, facets, get one, create (with SKU), update (with image swap), delete. |
| `controllers/brandController.js`, `categoryController.js` | Plain CRUD. 409 on a duplicate name or when still in use. |
| `middleware/auth.js` | `protect` (needs a valid JWT), `optionalAuth` (identifies admins on public routes), `adminOnly`. |
| `middleware/validate.js` | Checks `req.body` before the controller runs: `validateSignup`, `validateLogin`, `validateName('Brand')`, `validateNewProduct`, `validateProductUpdate`. Answers 400 with a per-field `errors` list, or stores the cleaned values back in `req.body`. |
| `middleware/upload.js` | `uploadImage` (multer: UUID names, 5 MB limit, image types only) and `checkImage` (checks the file's first bytes). Also `removeFile`, `removeImage`, `toImagePath`. |
| `middleware/error.js` | Error helpers (`badRequest`, `notFound`, `conflict`, ...), the 404 route handler and the one central `errorHandler`. Controllers call `return next(notFound('Product'))` and every controller passes unexpected errors to `next(err)`. |

### Data
| File | Purpose |
|---|---|
| `seed/seed.js` | Idempotent seed: admin user, 4 brands, 4 categories, 10 products with images. |
| `seed/pngPlaceholder.js` | Generates the placeholder product PNGs, with no extra dependency. |
| `uploads/images/` | Where uploaded images are stored. Git-ignored except `.gitkeep`. |

## Frontend (`frontend/`)

### Entry
| File | Purpose |
|---|---|
| `index.html`, `src/main.jsx` | Mount point. Wraps the app in Router, Toast and Auth providers. |
| `src/App.jsx` | All routes. The admin dashboard is lazy-loaded. |
| `vite.config.js` | Dev server on port 5173. |
| `.env.example` | `VITE_API_URL` (the backend address). |
| `src/styles.css` | All styling (your original look, extended for tables, badges, tabs, modal, toasts). |

### API layer (simple style: one helper, one URL map, plain async functions)
| File | Purpose |
|---|---|
| `constants/config.js` | `API_URL` and the `backendroutes` map (every endpoint URL in one place). |
| `api/axios.js` | `Axios({ method, url, data, params })` helper. Adds the JWT to each request. Also `getErrorMessage` and `getFieldErrors`. |
| `hooks/productapihooks.jsx` | `getProducts`, `getFacets`, `getProduct`, `postProduct`, `putProduct`, `deleteProduct`. |
| `hooks/userapihooks.jsx` | `signup`, `login`, `getMe`. |
| `hooks/brandapihooks.jsx`, `categoryapihooks.jsx` | `get`, `create`, `update`, `delete` for each. |

Every hook is `const response = await Axios({...}); return response.data.data;`. Pages load data with `useEffect` + `async` function + `try/catch/finally`. A 401 logs the user out (interceptor in `AuthContext.jsx`).

### State, helpers
| File | Purpose |
|---|---|
| `context/AuthContext.jsx` | Current user, `login`, `signup`, `logout`, `isAdmin`. Restores the session on refresh and logs out on a 401. |
| `context/ToastContext.jsx` | Success and error popups. |
| `utils/getImageUrl.js` | Turns a stored image path into a full URL and supplies a fallback image. |
| `utils/stockStatus.js` | In stock, Low stock (5 or fewer) or Out of stock. |
| `utils/format.js` | Price as `₹1,23,456`. |
| `constants/validations.js` | Client-side checks for login, signup and the product form. |

### Components (`src/components/`)
`Navbar`, `ProtectedRoute` (supports `adminOnly`), `ProductCard` (a link to the detail page), `StockBadge`, `ImageUploader` (validation and live preview), `ConfirmDialog` (native `<dialog>`), `PasswordField` (show and hide toggle), `Loader`, `EmptyState`.

### Pages (`src/pages/`)
| File | Purpose |
|---|---|
| `Storefront.jsx` | Public grid with search, filters and infinite scroll. |
| `ProductDetail.jsx` | Single product, with loading and 404 states. |
| `Login.jsx`, `Signup.jsx`, `NotFound.jsx` | As named. |
| `admin/Dashboard.jsx` | The three tabs. Loads brands and categories once and shares them. |
| `admin/ProductsTab.jsx` | Owns the product list state: search, pagination, optimistic delete. |
| `admin/ProductForm.jsx` | Create and edit form (one component, two modes). |
| `admin/ProductTable.jsx` | The management table. Rows are memoised. |
| `admin/LookupManager.jsx` | Shared add, rename and delete list for brands and categories. |
| `admin/BrandManager.jsx`, `CategoryManager.jsx` | Thin wrappers around `LookupManager`. |
| `admin/QuickAdd.jsx` | "+ New brand/category" inline control inside the product form. |
