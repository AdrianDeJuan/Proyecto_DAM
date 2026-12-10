const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const createApp = require('../src/app');

async function listen(server) {
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  return `http://127.0.0.1:${server.address().port}`;
}

async function close(server) {
  if (!server?.listening) return;
  await new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
}

function createMockBackend(name) {
  return http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      const rawBody = Buffer.concat(chunks).toString('utf8');
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        data: {
          service: name,
          method: req.method,
          url: req.url,
          authorization: req.headers.authorization || null,
          body: rawBody ? JSON.parse(rawBody) : null
        },
        error: null
      }));
    });
  });
}

async function createGatewayFixture(t) {
  const mainBackend = createMockBackend('main');
  const agentBackend = createMockBackend('agent');
  const mainApiUrl = await listen(mainBackend);
  const agentApiUrl = await listen(agentBackend);

  const gateway = createApp({
    nodeEnv: 'test',
    corsOrigins: ['http://localhost:4200'],
    mainApiUrl,
    agentApiUrl,
    proxyTimeoutMs: 2000
  });
  const gatewayServer = http.createServer(gateway);
  const gatewayUrl = await listen(gatewayServer);

  t.after(async () => {
    await close(gatewayServer);
    await close(mainBackend);
    await close(agentBackend);
  });

  return gatewayUrl;
}

test('GET /api/shop se reenvía al backend principal y conserva el query string', async (t) => {
  const gatewayUrl = await createGatewayFixture(t);
  const response = await fetch(`${gatewayUrl}/api/shop/products?category=bikes&page=2`);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.data.service, 'main');
  assert.equal(payload.data.url, '/api/shop/products?category=bikes&page=2');
});

test('POST /api/agents se reenvía al backend IA y conserva body y Authorization', async (t) => {
  const gatewayUrl = await createGatewayFixture(t);
  const body = { message: '¿Qué características tiene?', history: [] };
  const response = await fetch(`${gatewayUrl}/api/agents/product-details/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer test-token'
    },
    body: JSON.stringify(body)
  });
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.data.service, 'agent');
  assert.equal(payload.data.method, 'POST');
  assert.equal(payload.data.authorization, 'Bearer test-token');
  assert.deepEqual(payload.data.body, body);
});

test('GET /health informa que el Gateway está activo', async (t) => {
  const gatewayUrl = await createGatewayFixture(t);
  const response = await fetch(`${gatewayUrl}/health`);
  const payload = await response.json();

  assert.equal(response.status, 200);
  assert.equal(payload.data.service, 'revendia-api-gateway');
  assert.equal(payload.data.status, 'ok');
});

test('una ruta fuera de /api devuelve 404 del Gateway', async (t) => {
  const gatewayUrl = await createGatewayFixture(t);
  const response = await fetch(`${gatewayUrl}/unknown`);
  const payload = await response.json();

  assert.equal(response.status, 404);
  assert.equal(payload.error.code, 'GATEWAY_ROUTE_NOT_FOUND');
});
