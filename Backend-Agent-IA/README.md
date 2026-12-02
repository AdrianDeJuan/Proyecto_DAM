# ReVendia Agent Backend

Servidor Express independiente que aloja los agentes de IA de ReVendia. Esta primera versión contiene el agente de detalle de producto y utiliza Groq.

## 1. Responsabilidades

- El backend principal de ReVendia continúa siendo la fuente de verdad de productos, variantes, categorías, vendedores, ubicaciones, precios y stock.
- El frontend React consulta los datos necesarios mediante sus servicios habituales (`shop.service.js`).
- El frontend prepara un contexto público del producto y una lista de productos candidatos y se lo envía a este servidor.
- Este servidor **no consulta el backend principal, no accede a MongoDB y no busca productos**. Trabaja únicamente con el contexto recibido en cada petición.
- `ProductDetailsService` contiene la lógica del caso de uso y realiza directamente las peticiones HTTP a Groq.
- `agents/product-details/` define las instrucciones del agente y construye los mensajes que se envían al modelo.

Así se mantiene el flujo principal del proyecto: el frontend reúne recursos; el backend de agentes los interpreta con Groq.

## 2. Requisitos

- Node.js 20 o superior (utiliza `fetch` nativo).
- Frontend y backend principal de ReVendia disponibles.
- Clave de API de Groq: https://console.groq.com/keys

## 3. Instalación

Desde esta carpeta:

```bash
npm install
```

Copia `.env.example` como `.env` y configura:

```env
GROQ_API_KEY=tu_clave_real
```

El servicio escucha por defecto en `http://localhost:3100`.

Arranque en desarrollo:

```bash
npm run dev
```

## 4. Endpoints

### Estado del servicio

```http
GET /health
```

### Listar agentes registrados

```http
GET /api/agents
```

### Generar resumen

```http
POST /api/agents/product-details/summary
Content-Type: application/json
```

El frontend envía `{ product, recommendations }`.

### Enviar una pregunta

```http
POST /api/agents/product-details/chat
Content-Type: application/json
```

El frontend envía `{ product, recommendations, message, history }`.

En ambos casos, `product` y `recommendations` son datos públicos preparados previamente en React. El servidor valida la estructura y los límites antes de incluirlos en el contexto de Groq.

## 5. Flujo completo de una petición

1. `ShopDetails.jsx` carga el producto mediante `useShopProduct`.
2. `useProductAssistant.js` solicita productos candidatos usando `shop.service.js` y `getShopProducts()`.
3. `agent.service.js` prepara el contexto público y llama a este backend independiente.
4. `agents.routes.js` valida el cuerpo de la petición y aplica un límite de uso.
5. `product-details.controller.js` entrega la petición a `ProductDetailsService`.
6. `ProductDetailsService` construye los mensajes del agente y llama a Groq.
7. El Controller devuelve `{ success, data, error }` al frontend.

El backend de agentes no dispone de herramientas para consultar Shop. Si se quieren más recomendaciones durante una conversación, el siguiente paso será que el frontend solicite nuevos candidatos a Shop y vuelva a enviar el contexto actualizado.

## 6. Seguridad y límites

- La clave de Groq solo se guarda en el `.env` de este servidor; nunca se envía al frontend.
- El contexto enviado por React se valida con Zod y tiene límites de tamaño y cantidad.
- El agente solo ofrece orientación informativa. No debe utilizarse como fuente autoritativa para comprar, pagar, reservar ni modificar datos.
- El frontend muestra el precio y el stock consultados a Shop; el texto generado por IA no sustituye esos valores.
- El historial acepta solo roles `user` y `assistant` y se limita antes de enviarse al modelo.
- Las rutas del agente tienen un límite de 15 peticiones por minuto por IP.
- La ubicación que recibe el agente se limita actualmente a la ciudad; no se generan coordenadas ni direcciones.

## 7. Estructura

```text
src/
├── agents/
│   └── product-details/
│       ├── product-details.agent.js
│       └── product-details.prompt.js
├── controllers/
│   └── product-details.controller.js
├── middlewares/
│   ├── error.middleware.js
│   └── validation.middleware.js
├── routes/
│   └── agents.routes.js
├── services/
│   └── product-details.service.js
├── utils/
│   └── app-error.js
├── app.js
└── server.js
```

No hay `repositories/`, `providers/`, `clients/` ni un servicio para consumir Shop. `dotenv` se carga en `server.js` y las variables se leen desde `process.env`.

## 8. Comprobaciones

```bash
npm run check
npm test
```

Las pruebas utilizan una respuesta simulada de Groq, por lo que no necesitan una clave API real. Para probar el flujo completo, inicia también el backend principal y el frontend.
