require('dotenv').config();

const mongoose = require('mongoose');
const { randomBytes } = require('crypto');
const connectDB = require('../config/database');
const Role = require('../models/role.model');
const Location = require('../models/location.model');
const Category = require('../models/category.model');
const User = require('../models/user.model');
const Profile = require('../models/profile.model');
const Seller = require('../models/seller.model');
const { Product } = require('../models/product.model');
const Variant = require('../models/variant.model');
const Image = require('../models/image.model');
const RevokeToken = require('../models/revoke_token.model');
const productService = require('../services/product.service');
const variantService = require('../services/variant.service');
const imageService = require('../services/image.service');
const { hashPassword, validatePassword } = require('../utils/password.util');
const { createPublicCoordinates } = require('../utils/location.util');

// RevokeToken se conserva siempre: un reset de datos no debe reactivar JWT revocados.
const collectionsToReset = [
  Image,
  Variant,
  Product,
  Seller,
  Profile,
  User,
  Category,
  Location,
  Role
];

const imageUrl = (photoId) =>
  `https://images.unsplash.com/${photoId}?auto=format&fit=crop&w=1000&q=82`;

const validateSeedConfiguration = () => {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  const name = process.env.SEED_ADMIN_NAME?.trim() || 'Administrador';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('SEED_ADMIN_EMAIL debe contener un email válido en el .env');
  }

  if (!password) {
    throw new Error('Debes configurar SEED_ADMIN_PASSWORD antes de ejecutar el seeder');
  }

  validatePassword(password);

  return { email, password, name };
};

const clearDatabase = async () => {
  console.log('⚠️  Reiniciando los datos de demostración de ReVendia...');

  const results = await Promise.all(
    collectionsToReset.map((Model) => Model.deleteMany({}))
  );

  const deletedCount = results.reduce(
    (total, result) => total + result.deletedCount,
    0
  );

  console.log(`✅ Colecciones de datos reiniciadas (${deletedCount} documentos eliminados).`);
  console.log('🔐 La colección RevokeToken no se ha modificado.');
};

const createEntityImages = async (entityType, entityId, urls = []) => {
  for (const [index, url] of urls.entries()) {
    await imageService.create({
      url,
      entityType,
      entityId,
      isMain: index === 0,
      order: index,
      isActive: true
    });
  }
};

const createBuyer = async ({ buyerRole, name, email }) => {
  // El comprador de demostración no tiene contraseña conocida ni ubicaciones.
  const randomPassword = randomBytes(32).toString('hex');
  const user = await User.create({
    email,
    passwordHash: await hashPassword(randomPassword),
    roles: [buyerRole._id],
    status: 'active',
    isActive: true,
    deletedAt: null
  });

  await Profile.create({
    user: user._id,
    name,
    phone: null,
    deletedAt: null
  });

  return user;
};

const createSeller = async ({ buyerRole, sellerRole, displayName, email }) => {
  // El vendedor de demostración no tiene una contraseña conocida ni se usa para login.
  const randomPassword = randomBytes(32).toString('hex');
  const user = await User.create({
    email,
    passwordHash: await hashPassword(randomPassword),
    roles: [buyerRole._id, sellerRole._id],
    status: 'active',
    isActive: true,
    deletedAt: null
  });

  await Profile.create({
    user: user._id,
    name: displayName,
    phone: null,
    deletedAt: null
  });

  return Seller.create({
    user: user._id,
    displayName,
    bio: `Cuenta de demostración de ${displayName}.`,
    trustScore: 95,
    trustLevel: 'verificado',
    totalSales: 0,
    isVerified: true,
    isActive: true,
    deletedAt: null
  });
};

const createDemoProduct = async ({
  definition,
  category,
  seller,
  location
}) => {
  const product = await productService.create({
    name: definition.name,
    description: definition.description,
    category: category._id,
    seller: seller._id,
    location: location._id,
    attributes: definition.attributes || {}
  });

  await createEntityImages('Product', product._id, definition.images || []);

  const createdVariants = [];

  for (const variantDefinition of definition.variants) {
    const { images: variantImages = [], ...variantPayload } = variantDefinition;
    const variant = await variantService.create({
      product: product._id,
      ...variantPayload,
      status: 'available',
      isActive: true
    });

    createdVariants.push(variant);
    await createEntityImages('Variant', variant._id, variantImages);
  }

  await productService.changeStatus(product._id, 'available');

  const savedProduct = await Product.findById(product._id)
    .populate('category')
    .populate('variants')
    .lean();

  if (!savedProduct || savedProduct.variants.length !== definition.variants.length) {
    throw new Error(`No se pudieron verificar las variantes del producto "${definition.name}".`);
  }

  return {
    product: savedProduct,
    variants: createdVariants
  };
};

