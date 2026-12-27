# Nextjs-Ecommerce-Website

A full-stack Next.js ecommerce website with an admin panel and customer storefront.

## Getting Started

Install dependencies:

```bash
npm install
```

Create a `.env.local` file with the required MongoDB, authentication, email, and Cloudinary configuration for the application.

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
