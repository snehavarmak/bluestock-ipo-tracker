// Dashboard: shows the user's name and the IPO counts and overview table.
// (The Trade Journal summary is handled separately by js/dashboard-trades.js)
(function () {
    const API = 'http://localhost:5000/api';
    const $ = id => document.getElementById(id);
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

    const token = localStorage.getItem('bs_token');
    if (!token) { window.location.href = 'index.html'; return; }

    // ---------- Logged-in user ----------
    try {
        const user = JSON.parse(localStorage.getItem('bs_ses') || 'null');
        if ($('userInfo')) {
            $('userInfo').textContent = user && user.name ? 'Welcome, ' + user.name : 'Welcome';
            if (user && user.email) $('userInfo').title = user.email;
        }
    } catch (e) {
        if ($('userInfo')) $('userInfo').textContent = 'Welcome';
    }

    // ---------- Logout ----------
    const logoutBtn = $('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function () {
            localStorage.removeItem('bs_token');
            localStorage.removeItem('bs_ses');
            window.location.href = 'index.html';
        });
    }

    // ---------- IPO data ----------
    const pick = (o, ...keys) => { for (const k of keys) if (o[k] != null && o[k] !== '') return o[k]; return ''; };

    function setTable(text) {
        $('ipoPreview').innerHTML = '<tr><td colspan="4" style="color:#788198">' + text + '</td></tr>';
    }

    async function get(path) {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), 8000);
        try {
            return await fetch(API + path, {
                signal: ctrl.signal,
                headers: { Authorization: 'Bearer ' + token }
            });
        } finally { clearTimeout(timer); }
    }

    async function loadIPOs() {
        try {
            let res = await get('/ipos');
            if (res.status === 404) res = await get('/ipo');     // in case your route is /api/ipo

            if (res.status === 401) {
                localStorage.removeItem('bs_token');
                setTable('Your login expired. <a href="index.html">Log in again</a>.');
                return;
            }
            const data = await res.json();
            const list = Array.isArray(data) ? data : (data.ipos || data.data || []);
            if (!res.ok || !Array.isArray(list)) throw new Error('bad response');

            const status = i => String(pick(i, 'status', 'st')).toLowerCase();
            $('totalCount').textContent = list.length;
            $('openCount').textContent = list.filter(i => status(i) === 'open').length;
            $('upcomingCount').textContent = list.filter(i => status(i) === 'upcoming').length;
            $('listedCount').textContent = list.filter(i => status(i) === 'listed').length;

            if (!list.length) { setTable('No IPO records yet. Add one in IPO Listings.'); return; }
            $('ipoPreview').innerHTML = list.slice(0, 8).map(i =>
                '<tr><td>' + esc(pick(i, 'company', 'co', 'name')) + '</td><td>' + esc(pick(i, 'symbol', 'sym')) +
                '</td><td>' + esc(pick(i, 'priceBand', 'price')) + '</td><td>' + esc(pick(i, 'status', 'st')) + '</td></tr>'
            ).join('');
        } catch (e) {
            setTable(e.name === 'AbortError'
                ? 'The server is not responding. Check that MongoDB is connected.'
                : 'Unable to retrieve IPO records. Make sure the backend is running.');
        }
    }

    loadIPOs();
})();