# Campusly: Database and Security Design

Prepared for Bhuvan Lolla. Companion to the Campusly specification.

This document defines the Postgres schema, the helper functions, the Row Level Security (RLS) approach, and the two scheduled jobs. Everything runs on Supabase. The SQL here is a working outline: it is meant to be pasted into migrations and then tested against a local Postgres (see the Test Plan).

## 1. Design rules

- Every table has RLS enabled. A table with no policy is closed to everyone.
- Policies are written in terms of four small helper functions, so a rule is changed in one place.
- What a role may do is read from the `permissions` table. Which rows a role may touch (own children, own sections, own department) is enforced by the policies.
- Operations that touch several tables are Postgres functions, not client code.
- The browser only ever holds the anon key and the signed-in user's token.
- All ids are `uuid` with `gen_random_uuid()` defaults. All tables carry `created_at timestamptz default now()`.
- **100% Free-Tier Architecture:** Operates entirely within the free limits of Supabase (database size for ~900 students is ~15 MB against the 500 MB free cap). Fee receipts are generated client-side, school logos use public URLs/base64 strings to eliminate paid object storage, and notifications are 100% in-app to eliminate SMS/WhatsApp gateway charges.

**Naming note:** `current_role` is a reserved word in Postgres, so the role helper is named `current_app_role()`.

## 2. Tables

### 2.1 School structure

| Table | Columns | Notes |
| --- | --- | --- |
| `school_settings` | id, school\_name, logo\_url, academic\_year | One row |
| `departments` | id, name | Mathematics, Languages, Science, and so on |
| `classes` | id, name | 1 to 10 |
| `sections` | id, class\_id, name | A, B, C per class |

### 2.2 People

| Table | Columns | Notes |
| --- | --- | --- |
| `profiles` | id (= auth user id), role, full\_name, department\_id, is\_principal | role is `app_role`: admin, hod, teacher, fee\_dept, parent, student |
| `teachers` | id, profile\_id, department\_id |  |
| `teacher_sections` | teacher\_id, section\_id, subject, is\_class\_teacher | Defines "own sections" and Class Teacher |
| `students` | id, admission\_no, full\_name, dob, gender, section\_id, profile\_id, fee\_matched, active | Supports Student Portal read-only view |
| `parents` | id, profile\_id, phone |  |
| `student_parents` | student\_id, parent\_id, relation | Many to many |

### 2.3 Academics, Homework, Marks & Remarks

| Table | Columns | Notes |
| --- | --- | --- |
| `homework` | id, section\_id, teacher\_id, subject, title, description, due\_date | Daily assignments per class/subject |
| `homework_completions` | homework\_id, student\_id, completed\_at | Student completion tracking |
| `exams` | id, title, academic\_year, start\_date, end\_date | Term & assessment schedules |
| `exam_schedules` | id, exam\_id, class\_id, subject, exam\_date, start\_time, max\_marks | Next exam dates & syllabus |
| `marks` | id, exam\_id, student\_id, subject, score, max\_marks, entered\_by | Subject marks; class teacher views all |
| `remarks` | id, student\_id, author\_id, subject, severity, note | Positive/neutral/negative/serious; auto-notifies parent |
| `attendance` | id, student\_id, section\_id, att\_date, status | Daily present/absent/late |

### 2.4 Fees

| Table | Columns | Notes |
| --- | --- | --- |
| `fee_structures` | id, class\_id, academic\_year | One per class and year |
| `fee_items` | id, structure\_id, head, amount, due\_date | Tuition, transport, activities |
| `invoices` | id, student\_id, structure\_id, total, concession, concession\_reason, status | status: due, partial, paid, overdue |
| `payments` | id, invoice\_id, amount, paid\_on, mode, reference, recorded\_by | Append only |

### 2.4 Notices, complaints, notifications

