# Postman

Base URL: `http://localhost:3000`

## Health

```http
GET /health
```

## Listar productos

```http
GET /api/products?page=1&limit=10
```

## Crear

```http
POST /api/products
Content-Type: application/json
```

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

## Obtener por ID o slug

```http
GET /api/products/{{productId}}
GET /api/products/slug/{{productSlug}}
```

## Actualizar producto

```http
PATCH /api/products/{{productId}}
Content-Type: application/json
```

```json
{
  "price": 230
}
```

## Soft delete

```http
PATCH /api/products/{{productId}}/soft-delete
```

No requiere body.

## Activar / desactivar

```http
PATCH /api/products/{{productId}}/is-active
Content-Type: application/json
```

```json
{
  "isActive": false
}
```

## Cambiar status

```http
PATCH /api/products/{{productId}}/change-status
Content-Type: application/json
```

```json
{
  "status": "reserved"
}
```

Valores permitidos: `available`, `reserved`, `sold`.

## Restaurar soft delete

```http
PATCH /api/products/{{productId}}/restore-delete
```

No requiere body.

## Probar validaciones Zod

Envía, por ejemplo, un precio negativo al crear un producto:

```json
{
  "name": "Nintendo Switch OLED",
  "description": "Consola usada en buen estado.",
  "price": -10,
  "category": "Videojuegos",
  "seller": "Pedro Ruiz"
}
```

Se espera `400 Bad Request` con `error.code = "VALIDATION_ERROR"` y los detalles del campo inválido.
