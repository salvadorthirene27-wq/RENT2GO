# Setup and deployment

## 1. Local tools

- Node.js 20.9 or later; Node.js 22 LTS is recommended
- pnpm 10.15.1, managed through Corepack
- Git
- Provider test accounts as needed

From a fresh clone:

```bash
corepack enable
corepack prepare pnpm@10.15.1 --activate
pnpm install --frozen-lockfile
```

If Corepack cannot be enabled on a managed Windows installation, install the pinned package manager with `npm install --global pnpm@10.15.1` and rerun the frozen install. Do not replace `pnpm-lock.yaml` with an npm lockfile.

## 2. Environment

Copy `.env.example` to `.env.local`. The dedicated `/system-setup` page shows only whether each group is configured; it never returns the values.

Required for authenticated workflows: `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `SESSION_SECRET`, and `NEXT_PUBLIC_APP_URL`.

Create `SESSION_SECRET` locally with `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`. Do not paste an existing production secret into issue trackers, documentation, or chat messages.

### Neon PostgreSQL

1. Create a Neon project and development branch.
2. Copy the pooled connection string to `DATABASE_URL`.
3. Copy the direct/unpooled connection string to `DATABASE_URL_UNPOOLED`.
4. Keep `sslmode=require` or `sslmode=verify-full` in both URLs.
5. Run `pnpm db:migrate`, followed by `pnpm db:migration:status`.
6. Set unique `SEED_SUPER_ADMIN_EMAIL` and `SEED_SUPER_ADMIN_PASSWORD` values, then run `pnpm db:seed` once.

Use a separate Neon branch for local/e2e fixtures when practical. Never point automated destructive tests at production.

Provider groups:

- Private storage: `S3_BUCKET` plus either the vendor-neutral `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` variables or Neon's standard `AWS_ENDPOINT_URL_S3`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` variables
- Manual GCash: private object storage plus the agency-approved QR image in `public/gcash-qr-development.png`
- OCR: `OCR_SPACE_API_KEY`; optionally set the provider-issued `OCR_SPACE_API_URL`, plus `OCR_SPACE_ENGINE` and `OCR_SPACE_LANGUAGE`
- GPS: `TRACCAR_BASE_URL`, `TRACCAR_API_TOKEN`; keep `TRACCAR_ENGINE_DISABLE_COMMAND` empty until approved
- Email: `RESEND_API_KEY`, `EMAIL_FROM`

Optional providers may remain blank during initial UI review. Their features return an explicit setup error rather than simulated success.

Use at least 32 random bytes for `SESSION_SECRET`. Never reuse test and production secrets.

## 3. Database

```bash
pnpm db:migrate
pnpm db:seed
```

Before seeding, replace both seed variables with a unique administrator email and a password of at least 12 characters. The migrations install `btree_gist`; the Neon role must be allowed to create that extension.

### Development role walkthrough

To create reviewable data for all four operating roles, set these development-only flags:

```dotenv
NEXT_PUBLIC_DEMO_MODE=true
ENABLE_DEMO_ACCOUNTS=true
```

Then run `pnpm db:seed:demo`. This creates database-backed users, a consigned vehicle, a confirmed booking, a paid payment record, a cosigner earning, a withdrawal request, and audit history. The fixture is idempotent and refuses to run when `APP_ENV=production` or `NODE_ENV=production`.

Use password `Rent2GoDemo!2026` with:

- `superadmin@rent2go.demo`
- `agency@rent2go.demo`
- `cosigner@rent2go.demo`
- `renter@rent2go.demo`

After the walkthrough, disable both flags. Never copy the demo password or users into a staging or production database.

## 4. Private bucket CORS

Allow the exact development/production origins to `PUT` only the approved upload content types/headers. Do not make the bucket public. Allow `GET` through signed server-generated URLs, not a public asset domain. Test an unprivileged document download denial before release.

For Neon Object Storage, copy the bucket name from the branch's Storage configuration into `S3_BUCKET`. Neon requires S3 path-style addressing; the application enables it automatically for Neon storage endpoints. Keep the requirements bucket private because it contains identity and licensing documents.

## 5. Manual GCash and cash receipts

Replace `public/gcash-qr-development.png` with the official VSME GCash merchant QR without resizing, cropping, recompressing, or otherwise changing the QR pattern. Confirm the displayed recipient name and account against a controlled test transfer before accepting customer payments.

A GCash payment remains pending after the renter uploads a private receipt. An administrator must compare the image, exact approved amount, recipient, payment date, and transaction reference before approval. Cash-on-hand remains pending until an administrator receives the funds and records the official receipt. All refunds require a recorded return-of-funds reference.

## 6. GPS

Obtain the existing tracker model, unique ID, protocol, server access, and installer contact. Add each device in Traccar, then map Traccar’s numeric device ID to a Rent2Go vehicle in Fleet operations. Verify speed conversion, timestamps, and coordinates with a parked/moving controlled test. Remote commands remain off by default.

For a local Traccar server, use `TRACCAR_BASE_URL=http://127.0.0.1:8082`. Generate a limited development API token in Traccar and set it as `TRACCAR_API_TOKEN`. Rent2Go lists devices returned by Traccar and stores the numeric REST device ID; the Android Client unique identifier is not the mapping value. A deployed Rent2Go instance cannot reach Traccar through `127.0.0.1`, so production requires a secured network-reachable Traccar URL.

## 7. Run locally

```bash
pnpm dev
```

The default URL is `http://localhost:3000`. To use port 3001:

```bash
pnpm dev --port 3001
```

Keep `NEXT_PUBLIC_APP_URL` equal to the selected origin. After signing in, open `/system-setup` to confirm database and provider readiness.

## 8. Release checklist

- `pnpm verify` passes from a clean clone.
- Database migration and restore are tested on a staging branch.
- VSME approves catalog, rates, documents, agreement, privacy, retention, commission, cancellation, refund, damage, and payout rules.
- Provider test evidence and denied-access tests are captured.
- Production domain, HTTPS, environment values, webhook, DNS email records, logging, alerts, backup, and incident contacts are ready.
