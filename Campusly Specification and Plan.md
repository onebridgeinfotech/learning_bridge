# Campusly: Specification and Plan

Prepared for Bhuvan Lolla. Version 1.0, 30 November 2026.

This document has two parts: the product specification (Part 1) and the build plan (Part 2). Items marked **Assumption** are defaults I chose where the brief was silent; change them in review.

## 1. Overview

Campusly is a school management system for Indian schools covering classes 1 to 10, with three sections per class (A, B, C). It manages student records, fees, notices, and parent complaints in one place. The first release is a demo-quality product: it runs on synthetic data, is deployed as a static site, and uses Supabase as the backend.

**Goals**

- One login per person (plus read-only Student Portal access alongside Parent access), with each role seeing only what it needs.
- Homework, remarks, marks/exams, attendance, fees, notices, and complaints handled end to end without paper or WhatsApp groups.
- Admin can change who may do what, and who may notice whom, without code changes.
- Easy to demo: switch roles in one click and reset the data in one click.
- **100% Free Tier:** Cloudflare Pages + Supabase Free Tier + In-app notifications + Client-side PDFs + Manual offline payments.

**Non-goals for v1**

- Online payment gateway (payments are recorded manually by the office to avoid transaction fees).
- Paid SMS or WhatsApp Business API notifications (in-app notification center only).
- Payroll, hostel, or multi-school tenancy (one school per deployment).

## 2. Roles

There are six personas across the school:

| Role | Who | Scope |
| --- | --- | --- |
| Admin (Principal) | Principal and main administration | Whole school |
| HOD | Head of a branch / wing (Primary 1–5, High School 6–10) | Own branch's classes, sections, teachers, and students |
| Teacher | Subject teachers and designated Class Teacher | Own assigned sections + main class (Class Teacher) |
| Fee Management | Finance and accounts office | All fee structures, late joiners, invoices, payments, analytics |
| Parent | Parent or guardian | Own linked children (full access, fees, complaints to HOD) |
| Student | A child of the school | Dedicated Student Portal (read-only view of homework, remarks, exams, notices, dues) |

**Assumption:** "Branch" in HOD means a department (for example Mathematics, Languages, Science). A teacher belongs to one department.

## 3. Permission table

The table below is the default seed. It is stored in the database and editable from Admin Settings (section 5), so it is data, not code.

| Resource and action | Admin | HOD | Teacher | Parent |
| --- | --- | --- | --- | --- |
| Student records: view | All | Own department's sections | Own sections | Own children |
| Student records: create or edit | Yes | No | No | No |
| Fee structure: manage | Yes | No | No | No |
| Invoices and payments: view | All | No | No | Own children |
| Record a payment | Yes | No | No | No |
| Notices: create | Yes | Yes | Yes | No |
| Notices: view | All | Addressed to them | Addressed to them | Addressed to them |
| Complaints: create | Yes | No | No | Yes |
| Complaints: reply | Yes | Own department | Own sections | Own thread |
| Complaints: view | All | Own department | Own sections | Own |
| Settings, roles, permissions | Yes | No | No | No |

The Student view inherits the Parent's read access to that child and has no write access of its own.

## 4. Notice rules

Notices are targeted at an audience. Who may target whom is also a data table.

| Sender | May address |
| --- | --- |
| Admin | Whole school, any class, any section, all teachers, any department, individual parents |
| HOD | Teachers in own department; parents of sections taught by own department |
| Teacher | Parents of own sections |
| Parent | Cannot send notices (uses complaints instead) |

Each notice has a title, body, audience, optional expiry date, and a pinned flag. Recipients see it in an in-app list and a bell badge, and the system records who has read it. All in-app notifications are in English.

## 5. Admin settings

- **Permission table editor:** toggle a cell to allow or deny an action for a role.
- **Notice rules editor:** choose which audiences each role may address.
- **Branding:** school name and logo, shown in the header and on login.
- **Demo controls:** role switcher and "Reset demo data" (see section 9).

Every change to permissions or notice rules is written to an audit log with user, time, and old and new values.

## 6. Feature specifications

### 6.1 Students and sections

Students belong to one section of one class. A parent can be linked to several children, and a child to several parents or guardians. Admin creates and edits students; teachers and HODs see only their scope.

### 6.2 Fees

- Admin defines a fee structure per class and academic year, split into heads (tuition, transport, activities) and due dates.
- The system generates an invoice per student from the structure. Concessions are a per-student adjustment with a reason.
- The office records payments (amount, date, mode, reference). Part payments are allowed; the invoice shows paid, balance, and status (due, partial, paid, overdue).
- Parents see invoices, payment history, and the balance for each child, and can download a receipt.
- Overdue invoices trigger an in-app notification to the parent.

### 6.3 Notices

Create, target, publish, expire, and track read status as described in section 4. Admin can see read counts per notice.

### 6.4 Complaints

- A parent raises a complaint about a child, choosing a category (academic, fees, safety, transport, other). It is routed to the class teacher by default.
- The thread supports replies from the parent and the assigned staff member.
- **Auto-escalation:** if a complaint has had no staff reply for 3 days, it is escalated to the Principal. The status becomes "escalated", the Principal gets a notification, and the original assignee stays on the thread.
- Status flow: open, replied, escalated, resolved. The parent can mark a complaint resolved or reopen it.

**Assumption:** the 3-day clock counts calendar days from creation, or from the parent's latest unanswered message.

### 6.5 In-app notifications

A notifications table feeds a bell icon. Events: new notice, invoice generated, payment recorded, invoice overdue, complaint reply, complaint escalated.

## 7. Technical design

