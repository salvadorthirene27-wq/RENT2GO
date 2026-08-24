# Rent2Go · VSME Travel & Tours

Rent2Go is a full-stack vehicle rental, consigned fleet, and Bicol tour platform for VSME Travel & Tours. This rebuild uses Next.js 16, React 19, TypeScript, Drizzle ORM, and Neon PostgreSQL. It retains the client’s original business imagery, Facebook link, and contact details while replacing the former Vite mock application with real server-backed workflows.

## What is implemented

- Responsive public site, real client catalog media, fleet/tour details, and explainable trip matching
- Registration, password hashing, email verification, opaque database sessions, four-role RBAC, and audit logs
- Complete booking lifecycle from request through return/completion, with cancellation/refund review, driver scheduling, internal comments, handover events, quotations, and database-level overlap prevention
- Private requirement uploads, OCR-assisted extraction, human verification, and document approval gates
- Versioned agreement PDF generation, drawn e-signature, consent evidence, signed-file hashes, and private downloads
- Manual GCash QR payments with private receipt uploads, administrator verification, replay-safe accounting updates, and audit-logged cash-on-hand confirmation and refunds
- Consigned vehicle submission, approval-ready fleet records, filtered settlement statements/receipts, commission ledger, route history, utilization, and controlled withdrawals
- Pre/post condition reports with checklist, mileage, fuel, private photos, and damage flags
- Traccar GPS device mapping, live/history synchronization, stale-device warnings, and geofence events; remote commands remain disabled pending separate safety approval
- Driver, maintenance, availability-calendar, itinerary, catalog-media, pricing-history, cancellation/refund, notification-preference, and privacy administration
- Database-backed accessible analytics with equivalent tables and CSV exports
- Resend delivery tracking, verification resend, recovery and operational email, plus versioned retention/deletion governance
- Role workspaces for super administrator, agency administrator, cosigner, and renter
- Dedicated `/system-setup` page that reports provider readiness without exposing secrets or faking success

## Start from a fresh clone

Requirements: Git, Node.js 20.9 or later (Node.js 22 LTS recommended), pnpm 10.15.1, and a Neon PostgreSQL project.

```bash
git clone https://github.com/salvadorthirene27-wq/RENT2GO.git
cd RENT2GO
corepack enable
corepack prepare pnpm@10.15.1 --activate
pnpm install --frozen-lockfile
```

On Windows PowerShell, create the private environment file with:

```powershell
Copy-Item .env.example .env.local
```

On macOS or Linux, use:

```bash
cp .env.example .env.local
```

Edit `.env.local` and provide at minimum:

```dotenv
NEXT_PUBLIC_APP_URL=http://localhost:3000
APP_ENV=development
SESSION_SECRET=generate-a-private-value-of-at-least-43-characters
DATABASE_URL=your-neon-pooled-connection-string
DATABASE_URL_UNPOOLED=your-neon-direct-connection-string
SEED_SUPER_ADMIN_EMAIL=your-admin-email
SEED_SUPER_ADMIN_PASSWORD=a-unique-password-of-at-least-12-characters
```

Generate a suitable session secret locally without sending it to anyone:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Initialize and run the application:

```bash
pnpm db:migrate
pnpm db:seed
pnpm dev
```

Open `http://localhost:3000`. To use the same development port as the current project workstation, run `pnpm dev --port 3001` and change `NEXT_PUBLIC_APP_URL` to `http://localhost:3001`.

The public catalog works without optional providers. File uploads, OCR, GPS, and email require their corresponding real service configuration. See [Setup and deployment](docs/SETUP.md) for Neon Storage, OCR.Space, Traccar, Resend, GCash, migrations, and production guidance. The `/system-setup` page reports configuration readiness without revealing secret values.

Never commit `.env.local`. The repository intentionally tracks `.env.example` and `pnpm-lock.yaml`, while dependencies and generated build caches remain excluded.

### Development demo roles

The four operating roles can be seeded as real database users for local walkthroughs. In `.env.local`, set `NEXT_PUBLIC_DEMO_MODE=true` and `ENABLE_DEMO_ACCOUNTS=true`, then run:

```bash
pnpm db:migrate
pnpm db:seed
pnpm db:seed:demo
```

All four development accounts use the password `Rent2GoDemo!2026`:

| Operating role | Demo email | Workspace focus |
| --- | --- | --- |
| Super Admin | `superadmin@rent2go.demo` | Governance, users, security, analytics, and system setup |
| Car Rental Agency Admin | `agency@rent2go.demo` | Vehicles, bookings, approvals, operations, reports, and payouts |
| Cosigner | `cosigner@rent2go.demo` | Consigned vehicles, availability, GPS visibility, earnings, and withdrawals |
| Renter | `renter@rent2go.demo` | Search, reservations, requirements, agreements, payments, and trip status |

The login-page role buttons only fill these credentials; they do not bypass authentication. The seed is blocked in production and refuses to run unless `ENABLE_DEMO_ACCOUNTS=true`.

## Quality commands

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm test:e2e:install
pnpm test:e2e
pnpm build
pnpm verify
pnpm audit --prod
```

`test:e2e` uses isolated development fixtures and is blocked when `APP_ENV=production`. Provider simulators in this suite verify local signature, replay, reconciliation, and workflow code; they do not replace the live provider acceptance runs in `docs/PROVIDER_ACCEPTANCE.md`.

## Documentation

- [Setup and deployment](docs/SETUP.md)
- [Architecture](docs/ARCHITECTURE.md)
- [API and security contracts](docs/API.md)
- [Data dictionary](docs/DATA_DICTIONARY.md)
- [Objective traceability](docs/TRACEABILITY_MATRIX.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Next development backlog](docs/NEXT_DEVELOPMENT_BACKLOG.md)
- [Feasibility and real-world workarounds](docs/FEASIBILITY_AND_WORKAROUNDS.md)
- [Capstone 2 artifacts for Chapters 3–5](docs/CAPSTONE_2_ARTIFACTS.md)
- [Test and evaluation plan](docs/TEST_PLAN.md)
- [Implementation and acceptance status](docs/COMPLETION_STATUS.md)
- [Provider acceptance checklist](docs/PROVIDER_ACCEPTANCE.md)
- [Security operations](docs/SECURITY_OPERATIONS.md)

## Source-of-truth decisions

The revised Rent2Go manuscript defines the project objectives and scope. The supplied VSME interview refines the actual operating rules. The supplied Final Manuscript is used only as a structural reference for presenting methodology, results/discussion, conclusions, recommendations, and appendices; its Serrano Law Office content is unrelated and is not treated as a Rent2Go requirement.

Client policy and legal drafts are visibly marked for approval. No test result, SUS score, provider transaction, GPS coordinate, client approval, or legal conclusion is fabricated in this repository.
