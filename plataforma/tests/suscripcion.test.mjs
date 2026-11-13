// Tests de la suscripción del entrenador: prueba gratis y acreditación de pagos.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { crearBase } from "./entorno.mjs";

let db, como, filas, uno;
const id = {};

// Como lo hace el servidor al confirmar un pago (o el administrador).
const acreditar = (entrenador, meses, referencia, proveedor = "mercadopago") =>
  uno(`select (public.acreditar_suscripcion($1, $2, 20000, $3, $4) - current_date) as dias`,
    [entrenador, meses, proveedor, referencia]);

const diasDe = (interval) =>
  uno(`select ((current_date + 14 + $1::interval)::date - current_date) as d`, [interval]);

before(async () => {
  let registrar;
  ({ db, como, filas, uno, registrar } = await crearBase());
  id.ana = await registrar("Ana");
  id.beto = await registrar("Beto");
});

after(async () => { await db?.close(); });

test("la migración de suscripción se puede repetir", async () => {
  await db.exec(readFileSync(
    new URL("../supabase/migrations/0004_suscripcion.sql", import.meta.url), "utf8"));
});

test("al registrarse hay 14 días de prueba y ninguna suscripción", async () => {
  const e = await uno(
    `select (prueba_hasta - current_date) as dias, suscripcion_hasta
     from public.entrenadores where id = $1`, [id.ana]);
  assert.deepEqual(e, { dias: 14, suscripcion_hasta: null });
});

test("el entrenador no puede regalarse días ni acreditarse pagos", async () => {
  await como(id.ana, async () => {
    await assert.rejects(
      db.query(`update public.entrenadores set prueba_hasta = current_date + 999`),
      /permission denied/);
    await assert.rejects(
      db.query(`update public.entrenadores set suscripcion_hasta = current_date + 999`),
      /permission denied/);
    await assert.rejects(
      db.query(`select public.acreditar_suscripcion($1, 3, 1, 'manual', 'truco')`, [id.ana]),
      /permission denied/);
    await assert.rejects(
      db.query(
        `insert into public.suscripcion_pagos
           (entrenador_id, meses, monto, proveedor, referencia, hasta)
         values ($1, 3, 1, 'manual', 'truco', current_date + 90)`, [id.ana]),
      /permission denied/);
  });
  await como(null, async () => {
    await assert.rejects(
      db.query(`select public.acreditar_suscripcion($1, 3, 1, 'manual', 'x')`, [id.ana]),
      /permission denied/);
    await assert.rejects(db.query(`select * from public.suscripcion_pagos`), /permission denied/);
  });
});

test("un pago suma el período a continuación de la prueba", async () => {
  const { dias } = await acreditar(id.ana, 1, "pago-1");
  assert.equal(dias, (await diasDe("1 month")).d);

  const e = await uno(
    `select (suscripcion_hasta - current_date) as dias from public.entrenadores where id = $1`,
    [id.ana]);
  assert.equal(e.dias, dias);
});

test("repetir la misma referencia no acredita dos veces", async () => {
  const primero = await acreditar(id.ana, 1, "pago-1");
  const { n } = await uno(
    `select count(*)::int as n from public.suscripcion_pagos where entrenador_id = $1`, [id.ana]);
  assert.equal(n, 1);
  assert.equal(primero.dias, (await diasDe("1 month")).d);
});

test("un segundo pago se suma al final del período vigente", async () => {
  const { dias } = await acreditar(id.ana, 3, "pago-2");
  assert.equal(dias, (await diasDe("4 months")).d);
});

test("si el acceso ya venció, el período nuevo empieza hoy", async () => {
  await db.query(
    `update public.entrenadores
     set prueba_hasta = current_date - 30, suscripcion_hasta = current_date - 10
     where id = $1`, [id.beto]);
  const { dias } = await acreditar(id.beto, 1, "transferencia 1", "manual");
  const esperado = await uno(
    `select ((current_date + interval '1 month')::date - current_date) as d`);
  assert.equal(dias, esperado.d);
});

test("rechaza entrenadores inexistentes y datos inválidos", async () => {
  await assert.rejects(acreditar(crypto.randomUUID(), 1, "pago-x"), /Entrenador no encontrado/);
  await assert.rejects(acreditar(id.ana, 0, "pago-y"));           // meses fuera de rango
  await assert.rejects(acreditar(id.ana, 1, "pago-z", "paypal")); // proveedor desconocido
  await assert.rejects(acreditar(id.ana, 1, "  "));                // sin referencia
});

test("cada entrenador ve solo sus propios pagos", async () => {
  await como(id.ana, async () => {
    const pagos = await filas(`select referencia from public.suscripcion_pagos order by 1`);
    assert.deepEqual(pagos.map((p) => p.referencia), ["pago-1", "pago-2"]);
    assert.equal((await db.query(`delete from public.suscripcion_pagos`).catch(() => null)), null);
  });
  await como(id.beto, async () => {
    const pagos = await filas(`select referencia from public.suscripcion_pagos`);
    assert.deepEqual(pagos.map((p) => p.referencia), ["transferencia 1"]);
  });
});
