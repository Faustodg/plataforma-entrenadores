-- =====================================================================
-- Rutinas: biblioteca de ejercicios y funciones para guardar y duplicar.
--
-- Se puede ejecutar más de una vez sin romper nada (no duplica ejercicios
-- y las funciones se reemplazan).
--
-- Las funciones son "security invoker": corren con los permisos del
-- entrenador que las llama, así que RLS y las claves foráneas compuestas
-- siguen impidiendo tocar datos ajenos.
-- =====================================================================

-- ---------- Biblioteca global de ejercicios --------------------------
-- Nombres y grupos musculares como se usan en Argentina. La lista vive en
-- una tabla temporal para poder insertar lo que falte y corregir el grupo
-- de lo que ya exista.
create temporary table if not exists _biblioteca (nombre text, grupo text);
truncate _biblioteca;
insert into _biblioteca (nombre, grupo) values
  ('Movilidad articular', 'Movilidad'),
  ('Movilidad de cadera', 'Movilidad'),
  ('Movilidad de hombros', 'Movilidad'),
  ('Gato enojado / gato contento', 'Movilidad'),
  ('Movilidad suave y elongación', 'Movilidad'),
  ('Elongación general', 'Movilidad'),
  ('Plancha', 'Core'),
  ('Plancha lateral', 'Core'),
  ('Crunch abdominal', 'Core'),
  ('Elevación de piernas', 'Core'),
  ('Levantamiento de piernas con pelota', 'Core'),
  ('Rueda abdominal', 'Core'),
  ('Giros rusos', 'Core'),
  ('Escaladores', 'Core'),
  ('Dead bug', 'Core'),
  ('Bird dog', 'Core'),
  ('Caminata a plancha alta', 'Core'),
  ('Hip thrust', 'Glúteos'),
  ('Puente de glúteos', 'Glúteos'),
  ('Elevación de cadera a una pierna', 'Glúteos'),
  ('Patada de glúteo en polea', 'Glúteos'),
  ('Abducción de cadera', 'Glúteos'),
  ('Sentadilla', 'Piernas'),
  ('Sentadilla con barra', 'Piernas'),
  ('Sentadilla goblet', 'Piernas'),
  ('Sentadilla búlgara', 'Piernas'),
  ('Prensa de piernas', 'Piernas'),
  ('Estocadas', 'Piernas'),
  ('Peso muerto', 'Piernas'),
  ('Peso muerto rumano', 'Piernas'),
  ('Silla de cuádriceps', 'Cuádriceps'),
  ('Curl femoral', 'Isquiotibiales'),
  ('Aductores en polea', 'Aductores'),
  ('Aductores en máquina', 'Aductores'),
  ('Elevación de gemelos', 'Gemelos'),
  ('Press de banca', 'Pecho'),
  ('Press de banca inclinado', 'Pecho'),
  ('Press de pecho con mancuernas', 'Pecho'),
  ('Aperturas con mancuernas', 'Pecho'),
  ('Cruce de poleas', 'Pecho'),
  ('Flexiones de brazos', 'Pecho'),
  ('Fondos en paralelas', 'Pecho'),
  ('Dominadas', 'Espalda'),
  ('Jalón al pecho', 'Espalda'),
  ('Polea para espalda', 'Espalda'),
  ('Remo con barra', 'Espalda'),
  ('Remo con mancuerna', 'Espalda'),
  ('Remo en polea baja', 'Espalda'),
  ('Remo invertido', 'Espalda'),
  ('Pullover en polea', 'Espalda'),
  ('Hiperextensiones', 'Espalda'),
  ('Espinales', 'Espalda'),
  ('Press militar', 'Hombros'),
  ('Press de hombros con mancuernas', 'Hombros'),
  ('Vuelos laterales', 'Hombros'),
  ('Vuelos frontales', 'Hombros'),
  ('Pájaros (deltoides posterior)', 'Hombros'),
  ('Face pull', 'Hombros'),
  ('Remo al mentón', 'Hombros'),
  ('Encogimientos de hombros', 'Hombros'),
  ('Curl de bíceps con barra', 'Bíceps'),
  ('Curl de bíceps con mancuernas', 'Bíceps'),
  ('Bíceps martillo', 'Bíceps'),
  ('Curl en banco Scott', 'Bíceps'),
  ('Tríceps en soga', 'Tríceps'),
  ('Press francés', 'Tríceps'),
  ('Extensión de tríceps sobre la cabeza', 'Tríceps'),
  ('Fondos en banco', 'Tríceps'),
  ('Burpees', 'Cardio'),
  ('Saltos de soga', 'Cardio'),
  ('Saltos al cajón', 'Cardio'),
  ('Trote', 'Cardio'),
  ('Bicicleta fija', 'Cardio'),
  ('Bicicleta intermitente', 'Cardio'),
  ('Remo en máquina', 'Cardio'),
  ('Elíptico', 'Cardio'),
  ('Balanceo con pesa rusa (swing)', 'Cuerpo completo'),
  ('Cargada con barra', 'Cuerpo completo'),
  ('Thruster', 'Cuerpo completo'),
  ('Caminata del granjero', 'Cuerpo completo');

