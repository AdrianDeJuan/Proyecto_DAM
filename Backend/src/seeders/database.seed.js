require('dotenv').config();

const mongoose = require('mongoose');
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

const seedDatabase = async () => {
  let databasePassword;

  try {
    const adminConfig = validateSeedConfiguration();
    databasePassword = await hashPassword(adminConfig.password);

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

    // Este seeder siempre reinicia las colecciones antes de crear el administrador.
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
        permissions: [
          'product:read',
          'product:create',
          'product:update',
          'product:delete'
        ],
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

    await Category.create({
      name: 'General',
      slug: 'general',
      description: 'Categoría inicial para nuevos productos',
      isActive: true,
      deletedAt: null
    });

    const admin = await User.create({
      email: adminConfig.email,
      passwordHash: databasePassword,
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

    console.log('\n✅ Seeder completado. Se ha creado un administrador inicial.');
    console.log('----------------------------------------------------');
    console.log(`Email de administrador: ${admin.email}`);
    console.log(`ID de rol admin: ${adminRole._id}`);
    console.log(`ID de rol buyer: ${buyerRole._id}`);
    console.log(`ID de rol seller: ${sellerRole._id}`);
    console.log(`ID de ubicación inicial: ${defaultLocation._id}`);
    console.log('La contraseña no se muestra por seguridad.');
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
