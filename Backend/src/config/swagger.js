const swaggerJSDoc = require('swagger-jsdoc');

const definition = {
  openapi: '3.0.3',
  info: {
    title: 'Second-Hand Store API',
    version: '1.1.0',
    description: 'API REST para productos de segunda mano con Express, MongoDB, Mongoose y validación Zod.'
  },
  servers: [{ url: 'http://localhost:3000', description: 'Servidor local' }],
  tags: [{
    name: 'Products',
    description: 'Operaciones sobre productos de segunda mano'
  }],
  components: {
    schemas: {
      Product: {
        type: 'object',
        required: ['name', 'description', 'price', 'category', 'seller'],
        properties: {
          _id: { type: 'string', example: '68b7f8d5d4e7a7a2d2c5f123' },
          name: { type: 'string', minLength: 2, maxLength: 120, example: 'Bicicleta de montaña' },
          description: { type: 'string', minLength: 5, maxLength: 2000, example: 'Bicicleta usada en buen estado.' },
          price: { type: 'number', minimum: 0, example: 350 },
          category: { type: 'string', minLength: 2, maxLength: 80, example: 'Deporte' },
          status: { type: 'string', enum: ['available', 'reserved', 'sold'], example: 'available' },
          seller: { type: 'string', minLength: 2, maxLength: 120, example: 'Ana García' },
          images: { type: 'array', maxItems: 10, items: { type: 'string', format: 'uri' } },
          slug: { type: 'string', example: 'bicicleta-de-montana' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          deletedAt: { type: 'string', format: 'date-time', nullable: true },
          isActive: { type: 'boolean', example: true }
        }
      },
      ProductInput: {
        type: 'object',
        required: ['name', 'description', 'price', 'category', 'seller'],
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 120 },
          description: { type: 'string', minLength: 5, maxLength: 2000 },
          price: { type: 'number', minimum: 0 },
          category: { type: 'string', minLength: 2, maxLength: 80 },
          status: { type: 'string', enum: ['available', 'reserved', 'sold'] },
          seller: { type: 'string', minLength: 2, maxLength: 120 },
          images: { type: 'array', maxItems: 10, items: { type: 'string', format: 'uri' } },
          slug: { type: 'string', description: 'Se genera a partir del nombre si no se envía.' }
        }
      },
      ProductUpdate: {
        type: 'object',
        minProperties: 1,
        properties: {
          name: { type: 'string', minLength: 2, maxLength: 120 },
          description: { type: 'string', minLength: 5, maxLength: 2000 },
          price: { type: 'number', minimum: 0 },
          category: { type: 'string', minLength: 2, maxLength: 80 },
          status: { type: 'string', enum: ['available', 'reserved', 'sold'] },
          seller: { type: 'string', minLength: 2, maxLength: 120 },
          images: { type: 'array', maxItems: 10, items: { type: 'string', format: 'uri' } },
          slug: { type: 'string' }
        }
      },
      IsActiveInput: {
        type: 'object',
        required: ['isActive'],
        properties: { isActive: { type: 'boolean', example: false } }
      },
      StatusInput: {
        type: 'object',
        required: ['status'],
        properties: { status: { type: 'string', enum: ['available', 'reserved', 'sold'], example: 'reserved' } }
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          data: { nullable: true, example: null },
          error: {
            type: 'object',
            properties: {
              message: { type: 'string', example: 'Error de validación' },
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              details: { type: 'array', items: { type: 'object' } }
            }
          }
        }
      }
    },
    parameters: {
      ProductId: {
        name: 'id',
        in: 'path',
        required: true,
        description: 'MongoDB ObjectId del producto',
        schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$', example: '68b7f8d5d4e7a7a2d2c5f123' }
      },
      Page: { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
      Limit: { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 10 } },
      Search: { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Busca por nombre, descripción, categoría o vendedor' },
      Category: { name: 'category', in: 'query', schema: { type: 'string' } },
      Status: { name: 'status', in: 'query', schema: { type: 'string', enum: ['available', 'reserved', 'sold'] } },
      Seller: { name: 'seller', in: 'query', schema: { type: 'string' } },
      MinPrice: { name: 'minPrice', in: 'query', schema: { type: 'number', minimum: 0 } },
      MaxPrice: { name: 'maxPrice', in: 'query', schema: { type: 'number', minimum: 0 } },
      SortBy: { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['createdAt', 'updatedAt', 'price', 'name'], default: 'createdAt' } },
      Order: { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } }
    }
  }
};

const swaggerSpec = swaggerJSDoc({
  definition,
  apis: ['./src/routes/*.js']
});

module.exports = swaggerSpec;
