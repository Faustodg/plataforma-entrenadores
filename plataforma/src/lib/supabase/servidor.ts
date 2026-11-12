import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_CLAVE, SUPABASE_URL } from "./config";

/** Cliente de Supabase para Server Components, Server Actions y Route
 *  Handlers. Actúa con la sesión del usuario (cookies), así que todas las
 *  consultas pasan por las reglas RLS. Crear uno nuevo en cada request. */
export async function crearClienteServidor() {
  const almacen = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_CLAVE, {
    cookies: {
      getAll: () => almacen.getAll(),
      setAll(lista) {
        try {
          for (const { name, value, options } of lista) {
            almacen.set(name, value, options);
          }
        } catch {
          // En un Server Component no se pueden escribir cookies. No es un
          // problema: el proxy renueva la sesión en cada navegación.
        }
      },
    },
  });
}
