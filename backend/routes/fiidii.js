const express = require('express');
const https = require('https');
const http = require('http');
const zlib = require('zlib');
const FiiDii = require('../models/FiiDii');
const mw = require('../middleware/authMiddleware');
const auth = typeof mw === 'function' ? mw : (mw.protect || mw.authMiddleware || mw.verifyToken || mw.auth);

const router = express.Router();

const NSE_HOME = 'https://www.nseindia.com';
const NSE_API = 'https://www.nseindia.com/api/fiidiiTradeReact';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';

// Automatic NSE fetching is OFF unless you add NSE_SYNC=on to backend/.env
const ENABLED = process.env.NSE_SYNC === 'on';

const state = { last: 0, ok: null, message: 'Not checked yet', running: false };

const MONTHS = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' };
const num = v => parseFloat(String(v == null ? '' : v).replace(/,/g, '')) || 0;

// "30-Apr-2026" -> "2026-04-30"
function toISO(d) {
    const m = /^(\d{1,2})-([A-Za-z]{3})[a-z]*-(\d{4})$/.exec(String(d).trim());
    if (m) return m[3] + '-' + MONTHS[m[2].toLowerCase()] + '-' + m[1].padStart(2, '0');
    return /^\d{4}-\d{2}-\d{2}$/.test(String(d)) ? String(d) : null;
}

// NSE returns one row per category (DII and FII/FPI) for the latest day
function parse(rows) {
    if (!Array.isArray(rows)) return null;
    let fii = null, dii = null, date = null;
    for (const r of rows) {
        const cat = String(r.category || '').toUpperCase();
        if (cat.startsWith('DII')) { dii = { buy: num(r.buyValue), sell: num(r.sellValue) }; date = r.date; }
        else if (cat.includes('FII') || cat.includes('FPI')) { fii = { buy: num(r.buyValue), sell: num(r.sellValue) }; date = r.date; }
    }
    const iso = toISO(date);
    if (!fii || !dii || !iso) return null;
    return { date: iso, fiiBuy: fii.buy, fiiSell: fii.sell, diiBuy: dii.buy, diiSell: dii.sell };
}

// Plain HTTP/1.1 request (some sites reject Node's built-in fetch but accept this)
function request(url, headers) {
    return new Promise((resolve, reject) => {
        const lib = url.startsWith('https') ? https : http;
        const req = lib.get(url, { headers: { ...headers, 'Accept-Encoding': 'gzip, deflate, br' }, timeout: 15000 }, res => {
            const enc = res.headers['content-encoding'];
            let stream = res;
            if (enc === 'gzip') stream = res.pipe(zlib.createGunzip());
            else if (enc === 'deflate') stream = res.pipe(zlib.createInflate());
            else if (enc === 'br') stream = res.pipe(zlib.createBrotliDecompress());
            const chunks = [];
            stream.on('data', c => chunks.push(c));
            stream.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks).toString('utf8') }));
            stream.on('error', reject);
        });
        req.on('timeout', () => req.destroy(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' })));
        req.on('error', reject);
    });
}

async function fetchNSE() {
    const base = process.env.NSE_BASE || NSE_HOME;
    const browser = { 'User-Agent': UA, 'Accept-Language': 'en-US,en;q=0.9', Connection: 'keep-alive' };
    // NSE needs a session cookie, so visit the home page first
    const home = await request(base, { ...browser, Accept: 'text/html,application/xhtml+xml,*/*;q=0.8' });
    const cookie = (home.headers['set-cookie'] || []).map(c => c.split(';')[0]).join('; ');
    const r = await request(base + '/api/fiidiiTradeReact', {
        ...browser, Accept: 'application/json, text/plain, */*', Referer: base + '/reports/fii-dii', Cookie: cookie
    });
    if (r.status !== 200) throw new Error('NSE answered with status ' + r.status);
    try { return JSON.parse(r.body); } catch (e) { throw new Error('NSE did not return data'); }
}

async function sync() {
    if (state.running) return;
    state.running = true;
    try {
        const rec = parse(await fetchNSE());
        if (!rec) throw new Error('NSE returned data in an unexpected format');
        await FiiDii.findOneAndUpdate({ date: rec.date }, { ...rec, source: 'nse' }, { upsert: true, new: true });
        state.ok = true; state.message = 'Updated from NSE (' + rec.date + ')';
    } catch (e) {
        // Node reports network problems only as "fetch failed"; the real reason is in e.cause
        const why = e.code || (e.cause && (e.cause.code || e.cause.message));
        state.ok = false;
        state.message = (e.name === 'AbortError' || e.code === 'ETIMEDOUT') ? 'NSE did not answer in time'
            : why ? 'Could not connect to NSE (' + why + ')' : e.message;
        console.error('fii-dii sync failed:', e.message, why || '');
    } finally {
        state.last = Date.now();
        state.running = false;
    }
}

// GET /api/fiidii  -> stored history (checks NSE for new data at most every 30 minutes)
router.get('/', async (req, res) => {
    try {
        const wait = state.ok === false ? 5 * 60 * 1000 : 30 * 60 * 1000;
        if (ENABLED && Date.now() - state.last > wait) await sync();
        const items = await FiiDii.find().sort({ date: -1 }).limit(60).lean();
        res.json({ items: items.reverse(), sync: { enabled: ENABLED, ok: state.ok, message: state.message, at: state.last } });
    } catch (e) {
        console.error('fiidii error:', e);
        res.status(500).json({ message: 'Server error' });
    }
});

// POST /api/fiidii/sync -> check NSE right now
router.post('/sync', auth, async (req, res) => {
    if (!ENABLED) return res.status(400).json({ ok: false, message: 'Automatic NSE fetch is turned off' });
    await sync();
    res.status(state.ok ? 200 : 502).json({ ok: state.ok, message: state.message });
});

// POST /api/fiidii -> add or replace one day by hand
router.post('/', auth, async (req, res) => {
    const b = req.body || {};
    const date = toISO(b.date);
    const vals = ['fiiBuy', 'fiiSell', 'diiBuy', 'diiSell'].map(k => Number(b[k]));
    if (!date) return res.status(400).json({ message: 'Valid date required' });
    if (vals.some(v => !Number.isFinite(v) || v < 0)) return res.status(400).json({ message: 'All four values must be numbers, zero or more' });
    try {
        const rec = await FiiDii.findOneAndUpdate({ date },
            { date, fiiBuy: vals[0], fiiSell: vals[1], diiBuy: vals[2], diiSell: vals[3], source: 'manual' },
            { upsert: true, new: true });
        res.status(201).json(rec);
    } catch (e) { console.error('fiidii error:', e); res.status(500).json({ message: 'Server error' }); }
});

// DELETE /api/fiidii/:date
router.delete('/:date', auth, async (req, res) => {
    try {
        const r = await FiiDii.findOneAndDelete({ date: req.params.date });
        if (!r) return res.status(404).json({ message: 'Day not found' });
        res.json({ message: 'Deleted' });
    } catch (e) { res.status(500).json({ message: 'Server error' }); }
});

module.exports = router;