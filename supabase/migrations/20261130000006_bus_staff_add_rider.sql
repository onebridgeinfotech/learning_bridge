-- ==============================================================================
-- Campusly: Allow Bus Staff (Driver / Attendant) to Search & Add Riders to Their Bus
-- Returns minimal safe directory fields only (no grades, marks, or fee balances).
-- ==============================================================================

create or replace function search_students_for_bus_roster(p_query text default '')
returns table (
  student_id uuid,
  admission_no text,
  full_name text,
  class_name text,
  section_name text,
  current_bus_id uuid,
  current_bus_number text,
  uses_bus boolean
) language plpgsql stable security definer set search_path = public as $$
declare
  q text := lower(trim(coalesce(p_query, '')));
begin
  if current_app_role()::text not in ('admin', 'fee_dept', 'bus_staff') then
    raise exception 'Unauthorized to search bus rider directory';
  end if;

  return query
  select
    s.id,
    s.admission_no,
    s.full_name,
    c.name,
    sec.name,
    sba.bus_id,
    b.bus_number,
    coalesce(sba.uses_bus, false)
  from students s
  join sections sec on sec.id = s.section_id
  join classes c on c.id = sec.class_id
  left join student_bus_assignments sba on sba.student_id = s.id
  left join buses b on b.id = sba.bus_id
  where s.active = true
    and (
      q = ''
      or lower(s.full_name) like '%' || q || '%'
      or lower(s.admission_no) like '%' || q || '%'
      or lower(c.name || '-' || sec.name) like '%' || q || '%'
    )
  order by c.numeric_grade, sec.name, s.full_name
  limit 40;
end;
$$;

create or replace function add_student_to_bus(
  p_student_id uuid,
  p_bus_id uuid,
  p_stop_id uuid
) returns student_bus_assignments language plpgsql security definer set search_path = public as $$
declare
  stu students;
  b buses;
  sba student_bus_assignments;
  inv invoices;
  paid_amt numeric;
  new_total numeric;
  new_status text;
  transport_amt numeric := 18000;
begin
  if current_app_role()::text not in ('admin', 'fee_dept') and not is_bus_staff_of(p_bus_id) then
    raise exception 'Unauthorized to add riders to this bus';
  end if;

  select * into stu from students where id = p_student_id;
  if not found then
    raise exception 'Student not found';
  end if;

  select * into b from buses where id = p_bus_id;
  if not found then
    raise exception 'Bus not found';
  end if;

  insert into student_bus_assignments (student_id, bus_id, stop_id, uses_bus, opted_out_at, opt_out_reason, updated_by, updated_at)
  values (p_student_id, p_bus_id, p_stop_id, true, null, null, auth.uid(), now())
  on conflict (student_id) do update
  set bus_id = p_bus_id,
      stop_id = p_stop_id,
      uses_bus = true,
      opted_out_at = null,
      opt_out_reason = null,
      updated_by = auth.uid(),
      updated_at = now()
  returning * into sba;

  -- Seed pending bus attendance rows for today's active/existing shifts on this bus
  insert into bus_attendance (trip_id, student_id, bus_id, att_date, shift, status, marked_by)
  select bt.id, p_student_id, p_bus_id, current_date, bt.shift, 'pending', auth.uid()
  from bus_trips bt
  where bt.bus_id = p_bus_id and bt.trip_date = current_date
  on conflict (student_id, att_date, shift) do update
  set bus_id = p_bus_id,
      trip_id = excluded.trip_id;

  -- Reconcile transport fee if previously opted out
  select * into inv from invoices where student_id = p_student_id limit 1 for update;
  if found and not inv.includes_transport then
    select coalesce(sum(amount), 0) into paid_amt from payments where invoice_id = inv.id;
    new_total := inv.total + transport_amt;
    new_status := case when paid_amt >= (new_total - inv.concession) then 'paid' when paid_amt > 0 then 'partial' else 'due' end;
    update invoices
    set total = new_total,
        includes_transport = true,
        transport_fee_amount = transport_amt,
        status = new_status
    where id = inv.id;
  end if;

  perform notify_parents_of(
    p_student_id,
    'notice_published',
    sba.id,
    'Added to ' || b.bus_number || ' Daily Roster',
    stu.full_name || ' was added to ' || b.bus_number || ' (' || b.route_name || ').'
  );

  insert into notifications (user_id, type, ref_id, title, message)
  select p.id, 'invoice_generated', p_student_id,
         'Bus Rider Added (' || b.bus_number || '): ' || stu.full_name,
         stu.full_name || ' (' || stu.admission_no || ') added to ' || b.bus_number || ' daily roster.'
  from profiles p
  where p.role::text in ('admin', 'fee_dept');

  insert into audit_log (actor_id, table_name, record_id, action, new_value)
  values (
    auth.uid(),
    'student_bus_assignments',
    sba.id::text,
    'BUS_STAFF_ADDED_RIDER',
    jsonb_build_object('student_id', p_student_id, 'bus_id', p_bus_id, 'stop_id', p_stop_id)
  );

  return sba;
end;
$$;

grant execute on function search_students_for_bus_roster(text) to authenticated;
grant execute on function add_student_to_bus(uuid, uuid, uuid) to authenticated;
