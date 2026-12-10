# ReVendia

**ReVendia** es un proyecto académico y de aprendizaje para una tienda de productos de segunda mano. Está construido con React en el frontend y varios servidores Node.js/Express independientes en el backend.

La aplicación permite explorar un catálogo público, gestionar entidades desde un panel de administración, registrar compradores y vendedores, gestionar puntos de venta, mostrar ubicaciones aproximadas en mapas y consultar un asistente de IA para las fichas de producto.

> El proyecto continúa en desarrollo. El catálogo y la gestión administrativa están implementados, pero los procesos de compra, pedidos, pagos y envíos a domicilio quedan fuera del alcance actual.

---

# 1. Empezar desde cero

Esta sección está pensada para alguien que acaba de descargar el proyecto y todavía no sabe cómo ponerlo en marcha. Sigue los pasos en orden. La primera instalación requiere preparar MongoDB, crear los archivos de configuración e instalar las dependencias de las cuatro aplicaciones.

## 1.1. Qué necesitas instalar

Antes de abrir ReVendia, instala lo siguiente:

1. **Node.js y npm.** Instala Node.js `20.19` o superior dentro de la rama 20, o Node.js `22.12` o superior. npm se instala junto con Node.js. Estas versiones satisfacen los requisitos de los servidores y del Vite incluido en el proyecto.
   - Descarga: <https://nodejs.org/>
   - Comprueba la instalación abriendo una terminal y ejecutando:

   ```bash
   node -v
   npm -v
   ```

2. **MongoDB.** Puedes instalar MongoDB Community Server en tu ordenador o utilizar una base de datos de MongoDB Atlas en la nube.
   - MongoDB Community: <https://www.mongodb.com/try/download/community>
   - MongoDB Atlas: <https://www.mongodb.com/products/platform/atlas-database>
   - MongoDB Compass (opcional): <https://www.mongodb.com/products/tools/compass/>

   Si utilizas MongoDB local, asegúrate de que el servicio de MongoDB está iniciado antes de arrancar el backend principal. La configuración de ejemplo espera encontrar MongoDB en `127.0.0.1:27017`.

3. **Un editor de código**, por ejemplo Visual Studio Code: <https://code.visualstudio.com/>.

4. **Claves de los servicios externos.** Para utilizar todas las funciones necesitas una clave de Groq y otra de Geoapify. Más abajo se explica dónde configurarlas.

## 1.2. Descargar y abrir el proyecto

1. Descarga el ZIP de ReVendia o clona el repositorio Git.
2. Si has descargado un ZIP, descomprímelo.
3. Abre en Visual Studio Code la carpeta raíz `ReVendia`, la que contiene las carpetas `Frontend`, `Backend`, `Backend-Agent-IA` y `Backend-Gateway`.
4. Abre una terminal desde esa carpeta. En Visual Studio Code puedes hacerlo desde **Terminal → New Terminal**.

La estructura principal debe verse así:

```text
ReVendia/
├── Frontend/
├── Backend/
├── Backend-Agent-IA/
├── Backend-Gateway/
└── README.md
```

No abras una carpeta individual como si fuera todo el proyecto: necesitaremos acceder a las cuatro aplicaciones.

## 1.3. Preparar MongoDB

El backend principal guarda los usuarios, productos, categorías, vendedores, ubicaciones y demás información en MongoDB.

**Opción A: MongoDB local**

- Instala MongoDB Community Server.
- Inicia el servicio de MongoDB desde el sistema operativo.
- Deja la URI de ejemplo en `Backend/.env` si utilizas la configuración local:

  ```env
  MONGODB_URI=mongodb://127.0.0.1:27017/second_hand_store
  ```

**Opción B: MongoDB Atlas**

