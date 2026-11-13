// Tests del portal del alumno: link de acceso, datos visibles y registro de
// entrenamientos. El alumno actúa siempre como visitante anónimo con token.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crearBase } from "./entorno.mjs";

let db, como, filas, uno;
const id = {};

const datos = (token) => como(null, async () =>
  (await uno(`select public.portal_datos($1) as d`, [token])).d);

const registrar = (token, dia, series, notas = null, fecha = null) => como(null, () =>
  db.query(
    `select public.portal_registrar_entrenamiento($1, $2, $3::jsonb, $4, $5) as id`,
    [token, dia, JSON.stringify(series), notas, fecha]));

const serie = (ejercicio_id, numero_serie, repeticiones, peso_kg) =>
  ({ ejercicio_id, numero_serie, repeticiones, peso_kg });

before(async () => {
  let registrarUsuario;
  ({ db, como, filas, uno, registrar: registrarUsuario } = await crearBase());
  id.ana = await registrarUsuario("Ana");
  id.beto = await registrarUsuario("Beto");

  const globales = await filas(
    `select id from public.ejercicios where entrenador_id is null order by nombre limit 3`);
  [id.ej1, id.ej2, id.ejFuera] = globales.map((e) => e.id);

  await como(id.ana, async () => {
    await db.query(
      `update public.entrenadores set titulo = 'Profe', telefono = '+5491100000000'`);
    id.carla = (await uno(
      `insert into public.alumnos (nombre, apellido, objetivo, notas)
       values ('Carla', 'Gómez', 'Bajar 5 kg', 'NOTA PRIVADA') returning id`)).id;
    id.sinRutina = (await uno(
      `insert into public.alumnos (nombre) values ('Sin Rutina') returning id`)).id;

    id.rutina = (await uno(
      `insert into public.rutinas (nombre, alumno_id, descripcion)
       values ('Fuerza', $1, 'Hidratarse') returning id`, [id.carla])).id;
    await db.query(`select public.guardar_rutina($1, 'Fuerza', 'Hidratarse', $2::jsonb)`, [
      id.rutina,
      JSON.stringify([
        { nombre: "Día 1", ejercicios: [
          { ejercicio_id: id.ej1, series: 3, repeticiones: "10", descanso_seg: 60,
            indicaciones: "Lento" },
          { ejercicio_id: id.ej2, series: 2, repeticiones: "8 por lado" },
        ] },
        { nombre: "Día 2", ejercicios: [{ ejercicio_id: id.ej2, series: 3 }] },
      ]),
    ]);
    [id.dia1, id.dia2] = (await filas(
      `select id from public.rutina_dias where rutina_id = $1 order by orden`,
      [id.rutina])).map((d) => d.id);

    // Rutina archivada: sus días no deben aceptar registros.
    id.vieja = (await uno(
      `insert into public.rutinas (nombre, alumno_id, estado)
       values ('Vieja', $1, 'archivada') returning id`, [id.carla])).id;
    id.diaViejo = (await uno(
      `insert into public.rutina_dias (rutina_id, nombre) values ($1, 'X') returning id`,
      [id.vieja])).id;

    id.token = (await uno(
      `select public.obtener_acceso_alumno($1) as t`, [id.carla])).t;
    id.tokenSinRutina = (await uno(
      `select public.obtener_acceso_alumno($1) as t`, [id.sinRutina])).t;
  });

  await como(id.beto, async () => {
    id.dario = (await uno(
      `insert into public.alumnos (nombre) values ('Dario') returning id`)).id;
    const rutina = (await uno(
      `insert into public.rutinas (nombre, alumno_id) values ('De Beto', $1) returning id`,
      [id.dario])).id;
    id.diaBeto = (await uno(
      `insert into public.rutina_dias (rutina_id, nombre) values ($1, 'B') returning id`,
      [rutina])).id;
  });
});

after(async () => { await db?.close(); });

test("la migración del portal se puede repetir sin romper nada", async () => {
  await db.exec(readFileSync(
    new URL("../supabase/migrations/0003_portal_alumno.sql", import.meta.url), "utf8"));
  assert.equal((await datos(id.token)).alumno.nombre, "Carla");
});

