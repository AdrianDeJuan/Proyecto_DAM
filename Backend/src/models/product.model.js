const mongoose = require('mongoose');
const { generateSlug } = require('../utils/slug.util');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'name es obligatorio'],
      trim: true,
      minlength: [2, 'name debe tener al menos 2 caracteres'],
      maxlength: [120, 'name no puede superar 120 caracteres']
    },
    description: {
      type: String,
      required: [true, 'description es obligatorio'],
      trim: true,
      minlength: [5, 'description debe tener al menos 5 caracteres'],
      maxlength: [2000, 'description no puede superar 2000 caracteres']
    },
    price: {
      type: Number,
      required: [true, 'price es obligatorio'],
      min: [0, 'price no puede ser negativo']
    },
    category: {
      type: String,
      required: [true, 'category es obligatoria'],
      trim: true,
      minlength: [2, 'category debe tener al menos 2 caracteres'],
      maxlength: [80, 'category no puede superar 80 caracteres'],
      index: true
    },
    status: {
      type: String,
      enum: {
        values: ['available', 'reserved', 'sold'],
        message: 'status debe ser available, reserved o sold'
      },
      default: 'available',
      index: true
    },
    seller: {
      type: String,
      required: [true, 'seller es obligatorio'],
      trim: true,
      minlength: [2, 'seller debe tener al menos 2 caracteres'],
      maxlength: [120, 'seller no puede superar 120 caracteres']
    },
    images: {
      type: [String],
      default: [],
      validate: {
        validator: (images) => images.length <= 10,
        message: 'images no puede contener más de 10 elementos'
      }
    },
    slug: {
      type: String,
      required: [true, 'slug es obligatorio'],
      trim: true,
      lowercase: true,
      unique: true,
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

productSchema.index({ name: 'text', description: 'text', category: 'text', seller: 'text' });
productSchema.index({ createdAt: -1 });

productSchema.pre('validate', function generateMissingSlug() {
  if (!this.slug && this.name) {
    this.slug = generateSlug(this.name);
  }
});

const Product = mongoose.model('Product', productSchema);

module.exports = { Product };
