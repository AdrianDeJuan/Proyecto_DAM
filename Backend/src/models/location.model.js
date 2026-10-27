const mongoose = require('mongoose');

const locationSchema = new mongoose.Schema(
    {
        city: { type: String, required: true, trim: true },
        street: { type: String, default: '', trim: true }, // Ej: "Calle Colón (Punto de encuentro)"
        postalCode: { type: String, default: '' }
    },
    { timestamps: true }
);

module.exports = mongoose.model('Location', locationSchema);