const categoryDefinitions = [
  {
    key: 'clothing',
    name: 'Ropa',
    slug: 'ropa',
    description: 'Prendas y complementos para vestir en el día a día.',
    image: imageUrl('photo-1521572163474-6864f9cf17ab'),
    productAttributes: [
      { key: 'brand', label: 'Marca', type: 'text', required: true },
      { key: 'gender', label: 'Público', type: 'select', required: false, options: ['Hombre', 'Mujer', 'Unisex'] }
    ],
    variantAttributes: [
      { key: 'color', label: 'Color', type: 'select', required: true, options: ['Negro', 'Blanco', 'Azul', 'Verde', 'Gris', 'Beige'] },
      { key: 'size', label: 'Talla', type: 'select', required: true, options: ['XS', 'S', 'M', 'L', 'XL', 'XXL', '32', '34', '36'] },
      { key: 'material', label: 'Material', type: 'select', required: true, options: ['Algodón', 'Poliéster', 'Denim', 'Lana', 'Nylon'] }
    ],
    products: [
      {
        name: 'Camiseta esencial',
        description: 'Camiseta de corte regular, suave y fácil de combinar.',
        attributes: { brand: 'ReVendia Basics', gender: 'Unisex' },
        images: [imageUrl('photo-1521572163474-6864f9cf17ab'), imageUrl('photo-1503341504253-dff4815485f1')],
        variants: [
          { attributes: { color: 'Blanco', size: 'M', material: 'Algodón' }, price: 14.9, stock: 24, images: [imageUrl('photo-1521572163474-6864f9cf17ab')] },
          { attributes: { color: 'Negro', size: 'M', material: 'Algodón' }, price: 14.9, stock: 18 },
          { attributes: { color: 'Verde', size: 'L', material: 'Algodón' }, price: 15.9, stock: 9 }
        ]
      },
      {
        name: 'Sudadera urbana',
        description: 'Sudadera cómoda con interior cálido y acabado contemporáneo.',
        attributes: { brand: 'North Studio', gender: 'Unisex' },
        images: [imageUrl('photo-1556821840-3a63f95609a7')],
        variants: [
          { attributes: { color: 'Gris', size: 'L', material: 'Algodón' }, price: 34.5, stock: 12 },
          { attributes: { color: 'Negro', size: 'M', material: 'Poliéster' }, price: 32.9, stock: 7 }
        ]
      },
      {
        name: 'Vaqueros rectos',
        description: 'Pantalón vaquero de corte recto y tejido resistente.',
        attributes: { brand: 'Denim Works', gender: 'Unisex' },
        images: [imageUrl('photo-1542272604-787c3835535d')],
        variants: [
          { attributes: { color: 'Azul', size: '32', material: 'Denim' }, price: 39.9, stock: 10 },
          { attributes: { color: 'Azul', size: '34', material: 'Denim' }, price: 39.9, stock: 6 }
        ]
      },
      {
        name: 'Chaqueta ligera',
        description: 'Chaqueta ligera para entretiempo con diseño minimalista.',
        attributes: { brand: 'Urban Field', gender: 'Unisex' },
        images: [imageUrl('photo-1539109136881-3be0616acf4b')],
        variants: [
          { attributes: { color: 'Beige', size: 'M', material: 'Nylon' }, price: 54, stock: 5 },
          { attributes: { color: 'Negro', size: 'L', material: 'Nylon' }, price: 54, stock: 8 }
        ]
      }
    ]
  },
  {
    key: 'electronics',
    name: 'Electrónica',
    slug: 'electronica',
    description: 'Dispositivos y accesorios tecnológicos para el día a día.',
    image: imageUrl('photo-1505740420928-5e560c06d30e'),
    productAttributes: [
      { key: 'brand', label: 'Marca', type: 'text', required: true },
      { key: 'model', label: 'Modelo', type: 'text', required: true },
      { key: 'operatingSystem', label: 'Sistema operativo', type: 'select', required: false, options: ['Android', 'iOS', 'Windows', 'Otro'] },
      { key: 'refurbished', label: 'Reacondicionado', type: 'boolean', required: false }
    ],
    variantAttributes: [
      { key: 'color', label: 'Color', type: 'select', required: true, options: ['Negro', 'Blanco', 'Plata', 'Azul', 'Grafito'] },
      { key: 'storage', label: 'Almacenamiento', type: 'select', required: false, options: ['64 GB', '128 GB', '256 GB', '512 GB', '1 TB'] },
      { key: 'ram', label: 'Memoria RAM (GB)', type: 'number', required: false }
    ],
    products: [
      {
        name: 'Smartphone Nova X',
        description: 'Smartphone de alto rendimiento con pantalla de gran definición.',
        attributes: { brand: 'Nova', model: 'X5', operatingSystem: 'Android', refurbished: false },
        images: [imageUrl('photo-1511707171634-5f897ff02aa9')],
        variants: [
          { attributes: { color: 'Negro', storage: '128 GB', ram: 8 }, price: 329, stock: 8, images: [imageUrl('photo-1511707171634-5f897ff02aa9')] },
          { attributes: { color: 'Azul', storage: '256 GB', ram: 12 }, price: 379, stock: 5 },
          { attributes: { color: 'Plata', storage: '512 GB', ram: 12 }, price: 419, stock: 3 }
        ]
      },
      {
        name: 'Auriculares Studio',
        description: 'Auriculares inalámbricos con sonido equilibrado y diseño plegable.',
        attributes: { brand: 'SoundLab', model: 'Studio One', refurbished: false },
        images: [imageUrl('photo-1505740420928-5e560c06d30e')],
        variants: [
          { attributes: { color: 'Negro' }, price: 89.9, stock: 14 },
          { attributes: { color: 'Blanco' }, price: 89.9, stock: 11 }
        ]
      },
      {
        name: 'Portátil Air 14',
        description: 'Portátil ligero para trabajar, estudiar y crear desde cualquier lugar.',
        attributes: { brand: 'Aster', model: 'Air 14', operatingSystem: 'Windows', refurbished: false },
        images: [imageUrl('photo-1496181133206-80ce9b88a853')],
        variants: [
          { attributes: { color: 'Plata', storage: '512 GB', ram: 16 }, price: 899, stock: 4 },
          { attributes: { color: 'Grafito', storage: '1 TB', ram: 32 }, price: 1099, stock: 3 }
        ]
      },
      {
        name: 'Reloj inteligente Active',
        description: 'Reloj inteligente con seguimiento de actividad y pantalla táctil.',
        attributes: { brand: 'Pulse', model: 'Active 2', operatingSystem: 'Otro', refurbished: false },
        images: [imageUrl('photo-1523275335684-37898b6baf30')],
        variants: [
          { attributes: { color: 'Negro' }, price: 119, stock: 10 },
          { attributes: { color: 'Azul' }, price: 119, stock: 7 }
        ]
      }
    ]
  },
  {
    key: 'books',
    name: 'Libros',
    slug: 'libros',
    description: 'Lecturas, novelas y libros para aprender y descubrir.',
    image: imageUrl('photo-1544947950-fa07a98d237f'),
    productAttributes: [
      { key: 'author', label: 'Autor', type: 'text', required: true },
      { key: 'publisher', label: 'Editorial', type: 'text', required: false },
      { key: 'language', label: 'Idioma', type: 'select', required: true, options: ['Español', 'Valenciano', 'Inglés', 'Francés'] },
      { key: 'summary', label: 'Sinopsis', type: 'textarea', required: false }
    ],
    variantAttributes: [
      { key: 'format', label: 'Formato', type: 'select', required: true, options: ['Tapa dura', 'Tapa blanda', 'Digital'] },
      { key: 'edition', label: 'Edición', type: 'number', required: false }
    ],
    products: [
      {
        name: 'El arte de empezar',
        description: 'Una lectura práctica sobre creatividad, proyectos e ideas.',
        attributes: { author: 'Clara Montes', publisher: 'Norte Editorial', language: 'Español', summary: 'Ideas y herramientas para convertir proyectos en realidades.' },
        images: [imageUrl('photo-1544947950-fa07a98d237f')],
        variants: [
          { attributes: { format: 'Tapa blanda', edition: 1 }, price: 19.5, stock: 16 },
          { attributes: { format: 'Digital', edition: 1 }, price: 8.9, stock: 50 }
        ]
      },
      {
        name: 'Viaje al centro del océano',
        description: 'Una aventura ilustrada para descubrir los secretos del mar.',
        attributes: { author: 'Marina Soler', publisher: 'Brújula', language: 'Español', summary: 'Un recorrido por los ecosistemas y criaturas marinas.' },
        images: [imageUrl('photo-1532012197267-da84d127e765')],
        variants: [
          { attributes: { format: 'Tapa dura', edition: 1 }, price: 24, stock: 9 },
          { attributes: { format: 'Tapa blanda', edition: 2 }, price: 18, stock: 13 }
        ]
      },
      {
        name: 'Pequeñas historias',
        description: 'Colección de relatos breves para disfrutar sin prisas.',
        attributes: { author: 'Daniel Ferrer', publisher: 'Letras Vivas', language: 'Valenciano', summary: 'Relatos cotidianos sobre viajes, memoria y amistad.' },
        images: [imageUrl('photo-1512820790803-83ca734da794')],
        variants: [
          { attributes: { format: 'Tapa blanda', edition: 1 }, price: 14, stock: 20 },
          { attributes: { format: 'Digital', edition: 1 }, price: 6.5, stock: 40 }
        ]
      },
      {
        name: 'Atlas de lugares sorprendentes',
        description: 'Un atlas visual para inspirar nuevos viajes y descubrimientos.',
        attributes: { author: 'Lucía Vidal', publisher: 'Mapa Abierto', language: 'Español', summary: 'Lugares singulares y paisajes de todo el mundo.' },
        images: [imageUrl('photo-1507842217343-583bb7270b66')],
        variants: [
          { attributes: { format: 'Tapa dura', edition: 1 }, price: 29.9, stock: 6 },
          { attributes: { format: 'Tapa blanda', edition: 1 }, price: 22.9, stock: 10 }
        ]
      }
    ]
  },
  {
    key: 'home',
    name: 'Hogar',
    slug: 'hogar',
    description: 'Muebles y objetos para crear espacios cómodos y personales.',
    image: imageUrl('photo-1503602642458-232111445657'),
    productAttributes: [
      { key: 'brand', label: 'Marca', type: 'text', required: false },
      { key: 'room', label: 'Estancia', type: 'select', required: true, options: ['Salón', 'Dormitorio', 'Cocina', 'Despacho', 'Exterior'] }
    ],
    variantAttributes: [
      { key: 'color', label: 'Color', type: 'select', required: true, options: ['Blanco', 'Negro', 'Roble', 'Gris', 'Verde'] },
      { key: 'material', label: 'Material', type: 'select', required: false, options: ['Madera', 'Metal', 'Algodón', 'Vidrio', 'Cerámica'] },
      { key: 'dimensions', label: 'Dimensiones', type: 'text', required: false }
    ],
    products: [
      {
        name: 'Lámpara de sobremesa Nórdica',
        description: 'Lámpara de luz cálida para crear un ambiente acogedor.',
        attributes: { brand: 'Luma Home', room: 'Dormitorio' },
        images: [imageUrl('photo-1507473885765-e6ed057f782c')],
        variants: [
          { attributes: { color: 'Blanco', material: 'Metal', dimensions: '32 cm' }, price: 32, stock: 12 },
          { attributes: { color: 'Negro', material: 'Metal', dimensions: '32 cm' }, price: 32, stock: 8 }
        ]
      },
      {
        name: 'Silla de diseño Natural',
        description: 'Silla de líneas sencillas con estructura resistente.',
        attributes: { brand: 'Casa Forma', room: 'Salón' },
        images: [imageUrl('photo-1503602642458-232111445657')],
        variants: [
          { attributes: { color: 'Roble', material: 'Madera', dimensions: '45 x 82 cm' }, price: 74, stock: 6 },
          { attributes: { color: 'Negro', material: 'Metal', dimensions: '45 x 82 cm' }, price: 69, stock: 5 }
        ]
      },
      {
        name: 'Mesa auxiliar Compact',
        description: 'Mesa auxiliar compacta para espacios pequeños.',
        attributes: { brand: 'Forma Viva', room: 'Salón' },
        images: [imageUrl('photo-1493663284031-b7e3aefcae8e')],
        variants: [
          { attributes: { color: 'Roble', material: 'Madera', dimensions: '40 x 40 cm' }, price: 49.9, stock: 7 },
          { attributes: { color: 'Blanco', material: 'Madera', dimensions: '40 x 40 cm' }, price: 49.9, stock: 9 }
        ]
      },
      {
        name: 'Sofá modular Relax',
        description: 'Sofá modular de líneas suaves pensado para descansar.',
        attributes: { brand: 'Habitat Lab', room: 'Salón' },
        images: [imageUrl('photo-1555041469-a586c61ea9bc')],
        variants: [
          { attributes: { color: 'Gris', material: 'Algodón', dimensions: '210 cm' }, price: 649, stock: 2 },
          { attributes: { color: 'Verde', material: 'Algodón', dimensions: '210 cm' }, price: 669, stock: 1 }
        ]
      }
    ]
  },
  {
    key: 'sports',
    name: 'Deportes',
    slug: 'deportes',
    description: 'Material y accesorios para mantenerte en movimiento.',
    image: imageUrl('photo-1542291026-7eec264c27ff'),
    productAttributes: [
      { key: 'brand', label: 'Marca', type: 'text', required: true },
      { key: 'sport', label: 'Deporte', type: 'select', required: true, options: ['Running', 'Fitness', 'Yoga', 'Ciclismo'] }
    ],
    variantAttributes: [
      { key: 'color', label: 'Color', type: 'select', required: true, options: ['Negro', 'Blanco', 'Rojo', 'Azul', 'Verde'] },
      { key: 'size', label: 'Talla', type: 'select', required: false, options: ['Única', 'S', 'M', 'L', 'XL', '40', '41', '42', '43', '44'] }
    ],
    products: [
      {
        name: 'Zapatillas Running Sprint',
        description: 'Zapatillas ligeras para entrenamientos y carreras urbanas.',
        attributes: { brand: 'Sprint Co.', sport: 'Running' },
        images: [imageUrl('photo-1542291026-7eec264c27ff')],
        variants: [
          { attributes: { color: 'Rojo', size: '42' }, price: 89, stock: 6 },
          { attributes: { color: 'Negro', size: '43' }, price: 89, stock: 4 }
        ]
      },
      {
        name: 'Esterilla Yoga Balance',
        description: 'Esterilla antideslizante para sesiones de yoga y movilidad.',
        attributes: { brand: 'Balance Studio', sport: 'Yoga' },
        images: [imageUrl('photo-1518611012118-696072aa579a')],
        variants: [
          { attributes: { color: 'Verde', size: 'Única' }, price: 28, stock: 15 },
          { attributes: { color: 'Azul', size: 'Única' }, price: 28, stock: 11 }
        ]
      },
      {
        name: 'Mancuernas ajustables',
        description: 'Juego compacto de mancuernas para entrenar en casa.',
        attributes: { brand: 'Core Fitness', sport: 'Fitness' },
        images: [imageUrl('photo-1517836357463-d25dfeac3438')],
        variants: [
          { attributes: { color: 'Negro', size: 'Única' }, price: 42, stock: 8 },
          { attributes: { color: 'Rojo', size: 'Única' }, price: 44, stock: 5 }
        ]
      },
      {
        name: 'Mochila deportiva Trail',
        description: 'Mochila ligera con compartimentos para entrenamientos y excursiones.',
        attributes: { brand: 'Trail Works', sport: 'Ciclismo' },
        images: [imageUrl('photo-1553062407-98eeb64c6a62')],
        variants: [
          { attributes: { color: 'Negro', size: 'Única' }, price: 59, stock: 7 },
          { attributes: { color: 'Azul', size: 'Única' }, price: 59, stock: 6 }
        ]
      }
    ]
  },
  {
    key: 'accessories',
    name: 'Accesorios',
    slug: 'accesorios',
    description: 'Complementos para completar tu estilo y organizar tu día.',
    image: imageUrl('photo-1553062407-98eeb64c6a62'),
    productAttributes: [
      { key: 'brand', label: 'Marca', type: 'text', required: true },
      { key: 'type', label: 'Tipo', type: 'select', required: true, options: ['Mochila', 'Bolso', 'Cartera', 'Gafas'] }
    ],
    variantAttributes: [
      { key: 'color', label: 'Color', type: 'select', required: true, options: ['Negro', 'Marrón', 'Beige', 'Azul', 'Verde'] },
      { key: 'material', label: 'Material', type: 'select', required: false, options: ['Piel', 'Lona', 'Poliéster', 'Nylon'] },
      { key: 'size', label: 'Tamaño', type: 'select', required: false, options: ['Pequeño', 'Mediano', 'Grande', 'Único'] }
    ],
    products: [
      {
        name: 'Mochila urbana Everyday',
        description: 'Mochila versátil con espacio para portátil y objetos personales.',
        attributes: { brand: 'Everyday Goods', type: 'Mochila' },
        images: [imageUrl('photo-1553062407-98eeb64c6a62')],
        variants: [
          { attributes: { color: 'Negro', material: 'Nylon', size: 'Mediano' }, price: 48, stock: 12 },
          { attributes: { color: 'Beige', material: 'Lona', size: 'Mediano' }, price: 48, stock: 8 }
        ]
      },
      {
        name: 'Bolso bandolera City',
        description: 'Bolso bandolera compacto para llevar lo imprescindible.',
        attributes: { brand: 'Atelier Norte', type: 'Bolso' },
        images: [imageUrl('photo-1523381210434-271e8be1f52b')],
        variants: [
          { attributes: { color: 'Marrón', material: 'Piel', size: 'Pequeño' }, price: 62, stock: 5 },
          { attributes: { color: 'Negro', material: 'Piel', size: 'Pequeño' }, price: 62, stock: 7 }
        ]
      },
      {
        name: 'Cartera compacta',
        description: 'Cartera ligera con compartimentos para tarjetas y documentos.',
        attributes: { brand: 'Minimal Craft', type: 'Cartera' },
        images: [imageUrl('photo-1523275335684-37898b6baf30')],
        variants: [
          { attributes: { color: 'Negro', material: 'Piel', size: 'Único' }, price: 29, stock: 14 },
          { attributes: { color: 'Marrón', material: 'Piel', size: 'Único' }, price: 29, stock: 10 }
        ]
      },
      {
        name: 'Gafas de sol Horizon',
        description: 'Gafas de sol de inspiración clásica con montura ligera.',
        attributes: { brand: 'Horizon Lab', type: 'Gafas' },
        images: [imageUrl('photo-1511499767150-a48a237f0083')],
        variants: [
          { attributes: { color: 'Negro', material: 'Poliéster', size: 'Único' }, price: 39, stock: 9 },
          { attributes: { color: 'Verde', material: 'Poliéster', size: 'Único' }, price: 39, stock: 6 }
        ]
      }
    ]
  }
];