**Stack:** Vite and React front end, Supabase (Postgres, Auth, Row Level Security) as the backend. The front end is a static build deployed on Cloudflare Pages or Netlify.

**Core tables**

- `school_settings`, `departments`, `classes`, `sections`
- `profiles` (links auth user to role and department)
- `students`, `parents`, `student_parents`, `teachers`, `teacher_sections`
- `fee_structures`, `fee_items`, `invoices`, `payments`
- `notices`, `notice_audiences`, `notice_reads`
- `complaints`, `complaint_messages`
- `notifications`
- `permissions` (role, resource, action, allowed), `notice_rules` (sender role, audience type), `audit_log`

**Security**

- Row Level Security is on for every table. Policies call small helper functions such as `current_role()`, `is_parent_of(student_id)`, `teaches_section(section_id)` and `has_permission(resource, action)`, which read the permission table.
- Writes that cross tables (generating invoices, recording a payment, escalating a complaint) are Postgres functions, so the rules live in one place.
- The service key is never shipped to the browser; the front end uses only the anon key plus the signed-in user's token.

**Escalation job:** a scheduled database job (pg\_cron) runs hourly, finds complaints with no staff reply in 3 days, marks them escalated, and inserts the Principal's notification.

**Keep-alive:** Supabase free projects pause after inactivity. A scheduled daily request (a GitHub Actions cron or a Cloudflare cron trigger) calls a lightweight endpoint to keep the project active.

**Testing the security layer:** apply the schema and policies to a local Postgres with a stub `auth` schema, set the JWT claims per test with `set_config`, and assert what each role can and cannot read or write. Cover at least: a parent cannot see another family's child, a teacher cannot see other sections, and only Admin can write fees.

## 8. Constraints and quality requirements

- Handles a full school's data (hundreds to a few thousand students) with indexed foreign keys and paginated lists.
- Responsive layout that works on a phone, since most parents will use one.
- Clear navigation: a sidebar per role showing only permitted pages.
- Empty states, loading states, and readable error messages on every screen.

## 9. Demo mode

- **Role switcher on login:** one click signs in as Admin, HOD, Teacher, or Parent with seeded demo accounts.
- **Reset demo data:** one button that truncates and re-seeds the demo tables.
- **Branding:** school name and logo settable from Admin Settings.
- **Synthetic data:** all students, parents, and staff are generated, so no real personal data is stored. Seed covers classes 1 to 10, three sections each, with varied fee states, notices, and complaints in each status.

## 10. Risks

- Free-tier limits on Supabase (storage, pausing): mitigated by the keep-alive and by keeping the demo dataset small.
- RLS mistakes leaking data: mitigated by the local policy tests in section 7.
- Scope creep into attendance and exams: out of scope for v1.
- Real student data later: needs a privacy review, consent flows, and a dedicated production setup (retaining 100% free-tier services like Cloudflare Pages and Supabase free tier with automated backups) before any school uses it for real.

## 11. Definition of done for v1

- All four logins work and see only permitted data.
- Fees, notices, and complaints work end to end, including auto-escalation.
- Permission table and notice rules can be edited in settings and take effect immediately.
- Policy tests pass on local Postgres.
- Deployed to a static host with the keep-alive running, and demo reset works.

# Part 2: Build Plan

Phases 1 to 4 come first and are not to be cut, because roles, fees, and notices are the core of the product. Phases 5 to 7 are where scope can flex. Work through the phases at your own pace; each is done when its "Done when" check passes.

## Phase 1: Foundation and roles (protected)

- Create the Vite and React project, Supabase project, and repository; set up routing and a role-aware layout.
- Write the base schema: settings, departments, classes, sections, profiles, students, parents, teachers and the link tables.
- Auth with email login and role loaded from `profiles`.
- **Done when:** a seeded user of each role can sign in and sees a role-specific sidebar.

## Phase 2: Permissions and RLS (protected)

- Add `permissions`, `notice_rules`, and `audit_log` tables with the default seed from sections 3 and 4.
- Write the helper functions and RLS policies for every table.
- Set up the local Postgres and the policy test suite.
- **Done when:** the tests prove parents, teachers, and HODs are confined to their scope.

## Phase 3: Fees (protected)

- Fee structure and items, invoice generation function, concessions, payments, balances, and status.
- Admin screens for structure, invoices, and recording payments; Parent screens for dues, history, and receipts.
- **Done when:** an invoice can be generated, part-paid, fully paid, and seen correctly by the parent.

## Phase 4: Notices and notifications (protected)

- Notices with audience targeting enforced by the notice rules, expiry, pinning, and read tracking.
- Notifications table and bell badge; hook up notice, invoice, and payment events.
- **Done when:** a teacher's notice reaches only the parents of their sections and appears in their bell.

## Phase 5: Complaints and escalation

- Complaint creation, routing, threads, status flow, and resolve or reopen.
- Hourly escalation job and the Principal's notification; test by back-dating a complaint.
- **Done when:** an unanswered complaint escalates automatically after 3 days.

## Phase 6: Settings and demo mode

- Admin Settings: permission table editor, notice rules editor, branding with name and logo.
- Synthetic seed script, role switcher on login, and the reset button.
- **Done when:** a fresh visitor can try every role in a minute and reset the data afterward.

## Phase 7: Deploy and polish

- Deploy to Cloudflare Pages or Netlify; set environment variables; confirm only the anon key is exposed.
- Add the daily keep-alive job and verify it runs.
- Mobile pass, empty and error states, README with setup and demo accounts, and a final walkthrough against section 11.
- **Done when:** the deployed link passes the definition of done.

## If scope needs to shrink

Cut in this order: logo upload, receipt download, notice read counts, complaint categories. Do not cut anything from phases 1 to 4.
