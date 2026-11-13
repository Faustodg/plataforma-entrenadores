import Link from "next/link";
import { Suspense } from "react";
import { HojaRutina } from "@/components/hoja-rutina";
import { BotonImprimir } from "@/components/ui/boton-imprimir";
import { nombreCompleto } from "@/lib/alumnos";
import { cargarPortal } from "@/lib/portal";
import { GRUPO_OTROS } from "@/lib/rutinas";
import { CargandoPortal, PortalNoDisponible } from "../estados";

async function Contenido({ params }: PageProps<"/a/[token]/hoja">) {
  const { token } = await params;

  const datos = await cargarPortal(token);
  if (datos === null || (datos !== "error" && !datos.rutina)) {
    return <PortalNoDisponible motivo="invalido" />;
  }
  if (datos === "error") return <PortalNoDisponible motivo="error" />;
  const rutina = datos.rutina!;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href={`/a/${token}`} className="text-sm text-texto-suave hover:text-texto">
          ← Volver
        </Link>
        <BotonImprimir>Descargar PDF</BotonImprimir>
      </div>

      <HojaRutina
        entrenador={datos.entrenador}
        rutina={{ nombre: rutina.nombre, descripcion: rutina.descripcion }}
        alumno={nombreCompleto(datos.alumno)}
        dias={rutina.dias.map((dia) => ({
          nombre: dia.nombre,
          filas: dia.ejercicios.map((e) => ({
            grupo: e.grupo ?? GRUPO_OTROS,
            ejercicio: e.nombre,
            series: e.series,
            repeticiones: e.repeticiones ?? "",
            descanso_seg: e.descanso_seg,
            notas: e.notas ?? "",
          })),
        }))}
      />
    </>
  );
}

export default function PaginaHojaPortal(props: Parameters<typeof Contenido>[0]) {
  return (
    <Suspense fallback={<CargandoPortal />}>
      <Contenido {...props} />
    </Suspense>
  );
}