- Crea un clúster en Atlas.
- Crea un usuario de base de datos y permite la conexión desde tu IP en la configuración de acceso de red.
- Copia la cadena de conexión que proporciona Atlas y úsala como valor de `MONGODB_URI` en `Backend/.env`.
- Sustituye el usuario, contraseña y nombre de base de datos por los de tu configuración. No compartas esa cadena porque contiene credenciales.

No tienes que crear manualmente las colecciones. Mongoose y el seeder las crearán cuando sea necesario.

## 1.4. Crear los cuatro archivos `.env`

Cada aplicación tiene su propio archivo `.env`. El proyecto incluye un `.env.example` en cada carpeta, pero **no incluye tus claves privadas**.

Tienes que copiar cada ejemplo y crear el archivo `.env` correspondiente:

| Aplicación | Archivo que debes crear |
|---|---|
| Backend principal | `Backend/.env` |
| Backend de agentes | `Backend-Agent-IA/.env` |
| Gateway | `Backend-Gateway/.env` |
| Frontend | `Frontend/.env` |

Abre una terminal en cada carpeta y copia el ejemplo. En Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

En macOS o Linux:

```bash
cp .env.example .env
```

Después abre cada `.env` y completa los valores que correspondan.

### `Backend/.env`

Este archivo configura el servidor principal, MongoDB, JWT y Geoapify. Como mínimo, revisa:

```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://127.0.0.1:27017/second_hand_store

JWT_SECRET=pon_aqui_un_secreto_aleatorio_de_al_menos_32_bytes
JWT_EXPIRES_IN=1h
JWT_ISSUER=revendia-api
JWT_AUDIENCE=revendia-client

GEOAPIFY_API_KEY=tu_clave_de_geoapify

SEED_ADMIN_NAME=Administrador
SEED_ADMIN_EMAIL=admin@example.com
SEED_ADMIN_PASSWORD=elige_una_contrasena_segura
ALLOW_DESTRUCTIVE_SEED=false

CORS_ORIGIN=http://localhost:4200
```

- `MONGODB_URI`: dirección de MongoDB local o Atlas.
- `JWT_SECRET`: secreto utilizado para firmar los JWT. Debe ser aleatorio y tener al menos 32 bytes. No uses el texto de ejemplo en una instalación real.
- `JWT_EXPIRES_IN`: duración del JWT, por ejemplo `1h`.
- `GEOAPIFY_API_KEY`: clave para convertir direcciones escritas en coordenadas. Es necesaria para la búsqueda de direcciones mediante Geoapify; la selección manual de un punto sobre el mapa no requiere esa búsqueda.
- `SEED_ADMIN_EMAIL` y `SEED_ADMIN_PASSWORD`: credenciales del administrador que creará el seeder. Guarda la contraseña porque la necesitarás para iniciar sesión.
- `ALLOW_DESTRUCTIVE_SEED`: protección adicional para impedir que el seeder destructivo se ejecute en producción por accidente.

Puedes crear una clave de Geoapify en <https://myprojects.geoapify.com/>. Consulta sus límites en <https://www.geoapify.com/pricing/>.

### `Backend-Agent-IA/.env`

Este archivo configura el servidor independiente del asistente de IA:

```env
NODE_ENV=development
PORT=3100

GROQ_API_KEY=tu_clave_de_groq
GROQ_MODEL=openai/gpt-oss-20b
GROQ_BASE_URL=https://api.groq.com/openai/v1
GROQ_TIMEOUT_MS=30000
MAX_HISTORY_MESSAGES=12

CORS_ORIGIN=http://localhost:4200
```

- `GROQ_API_KEY`: clave privada de Groq. Es obligatoria para arrancar este servidor.
- `GROQ_MODEL`: modelo que utilizará el agente.
- `GROQ_TIMEOUT_MS`: tiempo máximo de espera de las peticiones a Groq.
- `MAX_HISTORY_MESSAGES`: límite de mensajes de historial considerado por el servicio.

Puedes crear una clave en <https://console.groq.com/keys/>. **Nunca pongas esta clave en el `.env` del frontend.**

