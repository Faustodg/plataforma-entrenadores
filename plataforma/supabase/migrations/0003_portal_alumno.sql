-- =====================================================================
-- Portal del alumno: acceso por link y registro de entrenamientos.
--
-- Se puede ejecutar más de una vez sin romper nada.
--
-- El alumno no tiene cuenta. Todo lo que hace pasa por funciones
-- "security definer" que primero validan su token y después trabajan solo
-- con los datos de ESE alumno. Nunca toca las tablas directamente.
-- =====================================================================

-- ---------- Link recuperable ------------------------------------------
-- El entrenador necesita poder copiar el link de un alumno cuantas veces
-- quiera (el alumno lo pierde, cambia de celular, etc.). Por eso el token se
-- guarda también en claro, además del hash que se usa para buscarlo.
-- La tabla sigue sin acceso directo para ningún rol: solo el entrenador
-- dueño del alumno puede obtenerlo, mediante obtener_acceso_alumno().
alter table public.alumno_accesos add column if not exists token text;

-- Genera (o regenera) el link de un alumno. Regenerarlo invalida el anterior.
create or replace function public.generar_acceso_alumno(p_alumno_id uuid)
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

  insert into public.alumno_accesos (alumno_id, entrenador_id, token_hash, token)
  values (p_alumno_id, v_entrenador, sha256(convert_to(v_token, 'UTF8')), v_token)
  on conflict (alumno_id) do update
    set token_hash = excluded.token_hash, token = excluded.token, creado_en = now();

  return v_token;
end;
$$;

