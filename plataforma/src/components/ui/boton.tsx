import type { ButtonHTMLAttributes } from "react";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-md font-semibold " +
  "transition-colors disabled:cursor-not-allowed disabled:opacity-50";

const VARIANTES = {
  primario: "bg-primario-fuerte text-white hover:bg-primario-hover",
  secundario:
    "border border-borde-fuerte bg-superficie-alta text-texto hover:border-texto-tenue",
  fantasma: "text-texto-suave hover:bg-superficie-alta hover:text-texto",
  peligro: "border border-error/40 text-error hover:bg-error-suave",
} as const;

// Alto mínimo de 44px en el tamaño normal: objetivo táctil cómodo en celular.
const TAMANOS = {
  chico: "min-h-9 px-3 text-sm",
  normal: "min-h-11 px-4 text-sm",
  grande: "min-h-12 px-6 text-base",
} as const;

/** Clases de botón, para dar el mismo aspecto a un enlace (<Link>). */
export function clasesBoton(
  variante: keyof typeof VARIANTES = "primario",
  tamano: keyof typeof TAMANOS = "normal",
) {
  return `${BASE} ${VARIANTES[variante]} ${TAMANOS[tamano]}`;
}

type Props =ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: keyof typeof VARIANTES;
  tamano?: keyof typeof TAMANOS;
  cargando?: boolean;
};

export function Boton({
  variante = "primario",
  tamano = "normal",
  cargando = false,
  disabled,
  className = "",
  children,
  ...resto
}: Props) {
  return (
    <button
      type="button"
      {...resto}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={`${clasesBoton(variante, tamano)} ${className}`}
    >
      {cargando && (
        <span
          aria-hidden
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}
