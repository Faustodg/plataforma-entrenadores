# Plataforma para entrenadores personales

Aplicación Next.js + Supabase. El nombre del producto es provisorio y se cambia
en `src/lib/marca.ts`.

## Comandos

```bash
npm run dev     # servidor de desarrollo
npm test        # tests de seguridad de la base de datos
npm run lint    # linter
npm run build   # build de producción
```

## Estructura

- `src/app/` — páginas.
- `src/components/ui/` — componentes base (botón, campo, tarjeta, etiqueta).
- `src/app/globals.css` — colores, tipografías y radios del sistema de diseño.
- `supabase/migrations/` — esquema de la base de datos y reglas de seguridad.
- `tests/` — verifican que un entrenador no pueda ver ni tocar datos de otro.

## Base de datos

Los tests corren contra un PostgreSQL en memoria (PGlite), así que no hace
falta Docker ni una cuenta de Supabase para ejecutarlos. Toda migración nueva
debe pasar `npm test` antes de aplicarse.

Para conectar un proyecto real de Supabase: copiar `.env.example` a
`.env.local`, completar los valores y ejecutar los archivos de
`supabase/migrations/` en orden desde el SQL Editor.
