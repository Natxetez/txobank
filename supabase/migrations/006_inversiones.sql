-- TxoBank · 006 · Gastos marcados como inversión.
-- Ejecutar una sola vez en el SQL Editor de Supabase, después de 005_economias.sql.
--
-- Una inversión es un gasto (el dinero sale de la cuenta, así que su saldo baja) que no cuenta como gasto
-- del mes: el dinero sigue siendo mío, en otro sitio (un fondo, un bróker…), y su otro saldo se actualiza a mano.
-- Solo se añaden columnas a tablas que ya existen: mantienen su RLS, sus políticas y sus GRANT.

alter table public.movimientos
  add column inversion boolean not null default false,
  add constraint movimientos_inversion_solo_gastos check (not inversion or tipo = 'gasto');

-- Un fijo de gasto también puede ser una inversión (la aportación mensual al fondo); sus pagos lo heredan.
-- No puede ser a la vez un traspaso a otra economía (gasto con cuenta de destino).
alter table public.fijos
  add column inversion boolean not null default false,
  add constraint fijos_inversion_solo_gastos check (not inversion or (tipo = 'gasto' and cuenta_destino_id is null));
