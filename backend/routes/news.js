const express = require('express');
const Parser = require('rss-parser');

const router = express.Router();
const parser = new Parser({ timeout: 10000 });

// Search topic for each category (Google News RSS, India edition)
const TOPICS = {
    IPO: 'IPO India',
    Markets: 'Sensex Nifty stock market',
    Economy: 'India economy RBI inflation',
    Stocks: 'India stocks shares quarterly results'
};

const TTL = 10 * 60 * 1000;   // cache each category for 10 minutes
const cache = {};

const feedUrl = q =>
    'https://news.google.com/rss/search?q=' + encodeURIComponent(q + ' when:2d') +
    '&hl=en-IN&gl=IN&ceid=IN:en';

// Google titles look like "Headline text - Source Name"
function toItem(raw, category) {
    let title = (raw.title || '').trim();
    let source = '';
    const i = title.lastIndexOf(' - ');
    if (i > 0) { source = title.slice(i + 3).trim(); title = title.slice(0, i).trim(); }
    return { title, source, link: raw.link, published: raw.isoDate || raw.pubDate || null, category };
}

async function load(category) {
    const hit = cache[category];
    if (hit && Date.now() - hit.t < TTL) return hit.items;
    const feed = await parser.parseURL(feedUrl(TOPICS[category]));
    const items = feed.items.slice(0, 15).map(r => toItem(r, category)).filter(x => x.title && x.link);
    cache[category] = { t: Date.now(), items };
    return items;
}

// GET /api/news            -> all categories
// GET /api/news?category=IPO
router.get('/', async (req, res) => {
    const wanted = TOPICS[req.query.category] ? [req.query.category] : Object.keys(TOPICS);
    const results = await Promise.allSettled(wanted.map(load));

    let items = results.flatMap(r => (r.status === 'fulfilled' ? r.value : []));
    if (!items.length) {                       // feed down: fall back to old cached stories
        items = wanted.flatMap(c => (cache[c] ? cache[c].items : []));
        if (!items.length) return res.status(502).json({ message: 'Could not fetch news right now' });
    }

    const seen = new Set();                    // remove duplicate headlines
    items = items.filter(i => {
        const k = i.title.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
    });
    items.sort((a, b) => new Date(b.published || 0) - new Date(a.published || 0));

    res.json({ updated: new Date().toISOString(), items });
});

module.exports = router;