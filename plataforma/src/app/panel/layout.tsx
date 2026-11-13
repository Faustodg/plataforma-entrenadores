import Link from "next/link";
import { Suspense } from "react";
import { salir } from "@/app/(auth)/acciones";
import { Boton } from "@/components/ui/boton";
import { MARCA } from "@/lib/marca";
import { AvisoSuscripcion } from "./aviso-suscripcion";
import { NavPanel } from "./nav-panel";

// Marco común del panel. Es estático: la verificación de sesión y los datos
// se resuelven en cada página (ver requerirEntrenador).
export default function LayoutPanel({ children }: LayoutProps<"/panel">) {
  return (
    <>
      <header className="border-b border-borde print:hidden">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/panel" className="font-display text-xl font-extrabold">
              {MARCA.nombre}
            </Link>
            {/* Lee la URL actual, por eso va en <Suspense>. */}
            <Suspense>
              <NavPanel variante="superior" />
            </Suspense>
          </div>
          <form action={salir}>
            <Boton type="submit" variante="fantasma" tamano="chico">
              Salir
            </Boton>
          </form>
        </div>
      </header>

      {/* Depende de la sesión: se resuelve aparte, sin frenar la página. */}
      <Suspense>
        <AvisoSuscripcion />
      </Suspense>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-6 pb-24 sm:px-6 sm:pb-10 print:max-w-none print:p-0">
        {children}
      </main>

      <Suspense>
        <NavPanel variante="inferior" />
      </Suspense>
    </>
  );
}
