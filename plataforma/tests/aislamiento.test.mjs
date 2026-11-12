// Tests de seguridad de la base de datos.
// Levantan un PostgreSQL real en memoria (PGlite), aplican las migraciones y
// verifican que un entrenador no pueda leer ni tocar datos de otro.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const dirMigraciones = join(raiz, "supabase", "migrations");

// Réplica mínima de lo que Supabase trae de fábrica: roles, auth.users,
// auth.uid() y sus permisos por defecto (deliberadamente amplios).
const ENTORNO_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (
    id uuid primary key default gen_random_uuid(),
    email text,
    raw_user_meta_data jsonb default '{}'
  );
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
  $$;
  grant usage on schema auth, public to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`;

const TABLAS = [
  "entrenadores", "alumnos", "alumno_accesos", "ejercicios", "rutinas",
  "rutina_dias", "rutina_ejercicios", "entrenamientos", "entrenamiento_series",
  "mediciones", "planes", "membresias", "pagos",
];

let db;
const id = {}; // ids de las filas de prueba

/** Ejecuta fn con la identidad de un entrenador (o como visitante anónimo). */
async function como(usuario, fn) {
  await db.exec(`set role ${usuario ? "authenticated" : "anon"}`);
  await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [usuario ?? ""]);
  try {
    return await fn();
  } finally {
    await db.exec(`reset role`);
    await db.query(`select set_config('request.jwt.claim.sub', '', false)`);
  }
}

const filas = async (sql, params) => (await db.query(sql, params)).rows;
const uno = async (sql, params) => (await filas(sql, params))[0];

before(async () => {
  db = new PGlite();
  await db.exec(ENTORNO_SUPABASE);
  for (const archivo of readdirSync(dirMigraciones).sort()) {
    await db.exec(readFileSync(join(dirMigraciones, archivo), "utf8"));
  }

  // Dos entrenadores se registran.
  id.ana = (await uno(
    `insert into auth.users (email, raw_user_meta_data)
     values ('ana@test.dev', '{"nombre":"Ana"}') returning id`)).id;
  id.beto = (await uno(
    `insert into auth.users (email, raw_user_meta_data)
     values ('beto@test.dev', '{"nombre":"Beto"}') returning id`)).id;

  // Ejercicio de la biblioteca global.
  id.ejGlobal = (await uno(
    `insert into public.ejercicios (entrenador_id, nombre)
     values (null, 'Sentadilla') returning id`)).id;

  // Ana carga datos en todas las tablas, como lo haría desde la app.
  await como(id.ana, async () => {
    await db.query(`update public.entrenadores set telefono = '+5491100000000'`);
    id.alumno = (await uno(
      `insert into public.alumnos (nombre, objetivo, notas)
       values ('Carla', 'Bajar 5 kg', 'nota privada') returning id`)).id;
    id.ejAna = (await uno(
      `insert into public.ejercicios (nombre) values ('Variante de Ana') returning id`)).id;
    id.rutina = (await uno(
      `insert into public.rutinas (nombre, alumno_id) values ('Fuerza', $1) returning id`,
      [id.alumno])).id;
    id.dia = (await uno(
      `insert into public.rutina_dias (rutina_id, nombre) values ($1, 'Día 1') returning id`,
      [id.rutina])).id;
    await db.query(
      `insert into public.rutina_ejercicios (dia_id, ejercicio_id, series, repeticiones)
       values ($1, $2, 4, '8-10'), ($1, $3, 3, '12')`,
      [id.dia, id.ejGlobal, id.ejAna]);
    id.entrenamiento = (await uno(
      `insert into public.entrenamientos (alumno_id, dia_id) values ($1, $2) returning id`,
      [id.alumno, id.dia])).id;
    await db.query(
      `insert into public.entrenamiento_series
         (entrenamiento_id, ejercicio_id, numero_serie, repeticiones, peso_kg)
       values ($1, $2, 1, 10, 60)`,
      [id.entrenamiento, id.ejGlobal]);
    await db.query(
      `insert into public.mediciones (alumno_id, peso_kg) values ($1, 68.5)`, [id.alumno]);
    id.plan = (await uno(
      `insert into public.planes (nombre, precio) values ('Mensual', 40000) returning id`)).id;
    id.membresia = (await uno(
      `insert into public.membresias (alumno_id, plan_id, precio, fecha_vencimiento)
       values ($1, $2, 40000, current_date + 30) returning id`,
      [id.alumno, id.plan])).id;
    await db.query(
      `insert into public.pagos (alumno_id, membresia_id, monto) values ($1, $2, 40000)`,
      [id.alumno, id.membresia]);
    id.token = (await uno(
      `select public.generar_acceso_alumno($1) as t`, [id.alumno])).t;
  });
});

after(async () => { await db?.close(); });

test("al registrarse se crea la fila del entrenador", async () => {
  const e = await uno(`select nombre, plan from public.entrenadores where id = $1`, [id.ana]);
  assert.deepEqual(e, { nombre: "Ana", plan: "inicial" });
});

test("todas las tablas tienen RLS activado", async () => {
  const sinRls = await filas(
    `select relname from pg_class
     where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity`);
  assert.deepEqual(sinRls, []);
});

test("la lista de tablas del test está completa", async () => {
  const reales = (await filas(
    `select relname from pg_class
     where relnamespace = 'public'::regnamespace and relkind = 'r' order by 1`))
    .map((r) => r.relname);
  assert.deepEqual(reales, [...TABLAS].sort());
});

test("Ana ve sus propios datos", async () => {
  await como(id.ana, async () => {
    for (const t of TABLAS.filter((t) => t !== "alumno_accesos")) {
      const { n } = await uno(`select count(*)::int as n from public.${t}`);
      assert.ok(n >= 1, `Ana debería ver filas en ${t}`);
    }
  });
});

test("Beto no ve ningún dato de Ana", async () => {
  await como(id.beto, async () => {
    for (const t of TABLAS.filter((t) => t !== "alumno_accesos")) {
      const visibles = await filas(`select * from public.${t}`);
      const ajenas = visibles.filter((f) =>
        t === "entrenadores" ? f.id !== id.beto
        : t === "ejercicios" ? f.entrenador_id !== null && f.entrenador_id !== id.beto
        : f.entrenador_id !== id.beto);
      assert.deepEqual(ajenas, [], `Beto ve filas ajenas en ${t}`);
    }
    // Ve su propia fila y el ejercicio global, nada más.
    assert.equal((await filas(`select 1 from public.entrenadores`)).length, 1);
    assert.equal((await filas(`select 1 from public.ejercicios`)).length, 1);
  });
});

test("Beto no puede modificar ni borrar datos de Ana", async () => {
  await como(id.beto, async () => {
    for (const t of ["alumnos", "rutinas", "rutina_dias", "entrenamientos",
                     "mediciones", "planes", "membresias", "pagos"]) {
      const upd = await db.query(`update public.${t} set creado_en = creado_en`).catch(() =>
        db.query(`update public.${t} set orden = orden`));
      assert.equal(upd.affectedRows, 0, `update en ${t}`);
      const del = await db.query(`delete from public.${t}`);
      assert.equal(del.affectedRows, 0, `delete en ${t}`);
    }
  });
  const { n } = await uno(`select count(*)::int as n from public.alumnos`);
  assert.equal(n, 1);
});

test("Beto no puede crear filas a nombre de Ana", async () => {
  await como(id.beto, async () => {
    await assert.rejects(
      db.query(`insert into public.alumnos (entrenador_id, nombre) values ($1, 'Intruso')`,
        [id.ana]),
      /row-level security/);
    await assert.rejects(
      db.query(`insert into public.pagos (entrenador_id, alumno_id, monto) values ($1, $2, 1)`,
        [id.ana, id.alumno]),
      /row-level security/);
  });
});

test("Beto no puede enganchar sus filas a un alumno de Ana", async () => {
  await como(id.beto, async () => {
    for (const sql of [
      `insert into public.rutinas (nombre, alumno_id) values ('X', $1)`,
      `insert into public.mediciones (alumno_id, peso_kg) values ($1, 70)`,
      `insert into public.pagos (alumno_id, monto) values ($1, 100)`,
      `insert into public.entrenamientos (alumno_id) values ($1)`,
      `insert into public.membresias (alumno_id, precio, fecha_vencimiento)
       values ($1, 1, current_date)`,
    ]) {
      await assert.rejects(db.query(sql, [id.alumno]), /foreign key/, sql);
    }
    await assert.rejects(
      db.query(`insert into public.rutina_dias (rutina_id) values ($1)`, [id.rutina]),
      /foreign key/);
  });
});

test("ejercicios: los globales son de solo lectura y los privados no se comparten", async () => {
  await como(id.beto, async () => {
    const rutina = (await uno(
      `insert into public.rutinas (nombre) values ('Plantilla de Beto') returning id`)).id;
    const dia = (await uno(
      `insert into public.rutina_dias (rutina_id) values ($1) returning id`, [rutina])).id;

    // Puede usar el ejercicio global...
    await db.query(
      `insert into public.rutina_ejercicios (dia_id, ejercicio_id) values ($1, $2)`,
      [dia, id.ejGlobal]);
    // ...pero no el privado de Ana.
    await assert.rejects(
      db.query(`insert into public.rutina_ejercicios (dia_id, ejercicio_id) values ($1, $2)`,
        [dia, id.ejAna]),
      /row-level security/);

    // No puede editar ni borrar el global, ni crear globales.
    assert.equal((await db.query(`update public.ejercicios set nombre = 'Hackeado'`)).affectedRows, 0);
    assert.equal((await db.query(`delete from public.ejercicios`)).affectedRows, 0);
    await assert.rejects(
      db.query(`insert into public.ejercicios (entrenador_id, nombre) values (null, 'Global falso')`),
      /row-level security/);
  });
});

test("un ejercicio usado en rutinas o registros no se puede borrar", async () => {
  await como(id.ana, async () => {
    await assert.rejects(
      db.query(`delete from public.ejercicios where id = $1`, [id.ejAna]), /foreign key/);
  });
});

test("un entrenador no puede cambiarse el plan, pero sí su perfil", async () => {
  await como(id.beto, async () => {
    await assert.rejects(
      db.query(`update public.entrenadores set plan = 'premium'`), /permission denied/);
    await assert.rejects(
      db.query(`insert into public.entrenadores (id, email) values (gen_random_uuid(), 'x@x')`),
      /permission denied/);
    await assert.rejects(db.query(`delete from public.entrenadores`), /permission denied/);
    const upd = await db.query(`update public.entrenadores set nombre = 'Beto P.'`);
    assert.equal(upd.affectedRows, 1); // solo su fila
  });
  const ana = await uno(`select nombre from public.entrenadores where id = $1`, [id.ana]);
  assert.equal(ana.nombre, "Ana");
});

test("un visitante anónimo no accede a ninguna tabla", async () => {
  await como(null, async () => {
    for (const t of TABLAS) {
      await assert.rejects(db.query(`select * from public.${t}`), /permission denied/, t);
    }
  });
});

test("link del alumno: da acceso solo a sus datos públicos", async () => {
  await como(null, async () => {
    assert.deepEqual(await filas(`select * from public.portal_inicio($1)`, [id.token]), [{
      alumno_nombre: "Carla",
      objetivo: "Bajar 5 kg",
      entrenador_nombre: "Ana",
      entrenador_telefono: "+5491100000000",
    }]);
    for (const malo of ["", "x", id.token.slice(0, -1), null]) {
      assert.deepEqual(await filas(`select * from public.portal_inicio($1)`, [malo]), []);
    }
    // Las piezas internas no están expuestas.
    await assert.rejects(
      db.query(`select * from public.alumno_por_token($1)`, [id.token]), /permission denied/);
    await assert.rejects(
      db.query(`select public.generar_acceso_alumno($1)`, [id.alumno]), /permission denied/);
  });
});

test("link del alumno: el token no se guarda en claro ni es legible", async () => {
  const guardado = await uno(`select encode(token_hash, 'hex') as h from public.alumno_accesos`);
  assert.notEqual(guardado.h, id.token);
  assert.equal(id.token.length, 64);
  await como(id.ana, async () => {
    await assert.rejects(db.query(`select * from public.alumno_accesos`), /permission denied/);
  });
});

test("link del alumno: Beto no puede generar ni revocar el de un alumno de Ana", async () => {
  await como(id.beto, async () => {
    await assert.rejects(
      db.query(`select public.generar_acceso_alumno($1)`, [id.alumno]), /Alumno no encontrado/);
    await db.query(`select public.revocar_acceso_alumno($1)`, [id.alumno]);
  });
  await como(null, async () => {
    assert.equal((await filas(`select * from public.portal_inicio($1)`, [id.token])).length, 1);
  });
});

test("link del alumno: regenerar, dar de baja y revocar cortan el acceso", async () => {
  const acceso = (token) => como(null, async () =>
    (await filas(`select * from public.portal_inicio($1)`, [token])).length);

  // Regenerar invalida el link anterior.
  const nuevo = await como(id.ana, async () =>
    (await uno(`select public.generar_acceso_alumno($1) as t`, [id.alumno])).t);
  assert.equal(await acceso(id.token), 0);
  assert.equal(await acceso(nuevo), 1);

  // Un alumno dado de baja pierde el acceso; al reactivarlo lo recupera.
  await como(id.ana, () => db.query(`update public.alumnos set estado = 'baja'`));
  assert.equal(await acceso(nuevo), 0);
  await como(id.ana, () => db.query(`update public.alumnos set estado = 'activo'`));
  assert.equal(await acceso(nuevo), 1);

  // Revocar.
  await como(id.ana, () => db.query(`select public.revocar_acceso_alumno($1)`, [id.alumno]));
  assert.equal(await acceso(nuevo), 0);
});

test("borrar la cuenta de un entrenador elimina todos sus datos", async () => {
  await db.query(`delete from auth.users where id = $1`, [id.ana]);
  for (const t of TABLAS) {
    const col = t === "entrenadores" ? "id" : "entrenador_id";
    const { n } = await uno(
      `select count(*)::int as n from public.${t} where ${col} = $1`, [id.ana]);
    assert.equal(n, 0, t);
  }
  // Lo global y lo de Beto siguen ahí.
  assert.equal((await uno(`select count(*)::int as n from public.ejercicios where entrenador_id is null`)).n, 1);
  assert.equal((await uno(`select count(*)::int as n from public.entrenadores`)).n, 1);
});
