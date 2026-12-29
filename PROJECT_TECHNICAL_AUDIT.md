# Smilish Store: Technical Audit

## Audit scope and evidence

This is a code-level audit of the checked-out project. It documents routes, imports, schemas, and service calls found in source; it does not assert that a remote database, Cloudinary account, mail service, or payment provider is currently configured or healthy.

- No MongoDB connection, query, write, migration, seed, or backup was run for this audit.
- `.env.local` was inspected only for variable names. No values are included here.
- A Mongoose model or declared collection name below is **not proof** that a corresponding collection or index exists in a live database.
- “Public” means the route does not call the project’s `isAuthenticated` helper; it does not imply the endpoint has no other checks.
- File paths are repository-relative and refer to source, not generated `.next` output.

## 1. Project overview

Smilish is a single Next.js App Router application that serves both the customer storefront and an Admin dashboard. Frontend pages call route handlers under `app/api`, which use Mongoose models and shared utilities to read or mutate MongoDB. Cloudinary stores uploaded media bytes; MongoDB stores the Cloudinary identifiers and URLs plus references to media records.

### Stack

| Area | Observed technology and role |
|---|---|
| Application | Next.js 15 App Router, React 19, JavaScript/JSX; `app/` contains pages, layouts, and route handlers. |
| UI and styles | Tailwind CSS v4, custom CSS variables in `app/globals.css`, Radix-based UI primitives in `components/ui/`, Material UI, Material React Table, and component-level Tailwind classes. |
| Forms and validation | React Hook Form, `@hookform/resolvers`, Zod. Product and variant payload validation is shared between the form and API through `lib/productSchemas.js`. |
| Data and state | Axios for HTTP; TanStack React Query for Admin tables and cache invalidation; Redux Toolkit plus Redux Persist for auth/cart state; RTK Query `authApi` is registered in the store. |
| Database | Mongoose 8 schemas and the MongoDB Node driver. Most application routes use `lib/databaseConnection.js`; the separate `lib/mongodb.js` MongoClient promise is currently not imported elsewhere in source. |
| Identity | Custom JWT (`jose`) in the `access_token` cookie for app roles, bcryptjs password hashes, OTP/email verification, and NextAuth v4 for Google OAuth / session bridging. |
| Media and email | Cloudinary upload widget/signatures; Nodemailer for account/order mail; Resend for newsletter welcome mail. |
| Other UI/runtime libraries | Recharts, React Icons, MUI icons, React Toastify, CKEditor 5, `entities`, `canvas-confetti`, `export-to-csv`, `next-themes`, and assorted Radix components. |

Important project files: `package.json` declares dependencies and scripts; `jsconfig.json` provides the `@/` alias; `README.md` documents setup and category/newsletter operations. There is no `test` script in `package.json`; two Node test files are present under `tests/`.

## 2. Folder and file structure

### Maintained source layout

```text
app/
  layout.jsx, providers.jsx, globals.css, ckeditor5.css
  (root)/
    (website)/        Storefront pages and shared header/footer layout
    (admin)/admin/    Admin pages and Admin shell layout
    auth/             Login, registration, reset, and email verification
  api/                105 Next.js route handlers (cataloged in section 5)
  after-google-login/ NextAuth-to-app-cookie bridge page
  invoice/            Invoice route
components/
  Application/        Shared app, Admin, and Website components
  ui/                 Reusable Radix/shadcn-style primitives
hooks/                Fetch, delete mutation, viewport/mobile hooks
lib/                  Database, auth, schemas, pricing, categories, media, UI helpers
models/               13 Mongoose schemas
email/                Email template functions
routes/               Customer and Admin path constants
store/                Redux store, reducers, persistence, RTK Query API
public/assests/images/ Static logos, placeholders, banners, and verification artwork
scripts/               Database backup/migration/seed/admin scripts; not run in this audit
tests/                 Product-type and database-connection Node tests
```

### Important root/configuration files

| Path | Responsibility |
|---|---|
| `package.json`, `package-lock.json` | Dependency manifest/lock and `dev`, `build`, `start`, `lint` scripts. |
| `README.md` | Setup and operational notes, including category migration safeguards and newsletter/Resend configuration. |
| `next.config.mjs` | Allows Next Image remote HTTPS media from `res.cloudinary.com`. |
| `tailwind.config.js`, `postcss.config.mjs` | Tailwind content paths and Tailwind v4 PostCSS plugin. |
| `eslint.config.mjs` | ESLint 9 flat config extending Next core-web-vitals. |
| `jsconfig.json` | Import alias configuration for `@/`. |
| `middleware.js` | Redirect/role checks for `/admin`, `/my-account`, and `/auth` page routes. It does not match `/api`. |
| `.env.local` | Local environment file. Only names are listed in section 11; values are intentionally not documented. |
| `components.json` | UI generator/component configuration. |
| `check-mongo-dns.mjs`, `check-mongo-hosts.mjs`, `dns-fix.cjs`, `test.js` | Root-level diagnostics/utility scripts. Their presence does not establish that they were run. |

### Application routes and pages

The route group names in parentheses are organizational; they do not appear in the URL.

| URL / route | Source path | Purpose |
|---|---|---|
| `/` | `app/(root)/(website)/page.jsx` | HomeLanding plus newsletter signup. |
| `/shop` | `app/(root)/(website)/shop/page.jsx` | Searchable/filterable/sortable product listing. |
| `/product/[slug]` | `app/(root)/(website)/product/[slug]/page.jsx` | Server-loads public product data; renders `ProductDetails.jsx` in the same folder. |
| `/cart` | `app/(root)/(website)/cart/page.jsx` | Redux-persisted cart management. |
| `/checkout` | `app/(root)/(website)/checkout/page.jsx` | Cart verification, coupon, shipping form, COD-style order creation. |
| `/order-details/[orderid]` | `app/(root)/(website)/order-details/[orderid]/page.jsx` | Order lookup and customer-facing receipt/status view. |
| `/invoice/[orderid]` | `app/invoice/[orderid]/page.jsx` | Invoice route. |
| `/wishlist` | `app/(root)/(website)/wishlist/page.jsx` | Client-side wishlist backed by localStorage. |
| `/my-account` | `app/(root)/(website)/my-account/page.jsx` | User account dashboard. |
| `/profile` | `app/(root)/(website)/profile/page.jsx` | Customer profile read/update. |
| `/orders` | `app/(root)/(website)/orders/page.jsx` | Authenticated customer order list. |
| `/about-us` | `app/(root)/(website)/about-us/page.jsx` | Static informational page. |
| `/privacy-policy` | `app/(root)/(website)/privacy-policy/page.jsx` | Static policy page. |
| `/terms-and-conditions` | `app/(root)/(website)/terms-and-conditions/page.jsx` | Static terms page. |
| `/newsletter/unsubscribe` | `app/(root)/(website)/newsletter/unsubscribe/page.jsx` | Token-based unsubscribe UI. |
| `/auth/login` | `app/(root)/auth/login/page.jsx` | Email/password, OTP, Google login entry. |
| `/auth/register` | `app/(root)/auth/register/page.jsx` | Registration and verification email initiation. |
| `/auth/reset-password` | `app/(root)/auth/reset-password/page.jsx` | Reset OTP flow. |
| `/auth/verify-email/[token]` | `app/(root)/auth/verify-email/[token]/page.jsx` | Email verification result. |
| `/after-google-login` | `app/after-google-login/page.jsx` | Calls SSO bridge to issue app auth cookie. |
| `/admin/dashboard` | `app/(root)/(admin)/admin/dashboard/page.jsx` | Admin overview and child dashboard widgets. |
| `/admin/homepage` | `app/(root)/(admin)/admin/homepage/page.jsx` | Admin editor for homepage copy, media, marquee, section visibility, benefits/newsletter, featured categories/products, and free-delivery promotion. |
| `/admin/category` | `app/(root)/(admin)/admin/category/page.jsx` | Nested/subcategory manager. |
| `/admin/category/parents` | `app/(root)/(admin)/admin/category/parents/page.jsx` | Parent category manager. |
| `/admin/category/parents/add` | `app/(root)/(admin)/admin/category/parents/add/page.jsx` | Parent category creation. |
| `/admin/category/add` | `app/(root)/(admin)/admin/category/add/page.jsx` | Child category creation. |
| `/admin/category/edit/[id]` | `app/(root)/(admin)/admin/category/edit/[id]/page.jsx` | Category editor. |
| `/admin/product` | `app/(root)/(admin)/admin/product/page.jsx` | Product table and actions. |
| `/admin/product/add` | `app/(root)/(admin)/admin/product/add/page.jsx` | `ProductEditor` create mode. |
| `/admin/product/edit/[id]` | `app/(root)/(admin)/admin/product/edit/[id]/page.jsx` | `ProductEditor` edit mode. |
| `/admin/product-variant` | `app/(root)/(admin)/admin/product-variant/page.jsx` | Variant table and actions. |
| `/admin/product-variant/add` | `app/(root)/(admin)/admin/product-variant/add/page.jsx` | `VariantEditor` create mode. |
| `/admin/product-variant/edit/[id]` | `app/(root)/(admin)/admin/product-variant/edit/[id]/page.jsx` | `VariantEditor` edit mode. |
| `/admin/product-type` | `app/(root)/(admin)/admin/product-type/page.jsx` | Product type table/status/visibility/archive controls. |
| `/admin/product-type/add` | `app/(root)/(admin)/admin/product-type/add/page.jsx` | `ProductTypeEditor` create mode. |
| `/admin/product-type/edit/[id]` | `app/(root)/(admin)/admin/product-type/edit/[id]/page.jsx` | `ProductTypeEditor` edit mode. |
| `/admin/size-chart` | `app/(root)/(admin)/admin/size-chart/page.jsx` | Size chart table/status/duplicate actions. |
| `/admin/size-chart/add` | `app/(root)/(admin)/admin/size-chart/add/page.jsx` | `SizeChartEditor` create mode. |
| `/admin/size-chart/edit/[id]` | `app/(root)/(admin)/admin/size-chart/edit/[id]/page.jsx` | `SizeChartEditor` edit mode. |
| `/admin/media` | `app/(root)/(admin)/admin/media/page.jsx` | Upload, browse, and soft-delete media. |
| `/admin/media/edit/[id]` | `app/(root)/(admin)/admin/media/edit/[id]/page.jsx` | Media alt/title editor. |
| `/admin/orders` | `app/(root)/(admin)/admin/orders/page.jsx` | Orders table. |
| `/admin/orders/details/[order_id]` | `app/(root)/(admin)/admin/orders/details/[order_id]/page.jsx` | Order details/status update. |
| `/admin/customers` | `app/(root)/(admin)/admin/customers/page.jsx` | Customer list/export/trash actions. |
| `/admin/coupon` | `app/(root)/(admin)/admin/coupon/page.jsx` | Coupon table. |
| `/admin/coupon/add` | `app/(root)/(admin)/admin/coupon/add/page.jsx` | Coupon creation. |
| `/admin/coupon/edit/[id]` | `app/(root)/(admin)/admin/coupon/edit/[id]/page.jsx` | Coupon editor. |
| `/admin/review` | `app/(root)/(admin)/admin/review/page.jsx` | Review moderation. |
| `/admin/newsletter` | `app/(root)/(admin)/admin/newsletter/page.jsx` | Subscriber administration/export. |
| `/admin/trash` | `app/(root)/(admin)/admin/trash/page.jsx` | Shared restore/permanent-delete table for soft-deleted entities. |

