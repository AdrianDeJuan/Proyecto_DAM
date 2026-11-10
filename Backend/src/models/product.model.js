const mongoose = require('mongoose');
const { generateSlug } = require('../utils/slug.util');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true,
        'name es obligatorio'],
      trim: true,
      minlength: [2,
        'name debe tener al menos 2 caracteres'],
      maxlength: [120,
        'name no puede superar 120 caracteres']
    },
    slug: {
      type: String,
      required: [true,
        'slug es obligatorio'],
      trim: true,
      lowercase: true,
      unique: true,
      index: true
    },
    description: {
      type: String,
      required: [true,
        'description es obligatorio'],
      trim: true,
      minlength: [5,
        'description debe tener al menos 5 caracteres'],
      maxlength: [2000,
        'description no puede superar 2000 caracteres']
    },

    // --- REFERENCIAS A OTRAS COLECCIONES ---

    // Referencia a 'Category' (Reemplaza al String antiguo)
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true,
        'category es obligatoria'],
      index: true
    },

    // Referencia al perfil comercial 'Seller' (Reemplaza al String antiguo)
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Seller',
      required: [true,
        'seller es obligatorio'],
      index: true
    },

    // Referencia al punto de entrega específico 'Location'
    location: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Location',
      required: [true,
        'location es obligatoria'],
      index: true
    },

    // --- ESTADO Y CONTROL ---

    status: {
      type: String,
      enum: {
        values: ['available',
          'reserved',
          'sold',
          'draft'],
        message: 'status debe ser available, reserved, sold o draft'
      },
      default: 'available',
      index: true
    },
    deletedAt: {
      type: Date,
      default: null,
      index: true
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  {
    timestamps: true,
    versionKey: false
  }
);

// Índice de búsqueda de texto ajustado (los nombres de seller y category ahora están en sus colecciones)
productSchema.index({
  name: 'text',
  description: 'text'
});
productSchema.index({ createdAt: -1 });

// Middleware para auto-generar el slug antes de validar si no fue provisto
productSchema.pre('validate', function generateMissingSlug() {
  if (!this.slug && this.name) {
    this.slug = generateSlug(this.name);
  }
});

const Product = mongoose.model('Product', productSchema);

module.exports = { Product };
