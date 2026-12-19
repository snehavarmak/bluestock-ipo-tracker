// Lets the same code work on your computer and on Vercel.
(function () {
    const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);
    if (local) return;

    const originalFetch = window.fetch.bind(window);
    window.fetch = function (url, options) {
        if (typeof url === 'string') {
            url = url.replace(/^https?:\/\/localhost:5000/, '');
        }
        return originalFetch(url, options);
    };
})();