No separate general Admin settings page was found; homepage content is the site-content editor.

### Component inventory

#### Shared application components (`components/Application/`)

| File | Responsibility |
|---|---|
| `GlobalProvider.jsx` | Shared React Query/client provider. |
| `Select.jsx` | Reusable select used in Admin editors. |
| `OTPVerification.jsx`, `GoogleLoginButton.jsx`, `updatePassword.jsx` | Auth/OTP, Google login, and password-update UI. |
| `ButtonLoading.jsx`, `loading.jsx` | Loading button and loading visual. |

#### Storefront components (`components/Application/Website/`)

| File | Responsibility |
|---|---|
| `Header.jsx`, `Footer.jsx` | Shared navigation, search/cart/user controls, and footer/category links. |
| `HomeLanding.jsx` | Loads homepage settings/categories/products from `/api/homepage`. |
| `NewsletterForm.jsx`, `NewsletterUnsubscribe.jsx` | Newsletter consent and unsubscribe UI. |
| `ProductBox.jsx`, `WishlistButton.jsx` | Product card/media/price and browser-local wishlist actions. |
| `Filter.jsx`, `Sorting.jsx`, `Search.jsx` | Shop filters/sort and header search. |
| `ProductReview.jsx`, `ReviewList.jsx` | Review submission/list UI. |
| `UserPanelLayout.jsx`, `UserPanelNavigation.jsx` | Customer account shell and navigation/logout. |
| `WebsiteBreadcrumb.jsx` | Storefront page banner/breadcrumb. |
| `Cart.jsx` | Current Header cart drawer is present in this file; older implementation sections are commented. |
| `MainSlider.jsx`, `FeaturedProduct.jsx`, `Testimonial.jsx` | Legacy/standalone components; no route imports for these were found in the app entry points. `HomeLanding` is the current homepage composition. |

#### Admin components (`components/Application/Admin/`)

| Files | Responsibility |
|---|---|
| `AppSidebar.jsx`, `Topbar.jsx`, `UserDropdown.jsx`, `ThemeProvider.jsx`, `ThemeSwitch.jsx` | Admin chrome, nav, identity, theme. |
| `BreadCrumb.jsx`, `Datatable.jsx`, `DatatableWrapper.jsx` | Shared page navigation and server-backed table framework. |
| `ProductEditor.jsx`, `ProductOptionsBuilder.jsx`, `VariantEditor.jsx` | Product fields/options/pricing/media and variant combinations/SKU/pricing/media/status. |
| `CategoryManager.jsx`, `CategoryHierarchyFields.jsx` | Parent/child category tables and relationship fields. |
| `ProductTypeEditor.jsx`, `SizeChartEditor.jsx` | Product type and image/measurement-chart forms. |
| `Media.jsx`, `MediaModel.jsx`, `ModalMediaBlock.jsx`, `UploadMedia.jsx` | Media browser, selection, and Cloudinary upload. |
| `Editor.jsx` | CKEditor 5 rich text editor. |
| `DeleteAction.jsx`, `EditAction.jsx`, `RestoreAction.jsx`, `ViewAction.jsx` | Shared table row actions. |
| `SearchModel.jsx`, `AdminSearch.jsx`, `AdminMobileSearch.jsx`, `LogoutButton.jsx` | Admin search and logout controls. |
| `dashboard/` page widgets: `CountOverview.jsx`, `LatestOrder.jsx`, `LatestReview.jsx`, `OrderOverview.jsx`, `OrderStatus.jsx`, `QuickAdd.jsx` | Dashboard stats, charts, lists, and shortcuts. |

#### UI primitives (`components/ui/`)

Accordion, avatar, badge, breadcrumb, button, card, chart, checkbox, collapsible, command, dialog, dropdown-menu, form, input, input-otp, label, popover, progress, select, separator, sheet, sidebar, skeleton, slider, table, textarea, tooltip. These wrap/shim the design-system behavior used by storefront and Admin; the Admin table itself uses Material React Table/MUI.

## 3. Frontend architecture and data flow

### Global shells and state

- `app/layout.jsx` imports global CSS, Assistant font, Toastify, and `Providers`.
- `app/providers.jsx` composes NextAuth `SessionProvider`, Redux `Provider`/`PersistGate`, and `GlobalProvider`.
- `app/(root)/(website)/layout.jsx` wraps storefront pages with `Header` and `Footer`, and applies Kumbh Sans.
- `app/(root)/(admin)/admin/layout.jsx` wraps Admin pages with the sidebar, topbar, theme provider, and sidebar context.
- Redux persists `authStore` and `cartStore`; the root state and migration are in `store/store.js`. `cartReducer.js` stores product+variant lines and quantities. `authReducer.js` stores the app auth object.
- `hooks/useFetch.js` calls Axios, defaults to `API_REQUEST_TIMEOUT_MS` (20 seconds), returns `{data, loading, error, refetch}`, and always clears loading in `finally`. `lib/apiRequest.js` centralizes timeout/error messages.
- Admin `Datatable.jsx` uses TanStack React Query with server-side paging, filters, sorting, export, soft-delete, restore, and permanent-delete actions. It sends `start`, `size`, `filters`, `globalFilter`, `sorting`, and `deleteType`.

### Storefront flow by feature

| Feature | UI and data path |
|---|---|
| Homepage | `HomeLanding.jsx` calls public `GET /api/homepage`; response includes managed homepage settings, visible category tree/media, and either curated products in configured order or recent published products. The marquee and delivery announcement use those settings. `NewsletterForm.jsx` loads the public settings endpoint and separately posts consent to `/api/subscribe`. |
| Navigation | Header and footer call `/api/category/navigation`; the header includes direct Home, Shop, About, and category links on desktop and a Shop link in the mobile menu. Public category visibility rules are centralized in `lib/categoryVisibility.js`. Header search uses `Search.jsx`/`lib/search.js`. |
| Listing | `/shop` page uses `ProductBox`, `Filter`, `Sorting`, and infinite/paged shop requests to `/api/shop`; filters include categories, color, size, price, search, and sort. |
| Product detail | Server page requests `/api/product/details/[slug]`, optionally with selected color/size/options. `ProductDetails.jsx` renders available variant options, normalized named-color swatches, responsive gallery/zoom, dynamic price, size-chart dialog, wishlist/cart actions, description and review tabs. |
| Wishlist | `WishlistButton.jsx` and `/wishlist` use `lib/wishlist.js` localStorage/event helpers; no server wishlist model/API was found. |
| Cart | Product detail dispatches `addIntoCart`; `/cart` reads Redux and dispatches quantity/remove/clear actions. Cart survives reload via Redux Persist. |
| Checkout | `checkout/page.jsx` loads public delivery settings from `/api/homepage/settings`, posts cart lines to `/api/cart-verification`, applies `/api/coupon/apply`, requests a COD-form order ID, then posts `/api/payment/save-order`. The browser displays the configured charge; the order API independently recomputes item prices, coupon eligibility, and delivery charges before saving. |
| Order/profile | User pages call `/api/user-order`, `/api/user-order/notifications`, `/api/dashboard/user`, `/api/profile/get`, and `/api/profile/update`. Customer order detail uses a separate public order-id lookup (see security findings). |

