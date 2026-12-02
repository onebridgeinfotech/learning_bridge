-- ==============================================================================
-- Campusly: Complete PostgreSQL Schema & Security Architecture
-- 100% Free Tier Compatible (Postgres / Supabase with Row-Level Security)
-- ==============================================================================

-- 1. EXTENSIONS & TYPES
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

do $$
begin
  if not exists (select 1 from pg_type where typname = 'app_role') then
    create type app_role as enum ('admin', 'hod', 'teacher', 'parent');
  end if;
end $$;

-- 2. SCHOOL STRUCTURE
create table if not exists school_settings (
  id uuid primary key default gen_random_uuid(),
  school_name text not null default 'Delhi Public Academy',
  tagline text default 'Nurturing Minds, Building Future',
  logo_url text default '',
  academic_year text not null default '2026-2027',
  affiliation_no text default 'CBSE/AFF/2026/89421',
  phone text default '+91 98765 43210',
  email text default 'office@dpa.edu.in',
  address text default 'Campus Square, Sector 4, Hyderabad, Telangana',
  demo_mode boolean not null default true,
  primary_color text default '#2563eb',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  branch text not null default 'Main',
  created_at timestamptz not null default now()
);

create table if not exists classes (
  id uuid primary key default gen_random_uuid(),
  name text not null, -- 'Class 1' to 'Class 10'
  numeric_grade integer not null, -- 1 to 10
  branch text not null default 'Primary', -- 'Primary' (1-5) or 'High School' (6-10)
  created_at timestamptz not null default now()
);

create table if not exists sections (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  name text not null, -- 'A', 'B', 'C'
  room_no text,
  created_at timestamptz not null default now(),
  unique (class_id, name)
);

-- 3. PEOPLE & PROFILES
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  role app_role not null,
  full_name text not null,
  email text unique not null,
  phone text,
  department_id uuid references departments(id),
  is_principal boolean not null default false,
  avatar_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists teachers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  department_id uuid references departments(id),
  designation text default 'Senior Faculty',
  created_at timestamptz not null default now(),
  unique(profile_id)
);

create table if not exists teacher_sections (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null references teachers(id) on delete cascade,
  section_id uuid not null references sections(id) on delete cascade,
  subject text not null,
  is_class_teacher boolean not null default false,
  created_at timestamptz not null default now(),
  unique (teacher_id, section_id, subject)
);

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  admission_no text unique not null,
  full_name text not null,
  dob date,
  gender text default 'Male',
  section_id uuid not null references sections(id) on delete cascade,
  roll_no integer,
  blood_group text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists parents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references profiles(id) on delete cascade,
  phone text not null,
  alternate_phone text,
  occupation text,
  address text,
  created_at timestamptz not null default now(),
  unique(profile_id)
);

create table if not exists student_parents (
  student_id uuid not null references students(id) on delete cascade,
  parent_id uuid not null references parents(id) on delete cascade,
  relation text not null default 'Father',
  primary key (student_id, parent_id)
);

-- 4. FEES & FINANCIAL LEDGER
create table if not exists fee_structures (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  academic_year text not null default '2026-2027',
  title text not null,
  total_annual_amount numeric(12,2) not null,
  created_at timestamptz not null default now(),
  unique (class_id, academic_year)
);

create table if not exists fee_items (
  id uuid primary key default gen_random_uuid(),
  structure_id uuid not null references fee_structures(id) on delete cascade,
  head text not null, -- 'Tuition Fee', 'Transport Fee', 'Activity & Lab', etc.
  amount numeric(12,2) not null,
  due_date date not null,
  term text default 'Term 1',
  created_at timestamptz not null default now()
);

create table if not exists invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_no text unique not null,
  student_id uuid not null references students(id) on delete cascade,
  structure_id uuid not null references fee_structures(id) on delete cascade,
  total numeric(12,2) not null,
  concession numeric(12,2) not null default 0,
  concession_reason text,
  status text not null default 'due', -- 'due', 'partial', 'paid', 'overdue'
  created_at timestamptz not null default now()
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  receipt_no text unique not null,
  invoice_id uuid not null references invoices(id) on delete cascade,
  amount numeric(12,2) not null check (amount > 0),
  paid_on date not null default current_date,
  mode text not null, -- 'Cash', 'UPI', 'Cheque', 'Bank Transfer'
  reference text,
  recorded_by uuid references profiles(id),
  notes text,
  created_at timestamptz not null default now()
);

-- 5. NOTICES & IN-APP NOTIFICATIONS
create table if not exists notices (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  body text not null,
  category text not null default 'General',
  expires_on timestamptz,
  pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists notice_audiences (
  id uuid primary key default gen_random_uuid(),
  notice_id uuid not null references notices(id) on delete cascade,
  audience_type text not null, -- 'school', 'class', 'section', 'department', 'teachers', 'user'
  target_id uuid,
  target_name text,
  created_at timestamptz not null default now()
);

create table if not exists notice_reads (
  notice_id uuid not null references notices(id) on delete cascade,
  user_id uuid not null references profiles(id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (notice_id, user_id)
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  type text not null, -- 'notice_published', 'invoice_generated', 'payment_recorded', 'invoice_overdue', 'complaint_reply', 'complaint_escalated'
  ref_id uuid,
  title text not null,
  message text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- 6. COMPLAINTS & ESCALATION
create table if not exists complaints (
  id uuid primary key default gen_random_uuid(),
  ticket_no text unique not null,
  student_id uuid not null references students(id) on delete cascade,
  raised_by uuid not null references profiles(id) on delete cascade,
  assigned_to uuid references profiles(id),
  category text not null, -- 'Academic', 'Fees', 'Safety', 'Transport', 'Facilities', 'Discipline'
  subject text not null,
  status text not null default 'open', -- 'open', 'replied', 'escalated', 'resolved'
  awaiting_since timestamptz default now(),
  escalated_at timestamptz,
  resolution_note text,
  created_at timestamptz not null default now()
);

create table if not exists complaint_messages (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references complaints(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

-- 7. CONTROL & AUDIT TABLES
create table if not exists permissions (
  id uuid primary key default gen_random_uuid(),
  role app_role not null,
  resource text not null,
  action text not null,
  allowed boolean not null default true,
  unique (role, resource, action)
);

create table if not exists notice_rules (
  id uuid primary key default gen_random_uuid(),
  sender_role app_role not null,
  audience_type text not null,
  allowed boolean not null default true,
  unique (sender_role, audience_type)
);

create table if not exists audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id),
  table_name text not null,
  record_id text,
  action text not null,
  old_value jsonb,
  new_value jsonb,
  created_at timestamptz not null default now()
);

-- 8. INDEXES FOR HIGH-PERFORMANCE
create index if not exists idx_students_section on students(section_id);
create index if not exists idx_students_admission on students(admission_no);
create index if not exists idx_invoices_student_status on invoices(student_id, status);
create index if not exists idx_payments_invoice on payments(invoice_id);
create index if not exists idx_complaints_awaiting on complaints(status, awaiting_since);
create index if not exists idx_complaints_student on complaints(student_id);
create index if not exists idx_notifications_user_read on notifications(user_id, read_at);
create index if not exists idx_notice_audiences on notice_audiences(audience_type, target_id);
create index if not exists idx_teacher_sections on teacher_sections(teacher_id, section_id);