### `Backend-Gateway/.env`

Este archivo configura el punto de entrada que utilizará React:

```env
NODE_ENV=development
PORT=3200

MAIN_API_URL=http://127.0.0.1:3000
AGENT_API_URL=http://127.0.0.1:3100

CORS_ORIGIN=http://localhost:4200
PROXY_TIMEOUT_MS=60000
```

Las dos URL de destino deben contener únicamente el protocolo, host y puerto. No añadas `/api` al final.

### `Frontend/.env`

El frontend solo necesita conocer la dirección del Gateway:

```env
VITE_API_URL=http://localhost:3200/api
```

No añadas aquí claves de Geoapify ni de Groq. Las claves de servicios externos deben permanecer en el backend correspondiente.

> Después de modificar cualquier `.env`, reinicia el servidor correspondiente. Vite también debe reiniciarse para volver a leer sus variables.

## 1.5. Instalar las dependencias

Cada carpeta es una aplicación independiente y tiene su propio `package.json`. Por eso hay que instalar sus dependencias por separado.

Desde la carpeta raíz `ReVendia`, ejecuta estos comandos. Puedes hacerlo en una sola terminal, uno detrás de otro:

```bash
cd Backend
npm install

cd ../Backend-Agent-IA
npm install

cd ../Backend-Gateway
npm install

cd ../Frontend
npm install
```

Espera a que cada `npm install` termine antes de ejecutar el siguiente. El comando descarga las librerías necesarias, como React, Express, Mongoose, Zod, Leaflet y `http-proxy-middleware`.

El Gateway puede crear su propio `package-lock.json` durante esta instalación si todavía no está presente.

**¿Tengo que repetir `npm install` siempre?** No. Normalmente se ejecuta la primera vez que preparas el proyecto o cuando cambian las dependencias de una aplicación.

## 1.6. (Opcional) Crear los datos de demostración

Si quieres entrar en una tienda con productos, categorías, variantes, imágenes y cuentas de demostración, puedes ejecutar el seeder del backend principal.

Asegúrate primero de que:

- MongoDB está iniciado y la URI funciona.
- `Backend/.env` está configurado.
- `SEED_ADMIN_EMAIL` tiene un correo válido.
- `SEED_ADMIN_PASSWORD` tiene una contraseña válida.

Desde la carpeta `Backend`:

```bash
npm run seed
```

El seeder crea el administrador con el email y contraseña configurados en `Backend/.env`, además de los datos de demostración.

> **MUY IMPORTANTE: el seeder es destructivo.** Antes de generar los datos, elimina y vuelve a crear las colecciones de datos de demostración. Conserva la colección `RevokeToken` para no reactivar JWT que ya hayan sido revocados. No lo ejecutes sobre una base de datos con información que quieras conservar. Haz una copia de seguridad antes.
>
> En el `package.json` también existen `seed:clear` y `seed:reset`, pero actualmente ambos invocan el mismo archivo de seeder. No los consideres operaciones seguras o no destructivas.

Las cuentas de vendedor y comprador de demostración generadas por el seeder no están destinadas al inicio de sesión; el administrador es la cuenta con credenciales configuradas en el `.env`.

## 1.7. Arrancar ReVendia

ReVendia está formada por cuatro aplicaciones que deben estar funcionando al mismo tiempo. Para verlo de forma sencilla, abre **cuatro terminales**, una para cada servidor. No cierres esas terminales mientras utilices la aplicación.

Antes de arrancar, comprueba que MongoDB está iniciado.

### Terminal 1 — Backend principal

Abre una terminal nueva en Visual Studio Code y ejecuta:

```bash
cd Backend
npm run dev
```

Este servidor conecta con MongoDB y escucha en `http://localhost:3000`.

### Terminal 2 — Backend de agentes IA

Abre otra terminal y ejecuta:

```bash
cd Backend-Agent-IA
npm run dev
```