## 4. Admin panel architecture

`lib/adminSidebarMenu.js` supplies menu sections for Homepage, Dashboard, Category, Product, Size Charts, Product Types, Coupons, Orders, Customers, Newsletter, Rating & Review, and Media. The menu entries point to route constants in `routes/AdminPanelRoutes.js`.

- **Homepage:** `admin/homepage/page.jsx` edits hero copy/artwork, up to six ordered side banners, marquee and free-delivery toggles, section copy/visibility, benefit/newsletter copy, and optionally selected/reordered top-level categories and products through `/api/homepage`. Category and product artwork remain managed in their existing Admin editors.
- **Categories:** `CategoryManager.jsx` drives separate parent and subcategory tables. Category forms use `CategoryHierarchyFields.jsx`, preserve `parentCategory` references, select image media, and expose visibility/publish state. `lib/categoryTree.js` builds nested options with a visual depth prefix instead of flattening relationships.
- **Products:** Add/edit page wrappers use `ProductEditor.jsx`. It fetches categories, active size charts, eligible managed type options, and (on edit) a product. It maintains image references, rich text, option groups, price/discount schedule, and draft/publish UX. A new publish action first saves a draft and routes to add variants; publishing the variant can then publish the product.
- **Variants:** `VariantEditor.jsx` loads the lightweight selector endpoint `/api/product/options`, hides the editor until a product is selected, derives custom or legacy color/size fields, generates SKU/combinations, and preserves optional price overrides and variant media/status.
- **Product types:** Add/edit pages use `ProductTypeEditor.jsx`; the table has publish/unpublish, hide/show, archive/restore, delete, export, and trash actions. Selector eligibility comes from the managed ProductType collection, not a hard-coded clothing list.
- **Size charts:** `SizeChartEditor.jsx` supports a Cloudinary image or custom columns/rows; product form’s size-chart select remains linked to the chart model.
- **Media:** `UploadMedia.jsx` uses `CldUploadWidget` and `/api/cloudinary-signature`, then persists media metadata through `/api/media/create`. `MediaModel.jsx` is shared by product, variant, category, homepage, and chart forms.
- **Orders/customers/coupons/reviews/newsletter:** table pages use `DatatableWrapper`; order detail can update order status and trigger mail; coupon creation/edit use validation; review rows support moderation; newsletter admin uses subscriber list/status/export.
- **Trash:** `admin/trash/page.jsx` configures the generic table against supported entity endpoints for restore and permanent deletion.
- **Settings:** no independent global-settings module/page was found. The homepage editor is the explicit site-content settings screen and also controls the free-delivery promotion.

## 5. Backend and API route catalog

All route paths below resolve to `app/api/<path>/route.js`. Auth is the guard found in source: `Admin`/`User` means `isAuthenticated('admin'/'user')`; `Public` means no such role helper; `NextAuth session` means the handler checks its NextAuth session. GET/PUT can have different guards in one file.

Shared conventions: most route handlers call `connectDB()` and return the `{success,statusCode,message,data}`-style helper from `lib/helperFunction.js`; some use custom `NextResponse` shapes. Admin table endpoints accept paging/filter/sort query parameters. API-level authorization generally uses JWT cookie role checks; page middleware alone is not API authorization.

### Auth, profile, and customer

| Endpoint | Method | Auth | Responsibility / principal caller |
|---|---|---|---|
| `/api/auth/[...nextauth]` | GET, POST | NextAuth | NextAuth Google/Credentials provider routes; `SessionProvider`/Google login. |
| `/api/auth/login` | POST | Public | Credential check, verification/OTP initiation; login page. |
| `/api/auth/logout` | POST | Public | Clears app token cookie; user/Admin logout controls. |
| `/api/auth/register` | POST | Public | Validates and creates user, issues verification email; register page. |
| `/api/auth/resend-otp` | POST | Public | Resends login OTP; OTP component. |
| `/api/auth/reset-password/send-otp` | POST | Public | Starts password-reset OTP; reset page. |
| `/api/auth/reset-password/verify-otp` | POST | Public | Verifies reset OTP; reset page. |
| `/api/auth/reset-password/update-password` | PUT | Public | Updates password after reset flow; `updatePassword.jsx`. |
| `/api/auth/sso-bridge` | POST | NextAuth session | Resolves/creates local user and sets app JWT cookie; `/after-google-login`. |
| `/api/auth/verify-email` | POST | Public | Verifies emailed JWT token; email verification page. |
| `/api/auth/verify-otp` | POST | Public | Verifies login OTP, sets app JWT cookie; login/OTP UI. |
| `/api/profile/get` | GET | User | Loads current profile; profile page. |
| `/api/profile/update` | PUT | User | Updates profile and Cloudinary avatar; profile page. |
| `/api/dashboard/user` | GET | User | Account dashboard summary; `/my-account`. |
| `/api/user-order` | GET | User | Current user’s orders; `/orders`. |
| `/api/user-order/notifications` | GET | User | Current user’s order notifications; Header. |
| `/api/customers` | GET | Admin | Paginated customer records; Admin customers table. |
| `/api/customers/export` | GET | Admin | Customer CSV source; Admin table export. |
| `/api/customers/delete` | DELETE, PUT | Admin | Soft/permanent deletion according to `deleteType`; table/trash. |

### Categories

| Endpoint | Method | Auth | Responsibility / principal caller |
|---|---|---|---|
| `/api/category` | GET | Admin | Paginated category list, hierarchy filters, trash; CategoryManager/ProductEditor. |
| `/api/category/create` | POST | Admin | Creates parent or child category; category forms. |
| `/api/category/update` | PUT | Admin | Edits name/slug/parent/media/visibility fields; category edit. |
| `/api/category/get/[id]` | GET | Admin | Loads category for edit. |
| `/api/category/delete` | DELETE, PUT | Admin | Soft/permanent delete or restore flow. |
| `/api/category/export` | GET | Admin | Category table export. |
| `/api/category/status` | PATCH | Admin | Draft/publish status; CategoryManager. |
| `/api/category/visibility` | PATCH | Admin | Show/hide categories; CategoryManager. |
| `/api/category/get-category` | GET | Public | Public category selector/filter data; shop Filter. |
| `/api/category/navigation` | GET | Public | Visible navigation category tree; Header/Footer. |

### Products and variants

| Endpoint | Method | Auth | Responsibility / principal caller |
|---|---|---|---|
| `/api/product` | GET | Admin | Paginated product list/trash; product table. |
| `/api/product/create` | POST | Admin | Validates draft product, managed type, media/chart, slug, and price; ProductEditor. |
| `/api/product/update` | PUT | Admin | Validates/updates product; ProductEditor. |
| `/api/product/get/[id]` | GET | Admin | Loads product for edit. |
| `/api/product/delete` | DELETE, PUT | Admin | Soft/permanent delete or restore. |
| `/api/product/export` | GET | Admin | Product table export. |
| `/api/product/status` | PUT | Admin | Product publish/archive/status transitions; Product/Variant tables and publish workflow. |
| `/api/product/duplicate` | POST | Admin | Duplicates product; product table. |
| `/api/product/options` | GET | Admin | Returns selector-only `_id`, name, slug, optionGroups, status; VariantEditor. |
| `/api/product/details/[slug]` | GET | Public | Public product, valid variants, prices, option values, review count, and chart; product page. |
| `/api/product/get-featured-product` | GET | Public | Product list for legacy `FeaturedProduct.jsx` component (no active route import found). |
| `/api/shop` | GET | Public | Paginated/filterable/sorted public products with media/variant price fields; shop page. |
| `/api/product-variant` | GET | Admin | Paginated variant list/trash; variant table. |
| `/api/product-variant/create` | POST | Admin | Validates and inserts 1–100 variants for one product; VariantEditor. |
| `/api/product-variant/update` | PUT | Admin | Edits one variant; VariantEditor. |
| `/api/product-variant/get/[id]` | GET | Admin | Loads variant for edit. |
| `/api/product-variant/delete` | DELETE, PUT | Admin | Soft/permanent delete or restore. |
| `/api/product-variant/export` | GET | Admin | Variant table export. |
| `/api/product-variant/status` | PUT | Admin | Publish/archive status changes; variant table. |
| `/api/product-variant/duplicate` | POST | Admin | Duplicates a variant; variant table. |
| `/api/product-variant/colors` | GET | Public | Distinct color options for storefront filters. |
| `/api/product-variant/size` | GET | Public | Distinct size options for storefront filters. |

