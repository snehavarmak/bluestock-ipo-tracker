const express = require('express');
const User = require('../models/User');
const mw = require('../middleware/authMiddleware');
const auth = typeof mw === 'function' ? mw : (mw.protect || mw.authMiddleware || mw.verifyToken || mw.auth);

// Passwords are checked and hashed with bcrypt (bcryptjs or bcrypt, whichever your project has installed)
let bcrypt;
try { bcrypt = require('bcryptjs'); } catch (e) { bcrypt = require('bcrypt'); }

const router = express.Router();
router.use(auth);

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// GET /api/profile -> your name and email
router.get('/', async (req, res) => {
    try {
        const u = await User.findById(req.userId).select('name email');
        if (!u) return res.status(404).json({ message: 'User not found' });
        res.json({ name: u.name, email: u.email });
    } catch (e) { console.error('profile error:', e); res.status(500).json({ message: 'Server error' }); }
});

// PUT /api/profile -> change name and/or email
router.put('/', async (req, res) => {
    const name = String((req.body || {}).name || '').trim();
    const email = String((req.body || {}).email || '').trim().toLowerCase();
    if (name.length < 2 || name.length > 60) return res.status(400).json({ message: 'Name must be 2 to 60 characters' });
    if (!EMAIL.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
    try {
        const taken = await User.findOne({ email, _id: { $ne: req.userId } });
        if (taken) return res.status(409).json({ message: 'That email is already used by another account' });
        const u = await User.findByIdAndUpdate(req.userId, { name, email }, { new: true });
        if (!u) return res.status(404).json({ message: 'User not found' });
        res.json({ name: u.name, email: u.email });
    } catch (e) { console.error('profile error:', e); res.status(500).json({ message: 'Server error' }); }
});

// PUT /api/profile/password -> change password (needs the current one)
router.put('/password', async (req, res) => {
    const { currentPassword, newPassword } = req.body || {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') return res.status(400).json({ message: 'Both passwords are required' });
    if (newPassword.length < 8) return res.status(400).json({ message: 'New password must contain at least 8 characters' });
    try {
        const u = await User.findById(req.userId).select('+password');
        if (!u) return res.status(404).json({ message: 'User not found' });
        if (!(await bcrypt.compare(currentPassword, u.password))) return res.status(400).json({ message: 'Current password is incorrect' });
        const hash = await bcrypt.hash(newPassword, 10);
        // updateOne skips any save() hooks, so the password is never hashed twice
        await User.updateOne({ _id: req.userId }, { $set: { password: hash } });
        res.json({ message: 'Password updated' });
    } catch (e) { console.error('profile error:', e); res.status(500).json({ message: 'Server error' }); }
});

module.exports = router;