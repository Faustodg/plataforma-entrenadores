// Tests de las funciones de rutinas: guardar, duplicar y asignar.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crearBase } from "./entorno.mjs";

let db, como, filas, uno;
const id = {};

const guardar = (rutina, nombre, dias) =>
  db.query(`select public.guardar_rutina($1, $2, $3, $4::jsonb)`,
    [rutina, nombre, null, JSON.stringify(dias)]);

/** Lee la rutina completa como la ve quien esté conectado. */
async function leer(rutina) {
  const dias = await filas(
    `select id, nombre from public.rutina_dias where rutina_id = $1 order by orden`, [rutina]);
  for (const dia of dias) {
    dia.ejercicios = await filas(
      `select id, ejercicio_id, series, repeticiones, descanso_seg, carga_sugerida, indicaciones
       from public.rutina_ejercicios where dia_id = $1 order by orden`, [dia.id]);
  }
  return dias;
}

before(async () => {
  let registrar;
  ({ db, como, filas, uno, registrar } = await crearBase());
  id.ana = await registrar("Ana");
  id.beto = await registrar("Beto");

  const globales = await filas(
    `select id from public.ejercicios where entrenador_id is null order by nombre limit 3`);
  [id.ej1, id.ej2, id.ej3] = globales.map((e) => e.id);

  await como(id.ana, async () => {
    id.alumno = (await uno(
      `insert into public.alumnos (nombre) values ('Carla') returning id`)).id;
    id.ejAna = (await uno(
      `insert into public.ejercicios (nombre) values ('Privado de Ana') returning id`)).id;
    id.plantilla = (await uno(
      `insert into public.rutinas (nombre) values ('Fuerza base') returning id`)).id;
  });
  await como(id.beto, async () => {
    id.alumnoBeto = (await uno(
      `insert into public.alumnos (nombre) values ('Dario') returning id`)).id;
    id.rutinaBeto = (await uno(
      `insert into public.rutinas (nombre) values ('De Beto') returning id`)).id;
  });
});

after(async () => { await db?.close(); });

test("la biblioteca global se carga una sola vez aunque se repita la migración", async () => {
  const antes = (await uno(
    `select count(*)::int as n from public.ejercicios where entrenador_id is null`)).n;
  assert.ok(antes > 50);
  await db.exec(readFileSync(
    new URL("../supabase/migrations/0002_rutinas.sql", import.meta.url), "utf8"));
  const despues = (await uno(
    `select count(*)::int as n from public.ejercicios where entrenador_id is null`)).n;
  assert.equal(despues, antes);
});

test("guardar: crea días y ejercicios en el orden recibido", async () => {
  await como(id.ana, async () => {
    await guardar(id.plantilla, "Fuerza A", [
      { nombre: "Piernas", ejercicios: [
        { ejercicio_id: id.ej1, series: 4, repeticiones: "8-10", descanso_seg: 90,
          carga_sugerida: "60 kg", indicaciones: "  Bajar lento  " },
        { ejercicio_id: id.ejAna, series: 3, repeticiones: "", descanso_seg: null },
      ] },
      { nombre: "Empuje", ejercicios: [] },
    ]);

    const rutina = await uno(`select nombre from public.rutinas where id = $1`, [id.plantilla]);
    assert.equal(rutina.nombre, "Fuerza A");

    const dias = await leer(id.plantilla);
    assert.deepEqual(dias.map((d) => d.nombre), ["Piernas", "Empuje"]);
    assert.deepEqual(dias[0].ejercicios.map((e) => e.ejercicio_id), [id.ej1, id.ejAna]);
    const [primero, segundo] = dias[0].ejercicios;
    assert.equal(primero.series, 4);
    assert.equal(primero.indicaciones, "Bajar lento"); // se recortan espacios
    assert.equal(segundo.repeticiones, null);           // vacío se guarda como nulo
    assert.equal(segundo.descanso_seg, null);
  });
});

