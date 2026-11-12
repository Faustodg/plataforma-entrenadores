-- =====================================================================
-- Esquema inicial — plataforma para entrenadores personales
--
-- Modelo de seguridad:
--   * Cada fila pertenece a un entrenador (columna entrenador_id).
--   * RLS obliga a que un entrenador solo vea y modifique sus filas.
--   * Las claves foráneas compuestas (id, entrenador_id) impiden enlazar
--     filas de dos entrenadores distintos, aunque se conozca el id ajeno.
--   * Los alumnos no tienen cuenta: entran con un link que lleva un token.
--     Solo acceden a través de funciones portal_*, nunca a las tablas.
-- =====================================================================

-- ---------- Entrenadores (1 a 1 con auth.users) ----------------------
create table public.entrenadores (
  id         uuid primary key references auth.users (id) on delete cascade,
  email      text not null,
  nombre     text not null default '',
  telefono   text,
  slug       text unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  plan       text not null default 'inicial'
             check (plan in ('inicial', 'profesional', 'premium')),
  creado_en  timestamptz not null default now()
);

-- Al registrarse un usuario se crea su fila de entrenador.
create function public.crear_entrenador_al_registrarse()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.entrenadores (id, email, nombre)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'nombre', ''));
  return new;
end;
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_entrenador_al_registrarse();

-- Cuentas creadas antes de aplicar esta migración: se les crea su fila.
insert into public.entrenadores (id, email, nombre)
select id, email, coalesce(raw_user_meta_data ->> 'nombre', '')
from auth.users
on conflict (id) do nothing;

-- ---------- Alumnos ---------------------------------------------------
create table public.alumnos (
  id               uuid primary key default gen_random_uuid(),
  entrenador_id    uuid not null default auth.uid()
                   references public.entrenadores (id) on delete cascade,
  nombre           text not null check (length(trim(nombre)) > 0),
  apellido         text not null default '',
  email            text,
  telefono         text,
  fecha_nacimiento date,
  objetivo         text,
  notas            text,
  estado           text not null default 'activo'
                   check (estado in ('activo', 'pausado', 'baja')),
  fecha_alta       date not null default current_date,
  creado_en        timestamptz not null default now(),
  unique (id, entrenador_id)
);
create index on public.alumnos (entrenador_id, estado);

-- Token de acceso del alumno. Se guarda solo el hash: si la base se filtra,
-- los links siguen sin poder reconstruirse.
create table public.alumno_accesos (
  alumno_id      uuid primary key,
  entrenador_id  uuid not null default auth.uid(),
  token_hash     bytea not null unique,
  creado_en      timestamptz not null default now(),
  foreign key (alumno_id, entrenador_id)
    references public.alumnos (id, entrenador_id) on delete cascade
);

-- ---------- Ejercicios ------------------------------------------------
-- entrenador_id nulo = ejercicio de la biblioteca global (solo lectura).
create table public.ejercicios (
  id              uuid primary key default gen_random_uuid(),
  entrenador_id   uuid default auth.uid()
                  references public.entrenadores (id) on delete cascade,
  nombre          text not null check (length(trim(nombre)) > 0),
  grupo_muscular  text,
  video_url       text,
  indicaciones    text,
  creado_en       timestamptz not null default now()
);
create index on public.ejercicios (entrenador_id);

-- ---------- Rutinas ---------------------------------------------------
-- alumno_id nulo = plantilla reutilizable. "Asignar" es duplicar una
-- plantilla hacia un alumno; las rutinas viejas quedan archivadas.
create table public.rutinas (
  id             uuid primary key default gen_random_uuid(),
  entrenador_id  uuid not null default auth.uid()
                 references public.entrenadores (id) on delete cascade,
  alumno_id      uuid,
  nombre         text not null check (length(trim(nombre)) > 0),
  descripcion    text,
  estado         text not null default 'activa'
                 check (estado in ('activa', 'archivada')),
  fecha_inicio   date,
  creado_en      timestamptz not null default now(),
  unique (id, entrenador_id),
  foreign key (alumno_id, entrenador_id)
    references public.alumnos (id, entrenador_id) on delete cascade
);
create index on public.rutinas (entrenador_id, alumno_id, estado);

