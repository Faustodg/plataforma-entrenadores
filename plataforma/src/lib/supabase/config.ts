// Datos públicos del proyecto de Supabase. La clave "anon" (o "publishable")
// está pensada para viajar al navegador: lo que protege los datos son las
// reglas RLS de la base, no esta clave.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_CLAVE = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const SUPABASE_CONFIGURADO = SUPABASE_URL !== "" && SUPABASE_CLAVE !== "";
