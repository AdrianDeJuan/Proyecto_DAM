const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema(
  {
    // Referencia al producto contenedor 'Product'
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },

    sku: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },
    model: {
      type: String,
      default: ''
    },
    color: {
      type: String,
      default: ''
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    stock: {
      type: Number,
      default: 1,
      min: 0
    },

    status: {
      type: String,
      enum: ['available',
        'reserved',
        'sold'],
      default: 'available'
    },

    extraAttributes: {
      type: Map,
      of: String
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true
    }, // Talla, rodado, capacidad, etc.
  },
  { timestamps: true }
);

module.exports = mongoose.model('Variant', variantSchema);