const locationDefinitions = [
  { userIndex: 0, city: 'Valencia', street: 'Calle Colón', postalCode: '46004', latitude: 39.4699, longitude: -0.3763 },
  { userIndex: 1, city: 'Madrid', street: 'Calle de Alcalá', postalCode: '28014', latitude: 40.4168, longitude: -3.7038 },
  { userIndex: 2, city: 'Barcelona', street: 'Carrer de Mallorca', postalCode: '08013', latitude: 41.3874, longitude: 2.1686 },
  { userIndex: 3, city: 'Sevilla', street: 'Avenida de la Constitución', postalCode: '41004', latitude: 37.3891, longitude: -5.9845 },
  // El primer vendedor dispone de dos puntos de venta para demostrar la relación 1:N.
  { userIndex: 0, city: 'Bilbao', street: 'Gran Vía', postalCode: '48011', latitude: 43.2630, longitude: -2.9350 }
];

const sellerDefinitions = [
  { displayName: 'Atelier Norte', email: 'atelier.norte@revendia.local' },
  { displayName: 'Tienda Urbana', email: 'tienda.urbana@revendia.local' },
  { displayName: 'Casa y Forma', email: 'casa.forma@revendia.local' },
  { displayName: 'Mercado Circular', email: 'mercado.circular@revendia.local' }
];