### Product types and size charts

| Endpoint | Method | Auth | Responsibility / principal caller |
|---|---|---|---|
| `/api/product-type` | GET, POST | Admin | Product type list/create; ProductType table/editor. |
| `/api/product-type/options` | GET | Admin | Published, visible, non-deleted type options; ProductEditor. |
| `/api/product-type/get/[id]` | GET | Admin | Loads type for edit. |
| `/api/product-type/update` | PUT | Admin | Updates type name/slug; ProductTypeEditor. |
| `/api/product-type/status` | PUT | Admin | Publish/unpublish/archive/restore statuses. |
| `/api/product-type/visibility` | PUT | Admin | Show/hide type. |
| `/api/product-type/delete` | DELETE, PUT | Admin | Safe soft/permanent delete or restore. |
| `/api/product-type/export` | GET | Admin | Product type table export. |
| `/api/size-chart` | GET, POST | Admin | Paginated chart listing/create; ProductEditor/SizeChartEditor. |
| `/api/size-chart/get/[id]` | GET | Admin | Loads chart for edit. |
| `/api/size-chart/update` | PUT | Admin | Updates image/measurement chart. |
| `/api/size-chart/status` | PUT | Admin | Active/archive status. |
| `/api/size-chart/duplicate` | POST | Admin | Duplicates a chart. |
| `/api/size-chart/delete` | DELETE, PUT | Admin | Soft/permanent delete or restore. |
| `/api/size-chart/export` | GET | Admin | Chart table export. |

### Media and homepage

| Endpoint | Method | Auth | Responsibility / principal caller |
|---|---|---|---|
| `/api/media` | GET | Admin | Paginated media library; Media page/MediaModel. |
| `/api/media/create` | POST | Admin | Persists Cloudinary upload metadata as media rows; UploadMedia. |
| `/api/media/get/[id]` | GET | Admin | Loads media metadata for edit. |
| `/api/media/update` | PUT | Admin | Updates alt/title metadata; media edit page. |
| `/api/media/delete` | DELETE, PUT | Admin | Soft/permanent delete or restore. |
| `/api/cloudinary-signature` | POST | Admin | Signs permitted Cloudinary upload parameters; CldUploadWidget. |
| `/api/homepage` | GET | Public | Homepage settings, visible categories, and either selected featured products in saved order or recent products; HomeLanding. |
| `/api/homepage` | PUT | Admin | Validates content, internal destinations, active image media, and selected visible categories/published products before updating homepage settings. |
| `/api/homepage/settings` | GET | Public | Returns the limited public marquee/newsletter/delivery settings used by checkout, product detail, and newsletter UI. |

### Orders, cart, payment, coupon

| Endpoint | Method | Auth | Responsibility / principal caller |
|---|---|---|---|
| `/api/cart-verification` | POST | Public | Revalidates product/variant availability and authoritative price before checkout. |
| `/api/payment/get-order-id` | POST | Public | Generates a `COD-<timestamp>` ID; no external payment gateway call is active. |
| `/api/payment/save-order` | POST | Public | Validates cart against current published records, recalculates totals/coupon/shipping, creates order and attempts email. |
| `/api/orders` | GET | Admin | Paginated orders/trash; Admin order table. |
| `/api/orders/get/[orderid]` | GET | Public | Looks up an order by order ID and returns populated customer/order data; customer details page/invoice. |
| `/api/orders/update-status` | PUT | Admin | Updates order status and sends notification email; Admin order detail. |
| `/api/orders/delete` | DELETE, PUT | Admin | Soft/permanent delete or restore. |
| `/api/orders/export` | GET | Admin | Order table export. |
| `/api/coupon` | GET | Admin | Paginated coupon list/trash. |
| `/api/coupon/create` | POST | Admin | Creates validated coupon; coupon form. |
| `/api/coupon/update` | PUT | Admin | Updates coupon. |
| `/api/coupon/get/[id]` | GET | Admin | Loads coupon for edit. |
| `/api/coupon/delete` | DELETE, PUT | Admin | Soft/permanent delete or restore. |
| `/api/coupon/export` | GET | Admin | Coupon table export. |
| `/api/coupon/apply` | POST | Public | Checks coupon validity and minimum spend; checkout. |

### Reviews, newsletter, dashboard, utilities

| Endpoint | Method | Auth | Responsibility / principal caller |
|---|---|---|---|
| `/api/review` | GET | Admin | Paginated review moderation table. |
| `/api/review/create` | POST | User | Creates authenticated user review; ProductReview. |
| `/api/review/get` | GET | Public | Public review list; review UI. |
| `/api/review/details` | GET | Public | Public review summary/details. |
| `/api/review/delete` | DELETE, PUT | Admin | Review deletion/trash handling. |
| `/api/review/export` | GET | Admin | Review export. |
| `/api/subscribe` | POST | Public | Validates consent, saves subscriber/token hash, attempts Resend welcome mail. |
| `/api/subscribe/unsubscribe` | POST | Public | Unsubscribes with token verification. |
| `/api/subscribe/subscribers` | GET, PATCH | Admin | Lists/updates subscriber status; Newsletter page. |
| `/api/subscribe/export` | GET | Admin | Subscriber export. |
| `/api/dashboard/admin/count` | GET | Admin | Admin count cards. |
| `/api/dashboard/admin/latest-order` | GET | Admin | Recent order widget. |
| `/api/dashboard/admin/latest-review` | GET | Admin | Recent review widget. |
| `/api/dashboard/admin/monthly-sales` | GET | Admin | Monthly sales chart. |
| `/api/dashboard/admin/order-status` | GET | Admin | Order status chart. |
| `/api/test` | GET | Public | Database connection diagnostic response. |
| `/api/faker/product` | POST | Public (no role guard) | Inserts bulk fake products/variants; see confirmed risk in section 14. |

## 6. MongoDB database architecture

The following are **code-defined schemas and explicit collection names**. The project was not connected to a live database during this audit, so collection existence, live indexes, document shape, and data counts remain unverified.

| Model / collection in code | Main fields and relationships |
|---|---|
| `User` / `users` (`models/user.model.js`) | `role` (`user`/`admin`), name, unique email, password (select false; bcrypt pre-save), avatar URL/public ID, email verification, phone/address, soft-delete timestamp. |
| `Category` / `categories` (`models/Category.model.js`) | Name/slug, optional department, self-reference `parentCategory`, `Media` image reference, visible/navigation flags, draft/published state, sort order, soft delete. Parent-child hierarchy is stored as ObjectId references. Code declares slug and partial active-name-per-parent indexes plus field indexes. |
| `Product` / `products` (`models/Product.model.js`) | Name/unique slug, required `Category` ref, base prices/discount schedule, `productType` string slug (not a ProductType ObjectId), dynamic `optionGroups`, optional `SizeChart` ref, `Media[]`, description, status and soft delete. |
| `ProductVariant` / `productvariants` (`models/ProductVariant.model.js`) | Required `Product` ref, legacy color/size plus `optionValues[]`, optional price override/discount schedule, unique SKU, status, `Media[]`, soft delete. Product stock is not a declared schema field. |
| `ProductType` / `producttypes` (`models/ProductType.model.js`) | Name, unique lowercase slug, draft/published/archived state, visibility, soft delete. Product stores its slug string, so there is no Mongoose ref enforcing it. |
| `SizeChart` / `sizecharts` (`models/SizeChart.model.js`) | Name, image/measurements type, optional Media ref, dynamic columns and rows, active/archived state, soft delete. |
| `Media` / `medias` (`models/Media.model.js`) | Cloudinary asset/public IDs, path, thumbnail and secure URLs, alt/title, soft delete. This stores metadata/references, not image bytes. |
| `Order` / `orders` (`models/Order.model.js`) | Optional User ref, shipping/contact snapshot, embedded line items with Product and ProductVariant refs plus name/quantity/prices, subtotal/delivery charge/discount/coupon/total, status, payment method, order ID, soft delete. |
| `Coupon` / `coupons` (`models/Coupon.model.js`) | Coupon code, percent discount, minimum spend, validity date, soft delete. |
| `Review` / `reviews` (`models/Review.model.js`) | Required Product and User refs, rating/title/body, soft delete. |
| `OTP` / `otps` (`models/Otp.model.js`) | Email, OTP, expiry timestamp; TTL index on `expiresAt`. |
| `NewsletterSubscriber` / `newslettersubscribers` (`models/NewsletterSubscriber.model.js`) | Unique lowercase email, subscribed/unsubscribed status, consent/subscription dates, hashed unsubscribe token (select false). |
| `HomepageSettings` / `homepagesettings` (`models/HomepageSettings.model.js`) | Unique key (home), hero copy/media, ordered banner media, marquee/free-delivery flags, section visibility/copy, benefit/newsletter copy, and ordered featured Category/Product reference arrays. |

