"use server";

import { revalidatePath } from "next/cache";
import { requerirEntrenador } from "@/lib/sesion";

export type EstadoPerfil = {
  error?: string;
  aviso?: string;
  valores?: { nombre: string; titulo: string; telefono: string };
};

export async function guardarPerfil(
  _previo: EstadoPerfil,
  datos: FormData,
): Promise<EstadoPerfil> {
  const { supabase, usuario } = await requerirEntrenador({ permitirVencida: true });

  const texto = (campo: string, max: number) =>
    String(datos.get(campo) ?? "").trim().slice(0, max);
  const valores = {
    nombre: texto("nombre", 80),
    titulo: texto("titulo", 120),
    telefono: texto("telefono", 30),
  };

  if (!valores.nombre) return { error: "Ingresá tu nombre.", valores };
  if (valores.telefono && valores.telefono.replace(/\D/g, "").length < 8) {
    return { error: "El teléfono parece incompleto.", valores };
  }

  const { data, error } = await supabase
    .from("entrenadores")
    .update({
      nombre: valores.nombre,
      titulo: valores.titulo || null,
      telefono: valores.telefono || null,
    })
    .eq("id", usuario.id)
    .select("id");
  if (error || data.length === 0) {
    return { error: "No pudimos guardar los cambios. Intentá de nuevo.", valores };
  }

  revalidatePath("/panel", "layout");
  return { aviso: "Perfil guardado.", valores };
}