Este servidor escucha en `http://localhost:3100`. Necesita que `GROQ_API_KEY` esté configurada.

### Terminal 3 — API Gateway

Abre una tercera terminal y ejecuta:

```bash
cd Backend-Gateway
npm run dev
```

Este servidor escucha en `http://localhost:3200`. Reenvía las peticiones del frontend al backend principal o al backend de agentes según la ruta.

### Terminal 4 — Frontend

Abre una cuarta terminal y ejecuta:

```bash
cd Frontend
npm run dev
```

Vite abre normalmente el navegador en `http://localhost:4200`. Si no se abre automáticamente, copia esa dirección en el navegador.

**Orden recomendado:** inicia primero MongoDB, después el backend principal y el backend de agentes, luego el Gateway y finalmente el frontend. El Gateway necesita que los backends de destino estén arrancados para poder reenviarles peticiones.

Para detener cualquiera de los servidores, vuelve a su terminal y pulsa `Ctrl + C`.

## 1.8. Comprobar que todo funciona

Puedes abrir estas direcciones en el navegador:

| Dirección | Qué comprueba |
|---|---|
| `http://localhost:4200` | La tienda frontend. |
| `http://localhost:3200/health` | Que el Gateway responde. |
| `http://localhost:3000/health` | Que el backend principal responde y muestra el estado de MongoDB. |
| `http://localhost:3100/health` | Que el backend de agentes responde. |
| `http://localhost:3200/api/shop/home` | Que el Gateway puede reenviar una petición a Shop. |
| `http://localhost:3200/api/agents` | Que el Gateway puede reenviar una petición al backend de agentes. |
| `http://localhost:3000/api-docs` | La documentación Swagger del backend principal. |

Las rutas `/health` comprueban cada proceso por separado. En concreto, `/health` del Gateway confirma que el Gateway responde, pero no garantiza por sí solo que los otros dos servidores estén disponibles. Las dos comprobaciones de `/api/...` permiten probar el reenvío.

---

# 2. Arquitectura general

El proyecto está dividido en cuatro aplicaciones independientes:

| Aplicación | Puerto local | Responsabilidad |
|---|---:|---|
| `Frontend` | `4200` | Interfaz de usuario, tienda pública y panel de administración. |
| `Backend-Gateway` | `3200` | Punto de entrada HTTP del frontend y proxy hacia los backends internos. |
| `Backend` | `3000` | API principal, autenticación, reglas de negocio y acceso a MongoDB. |
| `Backend-Agent-IA` | `3100` | Agente de detalle de producto y comunicación con Groq. |

### Flujo de las peticiones

```mermaid
flowchart TD
    FE[Frontend React - 4200] --> GW[API Gateway - 3200]
    GW -->|/api/agents/*| IA[Backend Agent IA - 3100]
    GW -->|resto de /api/*| API[Backend principal - 3000]
    API --> DB[(MongoDB)]
    IA --> GROQ[Groq API]
```

- Las peticiones `/api/agents/*` se reenvían al backend de agentes.
- El resto de peticiones `/api/*` se reenvían al backend principal.
- El Gateway no implementa lógica de negocio, no consulta MongoDB y no valida JWT. Reenvía la petición y la respuesta del servicio de destino.
- La autenticación y autorización se mantienen en el backend principal. El asistente aplica sus propios límites de uso en el backend de agentes.

---

# 3. Tecnologías y librerías

## Frontend

- **React** y **React DOM**: construcción de la interfaz mediante componentes.
- **React Router DOM**: navegación entre páginas y rutas protegidas.
- **Vite** y **`@vitejs/plugin-react`**: servidor de desarrollo y compilación.
- **Leaflet** y **React Leaflet**: mapas interactivos, selección de puntos y visualización de zonas aproximadas.
- **CSS**: estilos de la aplicación.
- **Context API y hooks de React**: estado compartido, sesión, tema y lógica reutilizable.

## Backend principal