create table public.rutina_dias (
  id             uuid primary key default gen_random_uuid(),
  entrenador_id  uuid not null default auth.uid(),
  rutina_id      uuid not null,
  orden          int  not null default 0,
  nombre         text not null default '',
  unique (id, entrenador_id),
  foreign key (rutina_id, entrenador_id)
    references public.rutinas (id, entrenador_id) on delete cascade
);
create index on public.rutina_dias (rutina_id, orden);

create table public.rutina_ejercicios (
  id              uuid primary key default gen_random_uuid(),
  entrenador_id   uuid not null default auth.uid(),
  dia_id          uuid not null,
  -- Diferida: un ejercicio en uso no se puede borrar, pero al eliminar la
  -- cuenta completa todo se borra junto sin importar el orden.
  ejercicio_id    uuid not null references public.ejercicios (id)
                  deferrable initially deferred,
  orden           int  not null default 0,
  series          int  check (series between 1 and 50),
  repeticiones    text,            -- texto libre: "8-12", "al fallo", "30 seg"
  descanso_seg    int  check (descanso_seg between 0 and 3600),
  carga_sugerida  text,
  indicaciones    text,
  foreign key (dia_id, entrenador_id)
    references public.rutina_dias (id, entrenador_id) on delete cascade
);
create index on public.rutina_ejercicios (dia_id, orden);

-- ---------- Entrenamientos realizados --------------------------------
create table public.entrenamientos (
  id             uuid primary key default gen_random_uuid(),
  entrenador_id  uuid not null default auth.uid(),
  alumno_id      uuid not null,
  dia_id         uuid,
  fecha          date not null default current_date,
  notas          text,
  creado_en      timestamptz not null default now(),
  unique (id, entrenador_id),
  foreign key (alumno_id, entrenador_id)
    references public.alumnos (id, entrenador_id) on delete cascade,
  foreign key (dia_id, entrenador_id)
    references public.rutina_dias (id, entrenador_id) on delete set null (dia_id)
);
create index on public.entrenamientos (alumno_id, fecha desc);

create table public.entrenamiento_series (
  id                uuid primary key default gen_random_uuid(),
  entrenador_id     uuid not null default auth.uid(),
  entrenamiento_id  uuid not null,
  ejercicio_id      uuid not null references public.ejercicios (id)
                    deferrable initially deferred,
  numero_serie      int  not null check (numero_serie between 1 and 50),
  repeticiones      int  check (repeticiones between 0 and 1000),
  peso_kg           numeric(6, 2) check (peso_kg between 0 and 1000),
  foreign key (entrenamiento_id, entrenador_id)
    references public.entrenamientos (id, entrenador_id) on delete cascade
);
create index on public.entrenamiento_series (entrenamiento_id);

-- ---------- Mediciones corporales ------------------------------------
create table public.mediciones (
  id             uuid primary key default gen_random_uuid(),
  entrenador_id  uuid not null default auth.uid(),
  alumno_id      uuid not null,
  fecha          date not null default current_date,
  peso_kg        numeric(5, 2) check (peso_kg between 20 and 400),
  grasa_pct      numeric(4, 1) check (grasa_pct between 1 and 70),
  cintura_cm     numeric(5, 1) check (cintura_cm between 20 and 300),
  pecho_cm       numeric(5, 1) check (pecho_cm between 20 and 300),
  cadera_cm      numeric(5, 1) check (cadera_cm between 20 and 300),
  brazo_cm       numeric(5, 1) check (brazo_cm between 10 and 150),
  muslo_cm       numeric(5, 1) check (muslo_cm between 10 and 200),
  notas          text,
  creado_en      timestamptz not null default now(),
  foreign key (alumno_id, entrenador_id)
    references public.alumnos (id, entrenador_id) on delete cascade
);
create index on public.mediciones (alumno_id, fecha desc);