test("link: el entrenador recupera siempre el mismo y solo el de sus alumnos", async () => {
  await como(id.ana, async () => {
    const otraVez = (await uno(
      `select public.obtener_acceso_alumno($1) as t`, [id.carla])).t;
    assert.equal(otraVez, id.token);
    assert.equal(id.token.length, 64);
    // La tabla sigue sin poder leerse directamente.
    await assert.rejects(db.query(`select * from public.alumno_accesos`), /permission denied/);
  });
  await como(id.beto, async () => {
    await assert.rejects(
      db.query(`select public.obtener_acceso_alumno($1)`, [id.carla]), /Alumno no encontrado/);
  });
  await como(null, async () => {
    await assert.rejects(
      db.query(`select public.obtener_acceso_alumno($1)`, [id.carla]), /permission denied/);
  });
});

test("datos: muestra la rutina activa y nada privado", async () => {
  const d = await datos(id.token);

  assert.deepEqual(d.alumno, { nombre: "Carla", apellido: "Gómez", objetivo: "Bajar 5 kg" });
  assert.deepEqual(d.entrenador, {
    nombre: "Ana", titulo: "Profe", telefono: "+5491100000000" });
  assert.equal(d.rutina.nombre, "Fuerza");
  assert.equal(d.rutina.descripcion, "Hidratarse");
  assert.deepEqual(d.rutina.dias.map((x) => x.nombre), ["Día 1", "Día 2"]);

  const [primero, segundo] = d.rutina.dias[0].ejercicios;
  assert.equal(primero.ejercicio_id, id.ej1);
  assert.equal(primero.series, 3);
  assert.equal(primero.repeticiones, "10");
  assert.equal(primero.notas, "Lento");
  assert.deepEqual(primero.ultimo, []);
  assert.equal(segundo.repeticiones, "8 por lado");
  assert.equal(d.rutina.dias[0].ultima_vez, null);
  assert.deepEqual(d.recientes, []);
  assert.equal(d.ultimos_7_dias, 0);

  // Ni las notas privadas, ni emails, ni ids internos del alumno o entrenador.
  const texto = JSON.stringify(d);
  assert.ok(!texto.includes("NOTA PRIVADA"));
  assert.ok(!texto.includes("@test.dev"));
  assert.ok(!texto.includes(id.carla) && !texto.includes(id.ana));
});

test("datos: token inválido devuelve null y alumno sin rutina devuelve rutina null", async () => {
  for (const malo of ["", "x", id.token.slice(0, -1), null]) {
    assert.equal(await datos(malo), null);
  }
  const d = await datos(id.tokenSinRutina);
  assert.equal(d.alumno.nombre, "Sin Rutina");
  assert.equal(d.rutina, null);
});

test("registrar: guarda las series y precompleta la próxima vez", async () => {
  await registrar(id.token, id.dia1, [
    serie(id.ej1, 1, 10, 60), serie(id.ej1, 2, 10, 60), serie(id.ej1, 3, 8, 62.5),
    serie(id.ej2, 1, 8, null),
  ], "  Me sentí bien  ");

  const guardado = await uno(
    `select entrenador_id, alumno_id, notas, fecha = current_date as hoy
     from public.entrenamientos where dia_id = $1`, [id.dia1]);
  assert.deepEqual(guardado, {
    entrenador_id: id.ana, alumno_id: id.carla, notas: "Me sentí bien", hoy: true });

  const d = await datos(id.token);
  const [primero, segundo] = d.rutina.dias[0].ejercicios;
  assert.deepEqual(primero.ultimo, [
    { repeticiones: 10, peso_kg: 60 },
    { repeticiones: 10, peso_kg: 60 },
    { repeticiones: 8, peso_kg: 62.5 },
  ]);
  assert.deepEqual(segundo.ultimo, [{ repeticiones: 8, peso_kg: null }]);
  // El mismo ejercicio en otro día también se precompleta.
  assert.deepEqual(d.rutina.dias[1].ejercicios[0].ultimo, [{ repeticiones: 8, peso_kg: null }]);
  assert.notEqual(d.rutina.dias[0].ultima_vez, null);
  assert.equal(d.rutina.dias[1].ultima_vez, null);
  assert.equal(d.recientes.length, 1);
  assert.deepEqual([d.recientes[0].dia, d.recientes[0].series], ["Día 1", 4]);
  assert.equal(d.ultimos_7_dias, 1);
});

