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
const productService = require('../services/product.service');
const variantService = require('../services/variant.service');
const Image = require('../models/image.model');
const RevokeToken = require('../models/revoke_token.model');
const { hashPassword, validatePassword } = require('../utils/password.util');

const collections = [
  RevokeToken,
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
  console.log('⚠️  Eliminando los documentos de las colecciones de ReVendia...');

  const results = await Promise.all(
    collections.map((Model) => Model.deleteMany({}))
  );

  const deletedCount = results.reduce(
    (total, result) => total + result.deletedCount,
    0
  );

  console.log(`✅ Base de datos vaciada (${deletedCount} documentos eliminados).`);
};

const createDemoProduct = async ({
  name,
  description,
  category,
  seller,
  location,
  attributes = {},
  variants: variantExamples
}) => {
  const product = await productService.create({
    name,
    description,
    category: category._id,
    seller: seller._id,
    location: location._id,
    attributes
  });

  const variants = [];
  for (const example of variantExamples) {
    variants.push(await variantService.create({
      product: product._id,
      ...example,
      status: 'available',
      isActive: true
    }));
  }

  await productService.changeStatus(product._id, 'available');

  const savedProduct = await Product.findById(product._id)
    .populate('category')
    .populate('variants')
    .lean();

  if (!savedProduct || savedProduct.variants.length !== variantExamples.length) {
    throw new Error(`No se pudieron verificar las variantes del producto "${name}".`);
  }

  return { product: savedProduct, variants };
};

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
        description: 'Usuario vendedor habilitado para publicar',
        permissions: ['product:read', 'product:create', 'product:update', 'product:delete'],
        isActive: true,
        deletedAt: null
      }
    ]);

    const defaultLocation = await Location.create({
      city: 'Valencia',
      street: 'Punto de encuentro por definir',
      postalCode: '46000',
      isActive: true,
      deletedAt: null
    });

    const [generalCategory, clothingCategory, electronicsCategory, booksCategory] = await Category.create([
      {
        name: 'General',
        slug: 'general',
        description: 'Categoría sin atributos específicos predefinidos.',
        productAttributes: [],
        variantAttributes: [],
        isActive: true,
        deletedAt: null
      },
      {
        name: 'Ropa',
        slug: 'ropa',
        description: 'Prendas y complementos de vestir.',
        productAttributes: [
          { key: 'brand', label: 'Marca', type: 'text', required: true },
          { key: 'gender', label: 'Público', type: 'select', required: false, options: ['Hombre', 'Mujer', 'Unisex'] }
        ],
        variantAttributes: [
          { key: 'color', label: 'Color', type: 'select', required: true, options: ['Blanco', 'Negro', 'Azul', 'Rojo'] },
          { key: 'size', label: 'Talla', type: 'select', required: true, options: ['XS', 'S', 'M', 'L', 'XL'] },
          { key: 'material', label: 'Material', type: 'select', required: true, options: ['Algodón', 'Poliéster', 'Lana'] }
        ],
        isActive: true,
        deletedAt: null
      },
      {
        name: 'Electrónica',
        slug: 'electronica',
        description: 'Dispositivos y accesorios electrónicos.',
        productAttributes: [
          { key: 'brand', label: 'Marca', type: 'text', required: true },
          { key: 'model', label: 'Modelo', type: 'text', required: true },
          { key: 'operatingSystem', label: 'Sistema operativo', type: 'select', required: false, options: ['Android', 'iOS', 'Windows', 'Otro'] },
          { key: 'refurbished', label: 'Reacondicionado', type: 'boolean', required: false }
        ],
        variantAttributes: [
          { key: 'color', label: 'Color', type: 'text', required: false },
          { key: 'storage', label: 'Almacenamiento', type: 'select', required: true, options: ['128 GB', '256 GB', '512 GB', '1 TB'] },
          { key: 'ram', label: 'Memoria RAM (GB)', type: 'number', required: false }
        ],
        isActive: true,
        deletedAt: null
      },
      {
        name: 'Libros',
        slug: 'libros',
        description: 'Libros y publicaciones.',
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
        isActive: true,
        deletedAt: null
      }
    ]);

    const adminPasswordHash = await hashPassword(adminConfig.password);
    const admin = await User.create({
      email: adminConfig.email,
      passwordHash: adminPasswordHash,
      role: adminRole._id,
      status: 'active',
      isActive: true,
      deletedAt: null
    });

    await Profile.create({
      user: admin._id,
      name: adminConfig.name,
      phone: null,
      location: defaultLocation._id,
      deletedAt: null
    });

    // Usuario vendedor de demostración. Su contraseña se genera aleatoriamente
    // y no se muestra porque este usuario solo sirve como propietario del producto de prueba.
    const sellerPasswordHash = await hashPassword(randomBytes(32).toString('hex'));
    const sellerUser = await User.create({
      email: 'seller.demo@revendia.local',
      passwordHash: sellerPasswordHash,
      role: sellerRole._id,
      status: 'active',
      isActive: true,
      deletedAt: null
    });

    await Profile.create({
      user: sellerUser._id,
      name: 'Vendedor de demostración',
      phone: null,
      location: defaultLocation._id,
      deletedAt: null
    });

    const seller = await Seller.create({
      user: sellerUser._id,
      displayName: 'Tienda ReVendia Demo',
      bio: 'Vendedor de ejemplo creado por el seeder.',
      trustScore: 100,
      trustLevel: 'verificado',
      totalSales: 0,
      isVerified: true,
      isActive: true,
      deletedAt: null
    });

    const demoProducts = [];

    demoProducts.push(await createDemoProduct({
      name: 'Camiseta básica ReVendia',
      description: 'Producto de demostración de ropa con color, talla y material variables.',
      category: clothingCategory,
      seller,
      location: defaultLocation,
      attributes: { brand: 'ReVendia', gender: 'Unisex' },
      variants: [
        { attributes: { color: 'Blanco', size: 'M', material: 'Algodón' }, price: 15, stock: 20 },
        { attributes: { color: 'Negro', size: 'M', material: 'Algodón' }, price: 15, stock: 15 },
        { attributes: { color: 'Azul', size: 'L', material: 'Poliéster' }, price: 17.5, stock: 8 }
      ]
    }));

    demoProducts.push(await createDemoProduct({
      name: 'Smartphone ReVendia X',
      description: 'Producto de demostración electrónica con almacenamiento y memoria RAM.',
      category: electronicsCategory,
      seller,
      location: defaultLocation,
      attributes: { brand: 'ReVendia', model: 'RV-X1', operatingSystem: 'Android', refurbished: false },
      variants: [
        { attributes: { color: 'Negro', storage: '256 GB', ram: 8 }, price: 299, stock: 5 },
        { attributes: { color: 'Azul', storage: '512 GB', ram: 12 }, price: 349, stock: 3 }
      ]
    }));

    demoProducts.push(await createDemoProduct({
      name: 'Libro de demostración',
      description: 'Producto de demostración de libros con formato y edición.',
      category: booksCategory,
      seller,
      location: defaultLocation,
      attributes: { author: 'Autor ReVendia', publisher: 'Editorial Demo', language: 'Español', summary: 'Una publicación de demostración para probar los atributos dinámicos.' },
      variants: [
        { attributes: { format: 'Tapa blanda', edition: 1 }, price: 18, stock: 10 }
      ]
    }));

    demoProducts.push(await createDemoProduct({
      name: 'Artículo de categoría general',
      description: 'Producto de demostración sin atributos dinámicos configurados.',
      category: generalCategory,
      seller,
      location: defaultLocation,
      attributes: {},
      variants: [
        { attributes: {}, price: 10, stock: 2 },
        { attributes: {}, price: 12, stock: 1 }
      ]
    }));

    const totalVariants = demoProducts.reduce((total, entry) => total + entry.variants.length, 0);
    const verifiedReferences = demoProducts.every((entry) => entry.product.variants.length === entry.variants.length);
    if (!verifiedReferences) {
      throw new Error('No se pudieron verificar todas las referencias entre productos y variantes.');
    }

    console.log('\n✅ Seeder completado. Datos de demostración creados.');
    console.log('----------------------------------------------------');
    console.log(`Email de administrador: ${admin.email}`);
    console.log(`ID de ubicación inicial: ${defaultLocation._id}`);
    console.log(`Categorías de ejemplo: ${[generalCategory, clothingCategory, electronicsCategory, booksCategory].map((category) => category.name).join(', ')}`);
    console.log(`Vendedor de demostración: ${seller.displayName}`);
    console.log(`Productos de demostración: ${demoProducts.length}`);
    console.log(`Variantes creadas y verificadas: ${totalVariants}`);
    console.log('Referencias Product.variants: verificadas en todos los productos');
    console.log(`SKUs de demostración: ${demoProducts.flatMap((entry) => entry.variants.map((variant) => variant.sku)).join(', ')}`);
    console.log('La contraseña del administrador no se muestra por seguridad.');
    console.log('La cuenta de vendedor de demostración no está destinada al inicio de sesión.');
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
