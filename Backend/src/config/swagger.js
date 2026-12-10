const swaggerJSDoc = require('swagger-jsdoc');

const schemas = {
  Product: {
    type: 'object',
    required: ['name',
      'slug',
      'description',
      'category',
      'seller',
      'location'],
    properties: {
      _id: { type: 'string' },
      name: {
        type: 'string',
        minLength: 2,
        maxLength: 120
      },
      slug: {
        type: 'string',
        example: 'bicicleta-de-montana'
      },
      description: {
        type: 'string',
        minLength: 5,
        maxLength: 2000
      },
      category: {
        oneOf: [{ type: 'string' },
        { $ref: '#/components/schemas/Category' }]
      },
      seller: {
        oneOf: [{ type: 'string' },
        { $ref: '#/components/schemas/Seller' }]
      },
      location: {
        oneOf: [{ type: 'string' },
        { $ref: '#/components/schemas/Location' }]
      },
      status: {
        type: 'string',
        enum: ['available',
          'reserved',
          'sold',
          'draft']
      },
      deletedAt: {
        type: 'string',
        format: 'date-time',
        nullable: true
      },
      isActive: { type: 'boolean' },
      createdAt: {
        type: 'string',
        format: 'date-time'
      },
      updatedAt: {
        type: 'string',
        format: 'date-time'
      }
    }
  },
  ProductInput: {
    type: 'object',
    required: ['name',
      'description',
      'category',
      'seller',
      'location'],
    properties: {
      name: {
        type: 'string',
        minLength: 2,
        maxLength: 120
      },
      description: {
        type: 'string',
        minLength: 5,
        maxLength: 2000
      },
      category: {
        type: 'string',
        description: 'ObjectId de Category'
      },
      seller: {
        type: 'string',
        description: 'ObjectId de Seller'
      },
      location: {
        type: 'string',
        description: 'ObjectId de Location'
      },
      status: {
        type: 'string',
        enum: ['available',
          'reserved',
          'sold',
          'draft']
      },
      slug: {
        type: 'string',
        description: 'Se genera a partir del nombre si no se envía.'
      }
    }
  },
  ProductUpdate: {
    type: 'object',
    minProperties: 1,
    properties: {
      name: {
        type: 'string',
        minLength: 2,
        maxLength: 120
      },
      description: {
        type: 'string',
        minLength: 5,
        maxLength: 2000
      },
      category: { type: 'string' },
      seller: { type: 'string' },
      location: { type: 'string' },
      status: {
        type: 'string',
        enum: ['available',
          'reserved',
          'sold',
          'draft']
      },
      slug: { type: 'string' }
    }
  },
  Category: {
    type: 'object',
    properties: {
      _id: { type: 'string' },
      name: { type: 'string' },
      slug: { type: 'string' },
      description: { type: 'string' },
      isActive: { type: 'boolean' }
    }
  },
  CategoryInput: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string' },
      slug: { type: 'string' },
      description: { type: 'string' },
      isActive: { type: 'boolean' }
    }
  },
  CategoryUpdate: {
    type: 'object',
    minProperties: 1,
    properties: {
      name: { type: 'string' },
      slug: { type: 'string' },
      description: { type: 'string' },
      isActive: { type: 'boolean' }
    }
  },
  Location: {
    type: 'object',
    required: ['user', 'city', 'latitude', 'longitude'],
    properties: {
      _id: { type: 'string' },
      user: { type: 'string' },
      city: { type: 'string' },
      street: { type: 'string' },
      postalCode: { type: 'string' },
      country: { type: 'string' },
      latitude: { type: 'number', description: 'Coordenada privada, solo en vistas de administración.' },
      longitude: { type: 'number', description: 'Coordenada privada, solo en vistas de administración.' },
      publicLatitude: { type: 'number', description: 'Coordenada aproximada expuesta en la tienda pública.' },
      publicLongitude: { type: 'number', description: 'Coordenada aproximada expuesta en la tienda pública.' },
      approximationRadiusMeters: { type: 'number' },
      isActive: { type: 'boolean' }
    }
  },
  LocationInput: {
    type: 'object',
    required: ['user', 'city', 'latitude', 'longitude'],
    properties: {
      user: { type: 'string' },
      city: { type: 'string' },
      street: { type: 'string' },
      postalCode: { type: 'string' },
      country: { type: 'string' },
      latitude: { type: 'number' },
      longitude: { type: 'number' },
      isActive: { type: 'boolean' }
    }
  },
  LocationUpdate: {
    type: 'object',
    minProperties: 1,
    properties: {
      city: { type: 'string' },
      street: { type: 'string' },
      postalCode: { type: 'string' },
      country: { type: 'string' },
      latitude: { type: 'number' },
      longitude: { type: 'number' },
      isActive: { type: 'boolean' }
    }
  },
  Role: {
    type: 'object',
    properties: {
      _id: { type: 'string' },
      name: { type: 'string' },
      description: { type: 'string' },
      permissions: {
        type: 'array',
        items: { type: 'string' }
      },
      isActive: { type: 'boolean' }
    }
  },
  RoleInput: {
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string' },
      description: { type: 'string' },
      permissions: {
        type: 'array',
        items: { type: 'string' }
      },
      isActive: { type: 'boolean' }
    }
  },
  RoleUpdate: {
    type: 'object',
    minProperties: 1,
    properties: {
      name: { type: 'string' },
      description: { type: 'string' },
      permissions: {
        type: 'array',
        items: { type: 'string' }
      },
      isActive: { type: 'boolean' }
    }
  },
  User: {
    type: 'object',
    properties: {
      _id: { type: 'string' },
      email: {
        type: 'string',
        format: 'email'
      },
      roles: {
        type: 'array',
        items: {
          oneOf: [
            { type: 'string' },
            { $ref: '#/components/schemas/Role' }
          ]
        }
      },
      profile: {
        oneOf: [{ type: 'object', nullable: true },
        { $ref: '#/components/schemas/Profile' }]
      },
      status: {
        type: 'string',
        enum: ['active', 'inactive', 'suspended']
      },
      isActive: { type: 'boolean' }
    }
  },
  Profile: {
    type: 'object',
    required: ['name'],
    properties: {
      _id: { type: 'string' },
      user: { type: 'string' },
      name: { type: 'string', minLength: 2, maxLength: 120 },
      phone: { type: 'string', nullable: true }
    }
  },
  UserInput: {
    type: 'object',
    required: ['name', 'email', 'password', 'roles'],
    properties: {
      name: { type: 'string' },
      email: { type: 'string', format: 'email' },
      password: { type: 'string', minLength: 4, maxLength: 128, writeOnly: true },
      phone: { type: 'string', nullable: true },
      roles: { type: 'array', minItems: 1, items: { type: 'string' } },
      locations: { type: 'array', minItems: 1, items: { $ref: '#/components/schemas/LocationInput' } },
      status: { type: 'string', enum: ['active', 'inactive', 'suspended'] },
      isActive: { type: 'boolean' }
    }
  },
  UserUpdate: {
    type: 'object',
    minProperties: 1,
    properties: {
      name: { type: 'string' },
      email: { type: 'string', format: 'email' },
      password: { type: 'string', minLength: 4, maxLength: 128, writeOnly: true },
      phone: { type: 'string', nullable: true },
      roles: { type: 'array', minItems: 1, items: { type: 'string' } },
      status: { type: 'string', enum: ['active', 'inactive', 'suspended'] },
      isActive: { type: 'boolean' }
    }
  }

};

