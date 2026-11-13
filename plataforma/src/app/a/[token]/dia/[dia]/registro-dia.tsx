"use client";

import { useState, useTransition } from "react";
import { Boton } from "@/components/ui/boton";
import { resumenIndicado, type EjercicioPortal } from "@/lib/portal";
import { registrarEntrenamiento, type SerieRegistrada } from "../../acciones";

type SerieForm = { reps: string; kg: string };
type Bloque = { hecho: boolean; series: SerieForm[] };

const soloNumero = /^\d+$/;
const aNumero = (texto: string) => {
  const limpio = texto.trim().replace(",", ".");
  return limpio === "" || Number.isNaN(Number(limpio)) ? null : Number(limpio);
};
const kilos = (n: number) => String(n).replace(".", ",");

/** Estado inicial: lo que hizo la última vez; si es la primera, lo que
 *  indicó el entrenador. Así, si repite, solo tiene que tocar "Guardar". */
function bloqueInicial(e: EjercicioPortal): Bloque {
  if (e.ultimo.length > 0) {
    return {
      hecho: true,
      series: e.ultimo.map((s) => ({
        reps: s.repeticiones === null ? "" : String(s.repeticiones),
        kg: s.peso_kg === null ? "" : kilos(s.peso_kg),
      })),
    };
  }
  const reps = soloNumero.test(e.repeticiones ?? "") ? (e.repeticiones as string) : "";
  return {
    hecho: true,
    series: Array.from({ length: e.series ?? 1 }, () => ({ reps, kg: "" })),
  };
}

const ENTRADA =
  "min-h-11 w-full min-w-0 rounded-md border border-borde-fuerte bg-superficie-alta px-2 text-center text-base text-texto placeholder:text-texto-tenue";

export function RegistroDia({
  token,
  diaId,
  ejercicios,
}: {
  token: string;
  diaId: string;
  ejercicios: EjercicioPortal[];
}) {
  const [bloques, setBloques] = useState(() => ejercicios.map(bloqueInicial));
  const [notas, setNotas] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [guardando, iniciar] = useTransition();

  const cambiar = (indice: number, cambio: (b: Bloque) => Bloque) =>
    setBloques((previos) => previos.map((b, i) => (i === indice ? cambio(b) : b)));

  function guardar() {
    setError(null);
    const series: SerieRegistrada[] = bloques.flatMap((bloque, i) =>
      bloque.hecho
        ? bloque.series.map((s, n) => ({
            ejercicio_id: ejercicios[i].ejercicio_id,
            numero_serie: n + 1,
            repeticiones: aNumero(s.reps),
            peso_kg: aNumero(s.kg),
          }))
        : [],
    );
    // Fecha local del celular (AAAA-MM-DD), por la zona horaria.
    const hoy = new Date();
    const fecha = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}-${String(hoy.getDate()).padStart(2, "0")}`;

    iniciar(async () => {
      const resultado = await registrarEntrenamiento(token, diaId, { series, notas, fecha });
      // Si salió bien, la acción redirige al inicio y no vuelve por acá.
      if (resultado?.error) setError(resultado.error);
    });
  }

  return (
    <div>
      <ol className="space-y-3">
        {ejercicios.map((ejercicio, i) => {
          const bloque = bloques[i];
          const indicado = [
            resumenIndicado(ejercicio),
            ejercicio.descanso_seg !== null ? `descanso ${ejercicio.descanso_seg}"` : "",
            ejercicio.notas ?? "",
          ].filter(Boolean);
          // Los ejercicios sin series indicadas (movilidad, elongación) solo
          // se marcan como hechos.
          const conSeries = ejercicio.series !== null || ejercicio.ultimo.length > 1;

          return (
            <li
              key={i}
              className={`rounded-lg border border-borde bg-superficie p-4 ${bloque.hecho ? "" : "opacity-60"}`}
            >
              <label className="flex cursor-pointer items-start gap-3">
                <input
                  type="checkbox"
                  checked={bloque.hecho}
                  onChange={(e) => cambiar(i, (b) => ({ ...b, hecho: e.target.checked }))}
                  className="mt-0.5 size-6 shrink-0 accent-primario"
                />
                <span className="min-w-0">
                  <span className="block font-semibold">{ejercicio.nombre}</span>
                  {indicado.length > 0 && (
                    <span className="block text-sm text-texto-suave">
                      {indicado.join(" · ")}
                    </span>
                  )}
                </span>
              </label>

              {bloque.hecho && conSeries && (
                <div className="mt-3 space-y-2">
                  {bloque.series.map((serie, n) => (
                    <div key={n} className="grid grid-cols-[4.5rem_1fr_1fr] items-center gap-2">
                      <span className="text-sm text-texto-suave">Serie {n + 1}</span>
                      <label className="flex items-center gap-1.5">
                        <input
                          inputMode="numeric"
                          aria-label={`${ejercicio.nombre}, serie ${n + 1}, repeticiones`}
                          value={serie.reps}
                          maxLength={4}
                          placeholder={ejercicio.repeticiones ?? "-"}
                          onChange={(e) =>
                            cambiar(i, (b) => ({
                              ...b,
                              series: b.series.map((s, k) =>
                                k === n ? { ...s, reps: e.target.value } : s,
                              ),
                            }))
                          }
                          className={ENTRADA}
                        />
                        <span className="text-sm text-texto-tenue">reps</span>
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          inputMode="decimal"
                          aria-label={`${ejercicio.nombre}, serie ${n + 1}, kilos`}
                          value={serie.kg}
                          maxLength={6}
                          placeholder="-"
                          onChange={(e) =>
                            cambiar(i, (b) => ({
                              ...b,
                              series: b.series.map((s, k) =>
                                k === n ? { ...s, kg: e.target.value } : s,
                              ),
                            }))
                          }
                          className={ENTRADA}
                        />
                        <span className="text-sm text-texto-tenue">kg</span>
                      </label>
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <Boton
                      variante="fantasma"
                      tamano="chico"
                      disabled={bloque.series.length >= 20}
                      onClick={() =>
                        cambiar(i, (b) => ({
                          ...b,
                          // La serie nueva copia la última cargada.
                          series: [...b.series, { ...(b.series.at(-1) ?? { reps: "", kg: "" }) }],
                        }))
                      }
                    >
                      + Serie
                    </Boton>
                    <Boton
                      variante="fantasma"
                      tamano="chico"
                      disabled={bloque.series.length <= 1}
                      onClick={() =>
                        cambiar(i, (b) => ({ ...b, series: b.series.slice(0, -1) }))
                      }
                    >
                      − Serie
                    </Boton>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <label className="mt-5 block">
        <span className="mb-1.5 block text-sm font-medium">
          ¿Cómo te sentiste? <span className="font-normal text-texto-tenue">(opcional)</span>
        </span>
        <textarea
          value={notas}
          maxLength={500}
          rows={2}
          placeholder="Ej.: bien, me costó la última serie"
          onChange={(e) => setNotas(e.target.value)}
          className="w-full rounded-md border border-borde-fuerte bg-superficie-alta px-3 py-2.5 text-base text-texto placeholder:text-texto-tenue"
        />
      </label>

      <div className="sticky bottom-3 z-10 mt-5 rounded-lg border border-borde bg-superficie p-3 shadow-lg">
        {error && (
          <p role="alert" className="mb-2 text-sm text-error">
            {error}
          </p>
        )}
        <Boton tamano="grande" className="w-full" onClick={guardar} cargando={guardando}>
          Guardar entrenamiento
        </Boton>
      </div>
    </div>
  );
}
