const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema(
  {
    city: {
      type: String,
      required: true,
      trim: true
    },
    street: {
      type: String,
      default: '',
      trim: true
    }, // Ej: "Calle Colón (Punto de encuentro)"
    postalCode: {
      type: String,
      default: ''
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

module.exports = mongoose.model('Location', locationSchema);
