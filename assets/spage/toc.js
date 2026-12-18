// In-page table of contents ("Trong bài này"): sticky side box on wide screens,
// a sticky "Mục lục" button that opens a dropdown panel on phones/tablets.
(() => {
    const aside = [...document.querySelectorAll('.library-content aside')]
        .find((a) => a.querySelector('ol a[href^="#"]'));
    const article = aside?.parentElement?.querySelector(':scope > article');
    if (!aside || !article) return;

    const layout = aside.parentElement;
    const links = [...aside.querySelectorAll('ol a[href^="#"]')];
    const targets = links.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1))));
    layout.classList.add('toc-layout');
    aside.classList.add('toc');
    aside.id ||= 'toc-panel';

    // Keep only the TOC in the side box; other aside blocks (e.g. the grammar
    // roadmap) move to the end of the article so they stay readable everywhere.
    const tocBlock = links[0].closest('aside > div > div') || links[0].closest('aside > div');
    const extras = tocBlock?.parentElement !== aside
        ? [...tocBlock.parentElement.children].filter((el) => el !== tocBlock) : [];
    if (extras.length) {
        const extra = document.createElement('section');
        extra.className = 'toc-extra';
        extra.append(...extras);
        article.append(extra);
    }

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'toc-toggle';
    btn.setAttribute('aria-controls', aside.id);
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="toc-ico" aria-hidden="true">☰</span><span class="toc-label">Mục lục</span>'
        + '<span class="toc-cur"></span><span class="toc-count"></span><span class="toc-caret" aria-hidden="true">▾</span>';
    const intro = article.querySelector(':scope > h1');
    const anchor = intro?.nextElementSibling?.matches('p') ? intro.nextElementSibling : intro;
    anchor ? anchor.after(btn) : article.prepend(btn);

    const backdrop = document.createElement('div');
    backdrop.className = 'toc-backdrop';
    layout.append(backdrop);

    const cur = btn.querySelector('.toc-cur');
    const count = btn.querySelector('.toc-count');
    const setOpen = (open) => {
        layout.classList.toggle('toc-open', open);
        btn.setAttribute('aria-expanded', String(open));
        if (open) {
            const top = btn.getBoundingClientRect().bottom / zoom() + 8;
            aside.style.setProperty('--toc-panel-top', `${Math.round(top)}px`);
        }
        if (open) links.find((a) => a.classList.contains('is-active'))?.scrollIntoView({ block: 'nearest' });
    };
    btn.addEventListener('click', () => setOpen(!layout.classList.contains('toc-open')));
    backdrop.addEventListener('click', () => setOpen(false));
    links.forEach((a) => a.addEventListener('click', () => setOpen(false)));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

    const zoom = () => parseFloat(getComputedStyle(document.body).zoom) || 1;
    const measure = () => {
        const bar = document.querySelector('header.topbar');
        const top = bar && getComputedStyle(bar).position.match(/sticky|fixed/) ? bar.getBoundingClientRect().height / zoom() : 0;
        document.documentElement.style.setProperty('--toc-top', `${Math.round(top)}px`);
    };

    let active = -2;
    const spy = () => {
        const line = window.innerHeight * 0.3;
        let idx = -1;
        targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top <= line) idx = i; });
        if (idx === active) return;
        active = idx;
        links.forEach((a, i) => a.classList.toggle('is-active', i === idx));
        const label = idx >= 0 ? (links[idx].lastElementChild || links[idx]).textContent.trim() : '';
        cur.textContent = label;
        count.textContent = idx >= 0 ? `${idx + 1}/${links.length}` : `${links.length} mục`;
        if (idx >= 0 && matchMedia('(min-width: 1100px)').matches) {
            const box = aside.getBoundingClientRect(), r = links[idx].getBoundingClientRect();
            if (r.top < box.top || r.bottom > box.bottom) links[idx].scrollIntoView({ block: 'nearest' });
        }
    };
    let queued = false;
    const onScroll = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; spy(); }); } };
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', () => { measure(); onScroll(); });
    measure();
    spy();
})();
