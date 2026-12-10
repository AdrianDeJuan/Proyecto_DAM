const express = require('express');
const createServiceProxy = require('../middlewares/proxy.middleware');

function createGatewayRouter({ mainApiUrl, agentApiUrl, proxyTimeoutMs }) {
  const router = express.Router();

  // Express retira "/agents" de req.url al entrar en este middleware.
  // Por eso el target conserva el prefijo /api/agents del backend destino.
  router.use(
    '/agents',
    createServiceProxy({
      target: `${agentApiUrl}/api/agents`,
      serviceName: 'backend de agentes',
      timeoutMs: proxyTimeoutMs
    })
  );

  // El resto de /api/* se reenvía al backend principal.
  // El target conserva /api porque Express ya ha retirado ese prefijo.
  router.use(
    '/',
    createServiceProxy({
      target: `${mainApiUrl}/api`,
      serviceName: 'backend principal',
      timeoutMs: proxyTimeoutMs
    })
  );

  return router;
}

module.exports = createGatewayRouter;
