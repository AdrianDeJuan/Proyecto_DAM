const mongoose = require('mongoose');

const roleSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true
        }, // Ej: 'buyer', 'seller', 'admin'
        description: { type: String, default: '' },
        permissions: [{ type: String }] // Ej: ['product:create', 'product:update']
    },
    { timestamps: true }
);

module.exports = mongoose.model('Role', roleSchema);