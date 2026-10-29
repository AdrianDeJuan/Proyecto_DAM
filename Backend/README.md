# Second-Hand Store API — MongoDB + Zod

API REST sencilla para una tienda de segunda mano con Express, MongoDB, Mongoose y validación con Zod.

## Arquitectura

```text
src/
├── app.js
├── server.js
├── config/
├── controllers/
├── middlewares/
├── models/
├── repositories/
├── routes/
├── seeders/
├── services/
└── utils/
```

El flujo es `routes → controllers → services → repositories → models`. Las rutas validan los datos de entrada, los servicios comprueban las reglas y relaciones básicas, y los repositorios realizan las consultas a MongoDB.

## Requisitos e inicio

- Node.js 20 o superior
- MongoDB local o MongoDB Atlas

```bash
npm install
```

Copia `.env.example` a `.env` y configura `MONGODB_URI`.

```bash
npm run dev
```

También puedes iniciar con `npm start`.

## Rutas disponibles

Todas las entidades tienen listado (`GET /`), consulta por ID (`GET /:id`), creación (`POST /`), actualización (`PATCH /:id`), borrado lógico (`PATCH /:id/soft-delete`) y restauración (`PATCH /:id/restore-delete`). Las que tienen `isActive` permiten actualizarlo con `PATCH /:id/is-active`.

| Entidad | Base URL | Notas |
|---|---|---|
| Productos | `/api/products` | Devuelve todos los productos no eliminados; también permite buscar por ID o slug y cambiar el estado. |
| Categorías | `/api/categories` | Genera slug a partir del nombre si no se envía. |
| Ubicaciones | `/api/locations` | Ciudad, calle y código postal. |
| Roles | `/api/roles` | Nombre, descripción y permisos. |
| Usuarios | `/api/users` | Relaciona `role` y, opcionalmente, `location` por ObjectId. |
| Vendedores | `/api/sellers` | `user` debe apuntar a un usuario activo con rol `seller`. |
| Variantes | `/api/variants` | El precio y el stock viven aquí; cada variante apunta a un producto. |
| Imágenes | `/api/images` | Se relacionan mediante `entityType` y `entityId`. |

### Producto

`POST /api/products`

```json
{
  "name": "Bicicleta de montaña",
  "description": "Bicicleta usada en buen estado.",
  "category": "68b7f8d5d4e7a7a2d2c5f123",
  "seller": "68b7f8d5d4e7a7a2d2c5f124",
  "location": "68b7f8d5d4e7a7a2d2c5f125",
  "status": "available"
}
```

`category`, `seller` y `location` son ObjectId de sus respectivas colecciones. El `slug` se genera a partir del nombre y se hace único. El precio no está en Producto; se crea una Variante con `product`, `sku`, `price` y, si hace falta, `stock`.

El listado devuelve todos los productos no eliminados (incluidos inactivos, reservados, vendidos y borradores), sin filtros ni paginación:

```http
GET /api/products
```

Los estados de Producto son `available`, `reserved`, `sold` y `draft`.

### Variante

`POST /api/variants`

```json
{
  "product": "68b7f8d5d4e7a7a2d2c5f126",
  "sku": "BICI-001",
  "price": 120,
  "stock": 1,
  "status": "available"
}
```

### Otras operaciones

```http
PATCH /api/products/:id/is-active
PATCH /api/products/:id/change-status
PATCH /api/products/:id/soft-delete
PATCH /api/products/:id/restore-delete
GET /api/products/slug/:slug
GET /api/categories/slug/:slug
GET /api/variants/sku/:sku
GET /api/variants/product/:productId
GET /api/users/email/:email
GET /api/sellers/user/:userId
GET /api/roles/name/:name
GET /api/images?entityType=Product&entityId=:productId
```

Para activar o desactivar un registro, el cuerpo es `{ "isActive": false }`. Para cambiar el estado de un producto o variante, se envía `{ "status": "reserved" }`.

## Respuestas y errores

Las respuestas correctas usan el formato `{ "success": true, "data": ..., "error": null }`. `GET /api/products` devuelve el array de productos sin paginación. Las peticiones inválidas devuelven `400`; los registros no encontrados, `404`; los valores únicos duplicados, `409`.

## Swagger

- UI: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/api-docs.json`

## Datos de prueba

```bash
npm run seed
npm run seed:clear
npm run seed:reset
```

`seed:clear` y `seed:reset` borran colecciones de forma local para pruebas; no hay una ruta HTTP de borrado físico.