-- Devuelve el link vigente del alumno; si todavía no tiene, lo crea.
create or replace function public.obtener_acceso_alumno(p_alumno_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_token text;
begin
  -- generar_acceso_alumno valida que el alumno sea del entrenador; acá se
  -- repite el filtro para no devolver jamás un token ajeno.
  select x.token into v_token
  from public.alumno_accesos x
  where x.alumno_id = p_alumno_id and x.entrenador_id = auth.uid();

  if v_token is null then
    v_token := public.generar_acceso_alumno(p_alumno_id);
  end if;
  return v_token;
end;
$$;

-- ---------- Todo lo que muestra el portal -----------------------------
-- Una sola consulta devuelve lo que el alumno ve: sus datos, los de su
-- entrenador, su rutina activa (con lo que hizo la última vez en cada
-- ejercicio, para precompletar el registro) y sus últimos entrenamientos.
-- Devuelve null si el token no es válido. Nunca incluye las notas privadas
-- del entrenador ni datos de pagos.
create or replace function public.portal_datos(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_alumno public.alumnos;
  v_rutina public.rutinas;
begin
  select * into v_alumno from public.alumno_por_token(p_token);
  if not found then
    return null;
  end if;

  select * into v_rutina
  from public.rutinas
  where alumno_id = v_alumno.id and estado = 'activa'
  order by creado_en desc
  limit 1;

  return jsonb_build_object(
    'alumno', jsonb_build_object(
      'nombre', v_alumno.nombre,
      'apellido', v_alumno.apellido,
      'objetivo', v_alumno.objetivo
    ),
    'entrenador', (
      select jsonb_build_object(
        'nombre', e.nombre, 'titulo', e.titulo, 'telefono', e.telefono)
      from public.entrenadores e
      where e.id = v_alumno.entrenador_id
    ),
    'rutina', case when v_rutina.id is null then null else jsonb_build_object(
      'nombre', v_rutina.nombre,
      'descripcion', v_rutina.descripcion,
      'dias', coalesce((
        select jsonb_agg(jsonb_build_object(
          'id', d.id,
          'nombre', d.nombre,
          'ultima_vez', (
            select max(t.fecha) from public.entrenamientos t
            where t.dia_id = d.id and t.alumno_id = v_alumno.id
          ),
          'ejercicios', coalesce((
            select jsonb_agg(jsonb_build_object(
              'ejercicio_id', re.ejercicio_id,
              'nombre', ej.nombre,
              'grupo', ej.grupo_muscular,
              'series', re.series,
              'repeticiones', re.repeticiones,
              'descanso_seg', re.descanso_seg,
              'notas', nullif(concat_ws(' · ', re.carga_sugerida, re.indicaciones), ''),
              -- Series del entrenamiento más reciente que incluyó el ejercicio.
              'ultimo', (
                select coalesce(jsonb_agg(jsonb_build_object(
                  'repeticiones', s.repeticiones, 'peso_kg', s.peso_kg
                ) order by s.numero_serie), '[]'::jsonb)
                from public.entrenamiento_series s
                where s.ejercicio_id = re.ejercicio_id
                  and s.entrenamiento_id = (
                    select t.id
                    from public.entrenamientos t
                    where t.alumno_id = v_alumno.id
                      and exists (
                        select 1 from public.entrenamiento_series s2
                        where s2.entrenamiento_id = t.id
                          and s2.ejercicio_id = re.ejercicio_id
                      )
                    order by t.fecha desc, t.creado_en desc
                    limit 1
                  )
              )
            ) order by re.orden)
            from public.rutina_ejercicios re
            join public.ejercicios ej on ej.id = re.ejercicio_id
            where re.dia_id = d.id
          ), '[]'::jsonb)
        ) order by d.orden)
        from public.rutina_dias d
        where d.rutina_id = v_rutina.id
      ), '[]'::jsonb)
    ) end,
    'recientes', coalesce((
      select jsonb_agg(q.fila)
      from (
        select jsonb_build_object(
          'fecha', t.fecha,
          'dia', d.nombre,
          'series', (
            select count(*) from public.entrenamiento_series s
            where s.entrenamiento_id = t.id
          )
        ) as fila
        from public.entrenamientos t
        left join public.rutina_dias d on d.id = t.dia_id
        where t.alumno_id = v_alumno.id
        order by t.fecha desc, t.creado_en desc
        limit 10
      ) q
    ), '[]'::jsonb),
    'ultimos_7_dias', (
      select count(*) from public.entrenamientos t
      where t.alumno_id = v_alumno.id and t.fecha > current_date - 7
    )
  );
end;
$$;

-- ---------- Registrar un entrenamiento --------------------------------
-- p_series: [{ ejercicio_id, numero_serie, repeticiones, peso_kg }]
-- Solo acepta días de la rutina activa del alumno y ejercicios de ese día.
-- Si ya había un registro de ese día en esa fecha, lo reemplaza: así un
-- doble toque no duplica y el alumno puede corregir lo que cargó.
create or replace function public.portal_registrar_entrenamiento(
  p_token text,
  p_dia_id uuid,
  p_series jsonb,
  p_notas text default null,
  p_fecha date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_alumno public.alumnos;
  v_fecha date;
  v_id uuid;
  v_serie jsonb;
begin
  select * into v_alumno from public.alumno_por_token(p_token);
  if not found then
    raise exception 'Acceso inválido' using errcode = '28000';
  end if;

  if not exists (
    select 1
    from public.rutina_dias d
    join public.rutinas r on r.id = d.rutina_id
    where d.id = p_dia_id and r.alumno_id = v_alumno.id and r.estado = 'activa'
  ) then
    raise exception 'Día no encontrado' using errcode = 'P0002';
  end if;

  if jsonb_typeof(p_series) is distinct from 'array'
     or jsonb_array_length(p_series) > 300 then
    raise exception 'Registro inválido' using errcode = '22023';
  end if;

  -- La fecha la manda el celular (por la zona horaria), pero solo se acepta
  -- si está a un día de la del servidor.
  v_fecha := case
    when p_fecha between current_date - 1 and current_date + 1 then p_fecha
    else current_date
  end;

  delete from public.entrenamientos
  where alumno_id = v_alumno.id and dia_id = p_dia_id and fecha = v_fecha;

  insert into public.entrenamientos (entrenador_id, alumno_id, dia_id, fecha, notas)
  values (
    v_alumno.entrenador_id, v_alumno.id, p_dia_id, v_fecha,
    nullif(left(trim(p_notas), 500), '')
  )
  returning id into v_id;

  for v_serie in select * from jsonb_array_elements(p_series) loop
    if not exists (
      select 1 from public.rutina_ejercicios re
      where re.dia_id = p_dia_id
        and re.ejercicio_id = (v_serie ->> 'ejercicio_id')::uuid
    ) then
      raise exception 'Ejercicio fuera de la rutina' using errcode = '22023';
    end if;

    insert into public.entrenamiento_series (
      entrenador_id, entrenamiento_id, ejercicio_id,
      numero_serie, repeticiones, peso_kg
    ) values (
      v_alumno.entrenador_id, v_id, (v_serie ->> 'ejercicio_id')::uuid,
      (v_serie ->> 'numero_serie')::int,
      (v_serie ->> 'repeticiones')::int,
      (v_serie ->> 'peso_kg')::numeric
    );
  end loop;

  return v_id;
end;
$$;

-- ---------- Permisos ---------------------------------------------------
revoke execute on function public.generar_acceso_alumno(uuid) from public, anon;
revoke execute on function public.obtener_acceso_alumno(uuid) from public, anon;
revoke execute on function public.portal_datos(text) from public;
revoke execute on function
  public.portal_registrar_entrenamiento(text, uuid, jsonb, text, date) from public;

grant execute on function public.generar_acceso_alumno(uuid) to authenticated;
grant execute on function public.obtener_acceso_alumno(uuid) to authenticated;
grant execute on function public.portal_datos(text) to anon, authenticated;
grant execute on function
  public.portal_registrar_entrenamiento(text, uuid, jsonb, text, date)
  to anon, authenticated;