| Table | Columns | Notes |
| --- | --- | --- |
| `notices` | id, author\_id, title, body, expires\_on, pinned |  |
| `notice_audiences` | id, notice\_id, audience\_type, target\_id | Types: school, class, section, department, teachers, user |
| `notice_reads` | notice\_id, user\_id, read\_at |  |
| `complaints` | id, student\_id, raised\_by, assigned\_to, category, status, awaiting\_since, escalated\_at | status: open, replied, escalated, resolved |
| `complaint_messages` | id, complaint\_id, author\_id, body |  |
| `notifications` | id, user\_id, type, ref\_id, message, read\_at | Feeds the bell icon |

### 2.5 Control tables

| Table | Columns | Notes |
| --- | --- | --- |
| `permissions` | role, resource, action, allowed | Seeded from the specification, editable by Admin |
| `notice_rules` | sender\_role, audience\_type, allowed | Who may address whom |
| `audit_log` | id, actor\_id, table\_name, record\_id, old\_value, new\_value | Written by triggers on the two control tables |

`complaints.awaiting_since` is the clock for escalation. A trigger sets it to now when a parent creates or replies to a complaint, and clears it when staff reply.

## 3. Helper functions

All helpers are `security definer` with a fixed `search_path`, so they can read the people tables without opening them to the caller.

```sql
create type app_role as enum ('admin', 'hod', 'teacher', 'parent');

create function current_app_role() returns app_role
language sql stable security definer set search_path = public as $$
  select role from profiles where id = auth.uid()
$$;

create function has_permission(res text, act text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select allowed from permissions
      where role = current_app_role() and resource = res and action = act),
    false)
$$;

create function is_parent_of(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from student_parents sp
    join parents p on p.id = sp.parent_id
    where sp.student_id = sid and p.profile_id = auth.uid())
$$;

create function teaches_section(sec uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from teacher_sections ts
    join teachers t on t.id = ts.teacher_id
    where ts.section_id = sec and t.profile_id = auth.uid())
$$;

create function hod_covers_section(sec uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from teacher_sections ts
    join teachers t on t.id = ts.teacher_id
    join profiles me on me.id = auth.uid()
    where ts.section_id = sec
      and me.role = 'hod'
      and t.department_id = me.department_id)
$$;
```

Revoke execute from `public` on every function and grant it to `authenticated` only.

## 4. RLS policies

### 4.1 Students

```sql
alter table students enable row level security;

create policy students_read on students for select using (
  has_permission('students', 'view') and (
    current_app_role() = 'admin'
    or is_parent_of(id)
    or teaches_section(section_id)
    or hod_covers_section(section_id))
);

create policy students_write on students for all
  using (has_permission('students', 'write'))
  with check (has_permission('students', 'write'));
```

The Student view in the app is a screen inside the Parent account. It reads through `is_parent_of`, so it needs no policy of its own.

### 4.2 Invoices and payments

```sql
alter table invoices enable row level security;

create policy invoices_read on invoices for select using (
  current_app_role() = 'admin' or is_parent_of(student_id)
);
```

Payments follow the invoice they belong to. No role has an insert, update, or delete policy on `payments`: rows are created only by `record_payment()` below.

### 4.3 Notices

A notice is visible to a user when one of its `notice_audiences` rows matches that user: school, their class or section (through their children or assignments), their department, or their own id. The match is a function, `notice_visible_to_me(notice_id)`, so the policy stays one line:

```sql
create policy notices_read on notices for select using (
  current_app_role() = 'admin' or notice_visible_to_me(id)
);
```

Inserting a notice checks `notice_rules`: each audience row must be allowed for the author's role, and the target must fall within the author's scope (a teacher's own sections, an HOD's own department).

### 4.4 Complaints

Admin sees all. A parent sees complaints they raised. A teacher sees complaints on students in their own sections. An HOD sees complaints on students in sections their department teaches. Messages follow their complaint. Replying is allowed to the same people who can read the thread, and a trigger updates `awaiting_since` and `status` on each message.

