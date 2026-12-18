/* Lộ trình từ con số 0: chọn trình độ, giáo trình riêng, tiến trình từng mục và gợi ý lên chặng. */
(() => {
    const content = document.querySelector('.library-content');
    const stages = [...document.querySelectorAll('.library-content section[id^="chang-"]')].filter((s) => s.querySelector(':scope > ol'));
    const heading = document.getElementById('cac-chang');
    if (!content || !stages.length || !heading) return;

    const KEY = 'mce-roadmap';
    const PENDING = 'mce-roadmap-pending';
    const TIME = 'mce-roadmap-time';
    const PASS = 9;
    const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
    const loggedIn = Boolean(csrf);
    const today = () => new Date().toLocaleDateString('sv');
    const FIT = {
        'chang-so-0': 'Mới bắt đầu, gần như chưa biết gì',
        'chang-a1': 'Biết chữ cái, chào hỏi được vài câu',
        'chang-a2': 'Nói được câu ngắn về bản thân, gia đình',
        'chang-b1': 'Giao tiếp được chuyện quen thuộc hằng ngày',
        'chang-b2': 'Đọc báo, xem phim hiểu ý chính, nói khá trôi',
        'chang-c1': 'Dùng tốt rồi, muốn nói tự nhiên như người bản xứ',
    };
    const el = (tag, props = {}, children = []) => {
        const node = Object.assign(document.createElement(tag), props);
        node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
        return node;
    };

    /* "15 phút mỗi ngày · khoảng 1 tháng" → 15 phút/ngày, 30 ngày (lấy mức thấp của khoảng). */
    function target(text) {
        const perDay = Number((text.match(/(\d+)(?:\s*[–-]\s*\d+)?\s*phút/) || [])[1]) || 15;
        const span = text.match(/(\d+(?:,\d+)?)(?:\s*[–-]\s*[\d,]+)?\s*(tháng|năm)/);
        const amount = span ? Number(span[1].replace(',', '.')) : 1;
        const days = Math.round(amount * (span && span[2] === 'năm' ? 365 : 30));
        return { perDay, days, goal: perDay * days * 60 };
    }

    /* Dữ liệu chặng lấy thẳng từ trang. */
    const chips = new Map([...document.querySelectorAll('#cac-chang ~ div > ol a.panel')].map((a) => [a.hash.slice(1), a]));
    const info = stages.map((section, index) => {
        const chip = chips.get(section.id);
        const items = [...section.querySelectorAll(':scope > ol > li')].map((li, i) => ({
            li, key: section.id + ':' + i,
            title: (li.querySelector('h3')?.textContent || '').trim(),
            link: li.querySelector('a[href]'),
        }));
        return {
            id: section.id, section, index, chip, items,
            name: chip?.querySelector('.bold')?.textContent.trim() || section.id,
            icon: chip?.querySelector('img')?.getAttribute('src') || '',
            time: chip?.querySelector('.small')?.textContent.trim() || '',
            title: section.querySelector('h2')?.textContent.trim() || '',
            badge: section.querySelector(':scope > .wrap:first-child > .white > span'),
            ...target(section.querySelector(':scope > .wrap:first-child > .subtle')?.textContent || ''),
        };
    });
    const byId = new Map(info.map((s) => [s.id, s]));

    /* Trạng thái: trên máy + đồng bộ tài khoản. */
    let state = { level: '', done: {}, quiz: {} };
    try { const saved = JSON.parse(localStorage.getItem(KEY) || 'null'); if (saved && typeof saved === 'object') state = { level: byId.has(saved.level) ? saved.level : '', done: saved.done && typeof saved.done === 'object' ? saved.done : {}, quiz: saved.quiz && typeof saved.quiz === 'object' ? saved.quiz : {} }; } catch { /* bỏ qua */ }
    let peek = '';
    const BASE = '/lo-trinh-hoc-tieng-anh-tu-con-so-0';
    const slugOf = (id) => id.replace('chang-', '');
    const fromUrl = () => {
        const m = location.pathname.match(/\/(so-0|a1|a2|b1|b2|c1)\/?$/);
        if (m) return 'chang-' + m[1];
        const hash = location.hash.slice(1);
        return byId.has(hash) ? hash : '';
    };
    /* Chặng đang hiển thị: chặng đang xem thử, nếu không thì chặng đang học. */
    const viewing = () => peek || state.level;
    const syncUrl = (mode = 'push') => {
        const id = viewing();
        const url = id ? BASE + '/' + slugOf(id) : BASE;
        if (location.pathname === url && !location.hash) return;
        history[mode === 'push' ? 'pushState' : 'replaceState']({ roadmap: id }, '', url);
        const stage = byId.get(id);
        document.title = document.title.replace(/^Chặng [^·]+ · /, '');
        if (stage) document.title = `Chặng ${stage.name} · ` + document.title;
    };
    let syncTimer = 0;
    let quizOpen = null;
    const readTime = () => {
        try { const t = JSON.parse(localStorage.getItem(TIME) || '{}'); return { days: t.days || {}, levels: t.levels || {} }; } catch { return { days: {}, levels: {} }; }
    };
    const payload = () => ({ roadmap: { ...state, time: readTime() } });

    const api = async (method, body) => {
        const response = await fetch('/api/v1/library/roadmap', method === 'GET'
            ? { credentials: 'same-origin', headers: { Accept: 'application/json' } }
            : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify(body) });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const json = await response.json();
        return json.data ?? json;
    };
    const save = () => {
        try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bộ nhớ đầy */ }
        if (!loggedIn) return;
        clearTimeout(syncTimer);
        syncTimer = setTimeout(() => api('POST', payload()).catch(() => {}), 600);
    };

    const stats = (stage) => {
        const done = stage.items.filter((item) => state.done[item.key]).length;
        return { done, total: stage.items.length, pct: stage.items.length ? Math.round(done / stage.items.length * 100) : 0 };
    };
    const fmt = (sec) => {
        const m = Math.floor(sec / 60);
        if (m < 60) return m + ' phút';
        const h = Math.floor(m / 60);
        return h + ' giờ' + (m % 60 ? ' ' + (m % 60) + ' phút' : '');
    };
    const timeStats = (stage) => {
        const t = readTime();
        const spent = Number(t.levels[stage.id]) || 0;
        const todaySec = Number(t.days[today()]) || 0;
        const studyDays = Object.values(t.days).filter((sec) => sec >= 60).length;
        return { spent, todaySec, studyDays, pct: Math.min(100, Math.round(spent / stage.goal * 100)), dayPct: Math.min(100, Math.round(todaySec / (stage.perDay * 60) * 100)) };
    };
    const progressBar = (value, max, label, extra = '') => {
        const bar = el('div', { className: 'rm-bar ' + extra }, [el('span', { style: `width:${max ? Math.min(100, value / max * 100) : 0}%` })]);
        bar.setAttribute('role', 'progressbar');
        bar.setAttribute('aria-valuemin', '0');
        bar.setAttribute('aria-valuemax', String(max));
        bar.setAttribute('aria-valuenow', String(Math.min(value, max)));
        bar.setAttribute('aria-label', label);
        return bar;
    };
    const streak = () => {
        const days = new Set(Object.values(state.done));
        const cursor = new Date();
        if (!days.has(cursor.toLocaleDateString('sv'))) cursor.setDate(cursor.getDate() - 1);
        let count = 0;
        while (days.has(cursor.toLocaleDateString('sv'))) { count += 1; cursor.setDate(cursor.getDate() - 1); }
        return count;
    };

    /* Khung giáo trình của tôi. */
    const card = el('div', { className: 'rm-card', id: 'giao-trinh-cua-toi' });
    card.setAttribute('aria-live', 'polite');
    const intro = heading.nextElementSibling?.matches('p') ? heading.nextElementSibling : null;
    if (intro) intro.textContent = 'Chọn trình độ hiện tại của bạn để mở giáo trình riêng. Học xong mục nào thì đánh dấu, thanh tiến trình sẽ nhích lên. Xong hết thì lên chặng tiếp theo.';
    (intro || heading).after(card);
    const stageList = card.nextElementSibling;

    // Giữ trạng thái mở khi bộ đếm thời gian cập nhật giáo trình.
    const disclosure = (parent, label) => {
        const button = el('button', { type: 'button', className: 'rm-disclosure', textContent: label });
        button.setAttribute('aria-expanded', String(parent.classList.contains('rm-expanded')));
        button.addEventListener('click', () => {
            button.setAttribute('aria-expanded', String(parent.classList.toggle('rm-expanded')));
        });
        return button;
    };
    for (const { section } of info) {
        section.querySelector(':scope > h2')?.after(disclosure(section, 'Mục tiêu & kỹ năng'));
    }

    const icon = (stage, size = 28) => stage.icon ? el('img', { src: stage.icon, alt: '', width: size, height: size }) : null;

    const renderPicker = () => {
        card.className = 'rm-card is-picker';
        const grid = el('div', { className: 'rm-levels' }, info.map((stage) => {
            const s = stats(stage);
            const button = el('button', { type: 'button', className: 'rm-level' + (stage.id === state.level || (!state.level && stage.id === fromUrl()) ? ' is-current' : '') }, [
                icon(stage, 34),
                el('span', { className: 'rm-level-name', textContent: stage.name }),
                el('span', { className: 'rm-level-fit', textContent: FIT[stage.id] || stage.title }),
                s.done ? el('span', { className: 'rm-level-done', textContent: `Đã học ${s.done}/${s.total}` }) : null,
            ]);
            button.addEventListener('click', () => choose(stage.id));
            return button;
        }));
        card.replaceChildren(...[
            el('p', { className: 'rm-eyebrow', textContent: 'Bước 1 · Chọn điểm xuất phát' }),
            el('h3', { className: 'rm-title', textContent: 'Trình độ tiếng Anh của bạn đang ở đâu?' }),
            el('p', { className: 'rm-sub' }, ['Chọn đúng chỗ bạn đang đứng, giáo trình của chặng đó sẽ hiện ra. Chưa chắc? ',
                el('a', { href: '/kiem-tra-trinh-do-tieng-anh', textContent: 'Làm bài kiểm tra trình độ 2 phút' }), '.']),
            grid,
            state.level ? el('button', { type: 'button', className: 'rm-link', textContent: '← Quay lại giáo trình đang học', onclick: () => { render(); } }) : null,
        ].filter(Boolean));
    };

    const renderCourse = () => {
        const stage = byId.get(state.level);
        const next = info[stage.index + 1];
        const s = stats(stage);
        const upcoming = stage.items.find((item) => !state.done[item.key]);
        const days = streak();
        let message;
        if (s.done === s.total) message = null;
        else if (s.done === 0) message = 'Bắt đầu với mục đầu tiên nhé. Mỗi ngày một mục là đủ.';
        else if (s.pct >= 70) message = next ? `Sắp xong rồi! Còn ${s.total - s.done} mục nữa là bạn sẵn sàng lên ${next.name}.` : `Còn ${s.total - s.done} mục nữa là về đích!`;
        else if (s.pct >= 40) message = 'Đã qua gần nửa chặng. Giữ nhịp đều là sẽ tới.';
        else message = 'Khởi đầu tốt! Học tiếp mục kế bên dưới nhé.';

        const bar = progressBar(s.done, s.total, `Tiến trình ${stage.name}`);
        const t = timeStats(stage);
        const quiz = state.quiz[stage.id];
        const passed = quiz && quiz.best >= PASS;
        const timeBox = el('div', { className: 'rm-time' }, [
            el('div', { className: 'rm-time-row' }, [
                el('span', { className: 'rm-time-label', textContent: '☀️ Hôm nay' }),
                el('strong', { textContent: `${Math.floor(t.todaySec / 60)}/${stage.perDay} phút` }),
                t.dayPct >= 100 ? el('span', { className: 'rm-ok', textContent: 'Đạt mục tiêu ngày ✓' }) : null,
            ]),
            progressBar(t.todaySec, stage.perDay * 60, 'Thời gian học hôm nay', 'is-day'),
            el('div', { className: 'rm-time-row' }, [
                el('span', { className: 'rm-time-label', textContent: '⏱️ Cả chặng' }),
                el('strong', { textContent: `${fmt(t.spent)} / ${fmt(stage.goal)}` }),
                el('span', { className: 'rm-time-hint', textContent: `(${stage.perDay} phút × ${stage.days} ngày · ${t.pct}%)` }),
            ]),
            progressBar(t.spent, stage.goal, 'Thời gian học cả chặng', 'is-time'),
        ]);
        const ticks = el('div', { className: 'rm-ticks' }, stage.items.map((item) => {
            const tick = el('button', { type: 'button', className: 'rm-tick' + (state.done[item.key] ? ' is-done' : ''), title: item.title, ariaLabel: item.title });
            tick.addEventListener('click', () => focusItem(item));
            return tick;
        }));

        const parts = [
            el('div', { className: 'rm-head' }, [
                icon(stage, 44),
                el('div', {}, [
                    el('p', { className: 'rm-eyebrow', textContent: `Chặng ${stage.index + 1}/${info.length} · ${stage.time}` }),
                    el('h3', { className: 'rm-title', textContent: `Giáo trình ${stage.name} của bạn` }),
                ]),
                days ? el('span', { className: 'rm-streak', title: 'Số ngày liên tiếp có học xong ít nhất 1 mục', textContent: `🔥 ${days} ngày liên tiếp` }) : null,
            ]),
            el('div', { className: 'rm-progress' }, [
                el('strong', { textContent: `${s.done}/${s.total}` }),
                el('span', { className: 'rm-progress-full', textContent: ` mục đã học · ${s.pct}%` }),
                el('span', { className: 'rm-progress-brief', textContent: ` bài · Hôm nay ${Math.floor(t.todaySec / 60)}/${stage.perDay} phút${t.dayPct >= 100 ? ' ✓' : ''}` }),
                disclosure(card, 'Chi tiết'),
            ]),
            bar,
            ticks,
            timeBox,
        ];
        const ready = s.done === s.total || passed;
        if (ready && s.done !== s.total) {
            parts.push(el('div', { className: 'rm-finish' }, [
                el('p', { className: 'rm-finish-title', textContent: `🌟 Xuất sắc! Bài thi vượt chặng đạt ${quiz.best}/10.` }),
                el('p', { textContent: next ? `Bạn đã đủ vững để lên ${next.name} sớm, không cần học hết ${s.total - s.done} mục còn lại.` : 'Bạn đã làm chủ chặng cuối của lộ trình!' }),
                el('div', { className: 'rm-actions' }, [
                    next ? el('button', { type: 'button', className: 'rm-btn primary', textContent: `Lên ${next.name} ngay →`, onclick: () => choose(next.id) }) : null,
                    el('button', { type: 'button', className: 'rm-btn', textContent: 'Học nốt chặng này', onclick: () => focusItem(upcoming || stage.items[0]) }),
                ]),
            ]));
        }
        if (s.done === s.total) {
            parts.push(el('div', { className: 'rm-finish' }, [
                el('p', { className: 'rm-finish-title', textContent: next ? `🎉 Chúc mừng! Bạn đã học xong giáo trình ${stage.name}.` : '🏆 Tuyệt vời! Bạn đã đi hết lộ trình đến C1.' }),
                el('p', { textContent: next ? `Trình độ của bạn đã sẵn sàng cho ${next.name}. Lên chặng mới để học tiếp, hoặc ở lại ôn thêm vài ngày nếu chưa tự tin.` : 'Giờ là lúc dùng tiếng Anh thật nhiều: đọc, xem, nói mỗi ngày để giữ phong độ.' }),
                el('div', { className: 'rm-actions' }, [
                    next ? el('button', { type: 'button', className: 'rm-btn primary', textContent: `Lên ${next.name} học tiếp →`, onclick: () => choose(next.id) }) : null,
                    el('button', { type: 'button', className: 'rm-btn', textContent: 'Ở lại ôn tập', onclick: () => stage.section.scrollIntoView({ behavior: 'smooth' }) }),
                ]),
            ]));
        } else {
            if (!passed) parts.push(el('p', { className: 'rm-message', textContent: message }));
            if (upcoming) parts.push(el('div', { className: 'rm-next' }, [
                el('span', { className: 'rm-next-label', textContent: 'Mục tiếp theo' }),
                el('strong', { textContent: upcoming.title }),
                el('div', { className: 'rm-actions' }, [
                    upcoming.link ? el('a', { className: 'rm-btn primary', href: upcoming.link.getAttribute('href'), textContent: 'Học ngay →', onclick: () => remember(upcoming) }) : null,
                    el('button', { type: 'button', className: 'rm-btn', onclick: () => focusItem(upcoming) }, [
                        el('span', {}, ['Xem ', el('span', { className: 'rm-long-label', textContent: 'trong ' }), 'giáo trình']),
                    ]),
                ]),
            ]));
        }
        const levelup = !passed && s.done < s.total ? el('div', { className: 'rm-levelup' }, [
                el('span', { className: 'rm-levelup-text' }, [
                    el('strong', { textContent: next ? `Đã vững rồi? Lên ${next.name} sớm` : 'Thử sức bài thi cuối lộ trình' }),
                    el('span', { textContent: quiz ? `10 câu, cần ${PASS}/10 · lần trước ${quiz.best}/10` : `10 câu, đạt ${PASS}/10 là qua chặng` }),
                ]),
                el('button', { type: 'button', className: 'rm-btn rm-quiz-btn', textContent: '🎯 Thi vượt chặng', onclick: () => openQuiz(stage) }),
            ]) : null;
        if (levelup) parts.push(levelup);
        parts.push(el('div', { className: 'rm-tools' }, [
            loggedIn ? el('span', { className: 'rm-save', textContent: '✓ Tiến độ lưu vào tài khoản' })
                : el('a', { className: 'rm-save', href: '/login?next=' + encodeURIComponent(location.pathname), textContent: 'Đăng nhập để lưu tiến độ trên mọi máy' }),
        ]));
        card.classList.remove('is-picker');
        card.classList.add('is-course');
        card.classList.toggle('is-finished', Boolean(ready));
        card.replaceChildren(...parts.filter(Boolean));
        if (quizOpen) card.append(quizOpen);
    };

    /* Thanh chọn chặng: thu gọn còn chặng đang xem + nút "Đổi chặng". */
    const chipList = info.find((stage) => stage.chip)?.chip.closest('ol');
    let switcherOpen = false;
    /* Một khối "chặng đang học" + popup chọn chặng (thay cho 6 nút luôn hiện). */
    const stageBar = el('button', { type: 'button', className: 'rm-stagebar' });
    stageBar.setAttribute('aria-haspopup', 'dialog');
    chipList?.before(stageBar);
    const dialog = el('dialog', { className: 'rm-dialog' });
    dialog.setAttribute('aria-labelledby', 'rm-dialog-title');
    document.body.append(dialog);
    dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
    const openSwitcher = () => {
        const grid = el('div', { className: 'rm-levels' }, info.map((stage) => {
            const st = stats(stage);
            const current = stage.id === state.level;
            const button = el('button', { type: 'button', className: 'rm-level' + (current ? ' is-current' : '') }, [
                icon(stage, 34),
                el('span', { className: 'rm-level-name', textContent: stage.name + (current ? ' · đang học' : '') }),
                el('span', { className: 'rm-level-fit', textContent: FIT[stage.id] || stage.title }),
                el('span', { className: 'rm-level-meta', textContent: stage.time }),
                st.done ? el('span', { className: 'rm-level-done', textContent: `Đã học ${st.done}/${st.total}` }) : null,
            ]);
            button.addEventListener('click', () => { dialog.close(); if (state.level) choose(stage.id); else show(stage.id); });
            return button;
        }));
        dialog.replaceChildren(el('div', { className: 'rm-dialog-body' }, [
            el('div', { className: 'rm-dialog-head' }, [
                el('h3', { id: 'rm-dialog-title', className: 'rm-title', textContent: 'Chọn chặng học' }),
                el('button', { type: 'button', className: 'rm-dialog-close', ariaLabel: 'Đóng', textContent: '✕', onclick: () => dialog.close() }),
            ]),
            el('p', { className: 'rm-sub', textContent: 'Tiến độ của từng chặng vẫn được giữ, đổi qua lại thoải mái.' }),
            grid,
        ]));
        dialog.showModal();
        dialog.querySelector('.rm-level.is-current, .rm-level')?.focus();
    };
    stageBar.addEventListener('click', openSwitcher);

    /* Máy tính: cuộn qua khối chặng thì nó nổi ở đáy màn hình (không che đầu trang). */
    const barSpot = el('div', { className: 'rm-stagebar-spot' });
    stageBar.before(barSpot);
    const desktop = matchMedia('(min-width: 961px)');
    const updateFloat = () => {
        const section = byId.get(viewing())?.section;
        let float = false;
        if (desktop.matches && !stageBar.hidden && section && !section.classList.contains('rm-hidden')) {
            const spot = barSpot.getBoundingClientRect();
            const sec = section.getBoundingClientRect();
            float = spot.top < 80 && sec.bottom > innerHeight * 0.6;
        }
        stageBar.classList.toggle('is-floating', float);
        barSpot.style.height = float ? stageBar.offsetHeight + 'px' : '0px';
        if (float) {
            const zoom = parseFloat(getComputedStyle(document.body).zoom) || 1;
            const box = content.getBoundingClientRect();
            stageBar.style.left = box.left / zoom + 'px';
            stageBar.style.width = box.width / zoom + 'px';
        } else {
            stageBar.style.left = '';
            stageBar.style.width = '';
        }
    };
    addEventListener('scroll', updateFloat, { passive: true });
    addEventListener('resize', updateFloat);

    const renderStages = () => {
        // Chưa chọn trình độ: chỉ hiện bảng chọn, ẩn hết các chặng.
        const chosen = Boolean(state.level);
        const view = chosen ? viewing() : '';
        const focus = Boolean(view);
        content.classList.toggle('rm-focus', focus);
        content.classList.toggle('rm-no-level', !chosen);
        if (chipList) {
            chipList.classList.toggle('rm-chips-hidden', true);
            stageBar.hidden = !focus;
            const cur = byId.get(view);
            if (cur) {
                const st = stats(cur);
                stageBar.replaceChildren(
                    icon(cur, 30) || '',
                    el('span', { className: 'rm-stagebar-text' }, [
                        el('span', { className: 'rm-stagebar-label', textContent: cur.id === state.level ? `Chặng ${cur.index + 1}/${info.length} · đang học` : `Chặng ${cur.index + 1}/${info.length} · đang xem` }),
                        el('strong', { textContent: `${cur.name} · ${cur.time}` }),
                    ]),
                    el('span', { className: 'rm-stagebar-progress', textContent: `${st.done}/${st.total}` }),
                    el('span', { className: 'rm-stagebar-action', textContent: '⇄ Đổi chặng' }),
                );
                stageBar.style.setProperty('--rm-pct', st.pct + '%');
            }
        }
        for (const stage of info) {
            const s = stats(stage);
            const visible = focus && stage.id === view;
            stage.section.classList.toggle('rm-hidden', !visible);
            stage.section.classList.toggle('rm-current', stage.id === state.level);
            if (stage.badge) stage.badge.textContent = `${s.done}/${s.total} bước`;
            if (stage.chip) {
                stage.chip.classList.toggle('rm-chip-current', stage.id === state.level);
                stage.chip.classList.toggle('rm-chip-view', stage.id === view);
                stage.chip.parentElement.classList.toggle('rm-li-view', stage.id === view);
                if (stage.id === view) stage.chip.setAttribute('aria-current', 'page'); else stage.chip.removeAttribute('aria-current');
                stage.chip.href = BASE + '/' + slugOf(stage.id);
                stage.chip.classList.toggle('rm-chip-done', s.total > 0 && s.done === s.total);
                stage.chip.style.setProperty('--rm-pct', s.pct + '%');
            }
            let note = stage.section.querySelector(':scope > .rm-peek');
            note?.remove();
            if (stage.id === view && stage.id !== state.level) {
                const mine = byId.get(state.level);
                stage.section.prepend(el('div', { className: 'rm-peek' }, [
                    el('span', { textContent: mine ? `Bạn đang xem thử chặng ${stage.name}. Giáo trình của bạn là ${mine.name}.` : `Đây là giáo trình chặng ${stage.name}.` }),
                    el('button', { type: 'button', className: 'rm-btn primary', textContent: `Học chặng ${stage.name}`, onclick: () => choose(stage.id) }),
                    mine ? el('button', { type: 'button', className: 'rm-btn', textContent: `Về giáo trình ${mine.name}`, onclick: () => show('') }) : null,
                ]));
            }
            for (const item of stage.items) {
                const done = Boolean(state.done[item.key]);
                item.li.classList.toggle('rm-done', done);
                let button = item.li.querySelector('.rm-check');
                if (!button) {
                    button = el('button', { type: 'button', className: 'rm-check' });
                    button.addEventListener('click', () => toggle(item, stage));
                    (item.li.querySelector(':scope > div:last-child') || item.li).append(button);
                    item.link?.addEventListener('click', () => remember(item));
                }
                button.setAttribute('aria-pressed', String(done));
                button.textContent = done ? '✓ Đã học xong' : 'Đánh dấu đã học';
            }
        }
    };

    const heroCta = content.querySelector(':scope > .panel.yellow > div.wrap > a[href^="#"]');
    const render = () => {
        requestAnimationFrame(() => updateFloat());
        content.classList.toggle('rm-has-level', Boolean(state.level));
        if (heroCta && !state.level) { heroCta.textContent = 'Chọn trình độ của bạn'; heroCta.setAttribute('href', '#giao-trinh-cua-toi'); }
        if (state.level) renderCourse(); else renderPicker();
        renderStages();
    };

    const choose = (id) => {
        switcherOpen = false;
        state.level = id;
        peek = '';
        save();
        render();
        syncUrl();
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    const focusItem = (item) => {
        const stage = byId.get(item.key.split(':')[0]);
        if (stage && stage.section.classList.contains('rm-hidden')) { peek = stage.id === state.level ? '' : stage.id; renderStages(); syncUrl(); }
        item.li.scrollIntoView({ behavior: 'smooth', block: 'center' });
        item.li.classList.remove('rm-flash');
        void item.li.offsetWidth;
        item.li.classList.add('rm-flash');
    };

    const toast = (children, timeout = 4200) => {
        document.querySelector('.rm-toast')?.remove();
        const node = el('div', { className: 'rm-toast', role: 'status' }, children);
        document.body.append(node);
        if (timeout) setTimeout(() => node.remove(), timeout);
        return node;
    };

    const celebrate = () => {
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
        const burst = el('div', { className: 'rm-confetti', ariaHidden: 'true' });
        for (let i = 0; i < 28; i += 1) {
            const piece = el('i', { textContent: ['🎉', '⭐', '✨', '🎊'][i % 4] });
            piece.style.setProperty('--x', (Math.random() * 100).toFixed(1) + 'vw');
            piece.style.setProperty('--d', (0.9 + Math.random() * 1.2).toFixed(2) + 's');
            piece.style.setProperty('--r', Math.round(Math.random() * 720 - 360) + 'deg');
            burst.append(piece);
        }
        document.body.append(burst);
        setTimeout(() => burst.remove(), 2600);
    };

    const toggle = (item, stage) => {
        const was = stats(stage).done === stage.items.length;
        if (state.done[item.key]) delete state.done[item.key];
        else state.done[item.key] = today();
        if (!state.level) state.level = stage.id;
        save();
        render();
        const s = stats(stage);
        if (!state.done[item.key]) return;
        if (!was && s.done === s.total) {
            celebrate();
            card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
            toast([el('strong', { textContent: '+1 mục 🎯 ' }), `${stage.name}: ${s.done}/${s.total} · ${s.pct}%`]);
        }
    };

    /* Thi vượt chặng: 10 câu, đáp án đúng luôn ở vị trí đầu trong dữ liệu (được xáo khi hiện). */
    const QUIZ = {
        'chang-so-0': [
            ['Chữ cái đứng ngay sau “G” là chữ nào?', 'H', 'F', 'J', 'I'],
            ['“Fifteen” là số mấy?', '15', '50', '5', '16'],
            ['Câu nào dùng để chào buổi sáng?', 'Good morning!', 'Good night!', 'Goodbye!', 'See you!'],
            ['“Mười hai” trong tiếng Anh là:', 'twelve', 'twenty', 'eleven', 'two'],
            ['My ___ is Lan.', 'name', 'names', 'am', 'is'],
            ['Khi nào nói “Nice to meet you”?', 'Khi gặp ai đó lần đầu', 'Khi chia tay', 'Khi xin lỗi', 'Khi đi ngủ'],
            ['Từ nào là một màu sắc?', 'red', 'run', 'rice', 'read'],
            ['I ___ a student.', 'am', 'is', 'are', 'be'],
            ['“Con mèo” trong tiếng Anh là:', 'cat', 'dog', 'bird', 'fish'],
            ['Ai đó nói “Thank you!”, bạn đáp:', 'You’re welcome.', 'Excuse me.', 'I’m sorry.', 'Good night.'],
        ],
        'chang-a1': [
            ['She ___ to school every day.', 'goes', 'go', 'going', 'is go'],
            ['There ___ two books on the table.', 'are', 'is', 'be', 'am'],
            ['My keys are ___ my bag.', 'in', 'of', 'to', 'from'],
            ['___ is your birthday? – In May.', 'When', 'Where', 'Who', 'Which colour'],
            ['Look! The children ___ in the garden.', 'are playing', 'play', 'plays', 'is playing'],
            ['He ___ like coffee.', 'doesn’t', 'don’t', 'isn’t', 'not'],
            ['___ you swim? – Yes, I can.', 'Can', 'Do', 'Are', 'Does'],
            ['Số nhiều của “child” là:', 'children', 'childs', 'childes', 'childen'],
            ['My sister is a nurse. ___ works in a hospital.', 'She', 'He', 'Her', 'They'],
            ['What time ___ you get up?', 'do', 'does', 'are', 'is'],
        ],
        'chang-a2': [
            ['I ___ to Da Lat last summer.', 'went', 'go', 'have gone', 'was go'],
            ['This bag is ___ than that one.', 'cheaper', 'more cheap', 'cheapest', 'the cheaper'],
            ['Look at those dark clouds! It ___ rain.', 'is going to', 'will to', 'goes to', 'is raining to'],
            ['Have you ever ___ sushi?', 'eaten', 'ate', 'eat', 'eating'],
            ['She is the ___ student in our class.', 'tallest', 'taller', 'most tall', 'more tall'],
            ['We ___ TV when the phone rang.', 'were watching', 'are watching', 'watch', 'have watched'],
            ['I’ve lived here ___ 2020.', 'since', 'for', 'from', 'at'],
            ['You ___ wear a helmet on a motorbike. It’s the law.', 'must', 'might', 'would', 'could'],
            ['He didn’t ___ the email yesterday.', 'send', 'sent', 'sends', 'sending'],
            ['How ___ water do you drink a day?', 'much', 'many', 'long', 'often'],
        ],
        'chang-b1': [
            ['If it rains tomorrow, we ___ at home.', 'will stay', 'would stay', 'stayed', 'had stayed'],
            ['If I ___ rich, I would travel the world.', 'were', 'am', 'will be', 'have been'],
            ['This bridge ___ in 1998.', 'was built', 'built', 'is building', 'was building'],
            ['The man ___ lives next door is a doctor.', 'who', 'which', 'whose', 'what'],
            ['I’m looking forward to ___ you.', 'seeing', 'see', 'saw', 'have seen'],
            ['She has worked here ___ five years.', 'for', 'since', 'during', 'ago'],
            ['I ___ my homework yet.', 'haven’t finished', 'didn’t finish', 'don’t finish', 'wasn’t finished'],
            ['He decided ___ a new car.', 'to buy', 'buying', 'buy', 'bought'],
            ['Please turn ___ the lights when you leave.', 'off', 'over', 'into', 'up to'],
            ['I’m not used to ___ up so early.', 'getting', 'get', 'got', 'have got'],
        ],
        'chang-b2': [
            ['If I had known, I ___ you.', 'would have told', 'would tell', 'had told', 'will tell'],
            ['I wish I ___ more free time these days.', 'had', 'have', 'will have', 'would had'],
            ['The report must ___ by Friday.', 'be finished', 'finish', 'finished', 'being finished'],
            ['His car isn’t here. He ___ have left already.', 'must', 'can’t', 'needn’t', 'shouldn’t'],
            ['“You should have called me” nghĩa là:', 'Lẽ ra bạn nên gọi cho tôi (nhưng bạn đã không gọi)', 'Bạn nên gọi cho tôi ngay bây giờ', 'Bạn đã gọi cho tôi rồi', 'Bạn không cần gọi cho tôi'],
            ['She asked me where I ___.', 'lived', 'do live', 'did I live', 'live I'],
            ['Despite ___ hard, he failed the exam.', 'studying', 'he studied', 'to study', 'studied'],
            ['By the time we arrived, the film ___.', 'had started', 'has started', 'starts', 'was start'],
            ['She told me she ___ call me the next day.', 'would', 'will', 'shall', 'is going'],
            ['The company needs to ___ its costs.', 'reduce', 'fall', 'decrease of', 'lower down'],
        ],
        'chang-c1': [
            ['Never ___ such a beautiful sunset.', 'have I seen', 'I have seen', 'I saw', 'did I saw'],
            ['It is essential that he ___ on time.', 'be', 'is being', 'will be', 'was'],
            ['Not only ___ late, but he also forgot the tickets.', 'was he', 'he was', 'he is', 'did he was'],
            ['If he had taken that job, he ___ rich now.', 'would be', 'would have been', 'will be', 'had been'],
            ['___ by the news, she couldn’t say a word.', 'Shocked', 'Shocking', 'To shock', 'Having shocking'],
            ['It was Mai ___ won the first prize.', 'who', 'which', 'what', 'whom'],
            ['Had I known about the problem, I ___ earlier.', 'would have acted', 'will have acted', 'had acted', 'would acted'],
            ['“She’s on the fence about the offer” nghĩa là:', 'Cô ấy còn phân vân về lời đề nghị', 'Cô ấy rất hào hứng với lời đề nghị', 'Cô ấy đã từ chối lời đề nghị', 'Cô ấy tức giận vì lời đề nghị'],
            ['___ the heavy rain, the match went ahead as planned.', 'Notwithstanding', 'Although', 'Even though', 'Because of'],
            ['Seldom ___ such a talented young player.', 'do we see', 'we see', 'we do see', 'see we'],
        ],
    };
    const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

    function openQuiz(stage) {
        const bank = QUIZ[stage.id];
        if (!bank) return;
        const next = info[stage.index + 1];
        const questions = shuffle(bank).map(([q, right, ...wrong]) => ({ q, right, options: shuffle([right, ...wrong]) }));
        let index = 0;
        let score = 0;
        const box = el('div', { className: 'rm-quiz' });
        box.setAttribute('aria-live', 'polite');
        const close = () => { quizOpen = null; box.remove(); renderCourse(); };
        const step = () => {
            const item = questions[index];
            const feedback = el('p', { className: 'rm-quiz-feedback' });
            const nextBtn = el('button', { type: 'button', className: 'rm-btn primary', textContent: index + 1 < questions.length ? 'Câu tiếp →' : 'Xem kết quả', hidden: true, onclick: () => { index += 1; if (index < questions.length) step(); else finish(); } });
            const options = el('div', { className: 'rm-quiz-options' }, item.options.map((text) => {
                const b = el('button', { type: 'button', className: 'rm-quiz-option', textContent: text });
                b.addEventListener('click', () => {
                    if (options.dataset.answered) return;
                    options.dataset.answered = '1';
                    const ok = text === item.right;
                    if (ok) score += 1;
                    for (const o of options.children) {
                        o.disabled = true;
                        if (o.textContent === item.right) o.classList.add('is-right');
                    }
                    if (!ok) b.classList.add('is-wrong');
                    feedback.textContent = ok ? '✓ Chính xác!' : `✗ Đáp án đúng: ${item.right}`;
                    feedback.className = 'rm-quiz-feedback ' + (ok ? 'is-right' : 'is-wrong');
                    nextBtn.hidden = false;
                    nextBtn.focus();
                });
                return b;
            }));
            box.replaceChildren(
                el('div', { className: 'rm-quiz-top' }, [
                    el('strong', { textContent: `🎯 Thi vượt chặng ${stage.name}` }),
                    el('span', { textContent: `Câu ${index + 1}/${questions.length} · Đúng ${score}` }),
                    el('button', { type: 'button', className: 'rm-link', textContent: 'Thoát', onclick: close }),
                ]),
                progressBar(index, questions.length, 'Tiến độ bài thi', 'is-quiz'),
                el('p', { className: 'rm-quiz-q', textContent: item.q }),
                options, feedback, nextBtn,
            );
        };
        const finish = () => {
            const prev = state.quiz[stage.id];
            if (!prev || score > prev.best) { state.quiz[stage.id] = { best: score, date: today() }; save(); }
            const excellent = score >= PASS;
            if (excellent) celebrate();
            const verdict = excellent ? (next ? `Xuất sắc! Bạn đã đủ vững để lên ${next.name} sớm.` : 'Xuất sắc! Bạn đã làm chủ chặng cuối của lộ trình.')
                : score >= 7 ? `Khá tốt! Cần ${PASS}/10 để vượt chặng. Học thêm vài mục rồi thi lại nhé.`
                : 'Chưa sao cả! Học tiếp các mục trong giáo trình rồi quay lại thi sau.';
            box.replaceChildren(
                el('div', { className: 'rm-quiz-result' + (excellent ? ' is-pass' : '') }, [
                    el('p', { className: 'rm-quiz-score', textContent: `${score}/10` }),
                    el('p', { textContent: verdict }),
                    el('div', { className: 'rm-actions' }, [
                        excellent && next ? el('button', { type: 'button', className: 'rm-btn primary', textContent: `Lên ${next.name} ngay →`, onclick: () => { quizOpen = null; choose(next.id); } }) : null,
                        el('button', { type: 'button', className: 'rm-btn', textContent: 'Làm lại', onclick: () => openQuiz(stage) }),
                        el('button', { type: 'button', className: 'rm-btn', textContent: 'Đóng', onclick: close }),
                    ]),
                ]),
            );
        };
        quizOpen = box;
        card.querySelector('.rm-quiz')?.remove();
        card.append(box);
        step();
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    /* Bấm vào bài học rồi quay lại: hỏi đã học xong chưa. */
    const remember = (item) => {
        if (state.done[item.key]) return;
        try { sessionStorage.setItem(PENDING, item.key); } catch { /* bỏ qua */ }
    };
    const askPending = () => {
        let key = '';
        try { key = sessionStorage.getItem(PENDING) || ''; sessionStorage.removeItem(PENDING); } catch { return; }
        const stage = byId.get(key.split(':')[0]);
        const item = stage?.items.find((i) => i.key === key);
        if (!item || state.done[key]) return;
        const node = toast([
            el('span', { textContent: `Bạn đã học xong “${item.title}” chưa?` }),
            el('button', { type: 'button', className: 'rm-btn primary', textContent: 'Rồi, đánh dấu', onclick: () => { node.remove(); toggle(item, stage); } }),
            el('button', { type: 'button', className: 'rm-btn', textContent: 'Chưa', onclick: () => node.remove() }),
        ], 12000);
    };

    /* Chuyển chặng đang xem: chỉ hiện đúng chặng đó, URL đổi theo (/lo-trinh-.../a1). */
    const show = (id, { mode = 'push', scroll = true } = {}) => {
        switcherOpen = false;
        peek = id && id !== state.level ? id : '';
        renderStages();
        syncUrl(mode);
        const target = byId.get(viewing());
        if (scroll && target) target.section.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    for (const stage of info) {
        stage.chip?.addEventListener('click', (event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
            event.preventDefault();
            if (state.level) choose(stage.id); else show(stage.id);
        });
    }
    const openHash = () => {
        const id = fromUrl();
        peek = id && id !== state.level ? id : '';
        renderStages();
        if (viewing()) syncUrl('replace');
    };

    window.addEventListener('mce:roadmap-time', () => { if (state.level && !card.classList.contains('is-picker') && !quizOpen) renderCourse(); });

    render();
    openHash();
    if (fromUrl()) requestAnimationFrame(() => {
        const compactCourse = viewing() === state.level && card.querySelector('.rm-disclosure')?.offsetWidth;
        const target = compactCourse ? card : byId.get(viewing())?.section;
        target?.scrollIntoView({ block: 'start', behavior: 'instant' });
    });
    window.addEventListener('popstate', () => { openHash(); if (state.level) renderCourse(); });
    askPending();
    window.addEventListener('pageshow', (event) => { if (event.persisted) askPending(); });
    window.addEventListener('hashchange', () => {
        if (!fromUrl()) return;
        if (!state.level) { card.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
        show(fromUrl(), { mode: 'replace' });
    });

    if (loggedIn) {
        api('GET').then((server) => {
            const remote = server && typeof server === 'object' ? server : {};
            const merged = { level: byId.has(remote.level) ? remote.level : state.level, done: { ...(remote.done || {}), ...state.done }, quiz: { ...(remote.quiz || {}) } };
            for (const [id, q] of Object.entries(state.quiz || {})) if (!merged.quiz[id] || merged.quiz[id].best < q.best) merged.quiz[id] = q;
            const localTime = readTime();
            const remoteTime = remote.time || {};
            const maxMerge = (a = {}, b = {}) => { const out = { ...a }; for (const [k, v] of Object.entries(b)) out[k] = Math.max(Number(out[k]) || 0, Number(v) || 0); return out; };
            const time = { days: maxMerge(localTime.days, remoteTime.days), levels: maxMerge(localTime.levels, remoteTime.levels) };
            try { localStorage.setItem(TIME, JSON.stringify(time)); } catch { /* bỏ qua */ }
            const changed = JSON.stringify([merged.level, merged.done, merged.quiz, time]) !== JSON.stringify([remote.level, remote.done || {}, remote.quiz || {}, { days: remoteTime.days || {}, levels: remoteTime.levels || {} }]);
            const local = JSON.stringify(state);
            state = merged;
            if (JSON.stringify(state) !== local || changed) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* bỏ qua */ } render(); renderStages(); syncUrl('replace'); }
            if (changed) save();
        }).catch(() => {});
    }
})();
