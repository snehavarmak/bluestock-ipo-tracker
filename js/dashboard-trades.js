// Adds a Trade Journal summary to the dashboard.
// Reads the same /api/trades route the Trade Journal page uses.
(function () {
    const API = 'http://localhost:5000/api';
    const TOKEN_KEY = 'bs_token';   // matches js/auth.js
    const $ = id => document.getElementById(id);

    const inr = n => (n < 0 ? '-' : '') + '₹' + Math.abs(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const pnl = t => (t.exit === '' || t.exit == null) ? null
        : (t.side === 'Buy' ? t.exit - t.entry : t.entry - t.exit) * t.qty;

    function setMsg(text) {
        $('tjRecent').innerHTML = '<tr><td colspan="5" style="color:#788198">' + text + '</td></tr>';
    }

    async function init() {
        if (!$('tjRecent')) return;
        try {
            const ctrl = new AbortController();
            const timer = setTimeout(() => ctrl.abort(), 8000);   // stop waiting after 8 seconds
            const res = await fetch(API + '/trades', {
                signal: ctrl.signal,
                headers: { Authorization: 'Bearer ' + localStorage.getItem(TOKEN_KEY) }
            });
            clearTimeout(timer);
            if (res.status === 401) { setMsg('Log in again to see your trades.'); return; }
            const trades = await res.json();
            if (!res.ok || !Array.isArray(trades)) throw new Error('bad response');

            const closed = trades.map(pnl).filter(p => p !== null);
            const wins = closed.filter(p => p > 0).length;
            const net = closed.reduce((a, b) => a + b, 0);

            $('tjTotal').textContent = trades.length;
            $('tjWin').textContent = closed.length ? Math.round(wins / closed.length * 100) + '%' : '0%';
            $('tjNet').textContent = inr(net);
            $('tjNet').className = net > 0 ? 'pos' : net < 0 ? 'neg' : '';
            $('tjOpen').textContent = trades.length - closed.length;

            const recent = [...trades].sort((a, b) => String(b.date).localeCompare(String(a.date))).slice(0, 5);
            if (!recent.length) { setMsg('No trades yet. Add your first one in the Trade Journal.'); return; }
            $('tjRecent').innerHTML = recent.map(t => {
                const p = pnl(t);
                return '<tr><td>' + esc(t.date) + '</td><td><b>' + esc(t.symbol) + '</b></td><td>' + esc(t.side) +
                    '</td><td>' + esc(t.qty) + '</td><td class="' + (p > 0 ? 'pos' : p < 0 ? 'neg' : '') + '">' +
                    (p === null ? 'Open' : inr(p)) + '</td></tr>';
            }).join('');
        } catch (e) {
            setMsg(e.name === 'AbortError' ? 'The server is not responding. Check that MongoDB is connected.' : 'Could not load trades. Make sure the backend is running.');
        }
    }
    init();
})();