-- ---------- Gestión comercial ----------------------------------------
-- Planes que el entrenador les vende a SUS alumnos (no el plan del SaaS).
create table public.planes (
  id             uuid primary key default gen_random_uuid(),
  entrenador_id  uuid not null default auth.uid()
                 references public.entrenadores (id) on delete cascade,
  nombre         text not null check (length(trim(nombre)) > 0),
  precio         numeric(12, 2) not null check (precio >= 0),
  moneda         text not null default 'ARS' check (moneda ~ '^[A-Z]{3}$'),
  duracion_dias  int  not null default 30 check (duracion_dias between 1 and 730),
  activo         boolean not null default true,
  creado_en      timestamptz not null default now(),
  unique (id, entrenador_id)
);

-- El precio se copia a la membresía: cambiar el plan no altera lo ya pactado.
create table public.membresias (
  id                 uuid primary key default gen_random_uuid(),
  entrenador_id      uuid not null default auth.uid(),
  alumno_id          uuid not null,
  plan_id            uuid,
  precio             numeric(12, 2) not null check (precio >= 0),
  moneda             text not null default 'ARS' check (moneda ~ '^[A-Z]{3}$'),
  fecha_inicio       date not null default current_date,
  fecha_vencimiento  date not null,
  cancelada          boolean not null default false,
  creado_en          timestamptz not null default now(),
  unique (id, entrenador_id),
  check (fecha_vencimiento >= fecha_inicio),
  foreign key (alumno_id, entrenador_id)
    references public.alumnos (id, entrenador_id) on delete cascade,
  foreign key (plan_id, entrenador_id)
    references public.planes (id, entrenador_id)
);
create index on public.membresias (entrenador_id, fecha_vencimiento);
create index on public.membresias (alumno_id);

create table public.pagos (
  id             uuid primary key default gen_random_uuid(),
  entrenador_id  uuid not null default auth.uid(),
  alumno_id      uuid not null,
  membresia_id   uuid,
  monto          numeric(12, 2) not null check (monto > 0),
  moneda         text not null default 'ARS' check (moneda ~ '^[A-Z]{3}$'),
  fecha          date not null default current_date,
  medio          text not null default 'efectivo'
                 check (medio in ('efectivo', 'transferencia', 'mercadopago', 'otro')),
  notas          text,
  creado_en      timestamptz not null default now(),
  foreign key (alumno_id, entrenador_id)
    references public.alumnos (id, entrenador_id) on delete cascade,
  foreign key (membresia_id, entrenador_id)
    references public.membresias (id, entrenador_id)
);
create index on public.pagos (entrenador_id, fecha desc);
create index on public.pagos (alumno_id);

-- =====================================================================
-- Permisos y RLS
-- =====================================================================

-- Supabase otorga permisos amplios por defecto; partimos de cero.
revoke all on all tables in schema public from anon, authenticated;

-- Entrenador: ve su fila y edita solo datos de perfil. La columna "plan"
-- no es editable por el usuario (si lo fuera, se subiría de plan gratis).
alter table public.entrenadores enable row level security;
grant select on public.entrenadores to authenticated;
grant update (nombre, telefono, slug) on public.entrenadores to authenticated;

create policy propio_select on public.entrenadores
  for select to authenticated using (id = (select auth.uid()));
create policy propio_update on public.entrenadores
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Tablas del entrenador: acceso completo, pero solo a filas propias.
do $$
declare
  t text;