- **Node.js**: entorno de ejecución.
- **Express 5**: API REST y middlewares.
- **MongoDB**: base de datos documental.
- **Mongoose 8**: modelos, esquemas, validaciones y consultas a MongoDB.
- **Zod**: validación de parámetros, cuerpos y consultas HTTP.
- **JSON Web Token (`jsonwebtoken`)**: autenticación mediante JWT.
- **Argon2**: hash y verificación de contraseñas.
- **Geoapify Geocoding API**: conversión de direcciones en coordenadas.
- **Swagger (`swagger-jsdoc`, `swagger-ui-express`)**: documentación interactiva de la API.
- **`dotenv`**: carga de variables de entorno.
- **`cors`**, **Helmet** y **Morgan**: CORS, cabeceras de seguridad y registro de peticiones.
- **`slugify`**: generación de slugs.
- **Nodemon**: reinicio automático del servidor durante el desarrollo.

## Backend de agentes de IA

- **Express 5**: servidor independiente para los agentes.
- **Groq API**: generación de respuestas del asistente.
- **`fetch` nativo de Node.js**: comunicación HTTP con Groq; no se utiliza un SDK específico de Groq.
- **Zod**: validación del contexto, mensajes e historial recibidos.
- **`express-rate-limit`**: limitación de peticiones al asistente.
- **`dotenv`**, **`cors`** y Helmet: configuración, CORS y cabeceras de seguridad.

El modelo se configura mediante `GROQ_MODEL`. El valor predeterminado del proyecto es `openai/gpt-oss-20b`.

## API Gateway

- **Express 5**: servidor de entrada.
- **`http-proxy-middleware`**: reenvío de peticiones a los backends internos.
- **`dotenv`**: configuración de las URL de destino y del puerto.
- **`cors`**, Helmet y Morgan: CORS, cabeceras de seguridad y registro de peticiones.

---

# 4. Funcionalidades principales

## Tienda pública

- Página de inicio con categorías y productos recientes.
- Catálogo de productos con búsqueda, filtros y ordenación.
- Filtros por categoría, vendedor, ubicación, rango de precios y atributos de variantes definidos por cada categoría.
- Paginación de resultados.
- Vista de productos en cuadrícula (Grid) o lista.
- Página de detalle con imágenes, variantes, características, vendedor y ubicación aproximada.
- Asistente de IA en el detalle del producto, con resumen, recomendaciones y chat.

## Panel de administración

Gestión de las entidades principales: productos, variantes, categorías, vendedores, ubicaciones, usuarios y roles. Los dashboards incluyen filtros específicos según la entidad, además de operaciones de administración como edición, activación/desactivación, papelera y restauración cuando corresponde.

## Usuarios y autenticación

- Registro e inicio de sesión con email y contraseña.
- Un usuario puede tener varios roles.
- Roles utilizados: `admin`, `buyer` y `seller`.
- El registro permite crear una cuenta compradora o una cuenta compradora y vendedora.
- Las cuentas de vendedor deben disponer de al menos un punto de venta.
- Las contraseñas se almacenan mediante hash Argon2.
- La autenticación utiliza JWT con expiración configurable y revocación mediante la colección `RevokeToken`.
- No se ha implementado un flujo de Refresh Tokens.

## Productos, categorías y variantes

- Las categorías pueden definir atributos dinámicos para productos y variantes.
- El producto mantiene sus datos generales y referencias a categoría, vendedor, ubicación y variantes.
- Las variantes se almacenan como documentos independientes y contienen datos como SKU, precio, stock, estado y atributos propios.
- Las reglas de negocio verifican las relaciones entre productos, vendedores, ubicaciones, categorías y variantes.

## Ubicaciones y mapas