test("guardar: conserva los ids existentes, reordena y borra lo quitado", async () => {
  await como(id.ana, async () => {
    const [piernas, empuje] = await leer(id.plantilla);
    const [sentadilla, privado] = piernas.ejercicios;

    await guardar(id.plantilla, "Fuerza A", [
      // "Empuje" pasa primero y recibe un ejercicio nuevo.
      { id: empuje.id, nombre: "Empuje", ejercicios: [{ ejercicio_id: id.ej2, series: 3 }] },
      // "Piernas" pierde un ejercicio y cambia las series del otro.
      { id: piernas.id, nombre: "Piernas y glúteos", ejercicios: [
        { id: privado.id, ejercicio_id: id.ejAna, series: 5 },
      ] },
    ]);

    const dias = await leer(id.plantilla);
    assert.deepEqual(dias.map((d) => d.id), [empuje.id, piernas.id]);
    assert.equal(dias[1].nombre, "Piernas y glúteos");
    assert.deepEqual(dias[1].ejercicios.map((e) => e.id), [privado.id]);
    assert.equal(dias[1].ejercicios[0].series, 5);
    assert.equal(dias[0].ejercicios.length, 1);

    const borrado = await filas(
      `select 1 from public.rutina_ejercicios where id = $1`, [sentadilla.id]);
    assert.deepEqual(borrado, []);
  });
});

test("guardar: quitar un día lo borra junto con sus ejercicios", async () => {
  await como(id.ana, async () => {
    const [empuje] = await leer(id.plantilla);
    await guardar(id.plantilla, "Fuerza A", [
      { id: empuje.id, nombre: "Empuje", ejercicios: empuje.ejercicios },
    ]);
    const dias = await leer(id.plantilla);
    assert.deepEqual(dias.map((d) => d.id), [empuje.id]);
  });
});

test("guardar: rechaza datos inválidos sin dejar la rutina a medias", async () => {
  await como(id.ana, async () => {
    const antes = await leer(id.plantilla);
    const dias = (n) => Array.from({ length: n }, (_, i) => ({ nombre: `D${i}`, ejercicios: [] }));

    await assert.rejects(guardar(id.plantilla, "   ", antes));                 // sin nombre
    await assert.rejects(guardar(id.plantilla, "X", dias(15)), /hasta 14 días/);
    await assert.rejects(guardar(id.plantilla, "X", { nombre: "no es lista" }), /inválido/);
    await assert.rejects(guardar(id.plantilla, "X", [
      { nombre: "D", ejercicios: [{ ejercicio_id: id.ej1, series: 0 }] },   // series fuera de rango
    ]));
    await assert.rejects(guardar(id.plantilla, "X", [
      { nombre: "Nuevo", ejercicios: [{ ejercicio_id: id.ej1, series: 3 }] },
      { nombre: "Roto", ejercicios: [{ ejercicio_id: crypto.randomUUID(), series: 3 }] },
    ]));                                                                     // ejercicio inexistente

    assert.deepEqual(await leer(id.plantilla), antes);
    assert.equal(
      (await uno(`select nombre from public.rutinas where id = $1`, [id.plantilla])).nombre,
      "Fuerza A");
  });
});

test("guardar: Beto no puede modificar una rutina de Ana ni usar su ejercicio privado", async () => {
  const antes = await leer(id.plantilla);
  await como(id.beto, async () => {
    await assert.rejects(guardar(id.plantilla, "Hackeada", []), /Rutina no encontrada/);
    await assert.rejects(
      guardar(id.rutinaBeto, "De Beto", [
        { nombre: "D1", ejercicios: [{ ejercicio_id: id.ejAna, series: 3 }] },
      ]),
      /row-level security/);
    // Tampoco puede "adoptar" un día de Ana mandando su id: se crea uno nuevo.
    await guardar(id.rutinaBeto, "De Beto", [{ id: antes[0].id, nombre: "Robado", ejercicios: [] }]);
    const dias = await leer(id.rutinaBeto);
    assert.equal(dias.length, 1);
    assert.notEqual(dias[0].id, antes[0].id);
  });
  assert.deepEqual(await leer(id.plantilla), antes);
});