### Relationship summary

- Category → parent Category (self-reference); category image → Media.
- Product → Category, optional SizeChart, many Media references; product’s type is a plain slug string.
- ProductVariant → Product and many Media references.
- Order → optional User and embedded line items referencing Product and ProductVariant, while retaining names/prices as order snapshots.
- Review → Product and User.
- SizeChart and HomepageSettings → optional Media; homepage settings also reference ordered banner Media, featured Categories, and featured Products.
- Uploaded media files live on Cloudinary; MongoDB records hold metadata and URLs.

Schema uniqueness declarations depend on MongoDB indexes being present to enforce uniqueness. This audit did not inspect the live index catalog.

### Database connections

- `lib/databaseConnection.js` caches a Mongoose connection/promise on `global.mongoose`, uses database name `NEXTJS-ECOMMERCE-WEBSITE`, disables command buffering, and sets 8-second server-selection/connect timeouts. It clears the cached promise after connection failure and reports a sanitized `DatabaseConnectionError`.
- `lib/mongodb.js` separately constructs a MongoDB Node driver client/promise; no application import of this module was found in the source search. It has no explicit server-selection timeout here.
- Several scripts use their own MongoClient with a 15-second selection timeout. They can mutate or read data, so they were not run.
- Live network reachability, connection pool behavior, data, and indexes were not tested.

## 7. Frontend → API → model mapping

| Frontend page/component | API endpoint(s) | Handler/model layer | Data responsibilities |
|---|---|---|---|
| `HomeLanding.jsx` | GET `/api/homepage` | `app/api/homepage/route.js`; HomepageSettings, Category, Product, Media | Fetch managed hero/banner/marquee/section settings, visible category data/media, and configured featured products or newest products. |
| `Header.jsx`, `Footer.jsx` | GET `/api/category/navigation`; Header also `/api/user-order/notifications` | category route + `categoryVisibility`; user order route + Order | Render category navigation, direct Shop entry, and authenticated notifications. |
| `shop/page.jsx`, `Filter.jsx`, `ProductBox.jsx` | GET `/api/shop`, `/api/category/get-category`, `/api/product-variant/colors`, `/api/product-variant/size` | shop/category/variant handlers; Product, Category, ProductVariant, Media | Server-side filters/sorting/page results; cards display first product media. |
| Product page, `ProductDetails.jsx` | GET `/api/product/details/[slug]`, `/api/homepage/settings`; POST `/api/review/create`; public review read endpoints | Product details/review/settings handlers; Product, ProductVariant, SizeChart, Review, Media, HomepageSettings | Load product/variant/options/chart/reviews and promotion display; render swatches/gallery/zoom; add wishlist/cart line; submit/read reviews. |
| Cart page and Header cart | No persistent cart API; checkout uses POST `/api/cart-verification` | `cartReducer`; cart verification route; ProductVariant/Product/Category/Media | Persist line items client-side, then re-check eligibility and price server-side. |
| Checkout page | GET `/api/homepage/settings`; POST `/api/coupon/apply`, `/api/payment/get-order-id`, `/api/payment/save-order` | settings/coupon/order handlers; HomepageSettings, Coupon, ProductVariant, Product, Order; `lib/shipping.js`, `getEffectiveVariantPrice` | Display active shipping policy, validate current choices, recompute delivery/order totals server-side, persist delivery charge; payment-ID route is COD placeholder. |
| User profile | GET `/api/profile/get`, PUT `/api/profile/update` | profile routes; User, Cloudinary | Read/update token owner profile/avatar. |
| Account/orders pages | GET `/api/dashboard/user`, `/api/user-order` | dashboard/order routes; Order | Current-user dashboard and order history. |
| Public order detail/invoice | GET `/api/orders/get/[orderid]` | order lookup route; Order populated with Product/ProductVariant/Media | Resolve customer-facing order receipt by order ID. Route has no auth helper; see findings. |
| Admin product form | GET `/api/category`, `/api/size-chart`, `/api/product-type/options`, optional `/api/product/get/[id]`; POST `/api/product/create` or PUT `/api/product/update` | ProductEditor + product routes; Product, Category, ProductType, SizeChart, Media | Populate selectors, validate/save product and media references. |
| Admin variant form | GET `/api/product/options`, optional `/api/product-variant/get/[id]`; POST `/api/product-variant/create` or PUT `/api/product-variant/update`, optionally PUT `/api/product/status` | VariantEditor and variant/product routes; Product, ProductVariant, Media | Lightweight product selector; option values, SKU, price override, media, status. |
| Admin Product Types | `/api/product-type` family | ProductTypeEditor/routes; ProductType and Product | Manage type records; product forms receive eligible slugs. |
| Admin categories | `/api/category` family | CategoryManager/forms/routes; Category and Media | Preserve parent references and public visibility/status. |
| Admin size charts | `/api/size-chart` family | SizeChartEditor/routes; SizeChart and Media | Manage image or custom measurement chart records. |
| Admin media | `/api/cloudinary-signature`, `/api/media` family | UploadMedia/MediaModel; Cloudinary, Media | Upload bytes externally, then persist/query metadata records. |
| Admin tables | Per-entity list/export/delete/status routes | Datatable/DatatableWrapper, `lib/column.js`, `useDeleteMutation` | Shared server paging/filter/sort, CSV, soft-delete/restore/permanent delete. |
| Admin dashboard | `/api/dashboard/admin/*` | Dashboard widgets and routes; Product, Category, Order, Review, User | Counts, summaries, chart series, latest rows. |
| Newsletter | POST `/api/subscribe`, `/api/subscribe/unsubscribe`; Admin subscribers endpoints | newsletter routes; NewsletterSubscriber; Resend | Consent/subscriber state and hashed unsubscribe token; email through Resend. |

Shared response and validation dependencies: `lib/helperFunction.js` provides `response`/`catchError`; `lib/zodSchema.js` provides common Zod fields; product-specific validation/pricing/category hierarchy is in `lib/productSchemas.js`, `lib/productPricing.js`, `lib/categoryTree.js`, and `lib/categoryVisibility.js`.

## 8. Images, media, and static assets

Static images are under the project’s misspelled but consistently referenced path `public/assests/images/`. The public files are:

| Asset | Observed use |
|---|---|
| `adminLogoDark.png`, `adminLogoLight.png` | Admin account/avatar fallback in `UserDropdown.jsx`. |
| `advertising-banner.png` | No source reference found; likely unused. |
| `black.png` | Checkout confirmation/background artwork. |
| `google-icon.png` | No source reference found; likely unused (Google button may render icon another way). |
| `img-placeholder.webp` | Product/cart/order/media fallback imagery. |
| `loading.svg` | Shared/product/checkout loading visuals. |
| `logo-bgb.png` | Store header/footer and auth pages. |
| `logo-bgw.png` | Checkout confirmation logo. |
| `logo-black.png`, `logo-white.png` | Admin sidebar/topbar logo variants. |
| `not-found.png` | Admin dashboard latest-order/latest-review empty-state art. |
| `page-title.png` | `WebsiteBreadcrumb.jsx` banner background. |
| `smilish-hero-couple.png` | Default HomeLanding hero artwork when no Admin-managed hero media is selected. |
| `banners/banner-1.jpg`–`banner-6.jpg` | Default HomeLanding side-banner images when Admin-managed banners are not selected. |
| `Slider1.png` | Imported by the unreferenced `MainSlider.jsx`; no active page usage found. |
| `Slider2.png`, `Slider3.png`, `Slider4.png` | Imported by the unreferenced `MainSlider.jsx`; no active page usage found. |
| `user.png` | Header/profile/review and Admin dashboard avatar fallback. |
| `verification-failed.gif`, `verified.gif` | Email verification result page. |

Dynamic product/category/hero/banner/chart images are stored on Cloudinary. `next.config.mjs` permits Cloudinary HTTPS for `next/image`. Upload flow: Admin UI opens the Cloudinary widget → `/api/cloudinary-signature` verifies Admin and signs parameters with the server secret → Cloudinary returns asset metadata → `/api/media/create` creates Media records → product/category/variant/chart/homepage fields persist Media ObjectIds → API routes populate secure URLs for display. Homepage hero artwork and up to six ordered side banners can be selected in Admin Homepage; category and product cards use their images managed by the category/product editors. Local homepage artwork remains as a fallback when no managed image is selected.

Product cards use the first `product.media` image. Product detail gallery reads the selected variant’s `media` array and now falls back to product media when that variant has no image; a placeholder is used only when both sources lack an image.

To replace a static logo or the default fallback banner, update the corresponding file under `public/assests/images/` and keep its existing referenced path/format. For homepage hero/banners, upload via Admin Media and select the Media record in Admin Homepage. Product/category imagery is managed through the respective existing Admin editors rather than editing URLs in product/category documents. No static assets were changed in the implementation update.

## 9. Styling and UI architecture

