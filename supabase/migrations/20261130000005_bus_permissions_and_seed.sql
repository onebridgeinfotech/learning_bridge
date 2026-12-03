-- ==============================================================================
-- Campusly: Bus Staff Permissions & Transport Permission Seed
-- Separate migration file so 'bus_staff' enum value committed in 000004
-- can be safely referenced as an app_role literal in PostgreSQL.
-- ==============================================================================

insert into permissions (role, resource, action, allowed) values
  -- Bus permissions across existing roles
  ('admin', 'bus', 'view', true),
  ('admin', 'bus', 'manage', true),
  ('admin', 'bus_attendance', 'take', true),

  ('hod', 'bus', 'view', true),
  ('hod', 'bus', 'manage', false),
  ('hod', 'bus_attendance', 'take', false),

  ('teacher', 'bus', 'view', true),
  ('teacher', 'bus', 'manage', false),
  ('teacher', 'bus_attendance', 'take', false),

  ('fee_dept', 'bus', 'view', true),
  ('fee_dept', 'bus', 'manage', false),
  ('fee_dept', 'bus_attendance', 'take', false),

  ('parent', 'bus', 'view', true),
  ('parent', 'bus', 'manage', false),
  ('parent', 'bus_attendance', 'take', false),

  ('student', 'bus', 'view', true),
  ('student', 'bus', 'manage', false),
  ('student', 'bus_attendance', 'take', false),

  -- Dedicated Bus Driver / Attendant role (minimal scope)
  ('bus_staff', 'students', 'view', false),
  ('bus_staff', 'students', 'write', false),
  ('bus_staff', 'fees', 'manage', false),
  ('bus_staff', 'invoices', 'view', false),
  ('bus_staff', 'payments', 'record', false),
  ('bus_staff', 'notices', 'create', false),
  ('bus_staff', 'notices', 'view', true),
  ('bus_staff', 'complaints', 'create', false),
  ('bus_staff', 'complaints', 'reply', false),
  ('bus_staff', 'complaints', 'view', false),
  ('bus_staff', 'settings', 'write', false),
  ('bus_staff', 'bus', 'view', true),
  ('bus_staff', 'bus', 'manage', false),
  ('bus_staff', 'bus_attendance', 'take', true)
on conflict (role, resource, action) do update
set allowed = excluded.allowed;
