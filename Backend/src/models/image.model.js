const mongoose = require('mongoose');

const imageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true
    },
    publicId: {
      type: String,
      default: null
    }, // ID en Cloudinary/S3

    // Referencia polimórfica (ID de la entidad propietaria)
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true
    },

    // Tipo de documento asociado
    entityType: {
      type: String,
      required: true,
      enum: ['User',
        'Seller',
        'Variant',
        'Product',
        'Category',
        'Location'],
      index: true
    },

    isMain: {
      type: Boolean,
      default: false
    },
    order: {
      type: Number,
      default: 0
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

module.exports = mongoose.model('Image', imageSchema);
