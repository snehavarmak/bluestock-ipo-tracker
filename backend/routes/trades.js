const express = require('express');
const Trade = require('../models/Trade');
const auth = require('../middleware/authMiddleware');

const router = express.Router();
router.use(auth);

function clean(body) {
    const t = {
        date: String(body.date || ''),
        symbol: String(body.symbol || '').trim().toUpperCase(),
        side: body.side,
        qty: Number(body.qty),
        entry: Number(body.entry),
        exit: body.exit === '' || body.exit == null ? null : Number(body.exit),
        strategy: String(body.strategy || '').trim(),
        notes: String(body.notes || '').trim()
    };
    const err =
        !/^\d{4}-\d{2}-\d{2}$/.test(t.date) ? 'Valid date required' :
            !t.symbol ? 'Symbol required' :
                !['Buy', 'Sell'].includes(t.side) ? 'Side must be Buy or Sell' :
                    !(t.qty >= 1) ? 'Quantity must be at least 1' :
                        !(t.entry > 0) ? 'Entry price must be positive' :
                            (t.exit !== null && !(t.exit >= 0)) ? 'Exit price invalid' : null;
    return { t, err };
}

router.get('/', async (req, res) => {
    try {
        const trades = await Trade.find({ user: req.userId }).sort({ date: -1 }).lean();
        res.json(trades);
    } catch (e) { console.error('trades error:', e); res.status(500).json({ message: 'Server error' }); }
});

router.post('/', async (req, res) => {
    const { t, err } = clean(req.body);
    if (err) return res.status(400).json({ message: err });
    try {
        const trade = await Trade.create({ ...t, user: req.userId });
        res.status(201).json(trade);
    } catch (e) { console.error('trades error:', e); res.status(500).json({ message: 'Server error' }); }
});

router.put('/:id', async (req, res) => {
    const { t, err } = clean(req.body);
    if (err) return res.status(400).json({ message: err });
    try {
        const trade = await Trade.findOneAndUpdate(
            { _id: req.params.id, user: req.userId }, t, { new: true });
        if (!trade) return res.status(404).json({ message: 'Trade not found' });
        res.json(trade);
    } catch (e) { res.status(400).json({ message: 'Invalid trade id' }); }
});

router.delete('/:id', async (req, res) => {
    try {
        const trade = await Trade.findOneAndDelete({ _id: req.params.id, user: req.userId });
        if (!trade) return res.status(404).json({ message: 'Trade not found' });
        res.json({ message: 'Deleted' });
    } catch (e) { res.status(400).json({ message: 'Invalid trade id' }); }
});

module.exports = router;