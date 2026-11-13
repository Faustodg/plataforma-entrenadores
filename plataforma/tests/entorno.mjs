// Base de datos de prueba: un PostgreSQL real en memoria (PGlite) con una
// réplica mínima de lo que Supabase trae de fábrica y todas las migraciones.
import { readFileSync, readdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { PGlite } from "@electric-sql/pglite";

const dirMigraciones = join(
  dirname(fileURLToPath(import.meta.url)), "..", "supabase", "migrations");

// Roles, auth.users, auth.uid() y los permisos por defecto de Supabase
// (deliberadamente amplios: las migraciones tienen que cerrarlos).
const ENTORNO_SUPABASE = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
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

export async function crearBase() {
  const db = new PGlite();
  await db.exec(ENTORNO_SUPABASE);
  for (const archivo of readdirSync(dirMigraciones).sort()) {
    await db.exec(readFileSync(join(dirMigraciones, archivo), "utf8"));
  }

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

  async function registrar(nombre) {
    const { id } = await uno(
      `insert into auth.users (email, raw_user_meta_data)
       values ($1, $2) returning id`,
      [`${nombre.toLowerCase()}@test.dev`, JSON.stringify({ nombre })]);
    return id;
  }

  return { db, como, filas, uno, registrar };
}
