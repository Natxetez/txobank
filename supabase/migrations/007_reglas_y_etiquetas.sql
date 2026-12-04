-- TxoBank · 007 · Reglas de categoría y etiquetas.
-- Ejecutar una sola vez en el SQL Editor de Supabase, después de 006_inversiones.sql.
--
-- Reglas: "si el concepto contiene «mercadona», la categoría es Comida". La app las aprende al guardar
-- movimientos con concepto y se pueden crear, cambiar y borrar en Ajustes → Reglas.
-- Etiquetas: texto libre en cada movimiento ("viaje-roma") para sumar gastos de varias categorías.

-- ---------------------------------------------------------------------------
-- Etiquetas: una columna nueva en movimientos (mantiene su RLS, sus políticas y sus GRANT).
-- ---------------------------------------------------------------------------
alter table public.movimientos
  add column etiquetas text[] not null default '{}';

create index movimientos_etiquetas_idx on public.movimientos using gin (etiquetas);

-- ---------------------------------------------------------------------------
-- Reglas de categoría.
-- ---------------------------------------------------------------------------
create table public.reglas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  economia_id uuid not null references public.economias on delete cascade,
  -- Tipo de la categoría: las devoluciones usan las reglas de gasto.
  tipo text not null check (tipo in ('gasto', 'ingreso')),
  -- Texto que debe contener el concepto, ya normalizado por la app (minúsculas, sin tildes ni espacios de más).
  texto text not null check (length(texto) between 1 and 80),
  categoria_id uuid not null references public.categorias on delete cascade,
  creado timestamptz not null default now(),
  unique (economia_id, tipo, texto)
);

create index reglas_economia_idx on public.reglas (economia_id);
create index reglas_categoria_idx on public.reglas (categoria_id);

alter table public.reglas enable row level security;

create policy "acceso_a_la_economia" on public.reglas for all to authenticated
  using (economia_id in (select privado.mis_economias()))
  with check (economia_id in (select privado.mis_economias()));

-- La verificación en dos pasos (004) también se exige aquí.
create policy "exige_verificacion" on public.reglas as restrictive for all to authenticated
  using ((select privado.nivel_de_acceso_suficiente()));

grant select, insert, update, delete on public.reglas to authenticated;
