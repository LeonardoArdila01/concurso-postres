-- Esquema para Concurso de Postres - Novenas Navideñas
-- Ejecuta este script en el SQL Editor de tu proyecto Supabase.

-- 1. Tabla de postres / días de novena
create table if not exists public.desserts (
  id text primary key,
  day_number integer not null unique,
  day_label text not null,
  name text not null,
  author text default '',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. Tabla de votos
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  dessert_id text not null references public.desserts(id) on delete cascade,
  voter_raw text not null,
  voter_identifier text not null,
  sabor smallint not null check (sabor between 1 and 5),
  textura smallint not null check (textura between 1 and 5),
  presentacion smallint not null check (presentacion between 1 and 5),
  originalidad smallint not null check (originalidad between 1 and 5),
  repetir smallint not null check (repetir between 1 and 5),
  comment text default '' check (char_length(comment) <= 150),
  created_at timestamptz not null default now(),
  constraint votes_unique_voter_per_dessert unique (dessert_id, voter_identifier)
);

-- Índice para acelerar consultas de ranking y comentarios por postre
create index if not exists idx_votes_dessert_id on public.votes (dessert_id);

-- 3. Seguridad RLS (Row Level Security)
alter table public.desserts enable row level security;
alter table public.votes enable row level security;

-- Lectura pública de postres
drop policy if exists "Public can read desserts" on public.desserts;
create policy "Public can read desserts"
  on public.desserts for select
  to anon, authenticated
  using (true);

-- Actualización de postres desde el panel admin (protegido por PIN en la app)
drop policy if exists "Public can update desserts" on public.desserts;
create policy "Public can update desserts"
  on public.desserts for update
  to anon, authenticated
  using (true)
  with check (true);

-- Lectura de votos para calcular el ranking en tiempo real
drop policy if exists "Public can read votes" on public.votes;
create policy "Public can read votes"
  on public.votes for select
  to anon, authenticated
  using (true);

-- Inserción pública de votos
drop policy if exists "Public can insert votes" on public.votes;
create policy "Public can insert votes"
  on public.votes for insert
  to anon, authenticated
  with check (true);

-- 4. Datos iniciales (5 postres - editables luego desde /admin o aquí)
insert into public.desserts (id, day_number, day_label, name, author, active)
values
  ('dia-1', 1, 'Día 1', 'Postre Doc David y Lili', 'Doc David y Lili', true),
  ('dia-2', 2, 'Día 2', 'Postre Jefe Natha y Brigith', 'Jefe Natha y Brigith', true),
  ('dia-3', 3, 'Día 3', 'Postre Doc Mirtza y Derly', 'Doc Mirtza y Derly', true),
  ('dia-4', 4, 'Día 4', 'Postre Doc Sergio y Alejandra', 'Doc Sergio y Alejandra', true),
  ('dia-5', 5, 'Día 5', 'Postre Doc Javier y Flor', 'Doc Javier y Flor', true)
on conflict (id) do nothing;

-- 5. Habilitar Realtime para actualizaciones en vivo en /admin
alter publication supabase_realtime add table public.votes;
alter publication supabase_realtime add table public.desserts;
