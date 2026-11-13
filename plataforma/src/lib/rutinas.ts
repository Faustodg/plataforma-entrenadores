import type { SupabaseClient } from "@supabase/supabase-js";

export type Ejercicio = {
  id: string;
  nombre: string;
  grupo_muscular: string | null;
  /** true si lo creó el entrenador; false si es de la biblioteca general. */
  propio: boolean;
};

export type EjercicioDeRutina = {
  /** Ausente en los que todavía no se guardaron. */
  id?: string;
  ejercicio_id: string;
  series: number | null;
  repeticiones: string;
  descanso_seg: number | null;
  carga_sugerida: string;
  indicaciones: string;
};

export type DiaDeRutina = {
  id?: string;
  nombre: string;
  ejercicios: EjercicioDeRutina[];
};

export type Rutina = {
  id: string;
  nombre: string;
  descripcion: string | null;
  estado: "activa" | "archivada";
  alumno_id: string | null;
  fecha_inicio: string | null;
};

export const COLUMNAS_RUTINA =
  "id, nombre, descripcion, estado, alumno_id, fecha_inicio";

/** Grupos musculares en el orden en que se ofrecen al armar una rutina. */
export const GRUPOS = [
  "Movilidad", "Core", "Glúteos", "Piernas", "Cuádriceps", "Isquiotibiales",
  "Aductores", "Gemelos", "Pecho", "Espalda", "Hombros", "Bíceps", "Tríceps",
  "Cardio", "Cuerpo completo",
] as const;
/** Grupo que se muestra para ejercicios propios sin grupo asignado. */
export const GRUPO_OTROS = "Otros";

export const MAX_DIAS = 14;
export const MAX_EJERCICIOS_POR_DIA = 40;

/** Días y ejercicios de una rutina, en orden. Devuelve null si falla la
 *  consulta. Usa dos consultas simples en lugar de un join anidado. */
export async function cargarDias(
  supabase: SupabaseClient,
  rutinaId: string,
): Promise<DiaDeRutina[] | null> {
  const dias = await supabase
    .from("rutina_dias")
    .select("id, nombre")
    .eq("rutina_id", rutinaId)
    .order("orden");
  if (dias.error) return null;
  if (dias.data.length === 0) return [];

  const ejercicios = await supabase
    .from("rutina_ejercicios")
    .select(
      "id, dia_id, ejercicio_id, series, repeticiones, descanso_seg, carga_sugerida, indicaciones",
    )
    .in(
      "dia_id",
      dias.data.map((d) => d.id),
    )
    .order("orden");
  if (ejercicios.error) return null;

  return dias.data.map((dia) => ({
    id: dia.id as string,
    nombre: dia.nombre as string,
    ejercicios: ejercicios.data
      .filter((e) => e.dia_id === dia.id)
      .map((e) => ({
        id: e.id as string,
        ejercicio_id: e.ejercicio_id as string,
        series: e.series as number | null,
        repeticiones: (e.repeticiones as string | null) ?? "",
        descanso_seg: e.descanso_seg as number | null,
        carga_sugerida: (e.carga_sugerida as string | null) ?? "",
        indicaciones: (e.indicaciones as string | null) ?? "",
      })),
  }));
}

/** Biblioteca visible para el entrenador: ejercicios generales y propios. */
export async function cargarEjercicios(
  supabase: SupabaseClient,
): Promise<Ejercicio[] | null> {
  const { data, error } = await supabase
    .from("ejercicios")
    .select("id, nombre, grupo_muscular, entrenador_id")
    .order("nombre");
  if (error) return null;
  return data.map((e) => ({
    id: e.id as string,
    nombre: e.nombre as string,
    grupo_muscular: e.grupo_muscular as string | null,
    propio: e.entrenador_id !== null,
  }));
}
