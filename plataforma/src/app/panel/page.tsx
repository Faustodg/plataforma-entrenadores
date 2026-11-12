import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { salir } from "@/app/(auth)/acciones";
import { Boton } from "@/components/ui/boton";
import { Tarjeta } from "@/components/ui/tarjeta";
import { SUPABASE_CONFIGURADO } from "@/lib/supabase/config";
import { crearClienteServidor } from "@/lib/supabase/servidor";
import { MARCA } from "@/lib/marca";

export const metadata: Metadata = { title: "Panel" };

// Parte dinámica: depende de la sesión, por eso se carga dentro de <Suspense>.
async function Bienvenida() {
  if (!SUPABASE_CONFIGURADO) redirect("/ingresar");

  const supabase = await crearClienteServidor();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/ingresar");

  // RLS garantiza que esta consulta solo puede devolver la fila propia.
  const { data: entrenador, error } = await supabase
    .from("entrenadores")
    .select("nombre, email, plan")
    .maybeSingle();

  if (!entrenador) {
    return (
      <Tarjeta className="mt-10">
        <p role="alert" className="font-semibold text-error">
          No pudimos cargar tu perfil.
        </p>
        <p className="mt-1 text-sm text-texto-suave">
          {error
            ? "Hubo un problema al consultar la base de datos. Probá recargar la página."
            : "Tu cuenta existe pero no tiene perfil de entrenador. Escribinos para resolverlo."}
        </p>
      </Tarjeta>
    );
  }

  return (
    <>
      <h1 className="mt-10 text-2xl font-bold">
        Hola{entrenador.nombre ? `, ${entrenador.nombre}` : ""}
      </h1>
      <Tarjeta className="mt-6">
        <p className="font-semibold">Tu cuenta está lista.</p>
        <p className="mt-1 text-sm text-texto-suave">
          Ingresaste como {entrenador.email}. La carga de alumnos y rutinas
          todavía está en construcción.
        </p>
      </Tarjeta>
    </>
  );
}

function Cargando() {
  return (
    <div role="status" aria-label="Cargando" className="mt-10 animate-pulse">
      <div className="h-8 w-48 rounded-md bg-superficie-alta" />
      <div className="mt-6 h-24 rounded-lg bg-superficie" />
    </div>
  );
}

export default function PaginaPanel() {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6">
      <header className="flex items-center justify-between gap-4">
        <span className="font-display text-xl font-extrabold">{MARCA.nombre}</span>
        <form action={salir}>
          <Boton type="submit" variante="fantasma" tamano="chico">
            Salir
          </Boton>
        </form>
      </header>
      <Suspense fallback={<Cargando />}>
        <Bienvenida />
      </Suspense>
    </main>
  );
}
