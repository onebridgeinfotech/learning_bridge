-- ==============================================================================
-- Campusly: Functions, Business Logic & Row-Level Security (RLS)
-- ==============================================================================

-- 1. SECURITY DEFINER HELPER FUNCTIONS
create or replace function current_app_role() returns app_role
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select role from profiles where id = auth.uid()),
    'parent'::app_role
  );
$$;

create or replace function has_permission(res text, act text) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select allowed from permissions
      where role = current_app_role() and resource = res and action = act),
    false);
$$;

create or replace function is_parent_of(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from student_parents sp
    join parents p on p.id = sp.parent_id
    where sp.student_id = sid and p.profile_id = auth.uid());
$$;

create or replace function teaches_section(sec uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from teacher_sections ts
    join teachers t on t.id = ts.teacher_id
    where ts.section_id = sec and t.profile_id = auth.uid());
$$;

create or replace function hod_covers_section(sec uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from sections s
    join classes c on c.id = s.class_id
    join profiles me on me.id = auth.uid()
    where s.id = sec
      and me.role = 'hod'
      and (
        (c.branch = 'Primary' and me.department_id in (select id from departments where name ilike '%Primary%' or name ilike '%Elementary%'))
        or (c.branch = 'High School' and me.department_id in (select id from departments where name ilike '%High%' or name ilike '%Secondary%'))
        or me.is_principal
      )
  );
$$;

create or replace function notice_visible_to_me(nid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from notice_audiences na
    where na.notice_id = nid and (
      na.audience_type = 'school'
      or (na.audience_type = 'teachers' and current_app_role() in ('teacher', 'hod', 'admin'))
      or (na.audience_type = 'class' and exists (
        select 1 from students s
        join student_parents sp on sp.student_id = s.id
        join parents p on p.id = sp.parent_id
        join sections sec on sec.id = s.section_id
        where sec.class_id = na.target_id and p.profile_id = auth.uid()
      ))
      or (na.audience_type = 'section' and (
        exists (
          select 1 from students s
          join student_parents sp on sp.student_id = s.id
          join parents p on p.id = sp.parent_id
          where s.section_id = na.target_id and p.profile_id = auth.uid()
        )
        or teaches_section(na.target_id)
      ))
      or (na.audience_type = 'user' and na.target_id = auth.uid())
    )
  );
$$;

-- 2. NOTIFICATION DISPATCHER
create or replace function notify_parents_of(sid uuid, n_type text, r_id uuid, msg_title text, msg_body text)
returns void language plpgsql security definer set search_path = public as $$
begin
  insert into notifications (user_id, type, ref_id, title, message)
  select p.profile_id, n_type, r_id, msg_title, msg_body
  from student_parents sp
  join parents p on p.id = sp.parent_id
  where sp.student_id = sid;
end;
$$;

-- 3. SERVER-SIDE BUSINESS FUNCTIONS

-- Record a Payment
create or replace function record_payment(
  p_invoice uuid,
  p_amount numeric,
  p_mode text,
  p_ref text,
  p_notes text default null
) returns payments language plpgsql security definer set search_path = public as $$
declare
  inv invoices;
  paid numeric;
  pay payments;
  payable numeric;
  new_receipt text;
  seq_num int;
begin
  if not has_permission('payments', 'record') and current_app_role() <> 'admin' then
    raise exception 'Unauthorized to record payments';
  end if;

  select * into inv from invoices where id = p_invoice for update;
  if not found then
    raise exception 'Invoice not found';
  end if;

  select coalesce(sum(amount), 0) into paid from payments where invoice_id = p_invoice;
  payable := inv.total - inv.concession;

  if p_amount <= 0 or (paid + p_amount) > payable then
    raise exception 'Invalid payment amount (exceeds balance or is non-positive)';
  end if;

  select count(*) + 1 into seq_num from payments;
  new_receipt := 'RCP-2026-' || lpad(seq_num::text, 5, '0');

  insert into payments (invoice_id, receipt_no, amount, paid_on, mode, reference, recorded_by, notes)
  values (p_invoice, new_receipt, p_amount, current_date, p_mode, p_ref, auth.uid(), p_notes)
  returning * into pay;

  update invoices
  set status = case when (paid + p_amount) >= payable then 'paid' else 'partial' end
  where id = p_invoice;

  perform notify_parents_of(
    inv.student_id,
    'payment_recorded',
    pay.id,
    'Fee Payment Acknowledged',
    'Received Rs ' || trim(to_char(p_amount, '99,99,999')) || ' via ' || p_mode || '. Receipt #' || new_receipt
  );

  return pay;
