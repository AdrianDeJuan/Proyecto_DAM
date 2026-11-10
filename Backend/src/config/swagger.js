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
    properties: {
      _id: { type: 'string' },
      city: { type: 'string' },
      street: { type: 'string' },
      postalCode: { type: 'string' },
      isActive: { type: 'boolean' }
    }
  },
  LocationInput: {
    type: 'object',
    required: ['city'],
    properties: {
      city: { type: 'string' },
      street: { type: 'string' },
      postalCode: { type: 'string' },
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
      name: { type: 'string' },
      email: {
        type: 'string',
        format: 'email'
      },
      phone: {
        type: 'string',
        nullable: true
      },
      role: {
        oneOf: [{ type: 'string' },
        { $ref: '#/components/schemas/Role' }]
      },
      location: {
        oneOf: [{ type: 'string' },
        { $ref: '#/components/schemas/Location' }],
        nullable: true
      },
      status: {
        type: 'string',
        enum: ['active',
          'inactive',
          'suspended']
      },
      isActive: { type: 'boolean' }
    }
  },
  UserInput: {
    type: 'object',
    required: ['name',
      'email',
      'role'],
    properties: {
      name: { type: 'string' },
      email: {
        type: 'string',
        format: 'email'
      },
      phone: {
        type: 'string',
        nullable: true
      },
      role: { type: 'string' },
      location: {
        type: 'string',
        nullable: true
      },
      status: {
        type: 'string',
        enum: ['active',
          'inactive',
          'suspended']
      },
      isActive: { type: 'boolean' }
    }
  },
  UserUpdate: {
    type: 'object',
    minProperties: 1,
    properties: {
      name: { type: 'string' },
      email: {
        type: 'string',
        format: 'email'
      },
      phone: {
        type: 'string',
        nullable: true
      },
      role: { type: 'string' },
      location: {
        type: 'string',
        nullable: true
      },
      status: {
        type: 'string',
        enum: ['active',
          'inactive',
          'suspended']
      },
      isActive: { type: 'boolean' }
    }
  },
  Seller: {
    type: 'object',
    properties: {
      _id: { type: 'string' },
      user: {
        oneOf: [{ type: 'string' },
        { $ref: '#/components/schemas/User' }]
      },
      displayName: {
        type: 'string',
        nullable: true
      },
      bio: { type: 'string' },
      trustScore: { type: 'number' },
      trustLevel: { type: 'string' },
      totalSales: { type: 'integer' },
      isVerified: { type: 'boolean' },
      isActive: { type: 'boolean' }
    }
  },
  SellerInput: {
    type: 'object',
    required: ['user'],
    properties: {
      user: { type: 'string' },
      displayName: {
        type: 'string',
        nullable: true
      },
      bio: { type: 'string' },
      trustScore: {
        type: 'number',
        minimum: 0,
        maximum: 100
      },
      trustLevel: {
        type: 'string',
        enum: ['nuevo',
          'verificado',
          'vendedor_confiable',
          'top_vendedor']
      },
      totalSales: {
        type: 'integer',
        minimum: 0
      },
      isVerified: { type: 'boolean' },
      isActive: { type: 'boolean' }
    }
  },
  SellerUpdate: {
    type: 'object',
    minProperties: 1,
    properties: {
      user: { type: 'string' },
      displayName: {
        type: 'string',
        nullable: true
      },
      bio: { type: 'string' },
      trustScore: {
        type: 'number',
        minimum: 0,
        maximum: 100
      },
      trustLevel: { type: 'string' },
      totalSales: { type: 'integer' },
      isVerified: { type: 'boolean' },
      isActive: { type: 'boolean' }
    }
  },
  Variant: {
    type: 'object',
    properties: {
      _id: { type: 'string' },
      product: {
        oneOf: [{ type: 'string' },
        { $ref: '#/components/schemas/Product' }]
      },
      sku: { type: 'string' },
      model: { type: 'string' },
      color: { type: 'string' },
      price: {
        type: 'number',
        minimum: 0
      },
      stock: {
        type: 'integer',
        minimum: 0
      },
      status: {
        type: 'string',
        enum: ['available',
          'reserved',
          'sold']
      },
      extraAttributes: {
        type: 'object',
        additionalProperties: { type: 'string' }
      },
      isActive: { type: 'boolean' }
    }
  },
  VariantInput: {
    type: 'object',
    required: ['product',
      'price'],
    properties: {
      product: { type: 'string' },
      sku: {
        type: 'string',
        description: 'Opcional. Si se omite, el backend genera un SKU automáticamente.'
      },
      model: { type: 'string' },
      color: { type: 'string' },
      price: {
        type: 'number',
        minimum: 0
      },
      stock: {
        type: 'integer',
        minimum: 0
      },
      status: {
        type: 'string',
        enum: ['available',
          'reserved',
          'sold']
      },
      extraAttributes: {
        type: 'object',
        additionalProperties: { type: 'string' }
      },
      isActive: { type: 'boolean' }
    }
  },
  VariantUpdate: {
    type: 'object',
    minProperties: 1,
    properties: {
      product: { type: 'string' },
      sku: { type: 'string' },
      model: { type: 'string' },
      color: { type: 'string' },
      price: { type: 'number' },
      stock: { type: 'integer' },
      status: {
        type: 'string',
        enum: ['available',
          'reserved',
          'sold']
      },
      extraAttributes: {
        type: 'object',
        additionalProperties: { type: 'string' }
      },
      isActive: { type: 'boolean' }
    }
  },
  Image: {
    type: 'object',
    properties: {
      _id: { type: 'string' },
      url: {
        type: 'string',
        format: 'uri'
      },
      publicId: {
        type: 'string',
        nullable: true
      },
      entityId: { type: 'string' },
      entityType: {
        type: 'string',
        enum: ['User',
          'Seller',
          'Variant',
          'Product',
          'Category',
          'Location']
      },
      isMain: { type: 'boolean' },
      order: { type: 'integer' },
      isActive: { type: 'boolean' }
    }
  },
  ImageInput: {
    type: 'object',
    required: ['url',
      'entityId',
      'entityType'],
    properties: {
      url: {
        type: 'string',
        format: 'uri'
      },
      publicId: {
        type: 'string',
        nullable: true
      },
      entityId: { type: 'string' },
      entityType: {
        type: 'string',
        enum: ['User',
          'Seller',
          'Variant',
          'Product',
          'Category',
          'Location']
      },
      isMain: { type: 'boolean' },
      order: {
        type: 'integer',
        minimum: 0
      },
      isActive: { type: 'boolean' }
    }
  },
  ImageUpdate: {
    type: 'object',
    minProperties: 1,
    properties: {
      url: {
        type: 'string',
        format: 'uri'
      },
      publicId: {
        type: 'string',
        nullable: true
      },
      entityId: { type: 'string' },
      entityType: {
        type: 'string',
        enum: ['User',
          'Seller',
          'Variant',
          'Product',
          'Category',
          'Location']
      },
      isMain: { type: 'boolean' },
      order: {
        type: 'integer',
        minimum: 0
      },
      isActive: { type: 'boolean' }
    }
  },
  IsActiveInput: {
    type: 'object',
    required: ['isActive'],
    properties: {
      isActive: {
        type: 'boolean',
        example: false
      }
    }
  },
  StatusInput: {
    type: 'object',
    required: ['status'],
    properties: {
      status: {
        type: 'string',
        enum: ['available',
          'reserved',
          'sold',
          'draft']
      }
    }
  },
  Error: {
    type: 'object',
    properties: {
      success: {
        type: 'boolean',
        example: false
      },
      data: {
        nullable: true,
        example: null
      },
      error: {
        type: 'object',
        properties: {
          message: { type: 'string' },
          code: { type: 'string' },
          details: {
            type: 'array',
            items: { type: 'object' }
          }
        }
      }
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
  ['Sellers',
    'Operaciones sobre vendedores'],
  ['Variants',
    'Operaciones sobre variantes y precios'],
  ['Images',
    'Operaciones sobre imágenes']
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
  components: {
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
