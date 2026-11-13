"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SECCIONES = [
  { href: "/panel", texto: "Inicio" },
  { href: "/panel/alumnos", texto: "Alumnos" },
  { href: "/panel/rutinas", texto: "Rutinas" },
  { href: "/panel/perfil", texto: "Perfil" },
] as const;

/** Navegación del panel: barra inferior en celular (al alcance del pulgar) y
 *  enlaces en el encabezado en pantallas grandes. */
export function NavPanel({ variante }: { variante: "superior" | "inferior" }) {
  const ruta = usePathname();
  const activa = (href: string) =>
    href === "/panel" ? ruta === "/panel" : ruta.startsWith(href);

  if (variante === "superior") {
    return (
      <nav aria-label="Secciones" className="hidden gap-1 sm:flex">
        {SECCIONES.map(({ href, texto }) => (
          <Link
            key={href}
            href={href}
            aria-current={activa(href) ? "page" : undefined}
            className={`rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
              activa(href)
                ? "bg-superficie-alta text-texto"
                : "text-texto-suave hover:text-texto"
            }`}
          >
            {texto}
          </Link>
        ))}
      </nav>
    );
  }

  return (
    <nav
      aria-label="Secciones"
      className="fixed inset-x-0 bottom-0 z-10 flex border-t border-borde bg-superficie pb-[env(safe-area-inset-bottom)] sm:hidden print:hidden"
    >
      {SECCIONES.map(({ href, texto }) => (
        <Link
          key={href}
          href={href}
          aria-current={activa(href) ? "page" : undefined}
          className={`flex min-h-14 flex-1 items-center justify-center text-sm font-semibold ${
            activa(href) ? "text-primario" : "text-texto-suave"
          }`}
        >
          {texto}
        </Link>
      ))}
    </nav>
  );
}
