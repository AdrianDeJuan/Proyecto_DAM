const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const errorHandler = require('./middlewares/error.middleware').errorHandler;
const AppError = require('./utils/app-error');
const createAgentsRouter = require('./routes/agents.routes');
const ProductDetailsService = require('./services/product-details.service');

function createApp({ productDetailsService } = {}) {
  const app = express();
  const productDetails = productDetailsService || new ProductDetailsService();

  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:4200')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  const corsOptions = process.env.NODE_ENV === 'development'
    ? { origin: true }
    : { origin: allowedOrigins };

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(express.json({ limit: '80kb' }));

  app.get('/health', (_req, res) => res.status(200).json({
    success: true,
    data: {
      service: 'revendia-agent-backend',
      status: 'ok'
    },
    error: null
  }));

  app.use('/api/agents', createAgentsRouter({ productDetailsService: productDetails }));

  app.use((req, _res, next) => {
    next(new AppError(
      `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
      404,
      'ROUTE_NOT_FOUND'
    ));
  });

  app.use(errorHandler);
  return app;
}

module.exports = createApp;
