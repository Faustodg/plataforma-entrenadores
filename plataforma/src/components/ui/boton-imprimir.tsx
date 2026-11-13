"use client";

import { Boton } from "./boton";

/** Abre el diálogo de impresión del navegador, desde donde también se puede
 *  elegir "Guardar como PDF". */
export function BotonImprimir({ children }: { children: React.ReactNode }) {
  return <Boton onClick={() => window.print()}>{children}</Boton>;
}
