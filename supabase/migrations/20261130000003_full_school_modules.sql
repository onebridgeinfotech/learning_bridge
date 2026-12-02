-- ==============================================================================
-- Campusly: Full School Modules Migration (Slice 0)
-- Aligns Postgres Schema with Full PRD: Student Portal, Fee Dept, Homework,
-- Exams & Marks, Remarks, Attendance, Student Matching & Bulk Fee Notices
-- 100% Free Tier Compatible
-- ==============================================================================

-- 1. EXTEND ROLE ENUM
alter type app_role add value if not exists 'fee_dept';
alter type app_role add value if not exists 'student';

-- Link student login (optional read-only Student Portal profile)
alter table students add column if not exists profile_id uuid references profiles(id);
alter table students add column if not exists fee_matched boolean not null default false;

-- 2. HOMEWORK MODULE
create table if not exists homework (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references sections(id) on delete cascade,
  teacher_id uuid not null references profiles(id) on delete cascade,
  subject text not null,
  title text not null,
  description text not null,
  due_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists homework_completions (
  homework_id uuid not null references homework(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (homework_id, student_id)
);

-- 3. EXAMS & MARKS MODULE
create table if not exists exams (
  id uuid primary key default gen_random_uuid(),
  title text not null, -- e.g. 'Term 2 Mid-Term Assessment'
  academic_year text not null default '2026-2027',
  start_date date not null,
  end_date date not null,
  created_at timestamptz not null default now()
);

create table if not exists exam_schedules (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references exams(id) on delete cascade,
  class_id uuid not null references classes(id) on delete cascade,
  subject text not null,
  exam_date date not null,
  start_time text not null,
  max_marks integer not null default 100,
  syllabus_note text
);

create table if not exists marks (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references exams(id) on delete cascade,
  student_id uuid not null references students(id) on delete cascade,
  subject text not null,
  score numeric(5,2) not null check (score >= 0),
  max_marks numeric(5,2) not null default 100,
  entered_by uuid references profiles(id),
  locked boolean not null default false,
  created_at timestamptz not null default now(),
  unique (exam_id, student_id, subject)
);

-- 4. REMARKS & DISCIPLINE MODULE
create table if not exists remarks (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  author_id uuid not null references profiles(id) on delete cascade,
  subject text,
  severity text not null default 'neutral', -- 'positive', 'neutral', 'negative', 'serious'
  note text not null,
  created_at timestamptz not null default now()
);

-- Trigger: Immediately notify parents when a teacher posts a remark
create or replace function notify_on_remark() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform notify_parents_of(
    new.student_id,
    'notice_published',
    new.id,
    'Student Remark (' || initcap(new.severity) || ')',
    new.note
  );
  return new;
end;
$$;

drop trigger if exists trg_notify_remark on remarks;
create trigger trg_notify_remark
  after insert on remarks
  for each row execute function notify_on_remark();

-- 5. ATTENDANCE MODULE
create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  section_id uuid not null references sections(id) on delete cascade,
  att_date date not null default current_date,
  status text not null default 'present', -- 'present', 'absent', 'late'
  marked_by uuid references profiles(id),
  created_at timestamptz not null default now(),
  unique (student_id, att_date)
);

-- 6. TEACHER <-> FEE DEPT STUDENT MATCHING FUNCTION
create or replace function match_student_fee_account(
  p_admission_no text,
  p_full_name text
) returns table (
  student_id uuid,
  admission_no text,
  full_name text,
  class_name text,
  section_name text,
  total_fee numeric,
  paid_amount numeric,
  balance_amount numeric,
  fee_status text
) language sql stable security definer set search_path = public as $$
  select
    s.id,
    s.admission_no,
    s.full_name,
    c.name,
    sec.name,
    coalesce(i.total - i.concession, 0),
    coalesce((select sum(p.amount) from payments p where p.invoice_id = i.id), 0),
    coalesce(i.total - i.concession, 0) - coalesce((select sum(p.amount) from payments p where p.invoice_id = i.id), 0),
    coalesce(i.status, 'due')
  from students s
  join sections sec on sec.id = s.section_id
  join classes c on c.id = sec.class_id
  left join invoices i on i.student_id = s.id
  where lower(trim(s.admission_no)) = lower(trim(p_admission_no))
    and lower(trim(s.full_name)) = lower(trim(p_full_name));
$$;

-- 7. BULK FEE NOTICE TO PARENTS & RESPECTIVE TEACHERS
create or replace function send_bulk_fee_notice(
  p_invoice_ids uuid[],
  p_title text,
  p_body text
) returns integer language plpgsql security definer set search_path = public as $$
declare
  inv_rec record;
  sent_count integer := 0;
begin
  if current_app_role() not in ('admin', 'fee_dept') then
    raise exception 'Unauthorized to send bulk fee notices';
  end if;

  for inv_rec in
    select i.id as invoice_id, i.student_id, s.full_name as student_name, s.section_id
    from invoices i
    join students s on s.id = i.student_id
    where i.id = any(p_invoice_ids)
  loop
    -- Notify linked parents
    perform notify_parents_of(
      inv_rec.student_id,
      'invoice_overdue',
      inv_rec.invoice_id,
      p_title || ' (' || inv_rec.student_name || ')',
      p_body
    );

    -- Notify respective class teacher(s)
    insert into notifications (user_id, type, ref_id, title, message)
    select t.profile_id, 'invoice_overdue', inv_rec.invoice_id,
           'Fee Follow-Up: ' || inv_rec.student_name,
           p_body
    from teacher_sections ts
    join teachers t on t.id = ts.teacher_id
    where ts.section_id = inv_rec.section_id and ts.is_class_teacher = true;

    sent_count := sent_count + 1;
  end loop;

  return sent_count;
end;
$$;

-- 8. INDEXES & RLS
create index if not exists idx_homework_section on homework(section_id, due_date);
create index if not exists idx_marks_student on marks(student_id, exam_id);
create index if not exists idx_remarks_student on remarks(student_id, created_at);
create index if not exists idx_attendance_student_date on attendance(student_id, att_date);

alter table homework enable row level security;
alter table homework_completions enable row level security;
alter table exams enable row level security;
alter table exam_schedules enable row level security;
alter table marks enable row level security;
alter table remarks enable row level security;
alter table attendance enable row level security;

create policy p_homework_read on homework for select to authenticated using (
  current_app_role() in ('admin', 'hod')
  or teaches_section(section_id)
  or exists (
    select 1 from students s where s.section_id = homework.section_id and (is_parent_of(s.id) or s.profile_id = auth.uid())
  )
);

create policy p_homework_write on homework for insert to authenticated with check (
  current_app_role() in ('admin', 'teacher')
);

create policy p_exams_read on exams for select to authenticated using (true);
create policy p_exam_schedules_read on exam_schedules for select to authenticated using (true);

create policy p_marks_read on marks for select to authenticated using (
  current_app_role() in ('admin', 'hod')
  or is_parent_of(student_id)
  or exists (select 1 from students s where s.id = marks.student_id and (s.profile_id = auth.uid() or teaches_section(s.section_id)))
);

create policy p_remarks_read on remarks for select to authenticated using (
  current_app_role() in ('admin', 'hod')
  or is_parent_of(student_id)
  or exists (select 1 from students s where s.id = remarks.student_id and (s.profile_id = auth.uid() or teaches_section(s.section_id)))
);

create policy p_attendance_read on attendance for select to authenticated using (
  current_app_role() in ('admin', 'hod')
  or is_parent_of(student_id)
  or teaches_section(section_id)
  or exists (select 1 from students s where s.id = attendance.student_id and s.profile_id = auth.uid())
);

grant execute on function match_student_fee_account(text, text) to authenticated;
grant execute on function send_bulk_fee_notice(uuid[], text, text) to authenticated;
