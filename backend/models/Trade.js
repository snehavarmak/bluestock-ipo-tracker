const mongoose = require('mongoose');

const tradeSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true },
    symbol: { type: String, required: true, uppercase: true, trim: true, maxlength: 20 },
    side: { type: String, enum: ['Buy', 'Sell'], required: true },
    qty: { type: Number, required: true, min: 1 },
    entry: { type: Number, required: true, min: 0 },
    exit: { type: Number, min: 0, default: null },
    strategy: { type: String, trim: true, maxlength: 80, default: '' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('Trade', tradeSchema);