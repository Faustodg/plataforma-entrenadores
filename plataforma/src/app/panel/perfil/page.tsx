import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import CargandoPanel from "@/app/panel/loading";
import { Tarjeta } from "@/components/ui/tarjeta";
import { requerirEntrenador } from "@/lib/sesion";
import { FormularioPerfil } from "./formulario-perfil";

export const metadata: Metadata = { title: "Perfil" };

async function Contenido() {
  const { supabase } = await requerirEntrenador({ permitirVencida: true });
  const { data, error } = await supabase
    .from("entrenadores")
    .select("nombre, titulo, telefono, email")
    .maybeSingle();

  if (error || !data) {
    return (
      <Tarjeta>
        <p role="alert" className="font-semibold text-error">
          No pudimos cargar tu perfil.
        </p>
        <p className="mt-1 text-sm text-texto-suave">Probá recargar la página.</p>
      </Tarjeta>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Tu perfil</h1>
      <p className="mt-1 mb-6 text-sm text-texto-suave">
        Cuenta: {data.email} ·{" "}
        <Link href="/panel/suscripcion" className="font-semibold text-texto underline">
          Tu suscripción
        </Link>
      </p>
      <FormularioPerfil
        inicial={{
          nombre: data.nombre ?? "",
          titulo: data.titulo ?? "",
          telefono: data.telefono ?? "",
        }}
      />
    </>
  );
}

// Los datos dependen de la sesión: se cargan dentro de <Suspense> para que el
// marco de la página aparezca de inmediato.
export default function PaginaPerfil() {
  return (
    <Suspense fallback={<CargandoPanel />}>
      <Contenido />
    </Suspense>
  );
}
