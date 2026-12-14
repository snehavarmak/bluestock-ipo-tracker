const mongoose = require('mongoose');

// One record per trading day, values in ₹ crore
const fiiDiiSchema = new mongoose.Schema({
    date: { type: String, required: true, unique: true },   // YYYY-MM-DD
    fiiBuy: { type: Number, required: true, min: 0 },
    fiiSell: { type: Number, required: true, min: 0 },
    diiBuy: { type: Number, required: true, min: 0 },
    diiSell: { type: Number, required: true, min: 0 },
    source: { type: String, enum: ['nse', 'manual'], default: 'manual' }
}, { timestamps: true });

module.exports = mongoose.model('FiiDii', fiiDiiSchema);