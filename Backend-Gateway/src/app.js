const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const createGatewayRouter = require('./routes/gateway.routes');
const { errorHandler } = require('./middlewares/error.middleware');
const { getGatewayConfig } = require('./config/env');

function createApp(config = getGatewayConfig()) {
  const app = express();

  const corsOptions = config.nodeEnv === 'development'
    ? { origin: true }
    : { origin: config.corsOrigins.length ? config.corsOrigins : false };

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(morgan('dev'));

  app.get('/health', (_req, res) => res.status(200).json({
    success: true,
    data: {
      service: 'revendia-api-gateway',
      status: 'ok'
    },
    error: null
  }));

  // No se utiliza express.json() antes del proxy: las peticiones se reenvían
  // como streams para conservar el cuerpo original y sus cabeceras.
  app.use('/api', createGatewayRouter(config));

  app.use((req, res) => res.status(404).json({
    success: false,
    data: null,
    error: {
      message: `Ruta no encontrada en el Gateway: ${req.method} ${req.originalUrl}`,
      code: 'GATEWAY_ROUTE_NOT_FOUND',
      details: []
    }
  }));

  app.use(errorHandler);
  return app;
}

module.exports = createApp;
