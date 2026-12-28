-- Cada persona ve y cambia solo sus notas.
create table public.notas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  texto text not null check (char_length(texto) <= 5000),
  creada timestamptz not null default now()
);

create index on public.notas (usuario_id);
alter table public.notas enable row level security;

-- Desde 2026 las tablas nuevas no se abren solas a la API: hay que dar permiso.
-- Dalo siempre después de activar RLS y solo a quien haya iniciado sesión.
grant select, insert, update, delete on public.notas to authenticated;

create policy "Ver mis notas" on public.notas
  for select to authenticated
  using ((select auth.uid()) = usuario_id);

create policy "Crear mis notas" on public.notas
  for insert to authenticated
  with check ((select auth.uid()) = usuario_id);

create policy "Cambiar mis notas" on public.notas
  for update to authenticated
  using ((select auth.uid()) = usuario_id)
  with check ((select auth.uid()) = usuario_id);

create policy "Borrar mis notas" on public.notas
  for delete to authenticated
  using ((select auth.uid()) = usuario_id);

-- Tablas públicas que se quedaron sin RLS. El resultado debe estar vacío.
-- No detecta vistas ni políticas demasiado abiertas, como using (true): revísalas a mano.
select schemaname, tablename
from pg_tables
where schemaname = 'public' and not rowsecurity;