const tags = [
  ['Products',
    'Operaciones sobre productos'],
  ['Categories',
    'Operaciones sobre categorías'],
  ['Locations',
    'Operaciones sobre ubicaciones'],
  ['Roles',
    'Operaciones sobre roles'],
  ['Users',
    'Operaciones sobre usuarios'],
  ['Authentication',
    'Inicio y cierre de sesión mediante JWT'],
  ['Profile',
    'Consulta y actualización del perfil autenticado'],
  ['Sellers',
    'Operaciones sobre vendedores'],
  ['Variants',
    'Operaciones sobre variantes y precios'],
  ['Images',
    'Operaciones sobre imágenes'],
  ['Shop',
    'Consultas públicas del catálogo de la tienda']
].map(([name, description]) => ({
  name,
  description
}));

const resourcePaths = {};
const resources = [
  ['categories',
    'Categories',
    'CategoryInput',
    'CategoryUpdate',
    true,
    false],
  ['locations',
    'Locations',
    'LocationInput',
    'LocationUpdate',
    true,
    false],
  ['roles',
    'Roles',
    'RoleInput',
    'RoleUpdate',
    true,
    false],
  ['users',
    'Users',
    'UserInput',
    'UserUpdate',
    true,
    false],
  ['sellers',
    'Sellers',
    'SellerInput',
    'SellerUpdate',
    true,
    false],
  ['variants',
    'Variants',
    'VariantInput',
    'VariantUpdate',
    true,
    true],
  ['images',
    'Images',
    'ImageInput',
    'ImageUpdate',
    true,
    false]
];

