function parseServiceUrl(value, variableName) {
  if (!value) {
    throw new Error(`${variableName} es obligatoria en el .env del Gateway`);
  }

  let parsed;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${variableName} debe ser una URL válida`);
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error(`${variableName} debe utilizar http o https`);
  }

  if (parsed.pathname !== '/' || parsed.search || parsed.hash) {
    throw new Error(`${variableName} debe contener únicamente el origen, sin rutas ni parámetros`);
  }

  return parsed.origin;
}

function getGatewayConfig(env = process.env) {
  const port = Number(env.PORT || 3200);
  const proxyTimeoutMs = Number(env.PROXY_TIMEOUT_MS || 60000);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT debe ser un puerto válido entre 1 y 65535');
  }

  if (!Number.isFinite(proxyTimeoutMs) || proxyTimeoutMs <= 0) {
    throw new Error('PROXY_TIMEOUT_MS debe ser un número mayor que 0');
  }

  const corsOrigins = (env.CORS_ORIGIN || 'http://localhost:4200')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    nodeEnv: env.NODE_ENV || 'development',
    port,
    mainApiUrl: parseServiceUrl(
      env.MAIN_API_URL || 'http://localhost:3000',
      'MAIN_API_URL'
    ),
    agentApiUrl: parseServiceUrl(
      env.AGENT_API_URL || 'http://localhost:3100',
      'AGENT_API_URL'
    ),
    corsOrigins,
    proxyTimeoutMs
  };
}

module.exports = { getGatewayConfig };
