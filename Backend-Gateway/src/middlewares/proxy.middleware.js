const {
  createProxyMiddleware,
  debugProxyErrorsPlugin,
  loggerPlugin,
  proxyEventsPlugin
} = require('http-proxy-middleware');

const RESPONSE_CORS_HEADERS_PREFIX = 'access-control-';

function createServiceProxy({ target, serviceName, timeoutMs = 60000 }) {
  return createProxyMiddleware({
    target,
    changeOrigin: true,
    xfwd: true,
    timeout: timeoutMs,
    proxyTimeout: timeoutMs,
    ejectPlugins: true,
    plugins: [
      debugProxyErrorsPlugin,
      loggerPlugin,
      proxyEventsPlugin
    ],
    on: {
      proxyReq(proxyReq) {
        // El navegador solo necesita hablar CORS con el Gateway.
        // Las llamadas Gateway -> servicios son servidor a servidor.
        proxyReq.removeHeader('origin');
      },
      proxyRes(proxyRes) {
        // Evita duplicar cabeceras CORS: las gestiona el Gateway.
        for (const headerName of Object.keys(proxyRes.headers)) {
          if (headerName.toLowerCase().startsWith(RESPONSE_CORS_HEADERS_PREFIX)) {
            delete proxyRes.headers[headerName];
          }
        }
      },
      error(error, _req, res) {
        if (res.headersSent) {
          res.end();
          return;
        }

        const isTimeout = error.code === 'ETIMEDOUT'
          || error.code === 'PROXY_TIMEOUT';
        const statusCode = isTimeout ? 504 : 502;

        res.status(statusCode).json({
          success: false,
          data: null,
          error: {
            message: isTimeout
              ? `El servicio ${serviceName} ha tardado demasiado en responder.`
              : `No se pudo conectar con el servicio ${serviceName}.`,
            code: isTimeout ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE',
            details: []
          }
        });
      }
    }
  });
}

module.exports = createServiceProxy;
