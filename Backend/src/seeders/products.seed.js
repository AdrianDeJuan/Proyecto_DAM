require('dotenv').config();

const connectDB = require('../config/database');
const { disconnectDB } = require('../config/database');
const productRepository = require('../repositories/product.repository');
const { generateSlug } = require('../utils/slug.util');

const products = [
  {
    name: 'Bicicleta de montaña Rockrider',
    description: 'Bicicleta de montaña usada, revisada y en buen estado.',
    price: 350,
    category: 'Deporte',
    status: 'available',
    seller: 'Ana García',
    images: ['https://images.unsplash.com/photo-1571068316344-75bc76f77890']
  },
  {
    name: 'MacBook Air M1',
    description: 'Portátil Apple con chip M1, 8 GB de RAM y 256 GB SSD.',
    price: 650,
    category: 'Electrónica',
    status: 'reserved',
    seller: 'Carlos López',
    images: ['https://images.unsplash.com/photo-1517336714739-489689fd1ca8']
  },
  {
    name: 'Sofá de tres plazas',
    description: 'Sofá gris de tres plazas con poco uso.',
    price: 220,
    category: 'Hogar',
    status: 'available',
    seller: 'María Sánchez',
    images: ['https://images.unsplash.com/photo-1555041469-a586c61ea9bc']
  },
  {
    name: 'Cámara Sony mirrorless',
    description: 'Cámara mirrorless con objetivo y batería adicional.',
    price: 780,
    category: 'Fotografía',
    status: 'sold',
    seller: 'Javier Martín',
    images: ['https://images.unsplash.com/photo-1516035069371-29a1b244cc32']
  },
  {
    name: 'Mesa de madera maciza',
    description: 'Mesa de comedor para seis personas.',
    price: 300,
    category: 'Hogar',
    status: 'available',
    seller: 'Laura Pérez',
    images: ['https://images.unsplash.com/photo-1532372320572-cda25653a26d']
  }
];

const productsWithSlug = products.map((product) => ({
  ...product,
  slug: generateSlug(product.name)
}));

const run = async () => {
  try {
    await connectDB();

    const shouldClear = process.argv.includes('--clear') || process.argv.includes('--reset');
    const clearOnly = process.argv.includes('--clear') && !process.argv.includes('--reset');

    if (shouldClear) {
      const result = await productRepository.deleteAll();
      console.log(`Productos eliminados: ${result.deletedCount}`);
    }

    if (!clearOnly) {
      const inserted = await productRepository.insertMany(productsWithSlug);
      console.log(`Productos insertados: ${inserted.length}`);
    }
  } catch (error) {
    console.error('Error ejecutando seed:', error.message);
    process.exitCode = 1;
  } finally {
    try {
      await disconnectDB();
    } catch (error) {
      console.error('Error cerrando la conexión a MongoDB:', error.message);
      process.exitCode = 1;
    }
  }
};

run();
