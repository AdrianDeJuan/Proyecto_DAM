require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/database');

// Los modelos siguen siendo colecciones independientes en MongoDB.
// Solo Product se exporta como objeto con nombre; el resto se exporta directamente.
const Role = require('../models/role.model');
const Location = require('../models/location.model');
const Category = require('../models/category.model');
const Image = require('../models/image.model');
const Seller = require('../models/seller.model');
const User = require('../models/user.model');
const Variant = require('../models/variant.model');
const { Product } = require('../models/product.model');

const seededModels = [Role,
  Location,
  Category,
  User,
  Seller,
  Product,
  Variant,
  Image];
const clearRequested = process.argv.includes('--clear') || process.argv.includes('--reset');
const clearOnly = process.argv.includes('--clear') && !process.argv.includes('--reset');

const upsert = (Model, filter, data) => Model.findOneAndUpdate(
  filter,
  { $set: data },
  {
    new: true,
    upsert: true,
    runValidators: true,
    setDefaultsOnInsert: true
  }
);

const clearSeedCollections = async () => {
  console.log('🧹 Vaciando documentos de las 8 colecciones del modelo...');
  const results = await Promise.all(seededModels.map((Model) => Model.deleteMany({})));
  const deleted = results.reduce((total, result) => total + result.deletedCount, 0);
  console.log(`✅ Colecciones vaciadas (${deleted} documentos eliminados).\n`);
};

