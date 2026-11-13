"use client";

import { useState } from "react";
import { Boton } from "./boton";

/** Botón para acciones que no se pueden deshacer: el primer toque pide
 *  confirmación y recién el segundo envía el formulario que lo contiene. */
export function BotonConfirmar({
  texto,
  textoConfirmar,
}: {
  texto: string;
  textoConfirmar: string;
}) {
  const [confirmando, setConfirmando] = useState(false);

  if (!confirmando) {
    return (
      <Boton variante="peligro" tamano="chico" onClick={() => setConfirmando(true)}>
        {texto}
      </Boton>
    );
  }

  return (
    <span className="flex flex-wrap gap-2">
      <Boton type="submit" variante="peligro" tamano="chico">
        {textoConfirmar}
      </Boton>
      <Boton variante="fantasma" tamano="chico" onClick={() => setConfirmando(false)}>
        Cancelar
      </Boton>
    </span>
  );
}