- Cada ubicación pertenece a un usuario vendedor.
- El backend utiliza Geoapify para convertir una dirección en coordenadas cuando es necesario.
- Las coordenadas exactas se conservan en el backend.
- Para la tienda pública se utilizan coordenadas aproximadas, evitando exponer el punto exacto del vendedor.
- Leaflet/React Leaflet muestra el mapa y la zona aproximada; OpenStreetMap proporciona la capa cartográfica utilizada como fondo.

## Asistente de IA

- El frontend obtiene desde Shop los datos del producto y los productos candidatos para recomendaciones.
- El frontend prepara y envía el contexto al backend de agentes.
- El backend valida ese contexto y utiliza Groq para generar el resumen o responder al chat.
- El backend de agentes no consulta directamente MongoDB ni la API principal de Shop.
- Los precios, el stock y la disponibilidad que se muestran en la ficha siguen procediendo de Shop, no del texto generado por la IA.

---

# 5. Entidades principales

| Entidad | Descripción |
|---|---|
| `User` | Cuenta, email, contraseña cifrada mediante hash y referencias a roles. |
| `Profile` | Datos personales del usuario; relación uno a uno con `User`. |
| `Role` | Roles y permisos (`admin`, `buyer`, `seller`). |
| `Seller` | Información comercial asociada a un usuario vendedor. |
| `Location` | Punto de venta asociado a un usuario, con dirección y coordenadas privadas/públicas. |
| `Category` | Categorías y definiciones de atributos dinámicos. |
| `Product` | Información general del producto y referencias a categoría, vendedor y ubicación. |
| `Variant` | Opciones del producto con SKU, precio, stock y atributos. |
| `Image` | Imágenes asociadas a distintas entidades mediante `entityType` y `entityId`. |
| `RevokeToken` | Registro de identificadores JWT revocados. |

Las eliminaciones de entidades que utilizan borrado lógico se gestionan desde los servicios para preservar las relaciones y permitir restauraciones controladas.

---

# 6. Estructura del proyecto

```text
ReVendia/
├── Frontend/
│   └── src/
│       ├── components/   # Componentes compartidos
│       ├── context/      # Estado global y sesión
│       ├── features/     # Funcionalidades por dominio
│       ├── hooks/        # Hooks reutilizables
│       ├── pages/        # Páginas asociadas a rutas
│       ├── routes/       # Rutas y guards
│       ├── services/     # Comunicación HTTP
│       └── utils/        # Utilidades
│
├── Backend/
│   └── src/
│       ├── config/       # Conexión a MongoDB y Swagger
│       ├── controllers/  # Controladores HTTP
│       ├── middlewares/  # Autenticación, autorización, validación y errores
│       ├── models/       # Esquemas Mongoose
│       ├── repositories/ # Consultas y persistencia
│       ├── routes/       # Endpoints REST
│       ├── seeders/      # Datos de demostración y migraciones
│       ├── services/     # Lógica de negocio
│       └── utils/        # Funciones auxiliares
│
├── Backend-Agent-IA/
│   └── src/
│       ├── agents/       # Instrucciones y mensajes del agente
│       ├── controllers/
│       ├── middlewares/
│       ├── routes/
│       ├── services/     # Lógica del agente y llamadas a Groq
│       └── utils/
│
└── Backend-Gateway/
    └── src/
        ├── config/
        ├── middlewares/  # Proxy y errores
        ├── routes/       # Enrutamiento a los servicios internos
        ├── app.js
        └── server.js
```

### Flujo interno del backend principal

`routes → middlewares → controllers → services → repositories → models/MongoDB`.

- **Routes** declaran endpoints y sus middlewares.
- **Middlewares** validan, autentican, autorizan o gestionan errores.
- **Controllers** traducen la petición HTTP en una llamada al Service y construyen la respuesta.
- **Services** contienen las reglas de negocio y coordinan operaciones.
- **Repositories** encapsulan consultas y operaciones de persistencia.
- **Models** definen los documentos y las reglas de Mongoose.

---

# 7. Documentación, pruebas y compilación

## Documentación de la API principal

