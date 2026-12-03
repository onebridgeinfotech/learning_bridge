# ClassBridge — Intelligent School Management Platform

A modern, production-grade school management platform engineered specifically for Indian K–10 institutions (Classes 1–10 with sections A, B, C; ~900 students across Primary and High School wings).

Built to the production standards of One Bridge Infotech with a **100% Free-Tier architecture** (zero cloud hosting fees, zero telecom SMS fees, zero WhatsApp API costs, and zero payment gateway deductions).

---

## 1. System Architecture

* **Frontend:** Vite + React 19 + TypeScript + Tailwind CSS v4 + Lucide Icons
* **UI/UX Philosophy:** Dimensional, tactile design system with physical light bevels, top-edge inset reflections, radial ambient spotlights, and kinetic button physics (eliminating flat, generic template styling).
* **Backend & Database:** Supabase (PostgreSQL) with strict Row-Level Security (RLS) policies and security definer functions.
* **Document Generation:** Browser client-side PDF receipt generation via `jspdf` (100% free with no serverless PDF rendering compute).
* **Hosting:** Cloudflare Pages / Netlify (Unlimited static bandwidth, zero commercial limitations).
* **Automated Keep-Alive & Backups:** Free GitHub Actions cron workflow (`.github/workflows/keepalive-and-backup.yml`) that pings the database daily to prevent free-tier dormancy and runs automated `pg_dump` backups.

---

## 2. Core Modules & Features

1. **Live 1-Click Demo Role Switcher Dock**
   * Instant toggle between **Principal (Admin)**, **HOD (Primary)**, **HOD (High School)**, **Teacher (Class 5-A Teacher)**, **Fee Dept**, and **Parent**.
   * Parent view features an interactive **Sibling Selector** (Aarav in Class 5-A vs Ananya in Class 8-B).
2. **Fee Management & Ledger**
   * Class fee structures (Tuition, Transport, Lab & Activity, Exam fees).
   * Manual offline payment entry (Cash, UPI reference, Cheque, Bank Transfer) with instant sequential receipts (`RCP-2026-XXXXX`).
   * 1-click formatted PDF receipt generation directly in the browser.
3. **Notice Center & Targeted Delivery**
   * Hierarchical notice targeting (Whole School, By Class, By Section, By Department).
   * Notice read-count metrics and private parent-staff reply threads.
4. **Helpdesk & 3-Day SLA Auto-Escalation Engine**
   * Parent inquiries automatically routed to the class teacher or HOD.
   * Tickets with no staff reply for 3 days automatically escalate directly to the Principal's desk.
5. **Data-Driven Admin Settings**
   * Interactive **Permission Matrix** (toggle RBAC rules live without code changes).
   * **Notice Rules Editor** (control who may address whom).
   * **School Branding Customizer** (instantly rebrand for target prospect schools).
   * **"Reset Demo Data"** button with confetti confirmation to return to pristine synthetic seed data.

---

## 3. Database Migrations (Postgres / Supabase)

Located in `supabase/migrations/`:
1. `20261130000000_init_schema.sql` — Schema tables, enums, indexes, and relations.
2. `20261130000001_functions_and_rls.sql` — RLS policies, `current_app_role()`, `has_permission()`, `record_payment()`, `generate_invoices()`, `escalate_stale_complaints()`, and `ping()`.
3. `20261130000002_seed_permissions_and_rules.sql` — Default permissions and notice targeting rules seed.

---

## 4. Getting Started

### Local Development
```bash
npm install
npm run dev
```

### Production Build
```bash
npm run build
npm run preview
```

### Deploying to Cloudflare Pages (100% Free)
1. Push repository to GitHub.
2. Connect repository to Cloudflare Pages.
3. Build command: `npm run build`
4. Output directory: `dist`
5. Environment variables (optional if using live Supabase):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`

### Deploying to Vercel (Configured via `vercel.json`)
1. Import the GitHub repository in Vercel (or run `npx vercel` locally).
2. `vercel.json` automatically configures `Vite`, `npm run build`, output directory `dist`, SPA route rewrites (`/bus`, `/fees`, `/students`, etc. -> `/index.html`), and immutable `/assets/*` caching headers.
3. Environment variables (optional for Demo Mode; required for live Supabase):
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_MAPLIBRE_STYLE_URL` *(optional override for map tiles)*
4. *(Note: Vercel's free Hobby plan is for personal/non-commercial evaluation; commercial school deployments require Vercel Pro or Cloudflare Pages.)*
