// Adds "Edit profile" and "Change password" to the Profile page.
// Works alongside js/profile.js (which shows the details).
(function () {
    const API = 'http://localhost:5000/api/profile';
    const $ = id => document.getElementById(id);
    if (!$('editBtn')) return;

    const getUser = () => { try { return JSON.parse(localStorage.getItem('bs_ses') || 'null') || {}; } catch (e) { return {}; } };
    const initials = n => (String(n || 'U').trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2) || 'U').toUpperCase();

    async function call(method, path, body) {
        const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
        try {
            const r = await fetch(API + path, {
                method, signal: ctrl.signal,
                headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + localStorage.getItem('bs_token') },
                body: body ? JSON.stringify(body) : undefined
            });
            let data = {}; try { data = await r.json(); } catch (e) { }
            if (r.status === 401) { window.location.href = 'index.html'; throw new Error('Please log in again.'); }
            if (!r.ok) throw new Error(data.message || 'Something went wrong.');
            return data;
        } catch (e) {
            if (e.name === 'AbortError') throw new Error('The server is not responding.');
            if (e.name === 'TypeError') throw new Error('Cannot reach the server. Make sure the backend is running.');
            throw e;
        } finally { clearTimeout(timer); }
    }

    function showUser(u) {
        $('profileName').textContent = u.name;
        $('nameValue').textContent = u.name;
        $('emailValue').textContent = u.email;
        $('avatar').textContent = initials(u.name);
    }
    function msg(id, text, ok) { const m = $(id); m.textContent = text; m.style.color = ok ? '#16834a' : '#c43131'; }
    function toggle(id, on) { $(id).style.display = on ? 'block' : 'none'; }

    // ---- Edit name and email ----
    $('editBtn').addEventListener('click', () => {
        const u = getUser();
        $('editName').value = u.name || ''; $('editEmail').value = u.email || '';
        msg('editMsg', '', true); toggle('editForm', true); toggle('pwForm', false); $('editName').focus();
    });
    $('editCancel').addEventListener('click', () => toggle('editForm', false));

    $('editSave').addEventListener('click', async () => {
        const name = $('editName').value.trim(), email = $('editEmail').value.trim().toLowerCase();
        if (name.length < 2) return msg('editMsg', 'Please enter your full name.', false);
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return msg('editMsg', 'Enter a valid email address.', false);
        $('editSave').disabled = true; msg('editMsg', 'Saving…', true);
        try {
            const u = await call('PUT', '', { name, email });
            localStorage.setItem('bs_ses', JSON.stringify({ ...getUser(), name: u.name, email: u.email }));
            showUser(u); toggle('editForm', false); msg('editMsg', '', true);
            msg('savedMsg', 'Profile updated.', true); setTimeout(() => msg('savedMsg', '', true), 4000);
        } catch (e) { msg('editMsg', e.message, false); }
        finally { $('editSave').disabled = false; }
    });

    // ---- Change password ----
    $('pwBtn').addEventListener('click', () => {
        ['curPw', 'newPw', 'confPw'].forEach(i => $(i).value = '');
        msg('pwMsg', '', true); toggle('pwForm', true); toggle('editForm', false); $('curPw').focus();
    });
    $('pwCancel').addEventListener('click', () => toggle('pwForm', false));

    $('pwSave').addEventListener('click', async () => {
        const cur = $('curPw').value, np = $('newPw').value, cf = $('confPw').value;
        if (!cur || !np) return msg('pwMsg', 'Fill in all the password fields.', false);
        if (np.length < 8) return msg('pwMsg', 'New password must contain at least 8 characters.', false);
        if (np !== cf) return msg('pwMsg', 'The new passwords do not match.', false);
        if (np === cur) return msg('pwMsg', 'Choose a new password that is different from the current one.', false);
        $('pwSave').disabled = true; msg('pwMsg', 'Saving…', true);
        try {
            await call('PUT', '/password', { currentPassword: cur, newPassword: np });
            toggle('pwForm', false); msg('pwMsg', '', true);
            msg('savedMsg', 'Password updated.', true); setTimeout(() => msg('savedMsg', '', true), 4000);
        } catch (e) { msg('pwMsg', e.message, false); }
        finally { $('pwSave').disabled = false; }
    });

    // Refresh the details from the server (quietly)
    call('GET', '').then(u => { localStorage.setItem('bs_ses', JSON.stringify({ ...getUser(), name: u.name, email: u.email })); showUser(u); }).catch(() => { });
})();