/* Đếm thời gian học thật (tab đang mở và có thao tác trong 90 giây gần nhất) cho chặng đang học của lộ trình. */
(() => {
    const KEY = 'mce-roadmap';
    const TIME = 'mce-roadmap-time';
    const level = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}').level || ''; } catch { return ''; } };
    if (!level()) return;
    let last = Date.now();
    let pending = 0;
    const bump = () => { last = Date.now(); };
    for (const type of ['pointerdown', 'keydown', 'scroll', 'touchstart', 'wheel']) addEventListener(type, bump, { passive: true, capture: true });
    const playing = () => [...document.querySelectorAll('audio, video')].some((m) => !m.paused);
    const flush = () => {
        const current = level();
        if (!pending || !current) { pending = 0; return; }
        let data;
        try { data = JSON.parse(localStorage.getItem(TIME) || '{}'); } catch { data = {}; }
        data.days = data.days && typeof data.days === 'object' ? data.days : {};
        data.levels = data.levels && typeof data.levels === 'object' ? data.levels : {};
        const day = new Date().toLocaleDateString('sv');
        data.days[day] = (data.days[day] || 0) + pending;
        data.levels[current] = (data.levels[current] || 0) + pending;
        const keep = Object.keys(data.days).sort().slice(-120);
        data.days = Object.fromEntries(keep.map((d) => [d, data.days[d]]));
        pending = 0;
        try { localStorage.setItem(TIME, JSON.stringify(data)); } catch { /* bộ nhớ đầy */ }
        dispatchEvent(new CustomEvent('mce:roadmap-time'));
    };
    setInterval(() => {
        if (document.hidden || (Date.now() - last > 90000 && !playing())) return;
        pending += 5;
        if (pending >= 30) flush();
    }, 5000);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    addEventListener('pagehide', flush);
})();