for (const [
  resource,
  tag,
  inputSchema,
  updateSchema,
  hasActive,
  hasStatus
] of resources) {
  const singularNames = {
    categories: 'categoría',
    locations: 'ubicación',
    roles: 'rol',
    users: 'usuario',
    sellers: 'vendedor',
    variants: 'variante',
    images: 'imagen'
  };
  const singular = singularNames[resource];
  const idParameter = { $ref: '#/components/parameters/ResourceId' };
  resourcePaths[`/api/${resource}`] = {
    get: {
      tags: [tag],
      summary: `Listar ${resource}`,
      responses: { 200: { description: 'Lista obtenida' } }
    },
    post: {
      tags: [tag],
      summary: `Crear ${singular}`,
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: `#/components/schemas/${inputSchema}` } } }
      },
      responses: {
        201: { description: 'Registro creado' },
        400: { description: 'Datos inválidos' }
      }
    }
  };
  if (
    resource !== 'images'
  ) {
    resourcePaths[`/api/${resource}/deleted`] = {
      get: {
        tags: [tag],
        summary: `Listar ${resource} eliminados lógicamente`,
        responses: { 200: { description: 'Lista de registros eliminados' } }
      }
    };
  }
  resourcePaths[`/api/${resource}/{id}`] = {
    get: {
      tags: [tag],
      summary: `Obtener ${singular} por ID`,
      parameters: [idParameter],
      responses: {
        200: { description: 'Registro encontrado' },
        404: { description: 'Registro no encontrado' }
      }
    },
    patch: {
      tags: [tag],
      summary: `Actualizar ${singular}`,
      parameters: [idParameter],
      requestBody: {
        required: true,
        content: { 'application/json': { schema: { $ref: `#/components/schemas/${updateSchema}` } } }
      },
      responses: {
        200: { description: 'Registro actualizado' },
        400: { description: 'Datos inválidos' }
      }
    }
  };
  resourcePaths[`/api/${resource}/{id}/soft-delete`] = {
    patch: {
      tags: [tag],
      summary: `Eliminar ${singular} lógicamente`,
      parameters: [idParameter],
      responses: {
        200: { description: 'Registro eliminado' },
        404: { description: 'Registro no encontrado' }
      }
    }
  };
  resourcePaths[`/api/${resource}/{id}/restore-delete`] = {
    patch: {
      tags: [tag],
      summary: `Restaurar ${singular}`,
      parameters: [idParameter],
      responses: {
        200: { description: 'Registro restaurado' },
        404: { description: 'Registro no encontrado' }
      }
    }
  };
  if (
    hasActive
  ) {
    resourcePaths[`/api/${resource}/{id}/is-active`] = {
      patch: {
        tags: [tag],
        summary: 'Actualizar isActive',
        parameters: [idParameter],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/IsActiveInput' } } }
        },
        responses: { 200: { description: 'Estado actualizado' } }
      }
    };
  }
  if (
    hasStatus
  ) {
    resourcePaths[`/api/${resource}/{id}/change-status`] = {
      patch: {
        tags: [tag],
        summary: 'Cambiar estado de variante',
        parameters: [idParameter],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: {
                    type: 'string',
                    enum: ['available',
                      'reserved',
                      'sold']
                  }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Estado actualizado' } }
      }
    };
  }
}
resourcePaths['/api/categories/slug/{slug}'] = {
  get: {
    tags: ['Categories'],
    summary: 'Obtener categoría por slug',
    parameters: [{
      name: 'slug',
      in: 'path',
      required: true,
      schema: { type: 'string' }
    }],
    responses: {
      200: { description: 'Categoría encontrada' },
      404: { description: 'Categoría no encontrada' }
    }
  }
};
resourcePaths['/api/roles/name/{name}'] = {
  get: {
    tags: ['Roles'],
    summary: 'Obtener rol por nombre',
    parameters: [{
      name: 'name',
      in: 'path',
      required: true,
      schema: { type: 'string' }
    }],
    responses: {
      200: { description: 'Rol encontrado' },
      404: { description: 'Rol no encontrado' }
    }
  }
};
resourcePaths['/api/users/email/{email}'] = {
  get: {
    tags: ['Users'],
    summary: 'Obtener usuario por email',
    parameters: [{
      name: 'email',
      in: 'path',
      required: true,
      schema: {
        type: 'string',
        format: 'email'
      }
    }],
    responses: {
      200: { description: 'Usuario encontrado' },
      404: { description: 'Usuario no encontrado' }
    }
  }
};
resourcePaths['/api/sellers/user/{userId}'] = {
  get: {
    tags: ['Sellers'],
    summary: 'Obtener vendedor por ID de usuario',
    parameters: [{
      name: 'userId',
      in: 'path',
      required: true,
      schema: {
        type: 'string',
        pattern: '^[a-fA-F0-9]{24}$'
      }
    }],
    responses: {
      200: { description: 'Vendedor encontrado' },
      404: { description: 'Vendedor no encontrado' }
    }
  }
};
resourcePaths['/api/variants/sku/{sku}'] = {
  get: {
    tags: ['Variants'],
    summary: 'Obtener variante por SKU',
    parameters: [{
      name: 'sku',
      in: 'path',
      required: true,
      schema: { type: 'string' }
    }],
    responses: {
      200: { description: 'Variante encontrada' },
      404: { description: 'Variante no encontrada' }
    }
  }
};
resourcePaths['/api/variants/product/{productId}'] = {
  get: {
    tags: ['Variants'],
    summary: 'Obtener variantes de un producto',
    parameters: [{
      name: 'productId',
      in: 'path',
      required: true,
      schema: {
        type: 'string',
        pattern: '^[a-fA-F0-9]{24}$'
      }
    }],
    responses: {
      200: { description: 'Variantes encontradas' },
      404: { description: 'Producto no encontrado' }
    }
  }
};


