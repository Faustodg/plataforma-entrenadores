import Link from "next/link";
import { Suspense } from "react";
import { cargarPortal } from "@/lib/portal";
import { CargandoPortal, PortalNoDisponible } from "../../estados";
import { RegistroDia } from "./registro-dia";

async function Contenido({ params }: PageProps<"/a/[token]/dia/[dia]">) {
  const { token, dia: diaId } = await params;

  const datos = await cargarPortal(token);
  if (datos === "error") return <PortalNoDisponible motivo="error" />;
  const posicion = datos?.rutina?.dias.findIndex((d) => d.id === diaId) ?? -1;
  if (!datos?.rutina || posicion < 0) return <PortalNoDisponible motivo="invalido" />;
  const dia = datos.rutina.dias[posicion];

  return (
    <>
      <Link href={`/a/${token}`} className="text-sm text-texto-suave hover:text-texto">
        ← Volver
      </Link>
      <h1 className="mt-3 text-2xl font-bold">{dia.nombre || `Día ${posicion + 1}`}</h1>
      <p className="mt-1 mb-5 text-sm text-texto-suave">
        {dia.ultima_vez
          ? "Ya está cargado lo que hiciste la última vez. Cambiá solo lo que fue distinto."
          : "Completá lo que hiciste en cada serie. Los kilos son opcionales."}
      </p>

      {/* key: si cambia de día, el formulario arranca de cero. */}
      <RegistroDia key={dia.id} token={token} diaId={dia.id} ejercicios={dia.ejercicios} />
    </>
  );
}

export default function PaginaDia(props: Parameters<typeof Contenido>[0]) {
  return (
    <Suspense fallback={<CargandoPortal />}>
      <Contenido {...props} />
    </Suspense>
  );
}
