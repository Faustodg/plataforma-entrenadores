"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { esUuid } from "@/lib/alumnos";
import {
  cargarDias,
  GRUPO_OTROS,
  MAX_DIAS,
  MAX_EJERCICIOS_POR_DIA,
  type DiaDeRutina,
  type Ejercicio,
} from "@/lib/rutinas";
import { requerirEntrenador } from "@/lib/sesion";

const ERROR_BASE = "No pudimos guardar los cambios. Intentá de nuevo en un momento.";

const recortar = (valor: unknown, max: number) =>
  String(valor ?? "").trim().slice(0, max);

function entero(valor: unknown, min: number, max: number) {
  if (valor === null || valor === undefined || valor === "") return null;
  const n = Math.round(Number(valor));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
}

// ---------- Crear --------------------------------------------------------

export type EstadoNuevaRutina = {
  error?: string;
  valores?: { nombre: string; alumno: string; base: string };
};

/** Crea una rutina vacía o a partir de una plantilla, como plantilla o
 *  asignada a un alumno, y abre el editor. */
export async function crearRutina(
  _previo: EstadoNuevaRutina,
  datos: FormData,
): Promise<EstadoNuevaRutina> {
  const { supabase } = await requerirEntrenador();

  const valores = {
    nombre: recortar(datos.get("nombre"), 80),
    alumno: recortar(datos.get("alumno"), 36),
    base: recortar(datos.get("base"), 36),
  };
  const alumnoId = esUuid(valores.alumno) ? valores.alumno : null;
  const baseId = esUuid(valores.base) ? valores.base : null;

  if (!valores.nombre && !baseId) {
    return { error: "Poné un nombre para la rutina.", valores };
  }

  let nuevaId: string;
  if (baseId) {
    const { data, error } = await supabase.rpc("duplicar_rutina", {
      p_rutina_id: baseId,
      p_alumno_id: alumnoId,
      p_nombre: valores.nombre || null,
    });
    if (error || !data) return { error: ERROR_BASE, valores };
    nuevaId = data as string;
  } else {
    // Cada alumno tiene una sola rutina activa: la anterior se archiva.
    if (alumnoId) {
      const archivar = await supabase
        .from("rutinas")
        .update({ estado: "archivada" })
        .eq("alumno_id", alumnoId)
        .eq("estado", "activa");
      if (archivar.error) return { error: ERROR_BASE, valores };
    }
    const { data, error } = await supabase
      .from("rutinas")
      .insert({
        nombre: valores.nombre,
        alumno_id: alumnoId,
        fecha_inicio: alumnoId ? new Date().toISOString().slice(0, 10) : null,
      })
      .select("id")
      .single();
    if (error) return { error: ERROR_BASE, valores };
    nuevaId = data.id as string;
  }

  revalidatePath("/panel", "layout");
  redirect(`/panel/rutinas/${nuevaId}`);
}

// ---------- Guardar el editor --------------------------------------------

export type ResultadoGuardar = { error: string } | { dias: DiaDeRutina[] };

/** Guarda la rutina completa tal como está en el editor. Devuelve los días
 *  ya guardados (con sus ids) para que el editor quede sincronizado. */