test("registrar: repetir el mismo día reemplaza el registro en vez de duplicarlo", async () => {
  await registrar(id.token, id.dia1, [serie(id.ej1, 1, 12, 65)]);

  const { n } = await uno(
    `select count(*)::int as n from public.entrenamientos where dia_id = $1`, [id.dia1]);
  assert.equal(n, 1);
  const d = await datos(id.token);
  assert.deepEqual(d.rutina.dias[0].ejercicios[0].ultimo, [{ repeticiones: 12, peso_kg: 65 }]);
  // El reemplazo es completo: el ejercicio que esta vez no se cargó ya no
  // figura en el registro de ese día.
  assert.deepEqual(d.rutina.dias[0].ejercicios[1].ultimo, []);
});

test("registrar: la fecha del celular solo se acepta si es cercana", async () => {
  const ayer = (await uno(`select (current_date - 1)::text as f`)).f;
  await registrar(id.token, id.dia2, [serie(id.ej2, 1, 8, 20)], null, ayer);
  await registrar(id.token, id.dia2, [serie(id.ej2, 1, 9, 20)], null, "2020-01-01");

  const fechas = (await filas(
    `select (fecha - current_date) as dif from public.entrenamientos
     where dia_id = $1 order by fecha`, [id.dia2])).map((f) => f.dif);
  assert.deepEqual(fechas, [-1, 0]); // la fecha absurda se guardó como hoy
});

test("registrar: rechaza lo que no corresponde y no deja nada a medias", async () => {
  const contar = async () => (await uno(
    `select (select count(*) from public.entrenamientos)::int as e,
            (select count(*) from public.entrenamiento_series)::int as s`));
  const antes = await contar();

  await assert.rejects(registrar("token-falso", id.dia1, []), /Acceso inválido/);
  await assert.rejects(registrar(id.token, id.diaBeto, []), /Día no encontrado/);   // de otro entrenador
  await assert.rejects(registrar(id.token, id.diaViejo, []), /Día no encontrado/);  // rutina archivada
  await assert.rejects(
    registrar(id.tokenSinRutina, id.dia1, []), /Día no encontrado/);                // de otro alumno
  await assert.rejects(
    registrar(id.token, id.dia1, [serie(id.ejFuera, 1, 10, 10)]), /fuera de la rutina/);
  await assert.rejects(registrar(id.token, id.dia1, { no: "lista" }), /inválido/);
  await assert.rejects(registrar(id.token, id.dia1, [serie(id.ej1, 1, -5, 10)]));   // reps negativas
  await assert.rejects(registrar(id.token, id.dia1, [serie(id.ej1, 1, 10, 99999)])); // peso absurdo
  await assert.rejects(registrar(id.token, id.dia1, [serie(id.ej1, 0, 10, 10)]));   // serie 0

  assert.deepEqual(await contar(), antes);
});

test("el entrenador ve lo que registró su alumno; otro entrenador no", async () => {
  await como(id.ana, async () => {
    const vistos = await filas(
      `select 1 from public.entrenamientos where alumno_id = $1`, [id.carla]);
    assert.equal(vistos.length, 3);
  });
  await como(id.beto, async () => {
    assert.deepEqual(await filas(`select 1 from public.entrenamientos`), []);
    assert.deepEqual(await filas(`select 1 from public.entrenamiento_series`), []);
  });
});

test("regenerar o dar de baja corta el acceso al portal", async () => {
  const nuevo = await como(id.ana, async () =>
    (await uno(`select public.generar_acceso_alumno($1) as t`, [id.carla])).t);
  assert.equal(await datos(id.token), null);
  await assert.rejects(registrar(id.token, id.dia1, []), /Acceso inválido/);
  assert.equal((await datos(nuevo)).alumno.nombre, "Carla");

  // El link recuperable es ahora el nuevo.
  const recuperado = await como(id.ana, async () =>
    (await uno(`select public.obtener_acceso_alumno($1) as t`, [id.carla])).t);
  assert.equal(recuperado, nuevo);

  await como(id.ana, () =>
    db.query(`update public.alumnos set estado = 'baja' where id = $1`, [id.carla]));
  assert.equal(await datos(nuevo), null);
  await assert.rejects(registrar(nuevo, id.dia1, []), /Acceso inválido/);
});