end;
$$;

-- Generate Invoices for a Class Fee Structure
create or replace function generate_invoices(p_structure uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare
  struct fee_structures;
  stu record;
  total_fee numeric;
  created_count integer := 0;
  seq_idx integer;
begin
  select * into struct from fee_structures where id = p_structure;
  if not found then
    raise exception 'Fee structure not found';
  end if;

  select coalesce(sum(amount), 0) into total_fee from fee_items where structure_id = p_structure;

  for stu in 
    select s.id, s.admission_no 
    from students s 
    join sections sec on sec.id = s.section_id 
    where sec.class_id = struct.class_id and s.active = true
      and not exists (
        select 1 from invoices i where i.student_id = s.id and i.structure_id = p_structure
      )
  loop
    select count(*) + 1 into seq_idx from invoices;
    insert into invoices (invoice_no, student_id, structure_id, total, concession, status)
    values (
      'INV-26-' || lpad(seq_idx::text, 5, '0'),
      stu.id,
      p_structure,
      total_fee,
      0,
      'due'
    );
    created_count := created_count + 1;
  end loop;

  return created_count;
end;
$$;

-- Escalate Stale Complaints (3-Day Rule)
create or replace function escalate_stale_complaints() returns integer
language plpgsql security definer set search_path = public as $$
declare
  stale_count integer := 0;
begin
  -- Notify Principal for all complaints awaiting response > 3 days
  insert into notifications (user_id, type, ref_id, title, message)
  select p.id, 'complaint_escalated', c.id, 'URGENT: Complaint Auto-Escalated', 
         'Complaint #' || c.ticket_no || ' (' || c.category || ') has exceeded the 3-day staff response SLA.'
  from complaints c
  cross join profiles p
  where c.status = 'open'
    and c.awaiting_since <= now() - interval '3 days'
    and p.is_principal = true;

  update complaints
  set status = 'escalated', escalated_at = now()
  where status = 'open'
    and awaiting_since <= now() - interval '3 days';

  get diagnostics stale_count = row_count;
  return stale_count;
end;
$$;

-- Mark Overdue Invoices
create or replace function mark_overdue_invoices() returns integer
language plpgsql security definer set search_path = public as $$
declare
  overdue_count integer := 0;
begin
  update invoices i
  set status = 'overdue'
  where i.status in ('due', 'partial')
    and exists (
      select 1 from fee_items fi 
      where fi.structure_id = i.structure_id 
        and fi.due_date < current_date
    );

  get diagnostics overdue_count = row_count;
  return overdue_count;
end;
$$;

-- Supabase Keep-Alive (Ping Endpoint for Free Tier)
create or replace function ping() returns text
language sql security definer set search_path = public as $$
  select 'pong: ' || count(*)::text || ' settings configured at ' || now()::text from school_settings;
$$;

-- 4. ROW-LEVEL SECURITY POLICIES

alter table school_settings enable row level security;
alter table departments enable row level security;
alter table classes enable row level security;
alter table sections enable row level security;
alter table profiles enable row level security;
alter table teachers enable row level security;
alter table teacher_sections enable row level security;
alter table students enable row level security;
alter table parents enable row level security;
alter table student_parents enable row level security;
alter table fee_structures enable row level security;
alter table fee_items enable row level security;
alter table invoices enable row level security;
alter table payments enable row level security;
alter table notices enable row level security;
alter table notice_audiences enable row level security;
alter table notice_reads enable row level security;
alter table notifications enable row level security;
alter table complaints enable row level security;
alter table complaint_messages enable row level security;
alter table permissions enable row level security;
alter table notice_rules enable row level security;
alter table audit_log enable row level security;

-- General Read for Reference Tables (Authenticated Users)
create policy p_read_settings on school_settings for select to authenticated using (true);
create policy p_read_depts on departments for select to authenticated using (true);
create policy p_read_classes on classes for select to authenticated using (true);
create policy p_read_sections on sections for select to authenticated using (true);
create policy p_read_permissions on permissions for select to authenticated using (true);
create policy p_read_notice_rules on notice_rules for select to authenticated using (true);

-- Profiles Policy
create policy p_profiles_read on profiles for select to authenticated using (
  current_app_role() in ('admin', 'hod') 
  or id = auth.uid() 
  or role in ('teacher', 'hod', 'admin')
);

-- Students Policy
create policy p_students_read on students for select to authenticated using (
  current_app_role() = 'admin'
  or is_parent_of(id)
  or teaches_section(section_id)
  or hod_covers_section(section_id)
);

create policy p_students_write on students for all to authenticated using (
  current_app_role() = 'admin'
) with check (
  current_app_role() = 'admin'
);

-- Invoices Policy
create policy p_invoices_read on invoices for select to authenticated using (
  current_app_role() = 'admin'
  or is_parent_of(student_id)
  or current_app_role() in ('teacher', 'hod') -- teachers see fee clearance flags
);

-- Payments Policy (Read only, insertion through record_payment function)
create policy p_payments_read on payments for select to authenticated using (
  current_app_role() = 'admin'
  or exists (
    select 1 from invoices i where i.id = payments.invoice_id and is_parent_of(i.student_id)
  )
);

-- Notices Policy
create policy p_notices_read on notices for select to authenticated using (
  current_app_role() = 'admin'
  or author_id = auth.uid()
  or notice_visible_to_me(id)
);

create policy p_notices_insert on notices for insert to authenticated with check (
  has_permission('notices', 'create') or current_app_role() = 'admin'
);

-- Complaints Policy
create policy p_complaints_read on complaints for select to authenticated using (
  current_app_role() = 'admin'
  or raised_by = auth.uid()
  or assigned_to = auth.uid()
  or exists (
    select 1 from students s where s.id = complaints.student_id and (
      teaches_section(s.section_id) or hod_covers_section(s.section_id)
    )
  )
);

create policy p_complaints_insert on complaints for insert to authenticated with check (
  current_app_role() in ('parent', 'admin')
);

create policy p_complaint_messages_read on complaint_messages for select to authenticated using (
  exists (
    select 1 from complaints c where c.id = complaint_messages.complaint_id and (
      current_app_role() = 'admin'
      or c.raised_by = auth.uid()
      or c.assigned_to = auth.uid()
      or exists (
        select 1 from students s where s.id = c.student_id and (
          teaches_section(s.section_id) or hod_covers_section(s.section_id)
        )
      )
    )
  )
);

create policy p_complaint_messages_insert on complaint_messages for insert to authenticated with check (
  exists (
    select 1 from complaints c where c.id = complaint_messages.complaint_id and (
      current_app_role() = 'admin'
      or c.raised_by = auth.uid()
      or c.assigned_to = auth.uid()
    )
  )
);

-- Notifications Policy
create policy p_notifications_user on notifications for select to authenticated using (
  user_id = auth.uid()
);

create policy p_notifications_update on notifications for update to authenticated using (
  user_id = auth.uid()
);

-- 5. GRANTS
grant execute on function ping() to anon;
grant execute on function ping() to authenticated;
grant execute on function current_app_role() to authenticated;
grant execute on function has_permission(text, text) to authenticated;
grant execute on function is_parent_of(uuid) to authenticated;
grant execute on function teaches_section(uuid) to authenticated;
grant execute on function hod_covers_section(uuid) to authenticated;
grant execute on function record_payment(uuid, numeric, text, text, text) to authenticated;
grant execute on function generate_invoices(uuid) to authenticated;
grant execute on function escalate_stale_complaints() to authenticated;
grant execute on function mark_overdue_invoices() to authenticated;