Con el backend principal iniciado, abre:

- Swagger UI: <http://localhost:3000/api-docs>
- Especificación JSON: <http://localhost:3000/api-docs.json>

## Pruebas del backend de agentes

Desde `Backend-Agent-IA`:

```bash
npm run check
npm test
```

## Pruebas del Gateway

Desde `Backend-Gateway`:

```bash
npm test
```

## Compilar el frontend

Desde `Frontend`:

```bash
npm run build
```

Para servir localmente la compilación:

```bash
npm run preview
```

---

# 8. Problemas habituales al iniciar

### El backend principal dice que no puede conectar con MongoDB

- Comprueba que MongoDB esté iniciado.
- Revisa `MONGODB_URI` en `Backend/.env`.
- Si utilizas Atlas, revisa el usuario, contraseña, nombre del clúster y permisos de red.

### El backend de agentes no arranca porque falta `GROQ_API_KEY`

- Comprueba que has creado `Backend-Agent-IA/.env`.
- Verifica que `GROQ_API_KEY` tenga una clave válida y no esté vacía.
- Reinicia el servidor después de modificar el `.env`.

### No se pueden buscar direcciones en el mapa

- Comprueba `GEOAPIFY_API_KEY` en `Backend/.env`.
- La selección manual de un punto en el mapa no necesita una llamada de geocodificación, pero buscar una dirección escrita sí.

### El frontend no consigue comunicarse con las APIs

- Asegúrate de que los cuatro servidores están iniciados.
- Comprueba que el Gateway usa `MAIN_API_URL=http://127.0.0.1:3000` y `AGENT_API_URL=http://127.0.0.1:3100`.
- Comprueba que `Frontend/.env` contiene `VITE_API_URL=http://localhost:3200/api`.
- Si modificas `.env`, reinicia el servidor correspondiente.

### Error `EADDRINUSE`

Significa que el puerto ya está siendo utilizado por otro proceso. Cierra la instancia anterior o libera el puerto y vuelve a iniciar el servidor.

### El comando `npm` no se reconoce

Node.js/npm no está instalado correctamente o no está disponible en el PATH. Instala Node.js y abre una terminal nueva; después comprueba `node -v` y `npm -v`.

---

# 9. Servicios externos y atribuciones

- [Geoapify — crear proyecto y API Key](https://myprojects.geoapify.com/)
- [Geoapify — planes y límites](https://www.geoapify.com/pricing/)
- [Groq Console — API Keys](https://console.groq.com/keys)
- [Leaflet](https://leafletjs.com/)
- [OpenStreetMap — política de uso de tiles](https://operations.osmfoundation.org/policies/tiles/)

Leaflet es la biblioteca que permite interactuar con el mapa; OpenStreetMap proporciona la cartografía de fondo. Al utilizar los servidores públicos de tiles de OpenStreetMap hay que respetar su política de uso y mantener la atribución visible.

---

# 10. Alcance actual y mejoras futuras

El proyecto se centra actualmente en la exploración del catálogo, la gestión administrativa, autenticación, ubicaciones y asistencia mediante IA.

Quedan para futuras iteraciones, entre otras posibles mejoras:

- Carrito, pedidos, pagos y proceso de compra.
- Envíos y direcciones de entrega a domicilio.
- Renovación de sesión mediante Refresh Tokens.
- Nuevos agentes de IA y más contextos de conversación.

---

# 11. Notas de seguridad

- No compartas ni subas claves de Geoapify, Groq, secretos JWT ni contraseñas de administración.
- Los archivos `.env` no deben subirse al repositorio Git.
- El Gateway no sustituye a la autenticación y autorización del backend principal.
- Los datos de producto y stock mostrados al comprador proceden de la API Shop; las respuestas del agente son informativas.
- Las ubicaciones públicas utilizan coordenadas aproximadas. No deben exponerse las coordenadas privadas.

---

**ReVendia** — proyecto en desarrollo.
