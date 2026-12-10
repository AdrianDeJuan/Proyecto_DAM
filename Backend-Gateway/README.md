# ReVendia API Gateway

Servidor Express que actúa como único punto de entrada HTTP del frontend y reenvía las peticiones a los backends internos mediante `http-proxy-middleware`.

## Responsabilidades

- Reenvía `/api/agents/*` a `Backend-Agent-IA`.
- Reenvía el resto de `/api/*` a `Backend`.
- Conserva método HTTP, ruta, query string, cuerpo y cabeceras necesarias (incluido `Authorization`).
- Devuelve al frontend el estado y el cuerpo de la respuesta del servicio destino.
- Gestiona CORS para el navegador, registra peticiones y expone `/health`.
- Devuelve `502` cuando un servicio no está disponible y `504` cuando supera el tiempo máximo configurado.

El Gateway no contiene lógica de negocio, no consulta MongoDB ni valida JWT. La validación y autorización siguen en el backend principal; el límite de uso del asistente sigue en el backend de agentes.

## Estructura

```text
src/
├── config/
│   └── env.js
├── middlewares/
│   ├── error.middleware.js
│   └── proxy.middleware.js
├── routes/
│   └── gateway.routes.js
├── app.js
└── server.js
```

No hay carpeta `services/`: el Gateway solamente enruta y reenvía peticiones.

## Requisitos e instalación

Requiere Node.js 20 o superior.

```bash
npm install
```

Copia `.env.example` como `.env` y comprueba las direcciones de los dos backends.

```bash
npm run dev
```

El Gateway escucha por defecto en `http://localhost:3200`.

## Enrutamiento

| Ruta pública | Servicio destino |
|---|---|
| `/api/agents/*` | `${AGENT_API_URL}/api/agents/*` |
| El resto de `/api/*` | `${MAIN_API_URL}/api/*` |
| `/health` | Estado del propio Gateway |

`MAIN_API_URL` y `AGENT_API_URL` deben ser solo el origen (`http://host:puerto`), sin añadir `/api`.

## Cabeceras y CORS

El navegador realiza peticiones únicamente al Gateway. Este gestiona CORS y reenvía las peticiones a los backends en una comunicación servidor a servidor. Por eso se elimina la cabecera `Origin` antes de reenviar y se descartan las cabeceras CORS de las respuestas internas. La cabecera `Authorization` se conserva para que el backend principal pueda validar el JWT.

## Pruebas

```bash
npm test
```

Las pruebas levantan backends HTTP simulados y verifican el destino, método, ruta, query string, cuerpo y cabecera `Authorization`.
