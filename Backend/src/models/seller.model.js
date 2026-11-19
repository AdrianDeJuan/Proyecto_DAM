const mongoose = require('mongoose');

const sellerSchema = new mongoose.Schema(
  {
    // Referencia 1 a 1 con 'User'
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },

    // Nombre público opcional (si no se provee, el frontend puede mostrar Profile.name).
    displayName: {
      type: String,
      trim: true,
      default: null
    },
    bio: {
      type: String,
      default: ''
    },

    // Indicadores de confianza y métricas
    trustScore: {
      type: Number,
      default: 100,
      min: 0,
      max: 100
    }, // % de confianza
    trustLevel: {
      type: String,
      enum: ['nuevo',
        'verificado',
        'vendedor_confiable',
        'top_vendedor'],
      default: 'nuevo'
    },
    totalSales: {
      type: Number,
      default: 0
    },
    isVerified: {
      type: Boolean,
      default: false
    },
    deletedAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Seller', sellerSchema);
