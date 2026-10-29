# Pruebas rápidas en Postman

Base URL: `http://localhost:3000`

## Salud de la API

```http
GET /health
```

## Endpoints por entidad

- Productos: `/api/products`
- Categorías: `/api/categories`
- Ubicaciones: `/api/locations`
- Roles: `/api/roles`
- Usuarios: `/api/users`
- Vendedores: `/api/sellers`
- Variantes: `/api/variants`
- Imágenes: `/api/images`

Para cada recurso se puede listar con `GET /`, consultar con `GET /:id`, crear con `POST /`, actualizar con `PATCH /:id`, realizar borrado lógico con `PATCH /:id/soft-delete` y restaurar con `PATCH /:id/restore-delete`. Los recursos con `isActive` tienen `PATCH /:id/is-active`.

## Crear producto

Antes deben existir la categoría, el vendedor y la ubicación. Sus IDs se obtienen con las consultas a sus endpoints.

```http
POST /api/products
Content-Type: application/json
```

```json
{
  "name": "Nintendo Switch OLED",
  "description": "Consola usada en buen estado.",
  "category": "68b7f8d5d4e7a7a2d2c5f123",
  "seller": "68b7f8d5d4e7a7a2d2c5f124",
  "location": "68b7f8d5d4e7a7a2d2c5f125",
  "status": "available"
}
```

`category`, `seller` y `location` son ObjectId. No se envía `price` ni `images` en Producto: el precio se guarda en Variante y las imágenes en la colección Imagen.

## Crear variante con precio y stock

```http
POST /api/variants
Content-Type: application/json
```

```json
{
  "product": "68b7f8d5d4e7a7a2d2c5f126",
  "sku": "SWITCH-OLED-001",
  "price": 250,
  "stock": 1,
  "status": "available"
}
```

## Crear imagen

```http
POST /api/images
Content-Type: application/json
```

```json
{
  "url": "https://example.com/switch.jpg",
  "entityType": "Product",
  "entityId": "68b7f8d5d4e7a7a2d2c5f126",
  "isMain": true,
  "order": 0
}
```

Valores permitidos para `entityType`: `User`, `Seller`, `Variant` y `Product`.

## Listar productos

El endpoint devuelve todos los productos no eliminados, sin filtros ni paginación.

```http
GET /api/products
```

## Consultas por identificador natural

```http
GET /api/products/slug/:slug
GET /api/categories/slug/:slug
GET /api/variants/sku/:sku
GET /api/variants/product/:productId
GET /api/users/email/:email
GET /api/sellers/user/:userId
GET /api/roles/name/:name
```

## Cambios de estado y borrado lógico

```http
PATCH /api/products/{{productId}}/is-active
PATCH /api/products/{{productId}}/change-status
PATCH /api/products/{{productId}}/soft-delete
PATCH /api/products/{{productId}}/restore-delete
```

Cuerpo para activar/desactivar:

```json
{ "isActive": false }
```

Cuerpo para cambiar el estado:

```json
{ "status": "reserved" }
```

Estados de Producto: `available`, `reserved`, `sold`, `draft`. Estados de Variante: `available`, `reserved`, `sold`.

## Swagger

Abre `http://localhost:3000/api-docs` para consultar las rutas documentadas.