const seedDatabase = async () => {
  try {
    const adminConfig = validateSeedConfiguration();

    if (
      process.env.NODE_ENV === 'production' &&
      process.env.ALLOW_DESTRUCTIVE_SEED !== 'true'
    ) {
      throw new Error(
        'El seeder es destructivo. En producción configura ALLOW_DESTRUCTIVE_SEED=true de forma consciente.'
      );
    }

    await connectDB();
    console.log(`📡 Conectado a MongoDB: ${mongoose.connection.name}`);

    const preservedRevokedTokens = await RevokeToken.countDocuments({});
    await clearDatabase();

    const [adminRole, buyerRole, sellerRole] = await Role.create([
      {
        name: 'admin',
        description: 'Administrador del panel de gestión',
        permissions: ['*'],
        isActive: true,
        deletedAt: null
      },
      {
        name: 'buyer',
        description: 'Usuario comprador estándar',
        permissions: ['product:read'],
        isActive: true,
        deletedAt: null
      },
      {
        name: 'seller',
        description: 'Vendedor habilitado para publicar productos',
        permissions: ['product:read', 'product:create', 'product:update', 'product:delete'],
        isActive: true,
        deletedAt: null
      }
    ]);

    const categories = await Category.create(
      categoryDefinitions.map((definition) => ({
        name: definition.name,
        slug: definition.slug,
        description: definition.description,
        productAttributes: definition.productAttributes,
        variantAttributes: definition.variantAttributes,
        isActive: true,
        deletedAt: null
      }))
    );

    const categoriesByKey = Object.fromEntries(
      categoryDefinitions.map((definition, index) => [definition.key, categories[index]])
    );

    for (let index = 0; index < categoryDefinitions.length; index += 1) {
      await createEntityImages(
        'Category',
        categories[index]._id,
        [categoryDefinitions[index].image]
      );
    }

    const admin = await User.create({
      email: adminConfig.email,
      passwordHash: await hashPassword(adminConfig.password),
      roles: [adminRole._id],
      status: 'active',
      isActive: true,
      deletedAt: null
    });

    await Profile.create({
      user: admin._id,
      name: adminConfig.name,
      phone: null,
      deletedAt: null
    });

    const demoBuyer = await createBuyer({
      buyerRole,
      name: 'Comprador de demostración',
      email: 'comprador.demo@revendia.local'
    });

    const sellers = [];
    for (const [index, sellerDefinition] of sellerDefinitions.entries()) {
      sellers.push(await createSeller({
        buyerRole,
        sellerRole,
        ...sellerDefinition
      }));
    }

    // Cada punto de venta pertenece a un vendedor. El primer vendedor tiene dos.
    const locations = [];
    const locationsBySeller = new Map();
    for (const definition of locationDefinitions) {
      const seller = sellers[definition.userIndex];
      const publicCoordinates = createPublicCoordinates(definition.latitude, definition.longitude);
      const location = await Location.create({
        user: seller.user,
        city: definition.city,
        street: definition.street,
        postalCode: definition.postalCode,
        country: 'España',
        formattedAddress: `${definition.street}, ${definition.postalCode} ${definition.city}, España`,
        latitude: definition.latitude,
        longitude: definition.longitude,
        ...publicCoordinates,
        isActive: true,
        deletedAt: null
      });
      locations.push(location);
      const key = String(seller.user);
      const sellerLocations = locationsBySeller.get(key) || [];
      sellerLocations.push(location);
      locationsBySeller.set(key, sellerLocations);
    }

    for (const seller of sellers) {
      const ownedLocations = locationsBySeller.get(String(seller.user)) || [];
      if (!ownedLocations.some((location) => location.isActive && !location.deletedAt)) {
        throw new Error(`El vendedor ${seller.displayName} no tiene un punto de venta activo.`);
      }
    }

    // Se crean los productos por rondas para que los más recientes del Home
    // pertenezcan a categorías diferentes y el carrusel tenga variedad.
    const createdProducts = [];
    let productIndex = 0;
    const productsPerCategory = Math.max(
      ...categoryDefinitions.map((definition) => definition.products.length)
    );

    for (let round = 0; round < productsPerCategory; round += 1) {
      for (const categoryDefinition of categoryDefinitions) {
        const definition = categoryDefinition.products[round];
        if (!definition) continue;

        const seller = sellers[productIndex % sellers.length];
        const ownedLocations = locationsBySeller.get(String(seller.user));
        const location = ownedLocations[round % ownedLocations.length];
        const result = await createDemoProduct({
          definition,
          category: categoriesByKey[categoryDefinition.key],
          seller,
          location
        });

        createdProducts.push(result);
        productIndex += 1;
      }
    }

    const totalVariants = createdProducts.reduce(
      (total, entry) => total + entry.variants.length,
      0
    );
    const totalImages = await Image.countDocuments({ deletedAt: null });
    const productsWithVerifiedReferences = createdProducts.every(
      (entry) => entry.product.variants.length === entry.variants.length
    );

    if (!productsWithVerifiedReferences) {
      throw new Error('No se pudieron verificar todas las referencias Product.variants.');
    }

    const [productCount, variantCount, categoryCount, sellerCount, sellerUsersWithBothRoles, seededAdmin, seededBuyer, adminLocationCount, buyerLocationCount] = await Promise.all([
      Product.countDocuments({ deletedAt: null }),
      Variant.countDocuments({ deletedAt: null }),
      Category.countDocuments({ deletedAt: null }),
      Seller.countDocuments({ deletedAt: null }),
      User.countDocuments({
        _id: { $in: sellers.map((seller) => seller.user) },
        roles: { $all: [buyerRole._id, sellerRole._id] }
      }),
      User.findById(admin._id).select('roles').lean(),
      User.findById(demoBuyer._id).select('roles').lean(),
      Location.countDocuments({ user: admin._id }),
      Location.countDocuments({ user: demoBuyer._id })
    ]);

    const adminHasOnlyAdminRole = seededAdmin?.roles?.length === 1 &&
      String(seededAdmin.roles[0]) === String(adminRole._id);
    const buyerHasOnlyBuyerRole = seededBuyer?.roles?.length === 1 &&
      String(seededBuyer.roles[0]) === String(buyerRole._id);
    const sellersWithActiveLocations = await Location.distinct('user', {
      user: { $in: sellers.map((seller) => seller.user) },
      deletedAt: null,
      isActive: true
    });

    if (
      productCount !== createdProducts.length ||
      variantCount !== totalVariants ||
      categoryCount !== categoryDefinitions.length ||
      sellerCount !== sellerDefinitions.length ||
      sellerUsersWithBothRoles !== sellerDefinitions.length ||
      sellersWithActiveLocations.length !== sellerDefinitions.length ||
      adminLocationCount !== 0 ||
      buyerLocationCount !== 0 ||
      !adminHasOnlyAdminRole ||
      !buyerHasOnlyBuyerRole
    ) {
      throw new Error('Los recuentos finales o las asignaciones de roles no coinciden con los datos creados.');
    }

    console.log('\n✅ Seeder de demostración completado.');
    console.log('----------------------------------------------------');
    console.log(`Administrador: ${admin.email} (sin ubicaciones)`);
    console.log(`Comprador de demostración: ${demoBuyer.email} (rol buyer y 0 ubicaciones)`);
    console.log(`Ubicaciones creadas: ${locations.length} (${locations.map((item) => item.city).join(', ')})`);
    console.log(`Categorías creadas: ${categoryCount} (${categories.map((item) => item.name).join(', ')})`);
    console.log(`Vendedores de demostración: ${sellerCount} (roles buyer + seller y puntos de venta verificados)`);
    console.log(`Productos publicados: ${productCount}`);
    console.log(`Variantes creadas y verificadas: ${variantCount}`);
    console.log(`Imágenes asociadas a categorías, productos y variantes: ${totalImages}`);
    console.log(`Referencias Product.variants: verificadas en ${createdProducts.length} productos`);
    console.log(`Tokens revocados conservados: ${preservedRevokedTokens}`);
    console.log('El administrador conserva únicamente el rol admin; las cuentas comerciales tienen buyer + seller.');
    console.log('Cada punto de venta pertenece a su vendedor; el primer vendedor tiene dos ubicaciones.');
    console.log('Las cuentas de vendedor de demostración usan contraseñas aleatorias y no están destinadas al login.');
    console.log('La contraseña del administrador no se muestra por seguridad.');
    console.log('----------------------------------------------------');
  } catch (error) {
    console.error('❌ No se pudo ejecutar el seeder:', error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      try {
        await mongoose.disconnect();
        console.log('🔌 Desconectado de MongoDB.');
      } catch (error) {
        console.error('❌ Error al cerrar MongoDB:', error.message);
        process.exitCode = 1;
      }
    }
  }
};

seedDatabase();