resourcePaths['/api/shop/home'] = {
  get: {
    tags: ['Shop'],
    summary: 'Obtener los datos iniciales de la tienda',
    description: 'Devuelve categorías activas y productos disponibles recientes. No incluye productos destacados ni populares.',
    security: [],
    responses: {
      200: { description: 'Datos del Home obtenidos' }
    }
  }
};
resourcePaths['/api/shop/products'] = {
  get: {
    tags: ['Shop'],
    summary: 'Listar y filtrar productos disponibles',
    description: 'Los filtros de precio y atributos se aplican sobre una misma variante disponible. Los filtros dinámicos utilizan el formato attribute_<key>, por ejemplo attribute_color=Negro, y requieren category.',
    security: [],
    parameters: [
      { name: 'search', in: 'query', schema: { type: 'string', maxLength: 100 } },
      { name: 'category', in: 'query', description: 'Slug de la categoría', schema: { type: 'string' } },
      { name: 'sellerId', in: 'query', description: 'ObjectId del vendedor', schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' } },
      { name: 'locationId', in: 'query', description: 'ObjectId de la ubicación', schema: { type: 'string', pattern: '^[a-fA-F0-9]{24}$' } },
      { name: 'minPrice', in: 'query', schema: { type: 'number', minimum: 0 } },
      { name: 'maxPrice', in: 'query', schema: { type: 'number', minimum: 0 } },
      { name: 'sort', in: 'query', schema: { type: 'string', enum: ['newest', 'oldest', 'name_asc', 'name_desc', 'price_asc', 'price_desc'], default: 'newest' } },
      { name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 } },
      { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 12 } },
      { name: 'attribute_color', in: 'query', description: 'Ejemplo de filtro dinámico por atributo de variante. El nombre real depende de variantAttributes de la categoría.', schema: { type: 'string' } }
    ],
    responses: {
      200: { description: 'Listado de productos y paginación' },
      400: { description: 'Parámetros o atributos inválidos' },
      404: { description: 'Categoría no encontrada' }
    }
  }
};
resourcePaths['/api/shop/products/{slug}'] = {
  get: {
    tags: ['Shop'],
    summary: 'Obtener el detalle público de un producto',
    security: [],
    parameters: [{
      name: 'slug',
      in: 'path',
      required: true,
      schema: { type: 'string' }
    }],
    responses: {
      200: { description: 'Producto y variantes disponibles obtenidos' },
      404: { description: 'Producto no encontrado o no disponible' }
    }
  }
};

const definition = {
  openapi: '3.0.3',
  info: {
    title: 'Second-Hand Store API',
    version: '1.1.0',
    description: 'API REST para productos de segunda mano con Express, MongoDB, Mongoose y validación Zod.'
  },
  servers: [{
    url: 'http://localhost:3000',
    description: 'Servidor local'
  }],
  tags,
  paths: resourcePaths,
  security: [{ bearerAuth: [] }],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT'
      }
    },
    schemas,
    parameters: {
      ProductId: {
        name: 'id',
        in: 'path',
        required: true,
        description: 'MongoDB ObjectId del producto',
        schema: {
          type: 'string',
          pattern: '^[a-fA-F0-9]{24}$'
        }
      },
      ResourceId: {
        name: 'id',
        in: 'path',
        required: true,
        description: 'MongoDB ObjectId del registro',
        schema: {
          type: 'string',
          pattern: '^[a-fA-F0-9]{24}$'
        }
      },
    }
  }
};

module.exports = swaggerJSDoc({
  definition,
  apis: ['./src/routes/*.js']
});