test("duplicar: asignar a un alumno copia todo y archiva su rutina anterior", async () => {
  await como(id.ana, async () => {
    const primera = (await uno(
      `select public.duplicar_rutina($1, $2) as id`, [id.plantilla, id.alumno])).id;
    const segunda = (await uno(
      `select public.duplicar_rutina($1, $2, $3) as id`,
      [id.plantilla, id.alumno, "Fuerza B"])).id;

    const rutinas = await filas(
      `select id, nombre, estado, fecha_inicio is not null as con_fecha
       from public.rutinas where alumno_id = $1 order by creado_en, nombre`, [id.alumno]);
    assert.deepEqual(
      rutinas.map((r) => [r.id, r.nombre, r.estado, r.con_fecha]).sort(),
      [[primera, "Fuerza A", "archivada", true], [segunda, "Fuerza B", "activa", true]].sort());

    // La copia es independiente: mismos contenidos, ids distintos.
    const original = await leer(id.plantilla);
    const copia = await leer(segunda);
    const sinIds = (dias) => dias.map((d) => ({
      nombre: d.nombre, ejercicios: d.ejercicios.map((e) => ({ ...e, id: null })),
    }));
    assert.deepEqual(sinIds(copia), sinIds(original));
    assert.notEqual(copia[0].id, original[0].id);

    // La plantilla sigue siendo plantilla y sigue activa.
    const plantilla = await uno(
      `select alumno_id, estado from public.rutinas where id = $1`, [id.plantilla]);
    assert.deepEqual(plantilla, { alumno_id: null, estado: "activa" });
  });
});

test("duplicar: sin alumno crea otra plantilla", async () => {
  await como(id.ana, async () => {
    const copia = (await uno(
      `select public.duplicar_rutina($1, null, $2) as id`, [id.plantilla, "Copia"])).id;
    const fila = await uno(
      `select alumno_id, nombre, fecha_inicio from public.rutinas where id = $1`, [copia]);
    assert.deepEqual(fila, { alumno_id: null, nombre: "Copia", fecha_inicio: null });
  });
});

test("duplicar: Beto no puede copiar rutinas de Ana ni asignar a sus alumnos", async () => {
  await como(id.beto, async () => {
    await assert.rejects(
      db.query(`select public.duplicar_rutina($1)`, [id.plantilla]), /Rutina no encontrada/);
    await assert.rejects(
      db.query(`select public.duplicar_rutina($1, $2)`, [id.rutinaBeto, id.alumno]),
      /foreign key/);
  });
  // El intento fallido no archivó la rutina activa del alumno de Ana.
  const activas = await uno(
    `select count(*)::int as n from public.rutinas
     where alumno_id = $1 and estado = 'activa'`, [id.alumno]);
  assert.equal(activas.n, 1);
});

test("las funciones de rutinas no están disponibles para visitantes anónimos", async () => {
  await como(null, async () => {
    await assert.rejects(guardar(id.plantilla, "X", []), /permission denied/);
    await assert.rejects(
      db.query(`select public.duplicar_rutina($1)`, [id.plantilla]), /permission denied/);
  });
});

test("el entrenador puede editar su título profesional, pero no su plan", async () => {
  await como(id.ana, async () => {
    const upd = await db.query(
      `update public.entrenadores set titulo = 'Profesora de Educación Física'`);
    assert.equal(upd.affectedRows, 1);
    await assert.rejects(
      db.query(`update public.entrenadores set plan = 'premium'`), /permission denied/);
  });
  const beto = await uno(`select titulo from public.entrenadores where id = $1`, [id.beto]);
  assert.equal(beto.titulo, null);
});
