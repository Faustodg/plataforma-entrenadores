import {
  useId,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from "react";

type Comun = { etiqueta: string; ayuda?: string; error?: string };

const CONTROL =
  "w-full rounded-md border bg-superficie-alta px-3 text-base text-texto " +
  "placeholder:text-texto-tenue disabled:opacity-50 ";
const borde = (error?: string) => (error ? "border-error" : "border-borde-fuerte");

/** Etiqueta visible + control + ayuda o error, asociados entre sí para
 *  lectores de pantalla. */
function Envoltura({
  etiqueta,
  ayuda,
  error,
  className,
  children,
}: Comun & {
  className?: string;
  children: (attrs: {
    id: string;
    "aria-invalid": true | undefined;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}) {
  const id = useId();
  const idDetalle = `${id}-detalle`;
  const detalle = error ?? ayuda;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-texto">
        {etiqueta}
      </label>
      {children({
        id,
        "aria-invalid": error ? true : undefined,
        "aria-describedby": detalle ? idDetalle : undefined,
      })}
      {detalle && (
        <p
          id={idDetalle}
          className={`mt-1.5 text-sm ${error ? "text-error" : "text-texto-suave"}`}
        >
          {detalle}
        </p>
      )}
    </div>
  );
}

export function Campo({
  etiqueta,
  ayuda,
  error,
  className,
  ...resto
}: InputHTMLAttributes<HTMLInputElement> & Comun) {
  return (
    <Envoltura etiqueta={etiqueta} ayuda={ayuda} error={error} className={className}>
      {(attrs) => (
        <input {...resto} {...attrs} className={`min-h-11 ${CONTROL}${borde(error)}`} />
      )}
    </Envoltura>
  );
}

export function CampoTexto({
  etiqueta,
  ayuda,
  error,
  className,
  rows = 3,
  ...resto
}: TextareaHTMLAttributes<HTMLTextAreaElement> & Comun) {
  return (
    <Envoltura etiqueta={etiqueta} ayuda={ayuda} error={error} className={className}>
      {(attrs) => (
        <textarea
          {...resto}
          {...attrs}
          rows={rows}
          className={`py-2.5 ${CONTROL}${borde(error)}`}
        />
      )}
    </Envoltura>
  );
}

export function CampoSelector({
  etiqueta,
  ayuda,
  error,
  className,
  children,
  ...resto
}: SelectHTMLAttributes<HTMLSelectElement> & Comun) {
  return (
    <Envoltura etiqueta={etiqueta} ayuda={ayuda} error={error} className={className}>
      {(attrs) => (
        <select {...resto} {...attrs} className={`min-h-11 ${CONTROL}${borde(error)}`}>
          {children}
        </select>
      )}
    </Envoltura>
  );
}