### 4.5 Control tables

`permissions`, `notice_rules`, and `school_settings` are readable by all signed-in users (the app needs them) and writable only when `has_permission('settings', 'write')`. Changes are copied to `audit_log` by trigger.

## 5. Server-side operations

### 5.1 Record a payment

```sql
create function record_payment(p_invoice uuid, p_amount numeric, p_mode text, p_ref text)
returns payments language plpgsql security definer set search_path = public as $$
declare inv invoices; paid numeric; pay payments; payable numeric;
begin
  if not has_permission('payments', 'record') then
    raise exception 'not allowed';
  end if;

  select * into inv from invoices where id = p_invoice for update;
  select coalesce(sum(amount), 0) into paid from payments where invoice_id = p_invoice;
  payable := inv.total - inv.concession;

  if p_amount <= 0 or paid + p_amount > payable then
    raise exception 'invalid amount';
  end if;

  insert into payments (invoice_id, amount, paid_on, mode, reference, recorded_by)
  values (p_invoice, p_amount, current_date, p_mode, p_ref, auth.uid())
  returning * into pay;

  update invoices
  set status = case when paid + p_amount = payable then 'paid' else 'partial' end
  where id = p_invoice;

  perform notify_parents_of(inv.student_id, 'payment_recorded', pay.id, 'Payment received');
  return pay;
end $$;
```

`notify_parents_of(student_id, type, ref_id, message)` inserts one notification per linked parent.

### 5.2 Generate invoices

`generate_invoices(structure_id)` creates one invoice per active student in the structure's class, with `total` equal to the sum of the structure's items. It skips students who already have an invoice for that structure, so running it twice is safe.

### 5.3 Mark overdue

`mark_overdue_invoices()` sets status to `overdue` where the earliest unpaid fee item is past its due date, and notifies the parents. It runs daily with pg\_cron.

### 5.4 Escalate stale complaints

```sql
create function escalate_stale_complaints() returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, type, ref_id, message)
  select p.id, 'complaint_escalated', c.id, 'Complaint escalated: no reply in 3 days'
  from complaints c
  cross join profiles p
  where c.status = 'open'
    and c.awaiting_since <= now() - interval '3 days'
    and p.is_principal;

  update complaints
  set status = 'escalated', escalated_at = now()
  where status = 'open'
    and awaiting_since <= now() - interval '3 days';
end $$;

select cron.schedule('escalate-complaints', '0 * * * *',
  'select escalate_stale_complaints()');
```

The notification insert runs before the update so both read the same set of rows. The original assignee stays on the thread.

### 5.5 Reset demo data

`reset_demo_data()` truncates the demo tables in dependency order and re-runs the seed. It is callable only by Admin and only when `school_settings.demo_mode` is true, so it cannot wipe a real deployment.

## 6. Seed data

The seed is generated, never copied from real records.

| Seed | Content |
| --- | --- |
| Structure | 10 classes, 3 sections each, 6 departments |
| Staff | 1 Principal, 6 HODs, about 30 teachers with section assignments |
| Students | About 25 per section, with synthetic Indian names and admission numbers |
| Parents | One or two per student; some parents linked to two children |
| Fees | A structure per class; invoices in every status |
| Notices | A mix of school-wide, class, section, and department notices, some expired |
| Complaints | At least one in each status, including one close to escalation |
| Demo logins | One account per role, wired to the role switcher |

## 7. Indexes

Index every foreign key, plus `students(section_id)`, `invoices(student_id, status)`, `complaints(status, awaiting_since)`, `notifications(user_id, read_at)`, and `notice_audiences(audience_type, target_id)`. These cover the policy joins and the list screens.

## 8. What to verify

The policies are the product's security boundary, so each rule above has a matching test in the Test Plan: a parent cannot read another family's child, a teacher cannot read other sections, an HOD is limited to their department, only Admin can write fees or call `record_payment`, and no role can write to `payments` directly.
