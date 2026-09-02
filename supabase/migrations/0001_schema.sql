create extension if not exists pgcrypto;

create type market_status as enum ('draft','open','closed','resolved','void');

create table public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text not null unique,
  bits_id       text not null unique,
  display_name  text not null,
  avatar_url    text,
  balance       numeric(20,4) not null default 1000 check (balance >= 0),
  is_admin      boolean not null default false,
  created_at    timestamptz not null default now()
);

create table public.markets (
  id                  uuid primary key default gen_random_uuid(),
  slug                text not null unique,
  question            text not null,
  description         text,
  resolution_source   text not null,
  category            text,
  status              market_status not null default 'draft',
  b                   double precision not null default 3000 check (b > 0),
  opens_at            timestamptz not null default now(),
  closes_at           timestamptz not null,
  resolved_outcome_id uuid,
  resolution_note     text,
  resolved_at         timestamptz,
  resolved_by         uuid references public.profiles(id),
  created_at          timestamptz not null default now()
);

create table public.outcomes (
  id         uuid primary key default gen_random_uuid(),
  market_id  uuid not null references public.markets(id) on delete cascade,
  label      text not null,
  ord        int  not null,
  q          double precision not null default 0,
  unique (market_id, ord)
);

alter table public.markets
  add constraint markets_resolved_outcome_fk
  foreign key (resolved_outcome_id) references public.outcomes(id);

create table public.positions (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  outcome_id uuid not null references public.outcomes(id) on delete cascade,
  market_id  uuid not null references public.markets(id) on delete cascade,
  shares     numeric(20,6) not null default 0,
  primary key (user_id, outcome_id)
);

create table public.trades (
  id            bigserial primary key,
  user_id       uuid not null references public.profiles(id),
  market_id     uuid not null references public.markets(id),
  outcome_id    uuid not null references public.outcomes(id),
  shares        numeric(20,6) not null check (shares <> 0),  -- signed: + buy, - sell
  cost          numeric(20,4) not null,                      -- signed: + paid,  - received
  price_before  double precision not null,
  price_after   double precision not null,
  balance_after numeric(20,4) not null,
  created_at    timestamptz not null default now()
);

create table public.admin_log (
  id         bigserial primary key,
  actor      uuid references public.profiles(id),
  action     text not null,
  market_id  uuid references public.markets(id),
  detail     jsonb,
  created_at timestamptz not null default now()
);

create index on public.outcomes (market_id);
create index on public.positions (user_id);
create index on public.trades (market_id, created_at desc);
create index on public.trades (user_id, created_at desc);
create index on public.markets (status, closes_at);
