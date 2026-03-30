create extension if not exists pgcrypto;

-- Users
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now()
);

-- Profiles (versioned JSON)
create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  version int not null,
  data_jsonb jsonb not null,
  created_at timestamptz not null default now(),
  unique (user_id, version)
);

-- Documents (versioned, with rollback via supersedes)
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  kind text not null,
  version int not null,
  storage_key text not null,
  sha256 text not null,
  metadata_jsonb jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  supersedes_document_id uuid references documents(id),
  unique (user_id, kind, version)
);

-- Job sources and policies
create table if not exists job_sources (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  name text not null,
  type text not null,
  base_url text,
  created_at timestamptz not null default now()
);

create table if not exists source_policies (
  id uuid primary key default gen_random_uuid(),
  job_source_id uuid not null unique references job_sources(id) on delete cascade,
  discovery_mode text not null check (discovery_mode in ('API','RSS','MANUAL_LINK','EMAIL_IMPORT')),
  assisted_mode text not null check (assisted_mode in ('ALLOWED_PREFILL','DISCOVERY_ONLY','PROHIBITED')),
  submission_mode text not null check (submission_mode in ('OFFICIAL_API_ONLY','MANUAL_ONLY','PROHIBITED')),
  notes text not null default '',
  updated_at timestamptz not null default now()
);

-- Jobs (normalized, de-duplicated)
create table if not exists jobs (
  id uuid primary key default gen_random_uuid(),
  job_source_id uuid not null references job_sources(id) on delete cascade,
  external_id text,
  company text not null,
  title text not null,
  location text not null default '',
  employment_type text not null default '',
  seniority text not null default '',
  compensation_jsonb jsonb,
  description text not null default '',
  requirements text not null default '',
  keywords_jsonb jsonb not null default '[]'::jsonb,
  apply_url text not null,
  canonical_hash text not null,
  source_metadata_jsonb jsonb not null default '{}'::jsonb,
  discovered_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint jobs_apply_url_url check (apply_url like 'http%')
);

create unique index if not exists jobs_source_external_id_uniq
  on jobs(job_source_id, external_id)
  where external_id is not null;

create unique index if not exists jobs_source_canonical_hash_uniq
  on jobs(job_source_id, canonical_hash);

create index if not exists jobs_company_title_idx on jobs(company, title);
create index if not exists jobs_discovered_at_idx on jobs(discovered_at desc);

-- Job matches (per profile version)
create table if not exists job_matches (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  fit_score double precision not null check (fit_score >= 0 and fit_score <= 1),
  score_breakdown_jsonb jsonb not null default '{}'::jsonb,
  explanation_jsonb jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (job_id, profile_id)
);

create index if not exists job_matches_fit_score_idx on job_matches(fit_score desc);

-- Generated assets
create table if not exists generated_assets (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references jobs(id) on delete cascade,
  profile_id uuid not null references profiles(id) on delete cascade,
  kind text not null check (kind in ('TAILORED_RESUME','COVER_LETTER','SCREENING_ANSWERS','RECRUITER_INTRO')),
  storage_key text,
  content_jsonb jsonb not null default '{}'::jsonb,
  evidence_jsonb jsonb not null default '[]'::jsonb,
  model_metadata_jsonb jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (job_id, profile_id, kind)
);

-- Applications pipeline
create table if not exists applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  job_id uuid not null references jobs(id) on delete cascade,
  status text not null check (status in ('SAVED','REVIEWED','READY','SUBMITTED','INTERVIEW','REJECTED','OFFER')),
  notes text not null default '',
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, job_id)
);

create index if not exists applications_status_idx on applications(status);
create index if not exists applications_last_activity_idx on applications(last_activity_at desc);

-- Assisted application sessions
create table if not exists application_sessions (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references applications(id) on delete cascade,
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  status text not null check (status in ('RUNNING','PAUSED','COMPLETED','FAILED','CANCELLED')),
  policy_snapshot_jsonb jsonb not null default '{}'::jsonb,
  checkpoints_jsonb jsonb not null default '[]'::jsonb
);

create index if not exists application_sessions_application_idx on application_sessions(application_id);

create table if not exists application_steps (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references application_sessions(id) on delete cascade,
  step_idx int not null,
  kind text not null,
  target text,
  data_jsonb jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (session_id, step_idx)
);

-- Audit logs (append-only)
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  payload_jsonb jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  approved_at timestamptz,
  approval_method text
);

create index if not exists audit_logs_created_at_idx on audit_logs(created_at desc);
create index if not exists audit_logs_entity_idx on audit_logs(entity_type, entity_id);

