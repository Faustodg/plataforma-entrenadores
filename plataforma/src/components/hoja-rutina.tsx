import { MARCA } from "@/lib/marca";

export type FilaHoja = {
  grupo: string;
  ejercicio: string;
  series: number | null;
  repeticiones: string;
  descanso_seg: number | null;
  notas: string;
};

export type DatosHoja = {
  entrenador: { nombre: string; titulo: string | null };
  rutina: { nombre: string; descripcion: string | null };
  alumno: string | null;
  dias: { nombre: string; filas: FilaHoja[] }[];
};

const vacio = <span className="text-neutral-400">-</span>;

/** Hoja de rutina para entregarle al alumno: encabezado con la marca del
 *  entrenador, una tabla por día y las recomendaciones generales. Tiene
 *  colores propios (papel claro) para que se lea igual en pantalla, en PDF e
 *  impresa, sin depender del tema oscuro del panel. */
export function HojaRutina({ entrenador, rutina, alumno, dias }: DatosHoja) {
  return (
    <article className="overflow-hidden rounded-lg bg-white text-neutral-900 [print-color-adjust:exact] print:rounded-none">
      <header className="border-b-4 border-primario bg-neutral-950 px-5 py-6 text-center text-white sm:px-8">
        <p className="font-display text-2xl font-extrabold tracking-wide uppercase sm:text-3xl">
          {entrenador.nombre || "Tu entrenador"}
        </p>
        {entrenador.titulo && (
          <p className="mt-1 text-xs tracking-widest text-neutral-300 uppercase sm:text-sm">
            {entrenador.titulo}
          </p>
        )}
      </header>

      <div className="px-4 py-5 sm:px-8">
        <h1 className="rounded-md border-2 border-neutral-900 px-4 py-2 text-center font-display text-xl font-extrabold tracking-wide uppercase">
          {rutina.nombre}
        </h1>
        {alumno && (
          <p className="mt-2 text-center text-sm text-neutral-600">
            Alumno: <span className="font-semibold text-neutral-900">{alumno}</span>
          </p>
        )}

        {dias.length === 0 && (
          <p className="mt-6 text-center text-neutral-500">
            Esta rutina todavía no tiene días cargados.
          </p>
        )}

        {dias.map((dia, indice) => (
          <section
            key={indice}
            className="mt-5 break-inside-avoid overflow-hidden rounded-md border border-neutral-300"
          >
            <h2 className="bg-neutral-900 px-4 py-2 text-center font-display text-lg font-bold tracking-wide text-white uppercase">
              {dia.nombre || `Día ${indice + 1}`}
            </h2>
            {/* En pantallas angostas la tabla se desplaza hacia los costados. */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-sm print:min-w-0">
                <thead>
                  <tr className="bg-primario-fuerte text-xs tracking-wide text-white uppercase">
                    <th className="w-[17%] px-3 py-2 font-bold">Grupo muscular</th>
                    <th className="px-3 py-2 text-left font-bold">Ejercicio</th>
                    <th className="w-[8%] px-2 py-2 font-bold">Series</th>
                    <th className="w-[14%] px-2 py-2 font-bold">Repeticiones</th>
                    <th className="w-[10%] px-2 py-2 font-bold">Descanso</th>
                    <th className="w-[20%] px-3 py-2 font-bold">Notas / obs.</th>
                  </tr>
                </thead>
                <tbody>
                  {dia.filas.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-3 py-3 text-center text-neutral-500">
                        Sin ejercicios.
                      </td>
                    </tr>
                  )}
                  {dia.filas.map((fila, n) => (
                    <tr
                      key={n}
                      className="border-t border-neutral-300 text-center even:bg-neutral-100"
                    >
                      <td className="px-3 py-1.5">{fila.grupo}</td>
                      <td className="px-3 py-1.5 text-left font-medium">{fila.ejercicio}</td>
                      <td className="px-2 py-1.5">{fila.series ?? vacio}</td>
                      <td className="px-2 py-1.5">{fila.repeticiones || vacio}</td>
                      <td className="px-2 py-1.5">
                        {fila.descanso_seg !== null ? `${fila.descanso_seg}"` : vacio}
                      </td>
                      <td className="px-3 py-1.5">{fila.notas || vacio}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ))}

        {rutina.descripcion && (
          <section className="mt-6 break-inside-avoid">
            <h2 className="text-center font-display text-base font-bold tracking-wide uppercase">
              Recomendaciones generales
            </h2>
            <p className="mt-2 text-sm whitespace-pre-line text-neutral-700">
              {rutina.descripcion}
            </p>
          </section>
        )}

        <p className="mt-6 text-center text-xs text-neutral-400">Hecho con {MARCA.nombre}</p>
      </div>
    </article>
  );
}
