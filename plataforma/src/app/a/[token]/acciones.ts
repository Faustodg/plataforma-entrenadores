"use server";

import { redirect } from "next/navigation";
import { esUuid } from "@/lib/alumnos";
import { esToken } from "@/lib/portal";
import { crearClienteAnonimo } from "@/lib/supabase/anonimo";
import { SUPABASE_CONFIGURADO } from "@/lib/supabase/config";

export type SerieRegistrada = {
  ejercicio_id: string;
  numero_serie: number;
  repeticiones: number | null;
  peso_kg: number | null;
};

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function numero(valor: unknown, max: number, decimales: number) {
  if (valor === null || valor === undefined || valor === "") return null;
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0 || n > max) return null;
  const factor = 10 ** decimales;
  return Math.round(n * factor) / factor;
}

/** Registra el entrenamiento de un día. No hay sesión: la autorización es el
 *  token del link, que la base valida junto con el día y los ejercicios. */
export async function registrarEntrenamiento(
  token: string,
  diaId: string,
  entrada: { series: SerieRegistrada[]; notas: string; fecha: string },
): Promise<{ error: string }> {
  const ERROR = "No pudimos guardar el entrenamiento. Revisá tu conexión y probá de nuevo.";
  if (!SUPABASE_CONFIGURADO || !esToken(token) || !esUuid(diaId)) return { error: ERROR };

  // No se confía en lo que manda el navegador: se reconstruye campo a campo.
  if (!Array.isArray(entrada?.series) || entrada.series.length > 300) {
    return { error: ERROR };
  }
  const series = [];
  for (const s of entrada.series) {
    const orden = Math.round(Number(s?.numero_serie));
    if (!esUuid(String(s?.ejercicio_id)) || !(orden >= 1 && orden <= 50)) {
      return { error: ERROR };
    }
    series.push({
      ejercicio_id: s.ejercicio_id,
      numero_serie: orden,
      repeticiones: numero(s.repeticiones, 1000, 0),
      peso_kg: numero(s.peso_kg, 1000, 2),
    });
  }
  if (series.length === 0) {
    return { error: "Marcá al menos un ejercicio como hecho." };
  }

  const { error } = await crearClienteAnonimo().rpc("portal_registrar_entrenamiento", {
    p_token: token,
    p_dia_id: diaId,
    p_series: series,
    p_notas: String(entrada.notas ?? "").slice(0, 500),
    p_fecha: FECHA.test(entrada.fecha) ? entrada.fecha : null,
  });
  if (error) {
    return {
      error:
        error.code === "28000" || error.code === "P0002"
          ? "Este link o esta rutina ya no están activos. Volvé al inicio y probá de nuevo."
          : ERROR,
    };
  }

  redirect(`/a/${token}?ok=1`);
}
