# Segunda Mano — Frontend de administración

Frontend React + Vite para administrar los productos del backend `second-hand-store-mongodb-api`. La organización original del frontend (componentes, hooks, contexto, rutas y servicios) se mantiene, tomando como referencia visual el frontend incluido en `frontend/frontend`.

## Dashboard de administración

Al iniciar la aplicación se abre `/admin/products`, donde se puede:

- Consultar el estado del producto (`available`, `reserved`, `sold`) y modificarlo mediante `PATCH /api/products/:id/change-status`.
- Consultar `isActive` y cambiarlo mediante `PATCH /api/products/:id/is-active`.
- Ejecutar soft delete mediante `PATCH /api/products/:id/soft-delete`.
- Restaurar un registro mediante `PATCH /api/products/:id/restore-delete`.
- Ver los detalles y editar un producto mediante su `_id` de MongoDB. Las acciones administrativas no utilizan `slug`.

Todos los productos se muestran en una sola lista en el panel, sin pestañas, filtros ni controles de paginación. Los productos soft-deleted permanecen visibles en su lista, con la fila en gris, un indicador rojo **SOFT DELETE**, la fecha y el botón **Restore Soft Delete**. Se conserva el contenido del producto visible; después de restaurarlo vuelve al estilo normal.

## Persistencia visual de eliminados

El backend devuelve en el listado normal únicamente productos con `deletedAt: null`; no hay un endpoint de listado de productos eliminados. Para poder seguir viendo y restaurando desde este navegador los productos eliminados desde el dashboard, el frontend conserva una copia de los datos recibidos al hacer soft delete en `localStorage` (`second-hand-store.admin.soft-deleted-products.v1`). La acción de restaurar siempre se ejecuta contra el endpoint del backend.

Esta limitación implica que los registros eliminados previamente desde otro cliente o navegador no se pueden descubrir automáticamente sin un endpoint de listado de eliminados en el backend. El backend no se ha modificado.

## Arquitectura

```text
src/
  components/        # Presentación y navegación
  context/           # Estado compartido y caché visual de eliminados
  hooks/             # Lógica reutilizable
  pages/             # Dashboard, catálogo, detalle y formularios
  routes/            # Rutas centralizadas
  services/          # Cliente HTTP y endpoints del backend
  App.jsx
  main.jsx
  styles.css
```

## Ejecutar

```bash
npm install
cp .env.example .env
npm run dev
```

Por defecto, Vite utiliza `http://localhost:4200` y el frontend consulta la API en:

```env
VITE_API_URL=http://localhost:3000/api
```

## Compilar

```bash
npm run build
npm run preview
```
