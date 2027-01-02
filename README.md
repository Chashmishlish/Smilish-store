# Nextjs-Ecommerce-Website

A full-stack Next.js ecommerce website with an admin panel and customer storefront.

## Getting Started

Install dependencies:

```bash
npm install
```

Create a `.env.local` file with the required MongoDB, authentication, email, and Cloudinary configuration for the application.

### Deploying to Vercel

In Vercel, open **Project → Settings → Environment Variables** and add the values below for Production (and Preview if you use preview deployments). Use your canonical HTTPS domain in place of `https://your-store.vercel.app`.

Required for the database, app authentication, Google login, and server-generated links:

```env
MONGODB_URI=
SECRET_KEY=
NEXTAUTH_SECRET=
NEXTAUTH_URL=https://your-store.vercel.app
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
NEXT_PUBLIC_BASE_URL=https://your-store.vercel.app
NEXT_PUBLIC_API_BASE_URL=https://your-store.vercel.app/api
```

Set `SECRET_KEY` and `NEXTAUTH_SECRET` to separate, strong random values. Do not put secret values in `NEXT_PUBLIC_*` variables, source files, or chat messages.

For Google login, register this authorized redirect URI with the Google OAuth client:
`https://your-store.vercel.app/api/auth/callback/google`.

For Admin media uploads, also configure `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_CLOUDINARY_API_KEY`, `NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET`, and the server-only `CLOUDINARY_SECRET_KEY`. Account verification, login OTP, and order email need `NODEMAILER_HOST`, `NODEMAILER_PORT`, `NODEMAILER_EMAIL`, and `NODEMAILER_PASSWORD`. Newsletter welcome email separately needs `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, and `SITE_URL`.

In MongoDB Atlas, allow the Vercel deployment's outbound network access using a supported static egress option or the appropriate Vercel network configuration. Avoid leaving the database open to every IP. After changing environment variables, redeploy so the new deployment picks them up.

Run the local checks with:

```bash
npm test
npm run lint
```

Run `npm run build` only after stopping the local dev server; both commands use Next.js build output under `.next`.

### Category metadata migration

Before deploying the category visibility and ordering changes, preview the MongoDB backfill:

```bash
node scripts/migrateCategoryMetadata.mjs --dry-run
```

If the preview is correct, apply it with:

```bash
node scripts/migrateCategoryMetadata.mjs
```

The script uses `MONGODB_URI` from `.env.local`, updates existing category documents in place, and is safe to rerun. It preserves category IDs, product assignments, and trash state.

### Dynamic category hierarchy migration

The hierarchy migration defaults to a dry run and requires a separate snapshot of all category documents, product-category assignments, and category indexes. Create a new, non-overwriting snapshot first:

```bash
node scripts/backupCategoryData.mjs --output="C:\backups\category-prechange.ejson"
```

Review the dry-run proposal against that snapshot:

```bash
node scripts/migrateDynamicCategoryHierarchy.mjs --backup="C:\backups\category-prechange.ejson"
```

Only after verifying the proposed parent links and archive list, apply it explicitly:

```bash
node scripts/migrateDynamicCategoryHierarchy.mjs --apply --backup="C:\backups\category-prechange.ejson"
```

The migration refuses to continue if category data or product assignments differ from the supplied backup, the expected source categories are missing, or MongoDB transactions are unavailable. It preserves existing category IDs and product assignments, archives selected categories through `deletedAt` rather than permanently deleting them, and updates the category-name index for sibling-scoped names. This is a one-time migration for the current seed data; future category management is handled dynamically through the Admin Panel and MongoDB.

### Newsletter email delivery

The newsletter stores consented subscribers in MongoDB even when email delivery has not been configured. Welcome emails are sent through Resend; without the settings below, the form will clearly report that the subscription was saved but the welcome email was not sent.

Add these values to `.env.local`:

```env
RESEND_API_KEY=re_your_resend_api_key
RESEND_FROM_EMAIL=Smilish Newsletter <newsletter@your-verified-domain.com>
SITE_URL=http://localhost:3000
```

Create a Resend API key and verify the sender domain/address in Resend before using it. Set `SITE_URL` to the canonical HTTPS URL of the deployed store in production; it is used to create subscriber unsubscribe links. Never commit real API keys or credentials.

Administrators can search subscribers, unsubscribe them, and export a status-filtered CSV from `/admin/newsletter`. The home page newsletter form requires explicit consent, and each welcome email includes both a confirmation-page link and a one-click unsubscribe header.

Start the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in the browser.
