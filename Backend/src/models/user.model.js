const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    phone: {
      type: String,
      default: null
    }, // Ej: "+34 612 345 678"

    // Referencia a 'Role'
    role: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Role',
      required: true
    },

    // Referencia a 'Location' (Ubicación habitual del usuario)
    location: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Location',
      default: null
    },

    status: {
      type: String,
      enum: ['active',
        'inactive',
        'suspended'],
      default: 'active'
    },

    isActive: {
      type: Boolean,
      default: true
    },
    deletedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
