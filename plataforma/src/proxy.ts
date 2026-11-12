import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_CLAVE, SUPABASE_CONFIGURADO, SUPABASE_URL } from "@/lib/supabase/config";

// Renueva la sesión y hace las redirecciones básicas. Es una primera barrera
// de comodidad: cada página y cada acción vuelve a verificar al usuario, y la
// base aplica RLS de todos modos.
export async function proxy(request: NextRequest) {
  if (!SUPABASE_CONFIGURADO) return NextResponse.next();

  let respuesta = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_CLAVE, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(lista, encabezados) {
        for (const { name, value } of lista) request.cookies.set(name, value);
        respuesta = NextResponse.next({ request });
        for (const { name, value, options } of lista) {
          respuesta.cookies.set(name, value, options);
        }
        for (const [clave, valor] of Object.entries(encabezados)) {
          respuesta.headers.set(clave, valor);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const ruta = request.nextUrl.pathname;
  const destino =
    !user && ruta.startsWith("/panel")
      ? "/ingresar"
      : user && (ruta === "/ingresar" || ruta === "/registro")
        ? "/panel"
        : null;

  if (!destino) return respuesta;

  // Al redirigir se conservan las cookies de sesión recién renovadas.
  const redireccion = NextResponse.redirect(new URL(destino, request.url));
  for (const cookie of respuesta.cookies.getAll()) redireccion.cookies.set(cookie);
  return redireccion;
}

export const config = {
  matcher: ["/panel/:path*", "/ingresar", "/registro"],
};
