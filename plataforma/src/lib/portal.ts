import { connection } from "next/server";
import { crearClienteAnonimo } from "./supabase/anonimo";
import { SUPABASE_CONFIGURADO } from "./supabase/config";

export type SerieHecha = { repeticiones: number | null; peso_kg: number | null };

export type EjercicioPortal = {
  ejercicio_id: string;
  nombre: string;
  grupo: string | null;
  series: number | null;
  repeticiones: string | null;
  descanso_seg: number | null;
  notas: string | null;
  /** Lo que hizo la última vez, para precompletar el registro. */
  ultimo: SerieHecha[];
};

export type DiaPortal = {
  id: string;
  nombre: string;
  ultima_vez: string | null;
  ejercicios: EjercicioPortal[];
};

export type DatosPortal = {
  alumno: { nombre: string; apellido: string; objetivo: string | null };
  entrenador: { nombre: string; titulo: string | null; telefono: string | null };
  rutina: { nombre: string; descripcion: string | null; dias: DiaPortal[] } | null;
  recientes: { fecha: string; dia: string | null; series: number }[];
  ultimos_7_dias: number;
};

// Formato de los tokens que genera la base: 64 caracteres hexadecimales.
const TOKEN = /^[0-9a-f]{64}$/;
export const esToken = (valor: string) => TOKEN.test(valor);

/** Datos del portal para un token. Devuelve null si el link no es válido
 *  (o fue revocado) y "error" si falló la consulta. */
export async function cargarPortal(token: string): Promise<DatosPortal | null | "error"> {
  await connection();
  if (!esToken(token)) return null;
  if (!SUPABASE_CONFIGURADO) return "error";

  const { data, error } = await crearClienteAnonimo().rpc("portal_datos", {
    p_token: token,
  });
  if (error) return "error";
  return (data as DatosPortal | null) ?? null;
}

/** "3 × 8 por lado" a partir de lo que indicó el entrenador. */
export function resumenIndicado(e: Pick<EjercicioPortal, "series" | "repeticiones">) {
  if (e.series && e.repeticiones) return `${e.series} × ${e.repeticiones}`;
  if (e.series) return `${e.series} series`;
  return e.repeticiones ?? "";
}
