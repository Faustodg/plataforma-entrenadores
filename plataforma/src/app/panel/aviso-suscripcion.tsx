import Link from "next/link";
import { requerirEntrenador } from "@/lib/sesion";

/** Franja superior del panel: avisa cuántos días quedan de prueba, o que la
 *  suscripción está por vencer. No muestra nada cuando no hace falta. */
export async function AvisoSuscripcion() {
  const { suscripcion } = await requerirEntrenador({ permitirVencida: true });
  if (!suscripcion || suscripcion.tipo === "vencida") return null;

  const dias = suscripcion.diasRestantes;
  if (suscripcion.tipo === "activa" && dias > 7) return null;

  const cuanto = dias === 1 ? "hoy" : `en ${dias} días`;
  const texto =
    suscripcion.tipo === "prueba"
      ? dias === 1
        ? "Hoy es el último día de tu prueba gratis."
        : `Te quedan ${dias} días de prueba gratis.`
      : `Tu suscripción vence ${cuanto}.`;

  return (
    <div className="border-b border-borde bg-alerta-suave print:hidden">
      <p className="mx-auto w-full max-w-5xl px-4 py-2 text-sm text-alerta sm:px-6">
        {texto}{" "}
        <Link href="/panel/suscripcion" className="font-semibold underline underline-offset-4">
          Ver planes
        </Link>
      </p>
    </div>
  );
}
