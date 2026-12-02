# Campusly: Test Plan

Prepared for Bhuvan Lolla. Companion to the Campusly specification and the Database and Security Design.

The plan has three layers: policy tests run against a local Postgres, behaviour tests for fees, notices, and complaints, and a manual pass through the app. A phase of the build plan is finished when its tests pass. All testing is conducted using 100% free and open-source tooling (local Postgres, psql, Node.js test runners, and free GitHub Actions minutes) with no paid testing services required.

## 1. Local Postgres harness

Supabase policies depend on `auth.uid()` and the `authenticated` role, which a plain Postgres does not have. The harness stubs both, then lets each test act as a chosen user.

```sql
create schema auth;
create role anon nologin;
create role authenticated nologin;

create function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true)::json ->> 'sub', '')::uuid
$$;

-- Act as a given user for the rest of the transaction
create function test_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;
```

Grant `usage` on the schema and table privileges to `authenticated` before testing, so that only RLS, not missing grants, decides what a user can do.

Each test runs in its own transaction that is rolled back at the end:

```sql
begin;
  select test_as('<parent A profile id>');
  select count(*) from students;   -- expect: only A's children
rollback;
```

Use pgTAP if you want assertions and a summary; plain `psql` with expected counts works too. Seed the local database with the same generated seed the demo uses, plus two fixed parents, two fixed teachers in different sections, and two HODs in different departments, so expected counts are known.

## 2. Policy tests

| ID | Acting as | Action | Expected |
| --- | --- | --- | --- |
| R1 | Parent A | Read students | Only A's own children |
| R2 | Parent A | Read invoices of Parent B's child | 0 rows |
| R3 | Teacher | Read students | Only own sections |
| R4 | HOD | Read students | Only sections taught by own department |
| R5 | Teacher | Update a student | Denied |
| R6 | Admin | Read students | All rows |
| R7 | Parent | Insert directly into `payments` | Denied |
| R8 | Teacher | Call `record_payment` | Exception: not allowed |
| R9 | Parent | Insert a notice | Denied |
| R10 | Teacher | Notice to whole school | Denied |
| R10b | Teacher | Notice to own section | Allowed |
| R11 | HOD | Notice to another department's teachers | Denied |
| R12 | Parent | Read another family's complaint | 0 rows |
| R13 | Teacher | Read a complaint outside own sections | 0 rows |
| R14 | Teacher | Update `permissions` | Denied |
| R15 | No token | Read any table | 0 rows or denied |
| R16 | Teacher, after Admin turns off student view for teachers | Read students | 0 rows (the permission table is live) |
| R17 | Parent | Call `reset_demo_data` | Denied |

Also run one structural check after every migration. It must return no rows:

```sql
select tablename from pg_tables
where schemaname = 'public' and not rowsecurity;
```

## 3. Fee tests

| ID | Scenario | Expected |
| --- | --- | --- |
| F1 | Run `generate_invoices` twice for a class | One invoice per student, no duplicates |
| F2 | Invoice total | Equals the sum of the structure's items |
| F3 | Record a part payment | Status `partial`, balance correct |
| F4 | Record the remaining amount | Status `paid`, balance zero |
| F5 | Record more than the balance | Exception: invalid amount |
| F6 | Record zero or a negative amount | Exception: invalid amount |
| F7 | Apply a concession | Payable amount drops; concession reason stored |
| F8 | Item past its due date, unpaid | `mark_overdue_invoices` sets `overdue` and notifies parents |
| F9 | Parent opens fees screen | Sees balance and history for own children only |
| F10 | Two payments recorded at the same moment | Totals stay correct (the invoice row is locked) |

## 4. Notice tests

| ID | Scenario | Expected |
| --- | --- | --- |
| N1 | Notice to one section | Only parents of that section and its teachers see it |
| N2 | Notice to a class | Parents and teachers of all three sections see it |
| N3 | Notice to a department | Only that department's teachers see it |
| N4 | Expired notice | Not shown in lists |
| N5 | Pinned notice | Listed first |
| N6 | Recipient opens a notice | A read row is created; Admin's read count rises |
| N7 | Notice published | A notification is created for each recipient |
| N8 | Admin changes notice rules to forbid a teacher audience | Next attempt to send to it is denied |

## 5. Complaint tests

| ID | Scenario | Expected |
| --- | --- | --- |
| C1 | Parent raises a complaint | Status `open`, assigned to the class teacher, `awaiting_since` set |
| C2 | Staff reply | Status `replied`, `awaiting_since` cleared |
| C3 | Parent follows up | Status `open`, `awaiting_since` set again |
| C4 | Open complaint back-dated beyond 3 days, then run `escalate_stale_complaints` | Status `escalated`; Principal notified |
| C5 | Open complaint back-dated to just under 3 days | Not escalated |
| C6 | Replied complaint, older than 3 days | Not escalated |
| C7 | Resolved complaint, older than 3 days | Not escalated |
| C8 | Escalated complaint | Original assignee can still reply |
| C9 | Parent marks resolved, then reopens | Status follows each action |
| C10 | Run the escalation function twice | Second run changes nothing and sends no duplicate notification |

To test the 3-day rule, update `awaiting_since` directly in the test database instead of waiting.

## 6. Demo mode tests

| ID | Scenario | Expected |
| --- | --- | --- |
| D1 | Use the role switcher for each of the four logins | Each lands on its own home screen |
| D2 | Edit and delete some data, then reset | Row counts match the seed again |
| D3 | Reset with `demo_mode` off | Refused |
| D4 | Change school name and logo | Header and login screen update |
| D5 | Search the seed for real-looking data | All names and numbers are synthetic |

## 7. App checks (manual)

Run each as every role that can reach the screen.

- The sidebar shows only the pages that role is permitted to open, and typing a forbidden address shows a not-allowed screen.
- Lists load in pages and stay responsive with the full seed.
- Every screen has a loading state, an empty state, and a readable error message.
- Layout works at phone width, since most parents will use a phone.
- All notification and system text is in English.
- Changing a cell in the permission editor changes what the affected role sees on its next page load, with no code change.

## 8. Deployment checks

- The built front end contains the anon key and no service key. Search the build output for the service key string.
- Every table passes the structural RLS query in section 2.
- The keep-alive request runs on its schedule and gets a success response.
- The scheduled escalation and overdue jobs appear in the pg\_cron job list.

## 9. Exit criteria

The project meets its definition of done when all of the following hold.

| Definition of done | Evidence |
| --- | --- |
| All four logins work and see only permitted data | R1 to R6, R15, D1 |
| Fees, notices, and complaints work end to end, including escalation | F1 to F10, N1 to N8, C1 to C10 |
| Permission table and notice rules take effect immediately when edited | R16, N8 |
| Policy tests pass on local Postgres | Section 2 all green |
| Deployed with keep-alive running, and demo reset works | Section 8, D2, D3 |
