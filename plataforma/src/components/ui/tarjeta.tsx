import type { HTMLAttributes, ReactNode } from "react";

export function Tarjeta({
  className = "",
  ...resto
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...resto}
      className={`rounded-lg border border-borde bg-superficie p-5 ${className}`}
    />
  );
}

const TONOS = {
  neutro: "bg-superficie-alta text-texto-suave",
  exito: "bg-exito-suave text-exito",
  alerta: "bg-alerta-suave text-alerta",
  error: "bg-error-suave text-error",
} as const;

/** Etiqueta de estado: "Al día", "Vence en 3 días", "Debe", etc. */
export function Etiqueta({
  tono = "neutro",
  children,
}: {
  tono?: keyof typeof TONOS;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONOS[tono]}`}
    >
      {children}
    </span>
  );
}

/** Indicador numérico del panel. */
export function Indicador({
  titulo,
  valor,
  detalle,
}: {
  titulo: string;
  valor: string;
  detalle?: string;
}) {
  return (
    <Tarjeta>
      <p className="text-sm text-texto-suave">{titulo}</p>
      <p className="mt-1 font-display text-3xl font-extrabold tabular-nums">{valor}</p>
      {detalle && <p className="mt-1 text-sm text-texto-tenue">{detalle}</p>}
    </Tarjeta>
  );
}
