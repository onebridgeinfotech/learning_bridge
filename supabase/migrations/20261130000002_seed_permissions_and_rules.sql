-- ==============================================================================
-- Campusly: Default Seed for Permissions, Notice Rules & School Settings
-- ==============================================================================

-- 1. Default School Settings
insert into school_settings (
  school_name,
  tagline,
  academic_year,
  affiliation_no,
  phone,
  email,
  address,
  demo_mode,
  primary_color
) values (
  'Delhi Public Academy',
  'Excellence in Education & Character Building',
  '2026-2027',
  'CBSE/AFF/2026/89421',
  '+91 (040) 2345-6789',
  'admissions@dpa.edu.in',
  'Campus Square, Jubilee Hills Road No. 36, Hyderabad, Telangana 500033',
  true,
  '#2563eb'
) on conflict do nothing;

-- 2. Default Permission Matrix
insert into permissions (role, resource, action, allowed) values
  -- Admin (Principal / Office)
  ('admin', 'students', 'view', true),
  ('admin', 'students', 'write', true),
  ('admin', 'fees', 'manage', true),
  ('admin', 'invoices', 'view', true),
  ('admin', 'payments', 'record', true),
  ('admin', 'notices', 'create', true),
  ('admin', 'notices', 'view', true),
  ('admin', 'complaints', 'create', true),
  ('admin', 'complaints', 'reply', true),
  ('admin', 'complaints', 'view', true),
  ('admin', 'settings', 'write', true),

  -- HOD (Head of Department / Branch Head)
  ('hod', 'students', 'view', true),
  ('hod', 'students', 'write', false),
  ('hod', 'fees', 'manage', false),
  ('hod', 'invoices', 'view', true),
  ('hod', 'payments', 'record', false),
  ('hod', 'notices', 'create', true),
  ('hod', 'notices', 'view', true),
  ('hod', 'complaints', 'create', false),
  ('hod', 'complaints', 'reply', true),
  ('hod', 'complaints', 'view', true),
  ('hod', 'settings', 'write', false),

  -- Teacher
  ('teacher', 'students', 'view', true),
  ('teacher', 'students', 'write', false),
  ('teacher', 'fees', 'manage', false),
  ('teacher', 'invoices', 'view', true),
  ('teacher', 'payments', 'record', false),
  ('teacher', 'notices', 'create', true),
  ('teacher', 'notices', 'view', true),
  ('teacher', 'complaints', 'create', false),
  ('teacher', 'complaints', 'reply', true),
  ('teacher', 'complaints', 'view', true),
  ('teacher', 'settings', 'write', false),

  -- Parent
  ('parent', 'students', 'view', true),
  ('parent', 'students', 'write', false),
  ('parent', 'fees', 'manage', false),
  ('parent', 'invoices', 'view', true),
  ('parent', 'payments', 'record', false),
  ('parent', 'notices', 'create', false),
  ('parent', 'notices', 'view', true),
  ('parent', 'complaints', 'create', true),
  ('parent', 'complaints', 'reply', true),
  ('parent', 'complaints', 'view', true),
  ('parent', 'settings', 'write', false)
on conflict (role, resource, action) do update 
set allowed = excluded.allowed;

-- 3. Notice Targeting Rules
insert into notice_rules (sender_role, audience_type, allowed) values
  ('admin', 'school', true),
  ('admin', 'class', true),
  ('admin', 'section', true),
  ('admin', 'department', true),
  ('admin', 'teachers', true),
  ('admin', 'user', true),

  ('hod', 'department', true),
  ('hod', 'teachers', true),
  ('hod', 'class', true),
  ('hod', 'section', true),
  ('hod', 'school', false),
  ('hod', 'user', false),

  ('teacher', 'section', true),
  ('teacher', 'class', false),
  ('teacher', 'school', false),
  ('teacher', 'department', false),
  ('teacher', 'teachers', false),
  ('teacher', 'user', true),

  ('parent', 'school', false),
  ('parent', 'class', false),
  ('parent', 'section', false),
  ('parent', 'department', false),
  ('parent', 'teachers', false),
  ('parent', 'user', false)
on conflict (sender_role, audience_type) do update
set allowed = excluded.allowed;
