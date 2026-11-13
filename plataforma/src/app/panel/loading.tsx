// Estado de carga de todas las pantallas del panel: se muestra mientras se
// verifica la sesión y se consultan los datos.
export default function CargandoPanel() {
  return (
    <div role="status" aria-label="Cargando" className="animate-pulse">
      <div className="h-8 w-48 rounded-md bg-superficie-alta" />
      <div className="mt-6 h-20 rounded-lg bg-superficie" />
      <div className="mt-3 h-20 rounded-lg bg-superficie" />
    </div>
  );
}
