# Campusly: Deployment and Operations Guide

Prepared for Bhuvan Lolla. Companion to the Campusly specification and the Database and Security Design.

Campusly runs as a static front end on Cloudflare Pages or Netlify, talking to one Supabase project. This guide covers setup, deployment, the scheduled jobs, demo operations, and what must change before any real school data goes in.

## 1. Environments

| Environment | Purpose | Database | Front end |
| --- | --- | --- | --- |
| Local | Development and policy tests | Local Postgres with stubbed `auth` | `npm run dev` |
| Demo | The public demo | Supabase project with `demo_mode` on | Cloudflare Pages or Netlify |
| Production (later) | A real school | Separate Supabase project, `demo_mode` off | Separate deployment |

Keep demo and production in separate Supabase projects. Never point a demo build at production data.

## 2. Supabase setup

1. Create the project and note the project URL and the anon key from the API settings.
2. Enable the `pg_cron` extension.
3. Apply the migrations in the order below.
4. Create the demo auth users (one per role) and link them in `profiles`, either with the seed script or from the dashboard.
5. In Auth settings, turn public sign-ups off, so accounts exist only when Admin or the seed creates them.
6. Add the deployed site's address to the allowed redirect addresses.
7. Set `school_settings.demo_mode` to true for the demo project only.

**Migration order**

| Order | Content |
| --- | --- |
| 1 | Enum types and school structure tables |
| 2 | People tables: profiles, teachers, students, parents, link tables |
| 3 | Control tables: permissions, notice\_rules, audit\_log, with their default seed |
| 4 | Helper functions |
| 5 | Fees tables and functions: generate\_invoices, record\_payment, mark\_overdue\_invoices |
| 6 | Notices and notifications tables, visibility function |
| 7 | Complaints tables, triggers, escalate\_stale\_complaints |
| 8 | RLS enable and all policies |
| 9 | Indexes |
| 10 | Scheduled jobs |
| 11 | Demo seed and reset\_demo\_data |

Run the structural RLS check from the Test Plan after the last migration. It must return no rows.

## 3. Configuration

The front end needs exactly two values.

| Variable | Value | Where it is used |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Project URL | Browser |
| `VITE_SUPABASE_ANON_KEY` | Anon key | Browser |

The service role key must never appear in the repository, the build, or any `VITE_` variable. Anything prefixed `VITE_` is compiled into the public bundle. If the service key is ever needed (for example in the seed script), keep it in a local, untracked file and run the script from your own machine.

## 4. Deploying the front end

Both hosts build the same way.

| Setting | Value |
| --- | --- |
| Build command | `npm run build` |
| Output directory | `dist` |
| Environment variables | The two in section 3 |

**Cloudflare Pages:** connect the repository, enter the settings above, and deploy. Single-page routing works without extra files as long as there is no custom 404 page.

**Netlify:** connect the repository, enter the settings above, and add a file `public/_redirects` containing the line below so that direct links to inner pages load the app:

```
/*  /index.html  200
```

After the first deploy, open the site, use the role switcher for each role, and confirm the data loads. Then search the deployed JavaScript for the service key string to confirm it is absent.

## 5. Keep-alive

Supabase free projects pause after a period of inactivity. A scheduled daily request keeps the demo awake. Anonymous users cannot read tables, so the request calls a tiny public function that touches the database:

```sql
create function ping() returns text
language sql security definer set search_path = public as $$
  select 'ok' || (select count(*) from school_settings)::text
$$;

grant execute on function ping() to anon;
```

Then schedule it from GitHub Actions:

```yaml
name: keep-supabase-alive
on:
  schedule:
    - cron: '0 6 * * *'
  workflow_dispatch:
jobs:
  ping:
    runs-on: ubuntu-latest
    steps:
      - run: |
          curl -fsS -X POST "$SUPABASE_URL/rest/v1/rpc/ping" \
            -H "apikey: $SUPABASE_ANON_KEY" \
            -H "Authorization: Bearer $SUPABASE_ANON_KEY" \
            -H "Content-Type: application/json" -d '{}'
        env:
          SUPABASE_URL: ${{ secrets.SUPABASE_URL }}
          SUPABASE_ANON_KEY: ${{ secrets.SUPABASE_ANON_KEY }}
```

