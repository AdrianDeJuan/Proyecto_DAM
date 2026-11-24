const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const swaggerUi = require('swagger-ui-express');

const productRoutes = require('./routes/product.routes');
const categoryRoutes = require('./routes/category.routes');
const locationRoutes = require('./routes/location.routes');
const roleRoutes = require('./routes/role.routes');
const userRoutes = require('./routes/user.routes');
const sellerRoutes = require('./routes/seller.routes');
const variantRoutes = require('./routes/variant.routes');
const imageRoutes = require('./routes/image.routes');
const authRoutes = require('./routes/auth.routes');
const profileRoutes = require('./routes/profile.routes');
const shopRoutes = require('./routes/shop.routes');
const swaggerSpec = require('./config/swagger');
const AppError = require('./utils/app-error');
const { errorHandler } = require('./middlewares/error.middleware');

const app = express();
const corsOptions = process.env.NODE_ENV === 'development'
  ? { origin: true }
  : { origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim()) : false };

app.use(cors(corsOptions));
app.use(helmet());
app.use(morgan('dev'));
app.use(express.json());

app.get('/health', (_req, res) => {
  const mongoose = require('mongoose');
  return res.status(200).json({
    success: true,
    data: {
      status: 'ok',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
    },
    error: null
  });
});

app.use('/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerSpec));
app.get('/api-docs.json', (_req, res) => res.status(200).json(swaggerSpec));

app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/locations', locationRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/users', userRoutes);
app.use('/api/sellers', sellerRoutes);
app.use('/api/variants', variantRoutes);
app.use('/api/images', imageRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/shop', shopRoutes);

app.use((req, _res, next) => {
  next(new AppError(`Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    404,
    'ROUTE_NOT_FOUND'));
});
app.use(errorHandler);

module.exports = app;
