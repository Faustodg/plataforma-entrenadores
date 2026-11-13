"use server";

import { refresh, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { ESTADOS, esUuid, type EstadoAlumno } from "@/lib/alumnos";
import { requerirEntrenador } from "@/lib/sesion";

type Campos = "nombre" | "apellido" | "email" | "telefono" | "fecha_nacimiento";

export type EstadoFormulario = {
  /** Error general (por ejemplo, falla de la base). */
  error?: string;
  /** Errores por campo. */
  errores?: Partial<Record<Campos, string>>;
  /** Lo que el usuario escribió, para no perderlo al mostrar errores. */
  valores?: Record<string, string>;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ERROR_BASE = "No pudimos guardar los cambios. Intentá de nuevo en un momento.";

/** Lee y valida el formulario. La base repite las validaciones críticas
 *  (constraints), esto es para dar mensajes claros. */
function leerAlumno(datos: FormData) {
  const texto = (campo: string, max: number) =>
    String(datos.get(campo) ?? "").trim().slice(0, max);

  const valores = {
    nombre: texto("nombre", 80),
    apellido: texto("apellido", 80),
    email: texto("email", 120).toLowerCase(),
    telefono: texto("telefono", 30),
    fecha_nacimiento: texto("fecha_nacimiento", 10),
    objetivo: texto("objetivo", 500),
    notas: texto("notas", 2000),
  };

  const errores: EstadoFormulario["errores"] = {};
  if (!valores.nombre) errores.nombre = "Ingresá el nombre.";
  if (valores.email && !EMAIL.test(valores.email)) {
    errores.email = "Ingresá un email válido o dejalo vacío.";
  }
  if (valores.telefono && valores.telefono.replace(/\D/g, "").length < 8) {
    errores.telefono = "El teléfono parece incompleto.";
  }
  if (valores.fecha_nacimiento) {
    const fecha = new Date(`${valores.fecha_nacimiento}T00:00:00Z`);
    const valida =
      FECHA.test(valores.fecha_nacimiento) &&
      !Number.isNaN(fecha.getTime()) &&
      fecha.getUTCFullYear() >= 1900 &&
      fecha.getTime() <= Date.now();
    if (!valida) errores.fecha_nacimiento = "Ingresá una fecha válida.";
  }

  const fila = {
    nombre: valores.nombre,
    apellido: valores.apellido,
    email: valores.email || null,
    telefono: valores.telefono || null,
    fecha_nacimiento: valores.fecha_nacimiento || null,
    objetivo: valores.objetivo || null,
    notas: valores.notas || null,
  };

  return { valores, errores, fila, valido: Object.keys(errores).length === 0 };
}

export async function crearAlumno(
  _previo: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const { supabase } = await requerirEntrenador();
  const { valores, errores, fila, valido } = leerAlumno(datos);
  if (!valido) return { errores, valores };

  // entrenador_id lo completa la base con el usuario de la sesión.
  const { data, error } = await supabase
    .from("alumnos")
    .insert(fila)
    .select("id")
    .single();
  if (error) return { error: ERROR_BASE, valores };

  revalidatePath("/panel", "layout");
  redirect(`/panel/alumnos/${data.id}`);
}

export async function actualizarAlumno(
  id: string,
  _previo: EstadoFormulario,
  datos: FormData,
): Promise<EstadoFormulario> {
  const { supabase } = await requerirEntrenador();
  const { valores, errores, fila, valido } = leerAlumno(datos);
  if (!valido) return { errores, valores };
  if (!esUuid(id)) return { error: ERROR_BASE, valores };

  // RLS limita el update a alumnos propios; si no afecta filas, no era suyo.
  const { data, error } = await supabase
    .from("alumnos")
    .update(fila)
    .eq("id", id)
    .select("id");
  if (error || data.length === 0) return { error: ERROR_BASE, valores };

  revalidatePath("/panel", "layout");
  redirect(`/panel/alumnos/${id}`);
}

/** Anula el link actual del alumno y genera uno nuevo. */
export async function regenerarAcceso(id: string) {
  const { supabase } = await requerirEntrenador();
  if (!esUuid(id)) return;

  await supabase.rpc("generar_acceso_alumno", { p_alumno_id: id });
  refresh();
}

export async function cambiarEstado(id: string, estado: EstadoAlumno) {
  const { supabase } = await requerirEntrenador();
  if (!esUuid(id) || !ESTADOS.includes(estado)) return;

  await supabase.from("alumnos").update({ estado }).eq("id", id);
  revalidatePath("/panel", "layout");
  refresh();
}
