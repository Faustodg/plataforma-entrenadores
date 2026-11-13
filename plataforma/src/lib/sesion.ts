import { redirect } from "next/navigation";
import { connection } from "next/server";
import { SUPABASE_CONFIGURADO } from "./supabase/config";
import { crearClienteServidor } from "./supabase/servidor";
import { estadoSuscripcion, type Suscripcion } from "./suscripcion";

/** Verifica la sesión y devuelve el cliente de Supabase del entrenador.
 *  Toda página y toda acción del panel empieza llamando a esta función: si no
 *  hay sesión válida, redirige a /ingresar. Las consultas hechas con el
 *  cliente devuelto pasan por RLS, así que solo alcanzan datos propios.
 *
 *  Si la prueba gratis o la suscripción vencieron, redirige a la pantalla de
 *  suscripción. Las pocas pantallas que deben seguir disponibles en ese caso
 *  (suscripción y perfil) pasan `permitirVencida`. */
export async function requerirEntrenador(opciones?: { permitirVencida?: boolean }) {
  // Marca el render como dinámico: depende del request, no se prerenderiza.
  await connection();
  if (!SUPABASE_CONFIGURADO) redirect("/ingresar");

  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/ingresar");

  const { data, error } = await supabase
    .from("entrenadores")
    .select("prueba_hasta, suscripcion_hasta")
    .maybeSingle();

  // Si la consulta falla (un corte momentáneo, o la base todavía sin estas
  // columnas) no se bloquea a nadie: el estado queda como desconocido.
  const suscripcion: Suscripcion | null =
    error || !data ? null : estadoSuscripcion(data);

  if (suscripcion?.tipo === "vencida" && !opciones?.permitirVencida) {
    redirect("/panel/suscripcion");
  }

  return { supabase, usuario: user, suscripcion };
}
