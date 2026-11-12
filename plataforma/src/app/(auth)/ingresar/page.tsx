import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormularioAuth } from "../formulario-auth";

export const metadata: Metadata = { title: "Ingresar" };

type Parametros = PageProps<"/ingresar">["searchParams"];

// Lee la URL, así que va dentro de <Suspense>: el resto de la página se
// sirve de inmediato como contenido estático.
async function AvisoEnlace({ searchParams }: { searchParams: Parametros }) {
  const { error } = await searchParams;
  if (error !== "enlace") return null;

  return (
    <p role="alert" className="mb-4 rounded-md bg-error-suave p-3 text-sm text-error">
      El enlace no es válido o ya venció. Ingresá con tu email y contraseña.
    </p>
  );
}

export default function PaginaIngresar({ searchParams }: PageProps<"/ingresar">) {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Ingresá a tu cuenta</h1>
      <Suspense>
        <AvisoEnlace searchParams={searchParams} />
      </Suspense>
      <FormularioAuth modo="ingreso" />
      <p className="mt-6 text-sm text-texto-suave">
        ¿No tenés cuenta?{" "}
        <Link href="/registro" className="font-semibold text-texto underline">
          Crear cuenta
        </Link>
      </p>
    </>
  );
}
