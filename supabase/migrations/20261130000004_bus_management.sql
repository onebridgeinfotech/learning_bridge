-- ==============================================================================
-- Campusly: Bus Management, Live Tracking & Two-Shift Bus Attendance
-- 100% Free Tier Compatible (Supabase Realtime Broadcast + Single-Row Trip State)
-- ==============================================================================

-- 1. EXTEND ROLE ENUM
alter type app_role add value if not exists 'bus_staff';

-- 2. INVOICE TRANSPORT FLAGS
alter table invoices add column if not exists includes_transport boolean not null default true;
alter table invoices add column if not exists transport_fee_amount numeric(12,2) not null default 18000;

-- 3. FLEET, ROUTES & STOPS
create table if not exists buses (
  id uuid primary key default gen_random_uuid(),
  bus_number text unique not null,
  registration_no text not null,
  route_name text not null,
  capacity integer not null default 40,
  driver_name text not null,
  driver_phone text not null,
  attendant_profile_id uuid references profiles(id),
  attendant_name text,
  attendant_phone text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists bus_stops (
  id uuid primary key default gen_random_uuid(),
  bus_id uuid not null references buses(id) on delete cascade,
  stop_order integer not null,
  stop_name text not null,
  pickup_time text not null,
  drop_time text not null,
  lat double precision not null,
  lng double precision not null,
  created_at timestamptz not null default now(),
  unique (bus_id, stop_order)
);

-- 4. STUDENT DAILY BUS ROSTER & OPT-OUT STATE
create table if not exists student_bus_assignments (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null unique references students(id) on delete cascade,
  bus_id uuid references buses(id) on delete set null,
  stop_id uuid references bus_stops(id) on delete set null,
  uses_bus boolean not null default true,
  opted_out_at timestamptz,
  opt_out_reason text,
  updated_by uuid references profiles(id),
  updated_at timestamptz not null default now()
);

-- 5. ACTIVE & DAILY BUS TRIPS (SINGLE-ROW LIVE TELEMETRY)
create table if not exists bus_trips (
  id uuid primary key default gen_random_uuid(),
  bus_id uuid not null references buses(id) on delete cascade,
  trip_date date not null default current_date,
  shift text not null check (shift in ('morning', 'evening')),
  status text not null default 'scheduled' check (status in ('scheduled', 'in_progress', 'completed', 'cancelled')),
  started_by uuid references profiles(id),
  started_at timestamptz,
  ended_at timestamptz,
  last_lat double precision,
  last_lng double precision,
  last_speed_kmh numeric(6,2),
  last_heading numeric(6,2),
  last_ping_at timestamptz,
  created_at timestamptz not null default now(),
  unique (bus_id, trip_date, shift)
);

-- 6. BUS ATTENDANCE (MORNING PICKUP, EVENING DROP, ABSENT, LEFT EARLY)
create table if not exists bus_attendance (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid references bus_trips(id) on delete set null,
  student_id uuid not null references students(id) on delete cascade,
  bus_id uuid references buses(id) on delete set null,
  att_date date not null default current_date,
  shift text not null check (shift in ('morning', 'evening')),
  status text not null default 'pending' check (status in ('pending', 'boarded', 'dropped', 'absent', 'left_early')),
  marked_by uuid references profiles(id),
  marked_at timestamptz not null default now(),
  note text,
  unique (student_id, att_date, shift)
);

-- 7. SECURITY DEFINER HELPERS
create or replace function is_bus_staff_of(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from buses b
    where b.id = bid and b.attendant_profile_id = auth.uid()
  );
$$;

create or replace function bus_has_my_child(bid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from student_bus_assignments sba
    where sba.bus_id = bid
      and sba.uses_bus = true
      and (
        is_parent_of(sba.student_id)
        or exists (select 1 from students s where s.id = sba.student_id and s.profile_id = auth.uid())
      )
  );
$$;

-- 8. BUS WORKFLOW RPCs

-- Start Morning or Evening Bus Trip
create or replace function start_bus_trip(
  p_bus_id uuid,
  p_shift text,
  p_lat double precision default null,
  p_lng double precision default null
) returns bus_trips language plpgsql security definer set search_path = public as $$
declare
  b buses;
  t bus_trips;
  s_rec record;
begin
  if current_app_role()::text <> 'admin' and not is_bus_staff_of(p_bus_id) then
    raise exception 'Unauthorized to start trip for this bus';
  end if;

  if p_shift not in ('morning', 'evening') then
    raise exception 'Invalid trip shift: %', p_shift;
  end if;

  select * into b from buses where id = p_bus_id;
  if not found then
    raise exception 'Bus not found';
  end if;

  insert into bus_trips (bus_id, trip_date, shift, status, started_by, started_at, last_lat, last_lng, last_ping_at)
  values (p_bus_id, current_date, p_shift, 'in_progress', auth.uid(), now(), p_lat, p_lng, case when p_lat is not null then now() else null end)
  on conflict (bus_id, trip_date, shift) do update
  set status = 'in_progress',
      started_by = coalesce(bus_trips.started_by, auth.uid()),
      started_at = coalesce(bus_trips.started_at, now()),
      ended_at = null,
      last_lat = coalesce(excluded.last_lat, bus_trips.last_lat),
      last_lng = coalesce(excluded.last_lng, bus_trips.last_lng),
      last_ping_at = case when excluded.last_lat is not null then now() else bus_trips.last_ping_at end
  returning * into t;

  -- Seed pending attendance rows for active bus riders (preserving any existing left_early/absent marks)
  insert into bus_attendance (trip_id, student_id, bus_id, att_date, shift, status, marked_by)
  select t.id, sba.student_id, p_bus_id, current_date, p_shift, 'pending', auth.uid()
  from student_bus_assignments sba
  where sba.bus_id = p_bus_id and sba.uses_bus = true
  on conflict (student_id, att_date, shift) do update
  set trip_id = t.id,
      bus_id = p_bus_id;

  -- Notify parents on this bus route
  for s_rec in
    select sba.student_id from student_bus_assignments sba
    where sba.bus_id = p_bus_id and sba.uses_bus = true
  loop
    perform notify_parents_of(
      s_rec.student_id,
      'notice_published',
      t.id,
      b.bus_number || ' ' || initcap(p_shift) || ' Trip Started',
      b.route_name || ' has started ' || case when p_shift = 'morning' then 'morning pickup' else 'evening drop' end || '. Live location is now available.'
    );
  end loop;

  return t;
end;
$$;

-- Update Single-Row Live Location
create or replace function update_bus_live_location(
  p_trip_id uuid,
  p_lat double precision,
  p_lng double precision,
  p_speed numeric default null,
  p_heading numeric default null
) returns bus_trips language plpgsql security definer set search_path = public as $$
declare
  t bus_trips;
begin
  select * into t from bus_trips where id = p_trip_id;
  if not found then
    raise exception 'Trip not found';
  end if;

  if current_app_role()::text <> 'admin' and not is_bus_staff_of(t.bus_id) then
    raise exception 'Unauthorized to update location for this bus';
  end if;

  update bus_trips
  set last_lat = p_lat,
      last_lng = p_lng,
      last_speed_kmh = p_speed,
      last_heading = p_heading,
      last_ping_at = now()
  where id = p_trip_id
  returning * into t;

  return t;
end;
$$;

-- Complete Bus Trip
create or replace function complete_bus_trip(p_trip_id uuid)
returns bus_trips language plpgsql security definer set search_path = public as $$
declare
  t bus_trips;
begin
  select * into t from bus_trips where id = p_trip_id;
  if not found then
    raise exception 'Trip not found';
  end if;

  if current_app_role()::text <> 'admin' and not is_bus_staff_of(t.bus_id) then
    raise exception 'Unauthorized to complete this trip';
  end if;

  update bus_trips
  set status = 'completed',
      ended_at = now()
  where id = p_trip_id
  returning * into t;

  -- Mark any still-boarded riders as dropped at destination
  update bus_attendance
  set status = 'dropped',
      marked_at = now(),
      marked_by = auth.uid()
  where trip_id = p_trip_id
    and status = 'boarded';

  return t;
end;
$$;

-- Mark Bus Attendance (Morning Pickup / Evening Drop)
create or replace function mark_bus_attendance(
  p_student_id uuid,
  p_shift text,
  p_status text,
  p_note text default null,
  p_att_date date default current_date
) returns bus_attendance language plpgsql security definer set search_path = public as $$
declare
  sba student_bus_assignments;
  t_id uuid;
  rec bus_attendance;
  stu_name text;
begin
  select * into sba from student_bus_assignments where student_id = p_student_id;
  if not found or not sba.uses_bus or sba.bus_id is null then
    raise exception 'Student is not enrolled on an active bus route';
  end if;

  if current_app_role()::text <> 'admin' and not is_bus_staff_of(sba.bus_id) then
    raise exception 'Unauthorized to mark attendance for this bus';
  end if;

  select id into t_id from bus_trips
  where bus_id = sba.bus_id and trip_date = p_att_date and shift = p_shift
  limit 1;

  insert into bus_attendance (trip_id, student_id, bus_id, att_date, shift, status, marked_by, marked_at, note)
  values (t_id, p_student_id, sba.bus_id, p_att_date, p_shift, p_status, auth.uid(), now(), p_note)
  on conflict (student_id, att_date, shift) do update
  set trip_id = coalesce(t_id, bus_attendance.trip_id),
      bus_id = sba.bus_id,
      status = excluded.status,
      marked_by = auth.uid(),
      marked_at = now(),
      note = coalesce(excluded.note, bus_attendance.note)
  returning * into rec;

  if p_status in ('boarded', 'dropped', 'absent') then
    select full_name into stu_name from students where id = p_student_id;
    perform notify_parents_of(
      p_student_id,
      'notice_published',
      rec.id,
      'Bus Update: ' || stu_name,
      stu_name || ' marked ' || replace(p_status, '_', ' ') || ' for ' || p_shift || ' bus trip.'
    );
  end if;

  return rec;
end;
$$;

-- Mark Student Left Early (Teacher / HOD / Admin / Bus Staff -> auto-syncs to Evening Drop & all roles)
create or replace function mark_student_left_early(
  p_student_id uuid,
  p_note text default 'Left school early with guardian',
  p_att_date date default current_date
) returns bus_attendance language plpgsql security definer set search_path = public as $$
declare
  stu students;
  sba student_bus_assignments;
  b buses;
  t_id uuid;
  rec bus_attendance;
begin
  select * into stu from students where id = p_student_id;
  if not found then
    raise exception 'Student not found';
  end if;

  if current_app_role()::text not in ('admin', 'hod', 'teacher', 'bus_staff') then
    raise exception 'Unauthorized to mark student left early';
  end if;

  if current_app_role()::text = 'teacher' and not teaches_section(stu.section_id) then
    raise exception 'Teacher can only mark students in their assigned sections';
  end if;

  if current_app_role()::text = 'hod' and not hod_covers_section(stu.section_id) then
    raise exception 'HOD can only mark students in their branch';
  end if;

  select * into sba from student_bus_assignments where student_id = p_student_id;
  if current_app_role()::text = 'bus_staff' and (not found or not is_bus_staff_of(sba.bus_id)) then
    raise exception 'Bus staff can only mark students on their assigned bus';
  end if;

  if sba.bus_id is not null then
    select id into t_id from bus_trips
    where bus_id = sba.bus_id and trip_date = p_att_date and shift = 'evening'
    limit 1;
  end if;

  insert into bus_attendance (trip_id, student_id, bus_id, att_date, shift, status, marked_by, marked_at, note)
  values (t_id, p_student_id, sba.bus_id, p_att_date, 'evening', 'left_early', auth.uid(), now(), p_note)
  on conflict (student_id, att_date, shift) do update
  set status = 'left_early',
      marked_by = auth.uid(),
      marked_at = now(),
      note = excluded.note
  returning * into rec;

  -- Notify parents
  perform notify_parents_of(
    p_student_id,
    'notice_published',
    rec.id,
    'Left School Early: ' || stu.full_name,
    stu.full_name || ' has been marked Left Early (' || coalesce(p_note, 'Early departure') || '). Evening bus pickup skipped.'
  );

  -- Notify Bus Staff if the student uses the bus
  if sba.uses_bus and sba.bus_id is not null then
    select * into b from buses where id = sba.bus_id;
    if b.attendant_profile_id is not null then
      insert into notifications (user_id, type, ref_id, title, message)
      values (
        b.attendant_profile_id,
        'notice_published',
        rec.id,
        'Left Early Alert (' || b.bus_number || ')',
        stu.full_name || ' left school early and has been moved to the Left Early list for evening drop.'
      );
    end if;
  end if;

  insert into audit_log (actor_id, table_name, record_id, action, new_value)
  values (
    auth.uid(),
    'bus_attendance',
    rec.id::text,
    'STUDENT_LEFT_EARLY',
    jsonb_build_object('student_id', p_student_id, 'uses_bus', coalesce(sba.uses_bus, false), 'note', p_note)
  );

  return rec;
end;
$$;

-- Parent / Admin Toggle Bus Facility (auto-adjusts unpaid transport fees & notifies Fee Dept + Bus Staff)
create or replace function toggle_student_bus_facility(
  p_student_id uuid,
  p_uses_bus boolean,
  p_reason text default null,
  p_bus_id uuid default null,
  p_stop_id uuid default null
) returns student_bus_assignments language plpgsql security definer set search_path = public as $$
declare
  sba student_bus_assignments;
  stu students;
  inv invoices;
  paid_amt numeric;
  new_total numeric;
  new_status text;
  transport_amt numeric := 18000;
begin
  if current_app_role()::text not in ('admin', 'fee_dept') and not is_parent_of(p_student_id) then
    raise exception 'Unauthorized to modify bus facility for this student';
  end if;

  select * into stu from students where id = p_student_id;
  if not found then
    raise exception 'Student not found';
  end if;

  insert into student_bus_assignments (student_id, bus_id, stop_id, uses_bus, opted_out_at, opt_out_reason, updated_by, updated_at)
  values (
    p_student_id,
    p_bus_id,
    p_stop_id,
    p_uses_bus,
    case when not p_uses_bus then now() else null end,
    p_reason,
    auth.uid(),
    now()
  )
  on conflict (student_id) do update
  set uses_bus = excluded.uses_bus,
      bus_id = coalesce(p_bus_id, student_bus_assignments.bus_id),
      stop_id = coalesce(p_stop_id, student_bus_assignments.stop_id),
      opted_out_at = case when not excluded.uses_bus then now() else null end,
      opt_out_reason = case when not excluded.uses_bus then p_reason else null end,
      updated_by = auth.uid(),
      updated_at = now()
  returning * into sba;

  -- Reconcile open invoice transport amount
  select * into inv from invoices where student_id = p_student_id limit 1 for update;
  if found then
    select coalesce(sum(amount), 0) into paid_amt from payments where invoice_id = inv.id;
    transport_amt := coalesce(inv.transport_fee_amount, 18000);

    if not p_uses_bus and inv.includes_transport then
      new_total := greatest(paid_amt + inv.concession, inv.total - transport_amt);
      new_status := case when paid_amt >= (new_total - inv.concession) then 'paid' when paid_amt > 0 then 'partial' else 'due' end;
      update invoices
      set total = new_total,
          includes_transport = false,
          status = new_status
      where id = inv.id;
    elsif p_uses_bus and not inv.includes_transport then
      new_total := inv.total + transport_amt;
      new_status := case when paid_amt >= (new_total - inv.concession) then 'paid' when paid_amt > 0 then 'partial' else 'due' end;
      update invoices
      set total = new_total,
          includes_transport = true,
          status = new_status
      where id = inv.id;
    end if;
  end if;

  -- Notify Admin & Fee Dept
  insert into notifications (user_id, type, ref_id, title, message)
  select p.id, 'invoice_generated', p_student_id,
         'Bus Facility ' || case when p_uses_bus then 'Enabled' else 'Turned Off' end || ': ' || stu.full_name,
         stu.full_name || ' (' || stu.admission_no || ') ' ||
         case when p_uses_bus then 'opted IN to school bus transport.' else 'opted OUT of school bus transport. Fee ledger updated.' end
  from profiles p
  where p.role::text in ('admin', 'fee_dept');

  insert into audit_log (actor_id, table_name, record_id, action, new_value)
  values (
    auth.uid(),
    'student_bus_assignments',
    sba.id::text,
    case when p_uses_bus then 'BUS_FACILITY_ENABLED' else 'BUS_FACILITY_OPTED_OUT' end,
    jsonb_build_object('student_id', p_student_id, 'uses_bus', p_uses_bus, 'reason', p_reason)
  );

  return sba;
end;
$$;

-- 9. INDEXES & RLS
create index if not exists idx_bus_stops_bus on bus_stops(bus_id, stop_order);
create index if not exists idx_bus_assign_bus on student_bus_assignments(bus_id, uses_bus);
create index if not exists idx_bus_trips_date on bus_trips(bus_id, trip_date, shift);
create index if not exists idx_bus_att_date_shift on bus_attendance(att_date, shift, bus_id);

alter table buses enable row level security;
alter table bus_stops enable row level security;
alter table student_bus_assignments enable row level security;
alter table bus_trips enable row level security;
alter table bus_attendance enable row level security;

-- All Bus Routes Directory: readable by all authenticated roles; managed by Admin
create policy p_buses_read on buses for select to authenticated using (true);
create policy p_buses_write on buses for all to authenticated using (
  current_app_role()::text = 'admin'
) with check (
  current_app_role()::text = 'admin'
);

create policy p_bus_stops_read on bus_stops for select to authenticated using (true);
create policy p_bus_stops_write on bus_stops for all to authenticated using (
  current_app_role()::text = 'admin'
) with check (
  current_app_role()::text = 'admin'
);

-- Student Bus Assignments: strictly scoped (no cross-student leakage to parents)
create policy p_bus_assign_read on student_bus_assignments for select to authenticated using (
  current_app_role()::text in ('admin', 'fee_dept')
  or is_bus_staff_of(bus_id)
  or is_parent_of(student_id)
  or exists (
    select 1 from students s where s.id = student_bus_assignments.student_id
      and (s.profile_id = auth.uid() or teaches_section(s.section_id) or hod_covers_section(s.section_id))
  )
);

create policy p_bus_assign_write on student_bus_assignments for all to authenticated using (
  current_app_role()::text in ('admin', 'fee_dept')
) with check (
  current_app_role()::text in ('admin', 'fee_dept')
);

-- Bus Trips: readable by Admin, HOD, Teacher, Bus Staff of that bus, or Parents/Students riding that bus
create policy p_bus_trips_read on bus_trips for select to authenticated using (
  current_app_role()::text in ('admin', 'hod', 'teacher')
  or is_bus_staff_of(bus_id)
  or bus_has_my_child(bus_id)
);

create policy p_bus_trips_write on bus_trips for all to authenticated using (
  current_app_role()::text = 'admin' or is_bus_staff_of(bus_id)
) with check (
  current_app_role()::text = 'admin' or is_bus_staff_of(bus_id)
);

-- Bus Attendance: scoped by bus/section/child
create policy p_bus_att_read on bus_attendance for select to authenticated using (
  current_app_role()::text = 'admin'
  or is_bus_staff_of(bus_id)
  or is_parent_of(student_id)
  or exists (
    select 1 from students s where s.id = bus_attendance.student_id
      and (s.profile_id = auth.uid() or teaches_section(s.section_id) or hod_covers_section(s.section_id))
  )
);

create policy p_bus_att_write on bus_attendance for all to authenticated using (
  current_app_role()::text = 'admin' or is_bus_staff_of(bus_id)
) with check (
  current_app_role()::text = 'admin' or is_bus_staff_of(bus_id)
);

-- Allow bus_staff to read student names/sections for active riders on their assigned bus
drop policy if exists p_students_read on students;
create policy p_students_read on students for select to authenticated using (
  current_app_role()::text in ('admin', 'fee_dept')
  or is_parent_of(id)
  or profile_id = auth.uid()
  or teaches_section(section_id)
  or hod_covers_section(section_id)
  or exists (
    select 1 from student_bus_assignments sba
    where sba.student_id = students.id
      and sba.uses_bus = true
      and is_bus_staff_of(sba.bus_id)
  )
);

-- Grants
grant execute on function is_bus_staff_of(uuid) to authenticated;
grant execute on function bus_has_my_child(uuid) to authenticated;
grant execute on function start_bus_trip(uuid, text, double precision, double precision) to authenticated;
grant execute on function update_bus_live_location(uuid, double precision, double precision, numeric, numeric) to authenticated;
grant execute on function complete_bus_trip(uuid) to authenticated;
grant execute on function mark_bus_attendance(uuid, text, text, text, date) to authenticated;
grant execute on function mark_student_left_early(uuid, text, date) to authenticated;
grant execute on function toggle_student_bus_facility(uuid, boolean, text, uuid, uuid) to authenticated;
