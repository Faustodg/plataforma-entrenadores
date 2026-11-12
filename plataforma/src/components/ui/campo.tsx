import { useId, type InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  etiqueta: string;
  ayuda?: string;
  error?: string;
};

/** Campo de formulario: etiqueta visible, ayuda opcional y mensaje de error
 *  asociado al input para lectores de pantalla. */
export function Campo({ etiqueta, ayuda, error, className = "", ...resto }: Props) {
  const id = useId();
  const idDetalle = `${id}-detalle`;
  const detalle = error ?? ayuda;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-texto">
        {etiqueta}
      </label>
      <input
        {...resto}
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={detalle ? idDetalle : undefined}
        className={
          "min-h-11 w-full rounded-md border bg-superficie-alta px-3 text-base text-texto " +
          "placeholder:text-texto-tenue disabled:opacity-50 " +
          (error ? "border-error" : "border-borde-fuerte")
        }
      />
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
