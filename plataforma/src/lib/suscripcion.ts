export type Suscripcion = {
  /** "activa": pagó y está vigente. "prueba": período gratis. "vencida": sin acceso. */
  tipo: "activa" | "prueba" | "vencida";
  /** Último día con acceso (AAAA-MM-DD), o null si nunca tuvo. */
  hasta: string | null;
  /** Días que quedan contando hoy; 0 si venció. */
  diasRestantes: number;
};

/** Fecha de hoy en Argentina (AAAA-MM-DD), para comparar con las de la base. */
export function hoyEnArgentina(ahora = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Argentina/Buenos_Aires",
  }).format(ahora);
}

const diasEntre = (desde: string, hasta: string) =>
  Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);

export function estadoSuscripcion(
  fechas: { prueba_hasta: string | null; suscripcion_hasta: string | null },
  hoy = hoyEnArgentina(),
): Suscripcion {
  const { prueba_hasta: prueba, suscripcion_hasta: paga } = fechas;

  // Las fechas AAAA-MM-DD se pueden comparar como texto.
  if (paga && paga >= hoy) {
    return { tipo: "activa", hasta: paga, diasRestantes: diasEntre(hoy, paga) + 1 };
  }
  if (prueba && prueba >= hoy) {
    return { tipo: "prueba", hasta: prueba, diasRestantes: diasEntre(hoy, prueba) + 1 };
  }
  const ultima = [paga, prueba].filter((f): f is string => Boolean(f)).sort().at(-1);
  return { tipo: "vencida", hasta: ultima ?? null, diasRestantes: 0 };
}
