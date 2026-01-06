create extension if not exists "pgcrypto";

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  company_name text not null,
  contact_name text not null,
  email text not null,
  phone text,
  source text,
  status text not null default 'NEW' check (status in ('NEW', 'QUALIFIED', 'QUOTE_SENT', 'NEGOTIATION', 'WON', 'LOST')),
  score integer,
  last_contacted_at timestamptz
);

create table if not exists estimates (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  quantity integer not null,
  product_type text not null,
  standing text not null,
  delivery_type text not null,
  options jsonb,
  unit_price_ht numeric not null,
  options_ht numeric not null,
  delivery_ht numeric not null,
  discount_rate numeric not null,
  total_ht numeric not null,
  tva_amount numeric not null,
  total_ttc numeric not null,
  currency text not null,
  version integer not null default 1,
  pdf_url text
);

create table if not exists lead_events (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references leads(id) on delete cascade,
  created_at timestamptz not null default now(),
  type text not null,
  payload jsonb
);

create index if not exists leads_email_company_idx on leads (email, company_name);
create index if not exists estimates_lead_id_idx on estimates (lead_id);
create index if not exists lead_events_lead_id_idx on lead_events (lead_id);
create index if not exists lead_events_response_id_idx on lead_events ((payload->>'response_id'));
