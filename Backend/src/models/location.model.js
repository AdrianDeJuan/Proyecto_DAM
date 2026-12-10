const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema(
  {
    // Cada punto de venta pertenece a una cuenta vendedora.
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    city: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120
    },
    street: {
      type: String,
      default: '',
      trim: true,
      maxlength: 200
    },
    postalCode: {
      type: String,
      default: '',
      trim: true,
      maxlength: 20
    },
    country: {
      type: String,
      default: 'España',
      trim: true,
      maxlength: 100
    },
    formattedAddress: {
      type: String,
      default: '',
      trim: true,
      maxlength: 300
    },
    // Coordenadas precisas: solo se devuelven en endpoints de administración.
    latitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90
    },
    longitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180
    },
    // Coordenadas desplazadas que pueden utilizarse en vistas públicas.
    publicLatitude: {
      type: Number,
      required: true,
      min: -90,
      max: 90
    },
    publicLongitude: {
      type: Number,
      required: true,
      min: -180,
      max: 180
    },
    approximationRadiusMeters: {
      type: Number,
      default: 500,
      min: 100,
      max: 2000
    },
    deletedAt: {
      type: Date,
      default: null
    },
    isActive: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

locationSchema.index({ user: 1, deletedAt: 1, isActive: 1 });

module.exports = mongoose.model('Location', locationSchema);