begin
  foreach t in array array[
    'alumnos', 'rutinas', 'rutina_dias', 'rutina_ejercicios',
    'entrenamientos', 'entrenamiento_series', 'mediciones',
    'planes', 'membresias', 'pagos'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format(
      'grant select, insert, update, delete on public.%I to authenticated', t);
    execute format(
      'create policy solo_propios on public.%I for all to authenticated
         using (entrenador_id = (select auth.uid()))
         with check (entrenador_id = (select auth.uid()))', t);
  end loop;
end;
$$;

-- Ejercicios: se leen los propios y los globales; se escriben solo los propios.
alter table public.ejercicios enable row level security;
grant select, insert, update, delete on public.ejercicios to authenticated;

create policy leer_propios_y_globales on public.ejercicios
  for select to authenticated
  using (entrenador_id is null or entrenador_id = (select auth.uid()));
create policy insertar_propios on public.ejercicios
  for insert to authenticated with check (entrenador_id = (select auth.uid()));
create policy editar_propios on public.ejercicios
  for update to authenticated
  using (entrenador_id = (select auth.uid()))
  with check (entrenador_id = (select auth.uid()));
create policy borrar_propios on public.ejercicios
  for delete to authenticated using (entrenador_id = (select auth.uid()));

-- Una rutina o un registro solo puede usar ejercicios que el entrenador ve
-- (la subconsulta respeta el RLS de "ejercicios").
create policy ejercicio_visible on public.rutina_ejercicios
  as restrictive for all to authenticated
  using (true)
  with check (exists (select 1 from public.ejercicios e where e.id = ejercicio_id));
create policy ejercicio_visible on public.entrenamiento_series
  as restrictive for all to authenticated
  using (true)
  with check (exists (select 1 from public.ejercicios e where e.id = ejercicio_id));

-- Tokens de alumnos: sin acceso directo. Solo mediante las funciones de abajo.
alter table public.alumno_accesos enable row level security;

-- =====================================================================
-- Acceso de alumnos por link
-- =====================================================================

-- Genera (o regenera) el link de un alumno. Devuelve el token en claro una
-- única vez; regenerarlo invalida el link anterior.
create function public.generar_acceso_alumno(p_alumno_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entrenador uuid := auth.uid();
  v_token text;
begin
  if v_entrenador is null or not exists (
    select 1 from public.alumnos
    where id = p_alumno_id and entrenador_id = v_entrenador
  ) then
    raise exception 'Alumno no encontrado' using errcode = 'P0002';
  end if;

  -- 244 bits aleatorios (dos UUID v4, generados con el CSPRNG del servidor).
  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');

  insert into public.alumno_accesos (alumno_id, entrenador_id, token_hash)
  values (p_alumno_id, v_entrenador, sha256(convert_to(v_token, 'UTF8')))
  on conflict (alumno_id) do update
    set token_hash = excluded.token_hash, creado_en = now();

  return v_token;
end;
$$;

-- Revoca el link de un alumno.
create function public.revocar_acceso_alumno(p_alumno_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.alumno_accesos
  where alumno_id = p_alumno_id and entrenador_id = auth.uid();
$$;

-- Uso interno: resuelve un token al alumno. Los alumnos dados de baja pierden
-- el acceso. No se expone a ningún rol.
create function public.alumno_por_token(p_token text)
returns setof public.alumnos
language sql
stable
security definer
set search_path = ''
as $$
  select a.*
  from public.alumno_accesos x
  join public.alumnos a on a.id = x.alumno_id
  where x.token_hash = sha256(convert_to(coalesce(p_token, ''), 'UTF8'))
    and a.estado <> 'baja';
$$;

-- Portal: datos básicos que ve el alumno al abrir su link. Devuelve solo
-- campos pensados para él (nunca las notas privadas del entrenador).
create function public.portal_inicio(p_token text)
returns table (
  alumno_nombre        text,
  objetivo             text,
  entrenador_nombre    text,
  entrenador_telefono  text
)
language sql
stable
security definer
set search_path = ''
as $$
  select a.nombre, a.objetivo, e.nombre, e.telefono
  from public.alumno_por_token(p_token) a
  join public.entrenadores e on e.id = a.entrenador_id;
$$;

-- Las funciones nacen ejecutables por cualquiera; se cierra todo y se abre
-- únicamente lo necesario.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.generar_acceso_alumno(uuid) to authenticated;
grant execute on function public.revocar_acceso_alumno(uuid) to authenticated;
grant execute on function public.portal_inicio(text) to anon, authenticated;
