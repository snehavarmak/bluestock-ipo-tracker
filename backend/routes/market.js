const express = require('express');
const router = express.Router();

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const CHART = 'https://query1.finance.yahoo.com/v8/finance/chart/';

// name shown on the page -> Yahoo Finance symbol
const INDICES = [['NIFTY 50', '^NSEI'], ['SENSEX', '^BSESN'], ['BANK NIFTY', '^NSEBANK'], ['NIFTY IT', '^CNXIT']];
const SECTORS = [['IT', '^CNXIT'], ['Banks', '^NSEBANK'], ['Auto', '^CNXAUTO'], ['Pharma', '^CNXPHARMA'], ['FMCG', '^CNXFMCG'],
['Metal', '^CNXMETAL'], ['Energy', '^CNXENERGY'], ['Realty', '^CNXREALTY'], ['Infra', '^CNXINFRA'], ['Media', '^CNXMEDIA']];
const STOCKS = [
    ['RELIANCE', 'Reliance Industries'], ['TCS', 'TCS'], ['HDFCBANK', 'HDFC Bank'], ['INFY', 'Infosys'], ['ICICIBANK', 'ICICI Bank'],
    ['SBIN', 'State Bank of India'], ['BHARTIARTL', 'Bharti Airtel'], ['ITC', 'ITC Ltd'], ['LT', 'Larsen & Toubro'], ['HCLTECH', 'HCL Tech'],
    ['AXISBANK', 'Axis Bank'], ['KOTAKBANK', 'Kotak Mahindra Bank'], ['TATAMOTORS', 'Tata Motors'], ['MARUTI', 'Maruti Suzuki'],
    ['SUNPHARMA', 'Sun Pharma'], ['TATASTEEL', 'Tata Steel'], ['HINDALCO', 'Hindalco'], ['M&M', 'Mahindra & Mahindra'], ['WIPRO', 'Wipro'],
    ['ADANIENT', 'Adani Enterprises'], ['NTPC', 'NTPC'], ['ONGC', 'ONGC'], ['POWERGRID', 'Power Grid'], ['ASIANPAINT', 'Asian Paints'],
    ['BAJFINANCE', 'Bajaj Finance'], ['TITAN', 'Titan'], ['ULTRACEMCO', 'UltraTech Cement'], ['COALINDIA', 'Coal India'],
    ['JSWSTEEL', 'JSW Steel'], ['DLF', 'DLF Ltd']
];

const TTL = 60 * 1000;                    // keep results for one minute
const cache = new Map();                  // yahoo symbol -> { t, v }
let whole = null;                         // last full /market result

async function quote(sym) {
    const hit = cache.get(sym);
    if (hit && Date.now() - hit.t < TTL) return hit.v;
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
        const r = await fetch(CHART + encodeURIComponent(sym) + '?interval=1d&range=1d', { headers: { 'User-Agent': UA }, signal: ctrl.signal });
        if (!r.ok) throw new Error('status ' + r.status);
        const meta = (await r.json()).chart.result[0].meta;
        const price = meta.regularMarketPrice, prev = meta.chartPreviousClose;
        if (!(price > 0) || !(prev > 0)) throw new Error('no price');
        const v = { price, change: (price - prev) / prev * 100 };
        cache.set(sym, { t: Date.now(), v });
        return v;
    } finally { clearTimeout(timer); }
}

// run at most 8 requests at once
async function many(symbols) {
    const out = new Map();
    let i = 0;
    await Promise.all(Array.from({ length: 8 }, async () => {
        while (i < symbols.length) {
            const s = symbols[i++];
            try { out.set(s, await quote(s)); } catch (e) { /* skip this symbol */ }
        }
    }));
    return out;
}

// GET /api/market  -> indices, sectors and stocks (top movers are worked out on the page)
router.get('/', async (req, res) => {
    try {
        if (whole && Date.now() - whole.t < TTL) return res.json(whole.v);
        const symbols = [...new Set([...INDICES, ...SECTORS].map(x => x[1]).concat(STOCKS.map(x => x[0] + '.NS')))];
        const q = await many(symbols);

        const indices = INDICES.filter(x => q.has(x[1])).map(([name, s]) => ({ name, price: q.get(s).price, change: q.get(s).change }));
        const sectors = SECTORS.filter(x => q.has(x[1])).map(([name, s]) => ({ name, change: q.get(s).change }));
        const stocks = STOCKS.filter(x => q.has(x[0] + '.NS')).map(([symbol, name]) => ({ symbol, name, price: q.get(symbol + '.NS').price, change: q.get(symbol + '.NS').change }));

        if (!indices.length && !stocks.length) {
            if (whole) return res.json({ ...whole.v, stale: true });
            return res.status(502).json({ message: 'Could not fetch market data right now' });
        }
        const v = { updated: new Date().toISOString(), indices, sectors, stocks, failed: symbols.length - q.size };
        whole = { t: Date.now(), v };
        res.json(v);
    } catch (e) {
        console.error('market error:', e);
        res.status(500).json({ message: 'Server error' });
    }
});

// GET /api/market/quote?symbols=RELIANCE,TCS  -> live price for watchlist stocks
router.get('/quote', async (req, res) => {
    const list = String(req.query.symbols || '').toUpperCase().split(',').map(s => s.trim()).filter(Boolean);
    if (!list.length || list.length > 20 || list.some(s => !/^[A-Z0-9&-]{1,20}$/.test(s)))
        return res.status(400).json({ message: 'Send up to 20 valid stock symbols' });
    const q = await many(list.map(s => s + '.NS'));
    res.json({ quotes: list.filter(s => q.has(s + '.NS')).map(s => ({ symbol: s, price: q.get(s + '.NS').price, change: q.get(s + '.NS').change })) });
});

module.exports = router;