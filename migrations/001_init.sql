create table if not exists companies (
  id uuid primary key,
  name text not null,
  slug text not null unique,
  service_area text not null default '',
  webhook_secret text not null,
  webhook_rotated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key,
  company_id uuid references companies(id) on delete cascade,
  email text not null unique,
  password_hash text not null,
  name text not null,
  role text not null check (role in ('admin', 'client')),
  created_at timestamptz not null default now(),
  constraint users_role_company check (
    (role = 'admin' and company_id is null)
    or (role = 'client' and company_id is not null)
  )
);

create table if not exists sessions (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);

create table if not exists leads (
  id uuid primary key,
  company_id uuid not null references companies(id) on delete cascade,
  full_name text not null,
  phone text not null default '',
  email text not null default '',
  city text not null default '',
  state text not null default '',
  zip text not null default '',
  utility_provider text not null default '',
  monthly_bill numeric(10, 2),
  is_homeowner boolean,
  credit_tier text not null default '',
  credit_notes text not null default '',
  submitted_at timestamptz not null default now(),
  campaign_name text not null default '',
  adset_name text not null default '',
  ad_name text not null default '',
  ad_id text not null default '',
  creative_hook text not null default '',
  source text not null default '',
  status text not null default 'new' check (status in ('new', 'qualified', 'disqualified')),
  qualification_stage text check (
    qualification_stage is null
    or qualification_stage in ('Contacted', 'Appointment Set', 'Proposal Sent', 'Closed Won')
  ),
  verified_monthly_bill numeric(10, 2),
  roof_shade_fit text not null default '',
  credit_financing_fit text not null default '',
  appointment_date date,
  qualification_notes text not null default '',
  disqualification_reasons jsonb not null default '[]'::jsonb,
  disqualification_notes text not null default '',
  replacement_requested boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists lead_events (
  id uuid primary key,
  lead_id uuid not null references leads(id) on delete cascade,
  company_id uuid not null references companies(id) on delete cascade,
  actor_user_id uuid references users(id) on delete set null,
  actor_label text not null default '',
  event_type text not null,
  summary text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists leads_company_submitted_idx on leads (company_id, submitted_at desc);
create index if not exists leads_company_status_idx on leads (company_id, status);
create index if not exists lead_events_lead_idx on lead_events (lead_id, created_at desc);
create index if not exists sessions_user_idx on sessions (user_id);
create index if not exists users_company_idx on users (company_id);