-- Nombres de una versión anterior de esta lista.
create temporary table if not exists _renombres (viejo text, nuevo text);
truncate _renombres;
insert into _renombres (viejo, nuevo) values
  ('Extensión de cuádriceps', 'Silla de cuádriceps'),
  ('Elevación de talones', 'Elevación de gemelos'),
  ('Press con mancuernas', 'Press de pecho con mancuernas'),
  ('Elevaciones laterales', 'Vuelos laterales'),
  ('Elevaciones frontales', 'Vuelos frontales'),
  ('Extensión de tríceps en polea', 'Tríceps en soga'),
  ('Curl martillo', 'Bíceps martillo'),
  ('Bicho muerto (dead bug)', 'Dead bug'),
  ('Estiramiento general', 'Elongación general');

update public.ejercicios e
set nombre = r.nuevo
from _renombres r
where e.entrenador_id is null
  and e.nombre = r.viejo
  and not exists (
    select 1 from public.ejercicios x
    where x.entrenador_id is null and x.nombre = r.nuevo
  );

insert into public.ejercicios (entrenador_id, nombre, grupo_muscular)
select null, b.nombre, b.grupo
from _biblioteca b
where not exists (
  select 1 from public.ejercicios e
  where e.entrenador_id is null and e.nombre = b.nombre
);

update public.ejercicios e
set grupo_muscular = b.grupo
from _biblioteca b
where e.entrenador_id is null
  and e.nombre = b.nombre
  and e.grupo_muscular is distinct from b.grupo;

drop table _biblioteca;
drop table _renombres;