- `app/globals.css` imports Tailwind and `tw-animate-css`, declares CSS design tokens with OKLCH colors, and applies base foreground/background/border rules.
- `tailwind.config.js` scans `app/` and `components/`; no custom Tailwind breakpoints were found. Responsive behavior uses standard classes such as `sm`, `md`, `lg`, and `xl`.
- `postcss.config.mjs` enables `@tailwindcss/postcss`; `app/ckeditor5.css` is the large CKEditor theme stylesheet imported by `components/Application/Admin/Editor.jsx`.
- `Assistant` is configured in root `app/layout.jsx`; the storefront layout applies `Kumbh_Sans`. Admin uses `next-themes` and MUI light/dark themes from `lib/materialTheme.js`.
- Radix-style reusable primitives are in `components/ui/`; MUI and Material React Table power Admin tables; Recharts powers dashboard charts.
- Toasts use React Toastify. The app does not import Bootstrap CSS; no Bootstrap theme system was found.
- Animations/libraries exist in the manifest (for example Framer Motion/GSAP), but presence in the manifest alone does not establish active use.
- Homepage marquee animation respects `prefers-reduced-motion`; product page gallery, options, size guide and information tabs use responsive layouts.

## 10. Authentication and authorization

### Custom app JWT flow

`/api/auth/login` validates email/password, checks verification, and sends an OTP. `/api/auth/verify-otp` verifies the OTP, creates a signed JWT with role/user ID/name/avatar, and sets `access_token`. Registration creates the user and sends an email verification URL. Reset routes send/verify OTP and update the password. Password hashing is also performed by the User model’s pre-save hook.

`lib/authentication.js` verifies `access_token` with `SECRET_KEY` and checks the requested role. API routes call it directly for protected Admin/User endpoints. `middleware.js` verifies the same cookie for `/admin`, `/my-account`, and `/auth` pages; it does not protect API routes by itself.

### Google / NextAuth flow

`app/api/auth/[...nextauth]/route.js` configures Google and Credentials providers with NextAuth JWT sessions. `GoogleLoginButton.jsx` starts the OAuth flow; `/after-google-login` calls `/api/auth/sso-bridge`, which requires a NextAuth session, upserts a local User, and issues the app `access_token` cookie.

The Credentials provider queries `UserModel.findOne()` without `.select('+password')`, while the schema declares `password` as `select: false`. If this provider path is used, it will not have the stored hash to compare; the custom login endpoint does explicitly select the password.

Cookie `httpOnly` and `secure` flags are set only when `NODE_ENV === 'production'`; `sameSite` is `lax`. Admin authorization is role-based. Most user endpoints derive user ID from the signed token, but the public order-save endpoint also accepts a client-supplied optional user ID (see technical debt).

## 11. Third-party integrations and environment variables

Only variable **names** are included. Sources listed indicate code references, not whether values are set or valid.

| Variable name | Purpose / code locations |
|---|---|
| `MONGODB_URI` | Mongoose connection, unused standalone MongoClient helper, and scripts: `lib/databaseConnection.js`, `lib/mongodb.js`, `scripts/*`. |
| `SECRET_KEY` | Custom app JWT sign/verify: auth routes, `lib/authentication.js`, `middleware.js`. |
| `NEXTAUTH_SECRET` | NextAuth config in `app/api/auth/[...nextauth]/route.js`. |
| `NEXTAUTH_URL` | Present as a local env name; no direct `process.env.NEXTAUTH_URL` reference found (NextAuth may consume it by convention). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | NextAuth Google provider configuration. |
| `NEXT_PUBLIC_BASE_URL` | Verification/order email links and Admin table URL construction; auth, order routes, `Datatable.jsx`. |
| `NEXT_PUBLIC_API_BASE_URL` | Product detail and invoice/order server requests; also referenced by legacy `FeaturedProduct.jsx`. |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_API_KEY`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET` | Browser Cloudinary widget configuration and upload preset validation. |
| `CLOUDINARY_SECRET_KEY` | Server-side Cloudinary signing in `lib/cloudinary.js` and `/api/cloudinary-signature`. |
| `NODEMAILER_HOST`, `NODEMAILER_PORT`, `NODEMAILER_EMAIL`, `NODEMAILER_PASSWORD` | SMTP mail helper `lib/sendMail.js` for account/order flows. |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `SITE_URL` | Newsletter mail sender/unsubscribe URLs in `lib/newsletterEmail.js`; documented in `README.md`. These names were not in the `.env.local` name-only listing. |
| `NODE_ENV` | Development/production cookie flags, Mongoose helper selection, and logging behavior. |

External services evidenced in source: MongoDB, Cloudinary, Google OAuth/NextAuth, SMTP via Nodemailer, and Resend. No active shipping provider or payment gateway integration was found. Payment/order-ID code currently labels IDs `COD-<timestamp>`; shipping is a fixed 200 amount below a 2000 subtotal and free at/above that threshold in the checkout/order handler.

## 12. Configuration and deployment

- `npm run dev`: `next dev --turbopack`
- `npm run build`: `next build`
- `npm start`: `next start`
- `npm run lint`: `eslint`
- No `test` script is declared. Existing Node tests are `tests/productTypes.test.mjs` and `tests/databaseConnection.test.mjs`.
- Next Image remote host is limited to HTTPS `res.cloudinary.com`.
- `NEXT_PUBLIC_*` settings are bundled for client use where referenced; secret DB, JWT, SMTP, Google, and Cloudinary signing values must remain server-side.
- No `vercel.json` or deployment workflow was found in the root inventory. The project is a standard Next.js app and may be deployed to a compatible host, but no deployment has been verified here.
- Migration/seed/backup scripts under `scripts/` are operational tools with database side effects; they were not run.
- Local versus production behavior differs for cookie `httpOnly`/`secure` flags and the MongoDB helper’s client caching. Actual deployed environment settings and runtime behavior are unverified.

## 13. Important dependencies and interconnections

| Shared file | Used by / invariant |
|---|---|
| `lib/databaseConnection.js` | Most Mongoose handlers; preserve cached promise, error handling, and bounded connection wait. |
| `lib/authentication.js`, `middleware.js` | API role checks and page redirects; API routes still need their own explicit guard. |
| `lib/helperFunction.js` | Common response/error, OTP, table-column, and status helpers. |
| `lib/apiRequest.js`, `hooks/useFetch.js` | Shared API timeout and user-facing error conversion; `useFetch` clears loading in `finally`. |
| `lib/zodSchema.js`, `lib/productSchemas.js`, `lib/productTypeSchemas.js` | Common and domain-specific request validation. |
| `lib/productPricing.js` | Product/variant price calculations used in forms and server routes; changing it affects displayed and order prices. |
| `lib/categoryTree.js`, `lib/categoryVisibility.js` | Admin nested category selectors and public category filtering/ancestor visibility. |
| `lib/cloudinary.js`, `lib/media.js` | Cloudinary signing/configuration and video detection. |
| `lib/column.js`, `lib/helperFunction.js`, `components/Application/Admin/Datatable.jsx` | Shared Admin table column/metadata and server query contract. |
| `hooks/useDeleteMutation.js` | Shared soft/permanent delete mutation and query invalidation. |
| `store/store.js`, `store/persistStorage.js`, `store/reducer/*` | Persisted app state; cart UI and auth state depend on reducer action names. |
| `lib/wishlist.js` | Browser localStorage wishlist used by cards and wishlist page. |
| `routes/WebsiteRoute.js`, `routes/AdminPanelRoutes.js` | Shared navigation destinations; update alongside route/page changes. |
| `lib/sendMail.js`, `email/*` | SMTP templates/delivery for auth and order flows. Newsletter mail is separate via `lib/newsletterEmail.js`. |

## 14. Existing issues and technical debt

Findings below are from source inspection, not an attempted exploit or live database test.

### Confirmed code-level issues

