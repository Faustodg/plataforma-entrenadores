import { createClient } from "@supabase/supabase-js";
import { SUPABASE_CLAVE, SUPABASE_URL } from "./config";

/** Cliente de Supabase sin sesión, para el portal del alumno. Solo puede
 *  llamar a las funciones portal_*, que validan el token del alumno; no tiene
 *  acceso a ninguna tabla. */
export function crearClienteAnonimo() {
  return createClient(SUPABASE_URL, SUPABASE_CLAVE, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