-- ---------- Guardar una rutina completa -------------------------------
-- Recibe la rutina tal como quedó en el editor y deja la base igual, en una
-- sola transacción. Conserva los ids de los días y ejercicios que ya existían
-- (así el historial de entrenamientos no pierde la referencia) y borra los
-- que el entrenador quitó.
--
-- p_dias: [{ id?, nombre, ejercicios: [{ id?, ejercicio_id, series,
--            repeticiones, descanso_seg, carga_sugerida, indicaciones }] }]
create or replace function public.guardar_rutina(
  p_rutina_id uuid,
  p_nombre text,
  p_descripcion text,
  p_dias jsonb
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_dia jsonb;
  v_ej jsonb;
  v_dia_id uuid;
  v_ej_id uuid;
  v_orden_dia int := 0;
  v_orden_ej int;
  v_dias_ok uuid[] := '{}';
  v_ejs_ok uuid[];
begin
  if jsonb_typeof(p_dias) is distinct from 'array' then
    raise exception 'Formato de rutina inválido' using errcode = '22023';
  end if;
  if jsonb_array_length(p_dias) > 14 then
    raise exception 'Una rutina admite hasta 14 días' using errcode = '22023';
  end if;

  update public.rutinas
  set nombre = p_nombre, descripcion = nullif(trim(p_descripcion), '')
  where id = p_rutina_id;
  if not found then
    raise exception 'Rutina no encontrada' using errcode = 'P0002';
  end if;

  for v_dia in select * from jsonb_array_elements(p_dias) loop
    if jsonb_array_length(coalesce(v_dia -> 'ejercicios', '[]'::jsonb)) > 40 then
      raise exception 'Un día admite hasta 40 ejercicios' using errcode = '22023';
    end if;

    update public.rutina_dias
    set orden = v_orden_dia, nombre = coalesce(v_dia ->> 'nombre', '')
    where id = (v_dia ->> 'id')::uuid and rutina_id = p_rutina_id
    returning id into v_dia_id;

    if v_dia_id is null then
      insert into public.rutina_dias (rutina_id, orden, nombre)
      values (p_rutina_id, v_orden_dia, coalesce(v_dia ->> 'nombre', ''))
      returning id into v_dia_id;
    end if;

    v_ejs_ok := '{}';
    v_orden_ej := 0;
    for v_ej in
      select * from jsonb_array_elements(coalesce(v_dia -> 'ejercicios', '[]'::jsonb))
    loop
      update public.rutina_ejercicios
      set orden = v_orden_ej,
          ejercicio_id = (v_ej ->> 'ejercicio_id')::uuid,
          series = (v_ej ->> 'series')::int,
          repeticiones = nullif(trim(v_ej ->> 'repeticiones'), ''),
          descanso_seg = (v_ej ->> 'descanso_seg')::int,
          carga_sugerida = nullif(trim(v_ej ->> 'carga_sugerida'), ''),
          indicaciones = nullif(trim(v_ej ->> 'indicaciones'), '')
      where id = (v_ej ->> 'id')::uuid and dia_id = v_dia_id
      returning id into v_ej_id;

      if v_ej_id is null then
        insert into public.rutina_ejercicios (
          dia_id, ejercicio_id, orden, series, repeticiones,
          descanso_seg, carga_sugerida, indicaciones
        ) values (
          v_dia_id,
          (v_ej ->> 'ejercicio_id')::uuid,
          v_orden_ej,
          (v_ej ->> 'series')::int,
          nullif(trim(v_ej ->> 'repeticiones'), ''),
          (v_ej ->> 'descanso_seg')::int,
          nullif(trim(v_ej ->> 'carga_sugerida'), ''),
          nullif(trim(v_ej ->> 'indicaciones'), '')
        )
        returning id into v_ej_id;
      end if;

      v_ejs_ok := v_ejs_ok || v_ej_id;
      v_orden_ej := v_orden_ej + 1;
    end loop;

    delete from public.rutina_ejercicios
    where dia_id = v_dia_id and id <> all (v_ejs_ok);

    v_dias_ok := v_dias_ok || v_dia_id;
    v_orden_dia := v_orden_dia + 1;
  end loop;

  delete from public.rutina_dias
  where rutina_id = p_rutina_id and id <> all (v_dias_ok);
end;
$$;

-- ---------- Duplicar / asignar una rutina -----------------------------
-- Copia una rutina con todos sus días y ejercicios. Con p_alumno_id la copia
-- queda asignada a ese alumno y sus rutinas activas anteriores se archivan
-- (cada alumno tiene una sola rutina activa). Sin p_alumno_id, la copia es
-- una plantilla. Devuelve el id de la rutina nueva.
create or replace function public.duplicar_rutina(
  p_rutina_id uuid,
  p_alumno_id uuid default null,
  p_nombre text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_origen public.rutinas;
  v_dia public.rutina_dias;
  v_nueva uuid;
  v_dia_id uuid;
begin
  select * into v_origen from public.rutinas where id = p_rutina_id;
  if not found then
    raise exception 'Rutina no encontrada' using errcode = 'P0002';
  end if;

  if p_alumno_id is not null then
    update public.rutinas set estado = 'archivada'
    where alumno_id = p_alumno_id and estado = 'activa';
  end if;

  insert into public.rutinas (alumno_id, nombre, descripcion, fecha_inicio)
  values (
    p_alumno_id,
    coalesce(nullif(trim(p_nombre), ''), v_origen.nombre),
    v_origen.descripcion,
    case when p_alumno_id is not null then current_date end
  )
  returning id into v_nueva;

  for v_dia in
    select * from public.rutina_dias where rutina_id = p_rutina_id order by orden
  loop
    insert into public.rutina_dias (rutina_id, orden, nombre)
    values (v_nueva, v_dia.orden, v_dia.nombre)
    returning id into v_dia_id;

    insert into public.rutina_ejercicios (
      dia_id, ejercicio_id, orden, series, repeticiones,
      descanso_seg, carga_sugerida, indicaciones
    )
    select v_dia_id, ejercicio_id, orden, series, repeticiones,
           descanso_seg, carga_sugerida, indicaciones
    from public.rutina_ejercicios
    where dia_id = v_dia.id;
  end loop;

  return v_nueva;
end;
$$;

revoke execute on function public.guardar_rutina(uuid, text, text, jsonb)
  from public, anon;
revoke execute on function public.duplicar_rutina(uuid, uuid, text)
  from public, anon;
grant execute on function public.guardar_rutina(uuid, text, text, jsonb)
  to authenticated;
grant execute on function public.duplicar_rutina(uuid, uuid, text)
  to authenticated;

-- ---------- Datos del entrenador para la hoja de rutina ---------------
-- Título profesional que aparece bajo su nombre en la hoja que recibe el
-- alumno (por ejemplo, "Profesor de Educación Física y Entrenador Personal").
alter table public.entrenadores
  add column if not exists titulo text check (length(titulo) <= 120);

grant update (titulo) on public.entrenadores to authenticated;
