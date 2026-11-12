import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_CONFIGURADO } from "@/lib/supabase/config";
import { crearClienteServidor } from "@/lib/supabase/servidor";

// Destino del enlace de confirmación que llega por email: canjea el código
// por una sesión. El destino final es fijo (sin parámetro "next") para que el
// enlace no pueda usarse para redirigir a otro sitio.
export async function GET(request: NextRequest) {
  const codigo = request.nextUrl.searchParams.get("code");

  if (codigo && SUPABASE_CONFIGURADO) {
    const supabase = await crearClienteServidor();
    const { error } = await supabase.auth.exchangeCodeForSession(codigo);
    if (!error) return NextResponse.redirect(new URL("/panel", request.url));
  }

  return NextResponse.redirect(new URL("/ingresar?error=enlace", request.url));
}