Store the two values as repository secrets. GitHub turns off scheduled workflows in repositories that have had no activity for a long stretch, so check the Actions tab now and then, or use a Cloudflare cron trigger that makes the same request as an alternative. The `workflow_dispatch` line lets you run it by hand.

## 6. Scheduled database jobs

| Job | Schedule | Function |
| --- | --- | --- |
| `escalate-complaints` | Hourly | `escalate_stale_complaints()` |
| `mark-overdue` | Daily | `mark_overdue_invoices()` |

Confirm both are registered:

```sql
select jobname, schedule, active from cron.job;
```

If a job misbehaves, the log is in `cron.job_run_details`.

## 7. Demo operations

- **Role switcher:** signs in with the seeded demo accounts. Their credentials are public by design, so they must only ever exist in a project that holds synthetic data. Disable the switcher in the app whenever `demo_mode` is false.
- **Reset demo data:** an Admin-only button that calls `reset_demo_data()`. Use it after any visitor session or before showing the demo.
- **Branding:** school name and logo are set in Admin Settings, so one build can be shown under any school's name.
- **Seed changes:** edit the seed script, run the reset, and the new data appears everywhere.

## 8. Security checklist

- RLS enabled on every table; structural check returns no rows.
- Every function revoked from `public`, granted to `authenticated` (and `anon` for `ping` only).
- Public sign-ups off.
- Only the anon key in the browser.
- `reset_demo_data()` refuses to run when `demo_mode` is false.
- Changes to `permissions` and `notice_rules` appear in `audit_log`.
- The demo contains no real names, phone numbers, or admission numbers.

## 9. Backups and recovery (100% Free)

For the demo, the seed script is the backup: running the reset rebuilds everything. Keep the migrations and seed in the repository. 

For backups without paying for managed backup plans:
- Run scheduled automated database dumps using `pg_dump` via a free GitHub Actions scheduled workflow or a local cron script.
- Store the compressed `.sql.gz` dumps securely in a free private GitHub repository or free cloud storage (e.g., Google Drive / Cloudflare R2 free tier with 10 GB storage and 0 egress fees).
- Practise restoring a dump into a fresh Supabase free project before relying on it.

## 10. Moving beyond the demo (Zero-Cost Operation)

When expanding beyond demo mode, you can still operate 100% free:

- Create a separate Supabase free project and deploy a separate front end on Cloudflare Pages. Turn `demo_mode` off, remove the demo accounts and the role switcher.
- Maintain the automated daily keep-alive cron job (GitHub Actions) to prevent project pausing on the free tier.
- Use the free automated `pg_dump` GitHub Action workflow described in section 9 for regular backups.
- Review the handling of children's personal data under India's Digital Personal Data Protection Act, 2023, including parental consent and retention.
- Keep notices, updates, and reminders in-app (via the built-in Notification Center) to permanently avoid costly SMS DLT registration fees and WhatsApp Business API conversation charges. If external notification is ever desired, use free transactional email tiers (such as Brevo's 300 emails/day or Resend's 100 emails/day free tiers).
- Keep fee collection via manual recording (Cash, UPI reference, Cheque, Bank Transfer) to completely bypass payment gateway setup charges and 2–3% per-transaction merchant fees.

## 11. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Screen shows no data for a role | Missing permission row or no profile row | Check `permissions` and `profiles` for that user |
| Parent sees no children | Missing `student_parents` link | Link the parent to the student |
| Direct link to an inner page shows a 404 on Netlify | Missing redirect rule | Add `_redirects` as in section 4 |
| Demo is paused | Keep-alive not running | Resume the project; check the Actions tab; run the workflow by hand |
| Complaints never escalate | Job inactive or `pg_cron` off | Check `cron.job` and `cron.job_run_details` |
| Login works but every query is denied | Policies reference a function without execute rights | Grant execute to `authenticated` |
| Reset button does nothing | `demo_mode` is false or caller is not Admin | Check the flag and the signed-in role |
