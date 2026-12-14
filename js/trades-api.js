// Replaces the localStorage data layer in trade-journal.html.
// In trade-journal.html: delete the <script> block's  KEY/load/store/save/del/render() call
// and instead add:  <script src="js/trades-api.js"></script>  AFTER the original script.
// (Keeps your existing render(), openModal(), closeModal(), pnl(), inr() functions.)

const API = 'http://localhost:5000/api';        // <-- change to your backend port
let cache = [];

async function api(path, opts = {}) {
    const res = await fetch(API + path, {
        ...opts,
        headers: {
            'Content-Type': 'application/json',
            Authorization: 'Bearer ' + localStorage.getItem('bs_token')
        }
    });
    if (res.status === 401) { location.href = 'index.html'; return; }
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Request failed');
    return data;
}

// render() reads from load(), so point it at the in-memory cache
load = () => cache;

async function refresh() {
    try {
        cache = (await api('/trades')).map(t => ({ ...t, id: t._id }));
        render();
    } catch (e) { alert(e.message); }
}

save = async function () {
    const t = {
        date: $('fd').value, symbol: $('fy').value, side: $('fsd').value,
        qty: $('fq').value, entry: $('fe').value, exit: $('fx').value,
        strategy: $('fst').value, notes: $('fn').value
    };
    try {
        await api(editId ? '/trades/' + editId : '/trades',
            { method: editId ? 'PUT' : 'POST', body: JSON.stringify(t) });
        closeModal();
        refresh();
    } catch (e) { alert(e.message); }
};

del = async function (id) {
    if (!confirm('Delete this trade?')) return;
    try { await api('/trades/' + id, { method: 'DELETE' }); refresh(); }
    catch (e) { alert(e.message); }
};

refresh();