1. **Unauthenticated fake-data writer:** `app/api/faker/product/route.js` exports public `POST` and inserts five products per category plus 20 variants per product. It has no role guard and can write large amounts of data if invoked. It was not invoked. The empty-category branch also references `res.status(...)`, although `res` is not defined in this Next route handler.
2. **Public order lookup returns personal details:** `app/api/orders/get/[orderid]/route.js` has no authentication/ownership check and returns a populated order containing contact/shipping fields. The order ID is used as the lookup key. Treat this as a privacy/access-control risk requiring explicit product decision.
3. **Credential/OTP logging:** `app/api/auth/login/route.js` logs the incoming payload, entered password, stored password hash, and generated OTP; `verify-otp` logs payload/normalized OTP. These values should not be written to production logs.
4. **Media edit page has unresolved identifiers:** `app/(root)/(admin)/admin/media/edit/[id]/page.jsx` uses `ADMIN_MEDIA_EDIT` without importing it and calls `getErrorMessage` in its catch path without defining/importing it. Breadcrumb rendering and error handling can fail.
5. **Missing-order null dereference:** `app/api/orders/get/[orderid]/route.js` logs `orderData.ordernote` before checking whether `orderData` is null, so a not-found order can throw before the intended 404 branch.
6. **Credentials provider password selection mismatch:** NextAuth Credentials provider reads a User without explicitly selecting the schema’s `select: false` password field, unlike the custom login route.
7. **Cart page stale handler:** `app/(root)/(website)/cart/page.jsx` defines an unused `handleQty` that dispatches `updateQty`, which is not imported/exported by the active cart reducer. Current buttons use the valid increase/decrease actions; invoking the stale helper would fail.
8. **Separate DB abstraction:** `lib/mongodb.js` exists beside the Mongoose connection helper but is not imported by app source. It creates a separate MongoClient promise and has no explicit timeout in its options. Avoid adding route usage without deciding on one shared connection strategy.
9. **Legacy code/assets:** `MainSlider.jsx`, `FeaturedProduct.jsx`, and `Testimonial.jsx` have no active page imports found. `Slider2.png`–`Slider4.png`, `advertising-banner.png`, and `google-icon.png` have no active use found. These are likely dead/legacy, not automatically safe to delete.
10. **Commented/duplicated code:** Large old implementation blocks remain in files such as storefront Cart, Product details, cart reducer, profile/orders pages, and `app/layout.jsx`. This complicates maintenance and code search.

### Potential risks / behavior to verify before changing

- `GET /api/orders/get/[orderid]` uses predictable-looking `COD-<timestamp>` IDs from the active order-ID handler; combined with public lookup this increases enumeration risk. No order was queried.
- `/api/payment/save-order` is public and accepts optional client-supplied `user_id`; it recalculates product prices/totals but uses that ID to associate the order. Prefer deriving identity from a verified token when associating signed-in customers.
- `/api/shop` builds a Mongo regex from user query text and accepts parsed `limit` without a visible maximum cap. Unbounded query inputs may permit expensive searches/large responses.
- **Resolved in the 2026-12-29 implementation update:** product detail gallery falls back to product media when the selected variant has no assigned image.
- Product detail and order pages contain server-side error fallback behavior; product page maps request failures to a generic “Data not found” UI, which can obscure operational failures.
- Some URLs concatenate `NEXT_PUBLIC_API_BASE_URL` directly (`order-details`/invoice) while product details construct a host fallback. Their behavior depends on deployment variable configuration, which was not tested.
- Newsletter welcome email can be unconfigured separately from database persistence; the API explicitly returns a saved-subscription response with `emailSent: false`.
- Category/product/variant/media soft deletion and Mongoose unique indexes need live index/data review before migrations or destructive operations; no live data state was inspected.
- `app/api/payment/get-order-id` connects to MongoDB even though its current COD implementation generates a timestamp ID. This is unnecessary connection work in the current code path.

## 15. Feature implementation guide

| Future task | Start with these files |
|---|---|
| Change homepage hero/sections, marquee, banners, or featured selection | `components/Application/Website/HomeLanding.jsx`, `components/Application/Website/NewsletterForm.jsx`, `app/(root)/(admin)/admin/homepage/page.jsx`, `app/api/homepage/route.js`, `app/api/homepage/settings/route.js`, `models/HomepageSettings.model.js`, `models/Media.model.js`, category/product Admin editors. |
| Update header/navigation/footer | `components/Application/Website/Header.jsx`, `Footer.jsx`, `Search.jsx`, `Cart.jsx`, `lib/adminSidebarMenu.js` (Admin only), `app/api/category/navigation/route.js`, `lib/categoryVisibility.js`. |
| Change product cards/listing | `components/Application/Website/ProductBox.jsx`, `Filter.jsx`, `Sorting.jsx`, `app/(root)/(website)/shop/page.jsx`, `app/api/shop/route.js`, `lib/productPricing.js`. |
| Add an Admin section | `routes/AdminPanelRoutes.js`, `lib/adminSidebarMenu.js`, `app/(root)/(admin)/admin/<section>/`, related `components/Application/Admin/`, matching `app/api/<domain>/route.js`, `lib/column.js`, trash configuration if soft-delete applies. |
| Add/change product fields | `models/Product.model.js`, `lib/productSchemas.js`, `components/Application/Admin/ProductEditor.jsx`, `app/api/product/create/route.js`, `app/api/product/update/route.js`, product read/list/detail APIs and storefront display. |
| Change product variants/options | `models/ProductVariant.model.js`, `models/Product.model.js`, `lib/productSchemas.js`, `lib/productPricing.js`, `components/Application/Admin/ProductOptionsBuilder.jsx`, `VariantEditor.jsx`, `ProductDetails.jsx`, variant create/update APIs, product details/shop/cart verification/order save. |
| Add a Mongo model | `models/<Model>.model.js`, consuming API route(s), validation in `lib/`, Admin/customer UI, trash/export lifecycle if applicable, and database tests. Confirm collection/index strategy separately; do not infer live collection state from code. |
| Create/modify an API | `app/api/<domain>/route.js`, `lib/authentication.js`, `lib/helperFunction.js`, relevant Zod schema/model, caller page/component, and route-specific tests. Add API role checks in the handler, not only middleware. |
| Change image upload | `components/Application/Admin/UploadMedia.jsx`, `MediaModel.jsx`, `Media.jsx`, `app/api/cloudinary-signature/route.js`, `app/api/media/create/route.js`, `lib/cloudinary.js`, `models/Media.model.js`, `next.config.mjs`. |
| Update checkout/order or delivery policy | `app/(root)/(website)/checkout/page.jsx`, `app/api/homepage/settings/route.js`, `app/api/cart-verification/route.js`, `app/api/payment/get-order-id/route.js`, `app/api/payment/save-order/route.js`, `app/api/coupon/apply/route.js`, `models/HomepageSettings.model.js`, `models/Order.model.js`, `lib/shipping.js`, order detail/admin/invoice pages and email templates. |
| Change authentication | `app/(root)/auth/*`, `app/api/auth/*`, `app/after-google-login/page.jsx`, `lib/authentication.js`, `middleware.js`, `models/user.model.js`, `models/Otp.model.js`, `store/reducer/authReducer.js`, `components/Application/GlobalProvider.jsx`. |

## 16. Data-flow diagrams

### Overall application architecture

```mermaid
flowchart LR
  Browser[Customer or Admin browser]
  Next[Next.js App Router]
  Store[Redux persisted cart/auth]
  API[app/api route handlers]
  Mongoose[Mongoose models]
  Mongo[(MongoDB)]
  Cloudinary[Cloudinary media]
  Mail[SMTP / Resend]
  Browser --> Next
  Browser <--> Store
  Next --> API
  API --> Mongoose --> Mongo
  Browser --> Cloudinary
  API --> Cloudinary
  API --> Mail
```

### Frontend → API → backend → MongoDB

```mermaid
flowchart LR
  UI[Page or component]
  Client[Axios / useFetch / React Query]
  Handler[app/api/.../route.js]
  Guard[isAuthenticated role check]
  Shared[Validation, pricing, category helpers]
  Model[Mongoose model]
  DB[(Code-configured MongoDB database)]
  UI --> Client --> Handler
  Handler --> Guard
  Handler --> Shared
  Handler --> Model --> DB
  DB --> Model --> Handler --> Client --> UI
```

### Product creation and publication

```mermaid
sequenceDiagram
  participant Admin as Admin ProductEditor
  participant API as Product APIs
  participant DB as Product/ProductType/Media
  participant Variant as VariantEditor
  Admin->>API: POST /api/product/create (draft)
  API->>DB: validate eligible type/media/chart; save product
  DB-->>API: product ID
  API-->>Admin: success + ID
  Admin->>Variant: navigate with product ID and publish intent
  Variant->>API: POST /api/product-variant/create
  API->>DB: validate option groups/SKU/media; insert variants
  Variant->>API: PUT /api/product/status (published)
  API->>DB: publish product
```

### Product image upload and retrieval

```mermaid
sequenceDiagram
  participant Admin as Admin upload/media picker
  participant Sign as /api/cloudinary-signature
  participant Cloud as Cloudinary
  participant MediaAPI as /api/media/create
  participant DB as Media and entity documents
  participant Store as Storefront API/page
  Admin->>Sign: request signed upload parameters
  Sign-->>Admin: upload signature
  Admin->>Cloud: upload one or multiple files
  Cloud-->>Admin: asset IDs and URLs
  Admin->>MediaAPI: persist upload metadata
  MediaAPI->>DB: create Media documents
  Admin->>DB: select Media references in product/category/chart
  Store->>DB: populated media URL lookup via API
  DB-->>Store: secure_url/alt/title
```

### Checkout and order creation

```mermaid
sequenceDiagram
  participant Customer
  participant Checkout
  participant Verify as /api/cart-verification
  participant Coupon as /api/coupon/apply
  participant Save as /api/payment/save-order
  participant DB as Product/Variant/Coupon/Order
  Customer->>Checkout: submit cart and shipping details
  Checkout->>Verify: POST cart lines
  Verify->>DB: verify published product/variant and current price
  DB-->>Checkout: verified cart
  Checkout->>Coupon: optional coupon check
  Checkout->>Save: POST order ID, shipping details and cart IDs/quantities
  Save->>DB: revalidate, recalculate totals, create Order
  Save-->>Checkout: success or validation failure
```

