# Second-Hand Store API — MongoDB + Zod

API REST para gestionar productos de segunda mano con Express y MongoDB/Mongoose. La estructura sigue la separación de responsabilidades de la plantilla de referencia y valida las peticiones con **Zod**, sin Express Validator.

## Arquitectura

```text
src/
├── app.js
├── server.js
├── config/
│   ├── database.js
│   └── swagger.js
├── controllers/
├── middlewares/
│   ├── error.middleware.js
│   └── validation.middleware.js
├── models/
├── repositories/
├── routes/
├── seeders/
├── services/
└── utils/
    ├── app-error.js
    └── slug.util.js
```

Flujo principal: `routes → controllers → services → repositories → models`.

## Requisitos e instalación

- Node.js 20 o superior
- MongoDB local o MongoDB Atlas
- npm

```bash
npm install
```

Copia `.env.example` a `.env` y configura `MONGODB_URI`.

```bash
npm run dev
```

Producción/local:

```bash
npm start
```

## Variables de entorno

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/second_hand_store
CORS_ORIGIN=http://localhost:4200,http://localhost:3000
```

## Endpoints

Base: `/api/products`

| Método | Ruta | Acción |
|---|---|---|
| GET | `/api/products` | Listar y filtrar productos no eliminados |
| POST | `/api/products` | Crear producto |
| GET | `/api/products/:id` | Obtener por ID |
| PATCH | `/api/products/:id` | Actualizar producto |
| PATCH | `/api/products/:id/soft-delete` | Soft delete |
| PATCH | `/api/products/:id/is-active` | Actualizar únicamente `isActive` |
| PATCH | `/api/products/:id/change-status` | Actualizar únicamente `status` |
| PATCH | `/api/products/:id/restore-delete` | Restaurar un producto eliminado |
| GET | `/api/products/slug/:slug` | Obtener por slug |

No existe endpoint `DELETE` para eliminar productos físicamente. El método `deleteMany` solo se utiliza en los comandos locales de seed.

### Crear producto

`POST /api/products`

```json
{
  "name": "Nintendo Switch OLED",
  "description": "Consola usada en buen estado.",
  "price": 250,
  "category": "Videojuegos",
  "status": "available",
  "seller": "Pedro Ruiz",
  "images": ["https://example.com/switch.jpg"]
}
```

Si no se envía `slug`, se genera a partir de `name`.

### Actualizar producto

`PATCH /api/products/:id`

```json
{
  "price": 230
}
```

Se debe enviar al menos un campo válido.

### Soft delete y restauración

```http
PATCH /api/products/:id/soft-delete
PATCH /api/products/:id/restore-delete
```

Estas operaciones establecen o restablecen `deletedAt`. No borran físicamente el registro y no cambian `isActive` ni `status`.

### Actualizar campos de estado

`PATCH /api/products/:id/is-active`

```json
{ "isActive": false }
```

`PATCH /api/products/:id/change-status`

```json
{ "status": "reserved" }
```

Los estados permitidos son `available`, `reserved` y `sold`.

### Listado

Admite `page`, `limit`, `search`, `category`, `status`, `seller`, `minPrice`, `maxPrice`, `sortBy` y `order`.

```text
GET /api/products?page=1&limit=10&search=bici&sortBy=price&order=asc
```

Los parámetros de consulta también se validan con Zod.

## Respuestas de error

Las validaciones inválidas devuelven `400` y detalles por campo. La respuesta conserva el formato:

```json
{
  "success": false,
  "data": null,
  "error": {
    "message": "Error de validación",
    "code": "VALIDATION_ERROR",
    "details": [
      {
        "field": "price",
        "message": "price no puede ser negativo"
      }
    ]
  }
}
```

Las rutas inexistentes devuelven `404` con código `ROUTE_NOT_FOUND`. Los errores de slug duplicado devuelven `409`.

## Swagger

- UI: `http://localhost:3000/api-docs`
- OpenAPI JSON: `http://localhost:3000/api-docs.json`

## Seed de desarrollo

```bash
npm run seed
npm run seed:clear
npm run seed:reset
```

`seed:clear` y `seed:reset` son comandos locales que modifican la colección; no existe una ruta HTTP de borrado físico.