const runSeeder = async () => {
  try {
    console.log(`🔌 Conectando a MongoDB${process.env.MONGODB_URI ? ' usando MONGODB_URI' : ''}...`);
    await connectDB();
    console.log(`✅ Conexión establecida. Base de datos: ${mongoose.connection.name}\n`);

    if (clearRequested) {
      await clearSeedCollections();
    }

    if (clearOnly) {
      console.log('ℹ️ Modo --clear: no se han insertado datos.');
      return;
    }

    // 1. Roles
    console.log('📦 Preparando roles...');
    const buyerRole = await upsert(Role,
      { name: 'buyer' },
      {
        name: 'buyer',
        description: 'Usuario comprador estándar',
        permissions: ['product:read']
      });

    const sellerRole = await upsert(Role,
      { name: 'seller' },
      {
        name: 'seller',
        description: 'Usuario vendedor habilitado para publicar',
        permissions: ['product:read',
          'product:create',
          'product:update',
          'product:delete']
      });

    // 2. Ubicación independiente
    console.log('📦 Preparando ubicación...');
    const locationVal = await upsert(Location,
      {
        city: 'Valencia',
        street: 'Calle Xàtiva (Junto a la Estación del Norte)',
        postalCode: '46002'
      },
      {
        city: 'Valencia',
        street: 'Calle Xàtiva (Junto a la Estación del Norte)',
        postalCode: '46002'
      });

    // 3. Categoría independiente
    console.log('📦 Preparando categoría...');
    const categorySport = await upsert(Category,
      { slug: 'deporte-y-ocio' },
      {
        name: 'Deporte y Ocio',
        slug: 'deporte-y-ocio',
        description: 'Bicicletas, equipamiento deportivo y actividades al aire libre',
        isActive: true
      });

    // 4. Usuario separado de su perfil de vendedor
    console.log('📦 Preparando usuario...');
    const userAna = await upsert(User,
      { email: 'ana.garcia@example.com' },
      {
        name: 'Ana García',
        email: 'ana.garcia@example.com',
        phone: '+34 612 345 678',
        role: sellerRole._id,
        location: locationVal._id,
        status: 'active',
        isActive: true,
        deletedAt: null
      });

    // Mantiene un rol de comprador disponible para futuras pruebas.
    await upsert(User,
      { email: 'marcos.comprador@example.com' },
      {
        name: 'Marcos Ruiz',
        email: 'marcos.comprador@example.com',
        phone: '+34 611 222 333',
        role: buyerRole._id,
        location: locationVal._id,
        status: 'active',
        isActive: true,
        deletedAt: null
      });

    // 5. Perfil comercial en su propia colección
    console.log('📦 Preparando perfil de vendedor...');
    const sellerAna = await upsert(Seller,
      { user: userAna._id },
      {
        user: userAna._id,
        displayName: `Vendedor ${userAna.name}`,
        bio: 'Venta de bicicletas y material deportivo en buen estado.',
        trustScore: 98,
        trustLevel: 'vendedor_confiable',
        totalSales: 12,
        isVerified: true
      });

    // 6. Producto sin precio/stock/imagenes embebidos; usa referencias independientes.
    console.log('📦 Preparando producto...');
    const productBike = await upsert(Product,
      {
        slug: 'bicicleta-de-montana-rockrider-st-530'
      },
      {
        name: 'Bicicleta de montaña Rockrider ST 530',
        slug: 'bicicleta-de-montana-rockrider-st-530',
        description: 'Bicicleta de montaña de segunda mano, revisada y en buen estado de funcionamiento.',
        category: categorySport._id,
        seller: sellerAna._id,
        location: locationVal._id,
        status: 'available',
        isActive: true,
        deletedAt: null
      });

    // 7. Precio, SKU y stock pertenecen a Variant.
    console.log('📦 Preparando variante...');
    const variantBikeM = await upsert(Variant,
      { sku: 'ROCKRIDER-ST530-M-RED' },
      {
        product: productBike._id,
        sku: 'ROCKRIDER-ST530-M-RED',
        model: 'ST 530',
        color: 'Negro / Rojo',
        price: 350,
        stock: 1,
        status: 'available',
        extraAttributes: {
          talla: 'M',
          rodado: '27.5'
        }
      });

    // 8. Imágenes en colección independiente con referencia polimórfica.
    console.log('📦 Preparando imágenes...');
    await upsert(Image,
      {
        url: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890',
        entityId: productBike._id,
        entityType: 'Product'
      },
      {
        url: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890',
        publicId: null,
        entityId: productBike._id,
        entityType: 'Product',
        isMain: true,
        order: 0
      });

    await upsert(Image,
      {
        url: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890',
        entityId: variantBikeM._id,
        entityType: 'Variant'
      },
      {
        url: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890',
        publicId: null,
        entityId: variantBikeM._id,
        entityType: 'Variant',
        isMain: true,
        order: 1
      });

    await upsert(Image,
      {
        url: 'https://ui-avatars.com/api/?name=Ana+Garcia',
        entityId: userAna._id,
        entityType: 'User'
      },
      {
        url: 'https://ui-avatars.com/api/?name=Ana+Garcia',
        publicId: null,
        entityId: userAna._id,
        entityType: 'User',
        isMain: true,
        order: 0
      });

    console.log('\n✨ Seeder ejecutado correctamente. Los documentos permanecen separados por colección.');
    console.log('----------------------------------------------------');
    console.log('📋 IDs para pruebas:');
    console.log(`- Role buyer:   ${buyerRole._id}`);
    console.log(`- Role seller:  ${sellerRole._id}`);
    console.log(`- Location ID:  ${locationVal._id}`);
    console.log(`- Category ID:  ${categorySport._id}`);
    console.log(`- User ID:      ${userAna._id}`);
    console.log(`- Seller ID:    ${sellerAna._id}`);
    console.log(`- Product ID:   ${productBike._id}`);
    console.log(`- Variant ID:   ${variantBikeM._id}`);
    console.log('----------------------------------------------------');
  } catch (error) {
    console.error('❌ Error al ejecutar el seeder:', error.message);
    if (
      error.errors
    ) {
      for (const [field, detail] of Object.entries(error.errors)) {
        console.error(`  - ${field}: ${detail.message}`);
      }
    }
    process.exitCode = 1;
  } finally {
    if (
      mongoose.connection.readyState !== 0
    ) {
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

runSeeder();

