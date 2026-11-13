-- =====================================================================
-- Suscripción del entrenador: período de prueba y pagos del servicio.
--
-- Se puede ejecutar más de una vez sin romper nada.
--
-- El entrenador NO puede modificar sus propias fechas de acceso: los
-- permisos de actualización de "entrenadores" son por columna y estas no
-- están incluidas. Solo cambian al acreditarse un pago.
-- =====================================================================

-- Prueba gratis de 14 días desde el registro. Las cuentas que ya existen
-- reciben 14 días a partir de hoy.
alter table public.entrenadores
  add column if not exists prueba_hasta date not null default (current_date + 14);
alter table public.entrenadores
  add column if not exists suscripcion_hasta date;

-- ---------- Registro de pagos del servicio -----------------------------
create table if not exists public.suscripcion_pagos (
  id             uuid primary key default gen_random_uuid(),
  entrenador_id  uuid not null references public.entrenadores (id) on delete cascade,
  meses          int  not null check (meses between 1 and 12),
  monto          numeric(12, 2) not null check (monto >= 0),
  moneda         text not null default 'ARS' check (moneda ~ '^[A-Z]{3}$'),
  proveedor      text not null check (proveedor in ('mercadopago', 'manual')),
  -- Identificador del pago en el proveedor: impide acreditar dos veces.
  referencia     text not null check (length(trim(referencia)) > 0),
  hasta          date not null,
  acreditado_en  timestamptz not null default now(),
  unique (proveedor, referencia)
);
create index if not exists suscripcion_pagos_entrenador
  on public.suscripcion_pagos (entrenador_id, acreditado_en desc);

-- El entrenador solo puede VER sus pagos. Nadie los crea ni modifica desde
-- la aplicación: se acreditan con la función de abajo.
alter table public.suscripcion_pagos enable row level security;
revoke all on public.suscripcion_pagos from anon, authenticated;
grant select on public.suscripcion_pagos to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'suscripcion_pagos'
      and policyname = 'ver_propios'
  ) then
    create policy ver_propios on public.suscripcion_pagos
      for select to authenticated
      using (entrenador_id = (select auth.uid()));
  end if;
end;
$$;

-- ---------- Acreditar un pago -----------------------------------------
-- Extiende el acceso del entrenador. El período nuevo empieza cuando termina
-- lo que ya tenía (prueba o suscripción), así pagar antes no hace perder días.
-- Repetir la misma referencia no acredita dos veces.
--
-- Solo la ejecutan el servidor (al confirmar un pago) o el administrador
-- desde el SQL Editor, por ejemplo para un pago por transferencia:
--   select public.acreditar_suscripcion(
--     '<id del entrenador>', 1, 20000, 'manual', 'transferencia 12/11');
create or replace function public.acreditar_suscripcion(
  p_entrenador_id uuid,
  p_meses int,
  p_monto numeric,
  p_proveedor text,
  p_referencia text
)
returns date
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_desde date;
  v_hasta date;
begin
  select hasta into v_hasta
  from public.suscripcion_pagos
  where proveedor = p_proveedor and referencia = p_referencia;
  if found then
    return v_hasta;
  end if;

  select greatest(coalesce(suscripcion_hasta, current_date), prueba_hasta, current_date)
  into v_desde
  from public.entrenadores
  where id = p_entrenador_id
  for update;
  if not found then
    raise exception 'Entrenador no encontrado' using errcode = 'P0002';
  end if;

  v_hasta := (v_desde + make_interval(months => p_meses))::date;

  insert into public.suscripcion_pagos (
    entrenador_id, meses, monto, proveedor, referencia, hasta)
  values (p_entrenador_id, p_meses, p_monto, p_proveedor, p_referencia, v_hasta);

  update public.entrenadores
  set suscripcion_hasta = v_hasta
  where id = p_entrenador_id;

  return v_hasta;
end;
$$;

revoke execute on function
  public.acreditar_suscripcion(uuid, int, numeric, text, text)
  from public, anon, authenticated;
grant execute on function
  public.acreditar_suscripcion(uuid, int, numeric, text, text)
  to service_role;
