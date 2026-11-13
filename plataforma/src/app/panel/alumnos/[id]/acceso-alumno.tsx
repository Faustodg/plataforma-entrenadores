"use client";

import { useState } from "react";
import { Boton, clasesBoton } from "@/components/ui/boton";
import { BotonConfirmar } from "@/components/ui/boton-confirmar";

/** Link del portal del alumno: copiar, enviar por WhatsApp, abrir o regenerar. */
export function AccesoAlumno({
  enlace,
  enlaceWhatsApp,
  regenerar,
}: {
  enlace: string;
  /** null si el alumno no tiene un teléfono válido cargado. */
  enlaceWhatsApp: string | null;
  regenerar: () => Promise<void>;
}) {
  const [copiado, setCopiado] = useState<"si" | "no" | null>(null);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(enlace);
      setCopiado("si");
    } catch {
      // Sin permiso de portapapeles: el campo de abajo permite copiarlo a mano.
      setCopiado("no");
    }
  }

  return (
    <div>
      <input
        readOnly
        aria-label="Link del alumno"
        value={enlace}
        onFocus={(e) => e.currentTarget.select()}
        className="min-h-10 w-full rounded-md border border-borde-fuerte bg-superficie-alta px-3 text-sm text-texto-suave"
      />
      <div className="mt-3 flex flex-wrap gap-3">
        <Boton tamano="chico" onClick={copiar}>
          Copiar link
        </Boton>
        {enlaceWhatsApp && (
          <a
            href={enlaceWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
            className={clasesBoton("secundario", "chico")}
          >
            Enviar por WhatsApp
          </a>
        )}
        <a
          href={enlace}
          target="_blank"
          rel="noopener noreferrer"
          className={clasesBoton("secundario", "chico")}
        >
          Abrir como el alumno
        </a>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm text-texto-suave">
        {copiado === "si" && "Link copiado."}
        {copiado === "no" && "No se pudo copiar solo: seleccioná el link de arriba y copialo."}
      </p>

      <form action={regenerar} className="mt-3">
        <p className="mb-2 text-sm text-texto-tenue">
          Si el link llegó a quien no debía, generá uno nuevo: el anterior deja de
          funcionar al instante.
        </p>
        <BotonConfirmar texto="Generar link nuevo" textoConfirmar="Sí, anular el link actual" />
      </form>
    </div>
  );
}