### Authentication and Admin access

```mermaid
flowchart TD
  Login[Login / Google OAuth]
  Verify[OTP or NextAuth SSO bridge]
  Cookie[Signed access_token cookie]
  Middleware[Page middleware for /admin and /my-account]
  API[Protected API route]
  Role{JWT role matches?}
  Admin[Admin page/API action]
  User[User page/API action]
  Login --> Verify --> Cookie
  Cookie --> Middleware --> Role
  Cookie --> API --> Role
  Role -->|admin| Admin
  Role -->|user| User
```

## 17. Quick reference index

### Important pages

See section 2’s complete page table. Main code entry points: storefront `app/(root)/(website)/page.jsx`, shop `app/(root)/(website)/shop/page.jsx`, product `app/(root)/(website)/product/[slug]/page.jsx`, checkout `app/(root)/(website)/checkout/page.jsx`, Admin shell `app/(root)/(admin)/admin/layout.jsx`, and Admin sidebar `components/Application/Admin/AppSidebar.jsx`.

### API endpoints

All 105 route paths, methods, guards, and caller responsibilities are listed in section 5. Endpoint sources live under `app/api/`; the most shared families are `/api/category`, `/api/product`, `/api/product-variant`, `/api/media`, `/api/orders`, `/api/size-chart`, and `/api/product-type`.

### Models and code collection names

| Model | Collection |
|---|---|
| User | `users` |
| Category | `categories` |
| Product | `products` |
| ProductVariant | `productvariants` |
| ProductType | `producttypes` |
| SizeChart | `sizecharts` |
| Media | `medias` |
| Order | `orders` |
| Coupon | `coupons` |
| Review | `reviews` |
| OTP | `otps` |
| NewsletterSubscriber | `newslettersubscribers` |
| HomepageSettings | `homepagesettings` |

These are source-defined mappings only; live collection existence was not checked.

### Reusable components

| Component area | Main paths |
|---|---|
| Storefront shell | `components/Application/Website/Header.jsx`, `Footer.jsx`, `WebsiteBreadcrumb.jsx` |
| Product display | `ProductBox.jsx`, `ProductDetails.jsx`, `Filter.jsx`, `Sorting.jsx`, `WishlistButton.jsx` |
| Account/cart/checkout | `UserPanelLayout.jsx`, `UserPanelNavigation.jsx`, `Cart.jsx`, `app/(root)/(website)/cart/page.jsx`, `checkout/page.jsx` |
| Admin table/media | `components/Application/Admin/Datatable.jsx`, `DatatableWrapper.jsx`, `MediaModel.jsx`, `UploadMedia.jsx` |
| Admin editors | `ProductEditor.jsx`, `VariantEditor.jsx`, `ProductTypeEditor.jsx`, `SizeChartEditor.jsx`, `CategoryManager.jsx` |
| Primitives | `components/ui/` (inventory in section 2) |

### Image and asset paths

All 21 static images and observed uses are listed in section 8 under `public/assests/images/`. Dynamic uploaded media uses Cloudinary, with Media references in MongoDB.

### Shared utilities and hooks

| Path | Purpose |
|---|---|
| `lib/databaseConnection.js` | Cached Mongoose connection, bounded server/connect timeout. |
| `lib/authentication.js`, `middleware.js` | API role validation and protected page redirects. |
| `lib/helperFunction.js`, `lib/apiRequest.js` | Response/error helpers, OTP/table helpers, timeout/error text. |
| `lib/productSchemas.js`, `lib/productTypeSchemas.js`, `lib/zodSchema.js` | Payload validation. |
| `lib/productPricing.js` | Shared base/variant discount calculations. |
| `lib/shipping.js` | Shared default delivery fee/threshold and delivery-charge calculation used by checkout and server order creation. |
| `lib/categoryTree.js`, `lib/categoryVisibility.js` | Nested category options and public visibility. |
| `lib/cloudinary.js`, `lib/media.js` | Cloudinary SDK config and media URL classification. |
| `lib/column.js`, `lib/materialTheme.js`, `lib/adminSidebarMenu.js` | Admin table metadata, MUI themes, sidebar menu. |
| `lib/wishlist.js`, `lib/search.js`, `lib/sortSizes.js`, `lib/showToast.js`, `lib/utils.js` | Storefront/helpers. |
| `lib/sendMail.js`, `lib/newsletterEmail.js` | SMTP and Resend senders. |
| `hooks/useFetch.js` | Axios fetch state with timeout, errors, refetch. |
| `hooks/useDeleteMutation.js` | Shared Admin delete mutation. |
| `hooks/useWindowSize.js`, `hooks/use-mobile.js` | Viewport/mobile helpers. |

### Environment-variable names and usage locations

`MONGODB_URI`, `SECRET_KEY`, `NEXTAUTH_SECRET`, `NEXTAUTH_URL`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `NEXT_PUBLIC_BASE_URL`, `NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_API_KEY`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`, `CLOUDINARY_SECRET_KEY`, `NODEMAILER_HOST`, `NODEMAILER_PORT`, `NODEMAILER_EMAIL`, `NODEMAILER_PASSWORD`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `SITE_URL`, `NODE_ENV`. Purposes and source references are in section 11; no secret values are included.

## 18. Implementation update (2026-12-29)

The following implementation work was completed after the source inventory above. These are code changes; live production behavior and external services were not tested.

### Storefront product and navigation

- `components/Application/Website/Header.jsx` now exposes a direct Shop link in desktop navigation and the mobile menu, using the existing `/shop` route.
- `app/(root)/(website)/product/[slug]/ProductDetails.jsx` now provides responsive image thumbnails and zoom, variant-aware option selection, quantity controls, add-to-cart and wishlist actions, a size-guide dialog, and description/size-chart/review tabs.
- Product color labels are normalized and mapped to color swatches, including compound names such as `Navy Blue`, `navy-blue`, and `Dark Navy Blue`.
- Product detail delivery copy reads the active free-delivery setting and otherwise reflects the existing Rs. 2,000 threshold.

### Homepage content management

- `models/HomepageSettings.model.js` stores hero/banner media, marquee destinations, the free-delivery toggle and threshold, section content, curated category/product/subcategory references, and root/subcategory image overrides. If a compiled Mongoose model is reused during hot reload, missing current schema paths are added before population so `strictPopulate` remains enabled.
- `app/(root)/(admin)/admin/homepage/page.jsx` edits those settings. Admins can pick multiple suggested internal marquee paths (including category and product pages), change homepage images for root categories and subcategories, and manage the existing homepage content and curated item order.
- `app/api/homepage/route.js` keeps the public storefront response and admin-only update. Updates validate internal marquee paths, image media, visible categories/subcategories, and published products. Curated item arrays preserve Admin order; when curated selection is off, the storefront retains its dynamic category/product behavior.
- `app/api/homepage/settings/route.js` is a public, limited settings read for the delivery toggle/threshold, marquee, and newsletter presentation; it does not expose Admin mutation.
- `components/Application/Website/HomeLanding.jsx` renders the managed hero image, side banners, marquee links, headings, benefits, visibility settings, and selected products/categories/subcategories. Homepage category images override the saved Category media image when configured; local homepage images remain fallbacks.
- `components/Application/Website/NewsletterForm.jsx` reads Admin-configured visibility and copy. `components/Application/Admin/MediaModel.jsx` now snapshots selected media when the dialog opens so closing/canceling preserves the prior selection.

### Delivery pricing and order records

- Admin can disable free delivery (the Rs. 200 delivery fee then applies to every order) or enable it at a configurable subtotal threshold, defaulting to Rs. 2,000.
- `lib/shipping.js` centralizes that calculation. Checkout reads the current public setting and threshold; order creation independently reads both settings and recalculates the charge server-side.
- `models/Order.model.js` stores `deliveryCharges`. Checkout confirmation, customer/admin order details, and invoices now show the saved delivery amount.
- When the marquee is enabled during a free-delivery promotion, the storefront automatically includes a free-delivery announcement.

## Verification summary

- `node --test tests/*.test.mjs`: 8 tests passed, including delivery-policy, product-type/category, and database-connection cases.
- `@babel/parser` successfully parsed the nine changed JavaScript/JSX files. Changed-file `git diff --check` completed without whitespace errors.
- ESLint reported no errors in the checked files, but skipped three JSX targets: the configured CLI reported “File ignored because no matching configuration was supplied.”
- A full production build is not verified. A prior build attempt ended with Node.js heap out-of-memory; at the latest check, available physical memory was approximately 600 MB, so the build was not rerun.
- No live MongoDB/Atlas, Cloudinary upload, email delivery, or deployed storefront behavior was exercised. The prior audit’s source-only and live-service caveats remain applicable.
