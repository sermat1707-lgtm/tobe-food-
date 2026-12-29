-- Выполните один раз в Supabase: SQL Editor -> New query -> Run.

create table if not exists categories (id text primary key, data jsonb not null, created_at timestamptz not null default now());
create table if not exists products   (id text primary key, data jsonb not null, created_at timestamptz not null default now());
create table if not exists promos     (id text primary key, data jsonb not null, created_at timestamptz not null default now());
create table if not exists settings   (id text primary key, data jsonb not null, created_at timestamptz not null default now());
create table if not exists users      (id text primary key, data jsonb not null, created_at timestamptz not null default now());
create table if not exists orders     (id text primary key, data jsonb not null, created_at timestamptz not null default now());

create index if not exists orders_created_at on orders (created_at desc);
create index if not exists orders_user on orders ((data->>'userId'));

-- RLS включён без политик: из браузера таблицы недоступны,
-- читает и пишет только сервер сайта с ключом service_role.
alter table categories enable row level security;
alter table products   enable row level security;
alter table promos     enable row level security;
alter table settings   enable row level security;
alter table users      enable row level security;
alter table orders     enable row level security;

-- Публичное хранилище для фотографий блюд.
insert into storage.buckets (id, name, public) values ('menu', 'menu', true) on conflict (id) do nothing;
