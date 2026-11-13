import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SUPABASE_CONFIGURADO } from "./supabase/config";
import { crearClienteServidor } from "./supabase/servidor";

/** Verifica la sesión y devuelve el cliente de Supabase del entrenador.
 *  Toda página y toda acción del panel empieza llamando a esta función: si no
 *  hay sesión válida, redirige a /ingresar. Las consultas hechas con el
 *  cliente devuelto pasan por RLS, así que solo alcanzan datos propios. */
export async function requerirEntrenador() {
  // Marca el render como dinámico: depende del request, no se prerenderiza.
  await connection();
  if (!SUPABASE_CONFIGURADO) redirect("/ingresar");

  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/ingresar");

  return { supabase, usuario: user };
}
