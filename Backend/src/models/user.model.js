const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 200
    },
    passwordHash: {
      type: String,
      required: true,
      select: false
    },
    roles: {
      type: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Role'
      }],
      required: true,
      default: undefined,
      validate: {
        validator: (value) => Array.isArray(value) && value.length > 0,
        message: 'El usuario debe tener al menos un rol.'
      }
    },
    status: {
      type: String,
      enum: ['active', 'inactive', 'suspended'],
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
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);

userSchema.virtual('profile', {
  ref: 'Profile',
  localField: '_id',
  foreignField: 'user',
  justOne: true
});

// Índice multikey para búsquedas y comprobaciones de usuarios por rol.
userSchema.index({ roles: 1 });

module.exports = mongoose.model('User', userSchema);