export async function guardarRutina(
  rutinaId: string,
  entrada: { nombre: string; descripcion: string; dias: DiaDeRutina[] },
): Promise<ResultadoGuardar> {
  const { supabase } = await requerirEntrenador();
  if (!esUuid(rutinaId)) return { error: ERROR_BASE };

  // No se confía en lo que manda el navegador: se reconstruye campo a campo.
  const nombre = recortar(entrada?.nombre, 80);
  if (!nombre) return { error: "La rutina necesita un nombre." };
  if (!Array.isArray(entrada.dias) || entrada.dias.length > MAX_DIAS) {
    return { error: `Una rutina admite hasta ${MAX_DIAS} días.` };
  }

  const dias = [];
  for (const dia of entrada.dias) {
    const ejercicios = Array.isArray(dia?.ejercicios) ? dia.ejercicios : [];
    if (ejercicios.length > MAX_EJERCICIOS_POR_DIA) {
      return { error: `Un día admite hasta ${MAX_EJERCICIOS_POR_DIA} ejercicios.` };
    }
    if (ejercicios.some((e) => !esUuid(String(e?.ejercicio_id)))) {
      return { error: ERROR_BASE };
    }
    dias.push({
      ...(esUuid(String(dia.id)) ? { id: dia.id } : {}),
      nombre: recortar(dia.nombre, 60),
      ejercicios: ejercicios.map((e) => ({
        ...(esUuid(String(e.id)) ? { id: e.id } : {}),
        ejercicio_id: e.ejercicio_id,
        series: entero(e.series, 1, 50),
        repeticiones: recortar(e.repeticiones, 40),
        descanso_seg: entero(e.descanso_seg, 0, 3600),
        carga_sugerida: recortar(e.carga_sugerida, 40),
        indicaciones: recortar(e.indicaciones, 300),
      })),
    });
  }

  const { error } = await supabase.rpc("guardar_rutina", {
    p_rutina_id: rutinaId,
    p_nombre: nombre,
    p_descripcion: recortar(entrada.descripcion, 500),
    p_dias: dias,
  });
  if (error) return { error: ERROR_BASE };

  const guardados = await cargarDias(supabase, rutinaId);
  if (!guardados) return { error: "Se guardó, pero no pudimos recargar la rutina. Actualizá la página." };

  revalidatePath("/panel", "layout");
  return { dias: guardados };
}

// ---------- Ejercicio propio ---------------------------------------------

export async function crearEjercicio(
  nombreCrudo: string,
  grupoCrudo: string,
): Promise<{ error: string } | { ejercicio: Ejercicio }> {
  const { supabase } = await requerirEntrenador();
  const nombre = recortar(nombreCrudo, 80);
  const grupo = recortar(grupoCrudo, 40);
  if (!nombre) return { error: "Escribí el nombre del ejercicio." };

  const { data, error } = await supabase
    .from("ejercicios")
    .insert({
      nombre,
      grupo_muscular: grupo && grupo !== GRUPO_OTROS ? grupo : null,
    })
    .select("id, nombre, grupo_muscular")
    .single();
  if (error) return { error: "No pudimos crear el ejercicio. Intentá de nuevo." };

  return {
    ejercicio: {
      id: data.id as string,
      nombre: data.nombre as string,
      grupo_muscular: data.grupo_muscular as string | null,
      propio: true,
    },
  };
}

// ---------- Acciones sobre una rutina existente --------------------------

/** Copia la rutina: como plantilla, o asignada al alumno elegido. */
export async function copiarRutina(rutinaId: string, datos: FormData) {
  const { supabase } = await requerirEntrenador();
  if (!esUuid(rutinaId)) return;

  const alumno = recortar(datos.get("alumno"), 36);
  const { data, error } = await supabase.rpc("duplicar_rutina", {
    p_rutina_id: rutinaId,
    p_alumno_id: esUuid(alumno) ? alumno : null,
    p_nombre: null,
  });
  if (error || !data) return;

  revalidatePath("/panel", "layout");
  redirect(`/panel/rutinas/${data as string}`);
}

export async function cambiarEstadoRutina(
  rutinaId: string,
  estado: "activa" | "archivada",
) {
  const { supabase } = await requerirEntrenador();
  if (!esUuid(rutinaId) || !["activa", "archivada"].includes(estado)) return;

  // Al reactivar la rutina de un alumno, se archiva la que tuviera activa.
  if (estado === "activa") {
    const { data } = await supabase
      .from("rutinas")
      .select("alumno_id")
      .eq("id", rutinaId)
      .maybeSingle();
    if (data?.alumno_id) {
      await supabase
        .from("rutinas")
        .update({ estado: "archivada" })
        .eq("alumno_id", data.alumno_id)
        .eq("estado", "activa");
    }
  }

  await supabase.from("rutinas").update({ estado }).eq("id", rutinaId);
  revalidatePath("/panel", "layout");
  refresh();
}

export async function eliminarRutina(rutinaId: string) {
  const { supabase } = await requerirEntrenador();
  if (!esUuid(rutinaId)) return;

  const { error } = await supabase.from("rutinas").delete().eq("id", rutinaId);
  if (error) return;

  revalidatePath("/panel", "layout");
  redirect("/panel/rutinas");
}
