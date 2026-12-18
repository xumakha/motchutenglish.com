// Phố Tiếng Anh: chạy xe máy trên bản đồ 3D Việt Nam qua 34 tỉnh thành (và hai quần đảo Hoàng Sa, Trường Sa),
// đến mỗi nơi học vài từ tiếng Anh rồi trả lời câu hỏi của hướng dẫn viên để xong nhiệm vụ.
// three.js chỉ được tải khi người chơi bấm bắt đầu; mô hình đều dựng bằng khối cơ bản (assets/spage/games/town-models.js).
(() => {
    const root = document.querySelector('[data-town]');
    if (!root) return;

    const version = (document.currentScript?.src.match(/[?&]v=([^&#]+)/) || [])[1] || '';
    const asset = (name) => `/assets/spage/games/${name}${version ? `?v=${version}` : ''}`;
    const STORE = 'mce.town.progress';
    const START = 'ha-noi';
    const TOTAL = 34;
    const canSpeak = Boolean(window.mceSpeech?.supported);
    const reduceMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    const lowPower = Boolean(window.matchMedia?.('(max-width: 700px)').matches) || (navigator.hardwareConcurrency || 8) <= 4;

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]') };
    const el = {
        start: $('[data-start]'), reset: $('[data-reset]'), introMap: $('[data-intro-map]'), introProgress: $('[data-intro-progress]'),
        stage: $('[data-stage]'), view: $('[data-view]'), canvas: $('[data-canvas]'), loading: $('[data-loading]'),
        place: $('[data-place]'), progress: $('[data-progress]'), map: $('[data-map]'), zoomIn: $('[data-zoom-in]'),
        zoomOut: $('[data-zoom-out]'), fullscreen: $('[data-fullscreen]'), recenter: $('[data-recenter]'), toast: $('[data-toast]'),
        travel: $('[data-travel]'), panel: $('[data-panel]'), card: $('[data-card]'), book: $('[data-book]'),
        bookCount: $('[data-book-count]'), live: $('[data-live]'), fallback: $('[data-fallback]'),
    };

    // ---------- Tiện ích ----------
    const h = (tag, props = {}, ...kids) => {
        const node = document.createElement(tag);
        for (const [key, value] of Object.entries(props)) {
            if (value === null || value === undefined || value === false) continue;
            if (key === 'class') node.className = value;
            else if (key === 'text') node.textContent = value;
            else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
            else node.setAttribute(key, value === true ? '' : value);
        }
        node.append(...kids.flat().filter((kid) => kid !== null && kid !== undefined && kid !== false));
        return node;
    };
    const shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };
    const speak = (text) => { if (canSpeak) window.mceSpeech.speak(text); };
    const say = (message) => { el.live.textContent = ''; requestAnimationFrame(() => { el.live.textContent = message; }); };
    const speakButton = (text, big = false) => canSpeak ? h('button', {
        type: 'button', class: `town-speak${big ? ' big' : ''}`, 'aria-label': `Nghe đọc: ${text}`, title: 'Nghe đọc',
        onpointerdown: () => window.mceSpeech?.prepare?.(text), onclick: (event) => { event.stopPropagation(); speak(text); },
    }, '🔊') : null;
    const en = (text) => h('span', { lang: 'en', class: 'town-en' }, text);
    const loadScript = (src) => new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = src;
        script.onload = resolve;
        script.onerror = () => reject(new Error(`Không tải được ${src}`));
        document.head.append(script);
    });
    const starText = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);

    // ---------- Tiến độ (localStorage) ----------
    const blank = () => ({ stars: {}, at: START, missed: [] });
    const load = () => {
        try {
            const value = JSON.parse(localStorage.getItem(STORE) || 'null');
            if (!value || typeof value !== 'object') return blank();
            const stars = {};
            for (const [id, n] of Object.entries(value.stars || {})) if (Number(n) >= 1) stars[id] = Math.min(3, Math.round(Number(n)));
            const missed = Array.isArray(value.missed) ? value.missed.filter((m) => m && typeof m.en === 'string' && typeof m.vi === 'string').slice(0, 30) : [];
            return { stars, at: typeof value.at === 'string' ? value.at : START, missed };
        } catch { return blank(); }
    };
    const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(save)); } catch { /* bộ nhớ bị chặn */ } };
    let save = load();

    // ---------- Dữ liệu và bản đồ đường ----------
    let D = null;
    const P = {};
    const ADJ = {};
    const ROADS = [];
    let ALL_WORDS = [];
    const prepare = () => {
        D = window.MCE_TOWN_DATA;
        for (const place of D.places) { P[place.id] = place; ADJ[place.id] = []; }
        D.roads.forEach(([a, b, options = {}], index) => {
            const road = { a, b, boat: Boolean(options.boat), via: options.via || [], index };
            ROADS.push(road);
            ADJ[a].push({ to: b, road });
            ADJ[b].push({ to: a, road });
        });
        ALL_WORDS = D.places.flatMap((place) => place.words.map(([word, meaning]) => ({ en: word, vi: meaning, place: place.id })));
        if (!P[save.at]) save.at = START;
    };
    const isDone = (id) => (save.stars[id] || 0) > 0;
    const isOpen = (id) => id === START || isDone(id) || ADJ[id].some((edge) => isDone(edge.to));
    const provinces = () => D.places.filter((place) => place.kind !== 'islands');
    const doneCount = () => provinces().filter((place) => isDone(place.id)).length;
    const starTotal = () => Object.values(save.stars).reduce((sum, n) => sum + (Number(n) || 0), 0);
    const shortName = (place) => place.short || place.vi;
    const lockHint = (id) => {
        const near = ADJ[id].map((edge) => shortName(P[edge.to]));
        return `🔒 ${shortName(P[id])} chưa mở. Hoàn thành nhiệm vụ ở ${near.length > 1 ? 'một tỉnh bên cạnh' : ''} ${near.join(', ')} để mở đường tới đây.`.replace(/\s+/g, ' ');
    };

    // Đường đi qua các nơi đã mở (BFS), trả về danh sách id từ chỗ hiện tại tới đích.
    const findRoute = (from, to) => {
        const prev = { [from]: null };
        const queue = [from];
        while (queue.length) {
            const id = queue.shift();
            if (id === to) break;
            for (const edge of ADJ[id]) {
                if (edge.to in prev || !isOpen(edge.to)) continue;
                prev[edge.to] = id;
                queue.push(edge.to);
            }
        }
        if (!(to in prev)) return null;
        const path = [];
        for (let id = to; id !== null; id = prev[id]) path.unshift(id);
        return path;
    };

    // ---------- Phiếu giới thiệu: bản đồ nhỏ ----------
    const K = Math.cos((16 * Math.PI) / 180);
    function drawIntroMap() {
        const NS = 'http://www.w3.org/2000/svg';
        const X = (lon) => ((lon - 101.6) * 10 * K).toFixed(1);
        const Y = (lat) => ((23.8 - lat) * 10).toFixed(1);
        const pts = (list) => list.map(([lon, lat]) => `${X(lon)},${Y(lat)}`).join(' ');
        const svg = document.createElementNS(NS, 'svg');
        svg.setAttribute('viewBox', `0 0 ${X(115.4)} ${Y(7.2)}`);
        svg.setAttribute('class', 'town-mini');
        const add = (tag, attrs, text) => {
            const node = document.createElementNS(NS, tag);
            for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
            if (text) node.textContent = text;
            svg.append(node);
            return node;
        };
        add('rect', { x: 0, y: 0, width: '100%', height: '100%', class: 'sea' });
        const border = D.outline.slice(0, D.northEnd + 1).reverse().concat(D.outline.slice(D.westStart + 1).reverse());
        add('polygon', { points: pts([...D.neighbourCoast, ...border]), class: 'nb' });
        for (const isle of D.neighbourIslands) add('polygon', { points: pts(isle), class: 'nb' });
        add('polygon', { points: pts(D.outline), class: 'vn' });
        for (const island of D.islands) {
            if (island.poly) add('polygon', { points: pts(island.poly), class: 'vn' });
            else add('circle', { cx: X(island.at[0]), cy: Y(island.at[1]), r: Math.max(0.9, island.r * 10), class: 'vn' });
        }
        for (const group of D.archipelagos) {
            for (const [lon, lat] of group.isles) add('circle', { cx: X(lon), cy: Y(lat), r: 0.85, class: 'vn' });
            const [lon, lat] = group.label;
            add('text', { x: X(lon), y: Y(lat + (group.id === 'hoang-sa' ? 0.55 : 0.7)), class: 'arch' }, group.vi.replace('Quần đảo', 'QĐ.'));
            add('text', { x: X(lon), y: Y(lat + (group.id === 'hoang-sa' ? 0.55 : 0.7)) * 1 + 5.2, class: 'arch sub' }, '(Việt Nam)');
        }
        add('text', { x: X(110.6), y: Y(13.4), class: 'seaname' }, 'Biển Đông');
        for (const place of D.places) {
            const state = isDone(place.id) ? 'done' : isOpen(place.id) ? 'open' : 'lock';
            add('circle', { cx: X(place.at[0]), cy: Y(place.at[1]), r: place.kind === 'city' ? 2.1 : 1.7, class: `dot ${state}` });
        }
        const here = P[save.at] || P[START];
        add('circle', { cx: X(here.at[0]), cy: Y(here.at[1]), r: 3.6, class: 'here' });
        el.introMap.replaceChildren(svg);
    }

    function renderIntro() {
        const count = doneCount();
        const stars = starTotal();
        el.introProgress.textContent = count || stars
            ? `Bạn đã đi ${count}/${TOTAL} tỉnh thành · ${stars} ⭐ · đang ở ${shortName(P[save.at])}`
            : `Xuất phát từ Thủ đô Hà Nội · 0/${TOTAL} tỉnh thành`;
        el.start.textContent = count || stars ? `🛵 Đi tiếp từ ${shortName(P[save.at])}` : '🛵 Lên xe xuất phát';
        el.reset.hidden = !(count || stars);
        drawIntroMap();
    }

    // ---------- Sổ hành trình ----------
    function renderBook() {
        const order = [...D.places].sort((a, b) => (a.kind === 'islands') - (b.kind === 'islands') || b.at[1] - a.at[1]);
        el.bookCount.textContent = `${doneCount()}/${TOTAL} tỉnh thành · ${starTotal()} ⭐`;
        el.book.replaceChildren(...order.map((place) => {
            const done = isDone(place.id);
            const open = isOpen(place.id);
            const here = place.id === save.at;
            const label = done ? `${place.vi}, đã xong ${save.stars[place.id]} sao` : open ? `${place.vi}, đã mở` : `${place.vi}, chưa mở`;
            return h('li', {}, h('button', {
                type: 'button', class: `town-book-item${done ? ' done' : open ? ' open' : ' locked'}${here ? ' here' : ''}`,
                'aria-label': label + (here ? ', bạn đang ở đây' : ''), 'data-id': place.id,
                onclick: () => goTo(place.id),
            },
            h('span', { class: 'town-book-icon', 'aria-hidden': 'true' }, here ? '🛵' : done ? '⭐' : open ? '📍' : '🔒'),
            h('span', { class: 'town-book-name' }, shortName(place)),
            done ? h('span', { class: 'town-book-stars', 'aria-hidden': 'true' }, starText(save.stars[place.id])) : null));
        }));
    }

    // ---------- Thanh trên bản đồ và nút đi tiếp ----------
    const ARROWS = ['→', '↗', '↑', '↖', '←', '↙', '↓', '↘'];
    const ARROW_NAMES = ['phía đông', 'phía đông bắc', 'phía bắc', 'phía tây bắc', 'phía tây', 'phía tây nam', 'phía nam', 'phía đông nam'];
    const bearing = (from, to) => {
        const a = P[from].at;
        const b = P[to].at;
        return Math.atan2(b[1] - a[1], (b[0] - a[0]) * K);
    };
    const octant = (angle) => ((Math.round(angle / (Math.PI / 4)) % 8) + 8) % 8;

    function renderHud() {
        const place = P[save.at];
        el.place.replaceChildren(...[
            h('span', { 'aria-hidden': 'true' }, '📍 '),
            h('b', {}, shortName(place)),
            h('span', { class: 'town-place-en', lang: 'en' }, ` · ${place.en}`),
            isDone(place.id) ? h('span', { class: 'town-place-stars', 'aria-label': `${save.stars[place.id]} sao` }, ` ${starText(save.stars[place.id])}`) : null,
        ].filter(Boolean));
        el.progress.textContent = `🏁 ${doneCount()}/${TOTAL} · ${starTotal()} ⭐`;
        const busy = Boolean(world?.busy);
        const mission = h('button', {
            type: 'button', class: `town-go mission${isDone(place.id) ? ' redo' : ''}`, disabled: busy || null,
            onclick: () => openMission(place.id),
        }, isDone(place.id) ? '↻ Ôn lại nhiệm vụ' : `🎯 Nhận nhiệm vụ ở ${shortName(place)}`);
        const exits = ADJ[place.id].map((edge) => ({ edge, angle: bearing(place.id, edge.to) }))
            .sort((x, y) => octant(x.angle) - octant(y.angle) || x.angle - y.angle)
            .map(({ edge, angle }) => {
                const target = P[edge.to];
                const open = isOpen(edge.to);
                const done = isDone(edge.to);
                const dir = octant(angle);
                return h('button', {
                    type: 'button', class: `town-go${open ? '' : ' locked'}${done ? ' done' : ''}`, disabled: busy || null,
                    'aria-label': `${edge.road.boat ? 'Đi tàu' : 'Chạy xe'} về ${ARROW_NAMES[dir]} tới ${target.vi}${open ? '' : ' (chưa mở)'}${done ? ', đã xong' : ''}`,
                    onclick: () => goTo(edge.to),
                },
                h('span', { class: 'town-go-arrow', 'aria-hidden': 'true' }, edge.road.boat ? '⛴️' : ARROWS[dir]),
                h('span', {}, shortName(target)),
                h('span', { class: 'town-go-state', 'aria-hidden': 'true' }, open ? (done ? '⭐' : '') : '🔒'));
            });
        el.travel.replaceChildren(
            h('div', { class: 'town-travel-mission' }, mission),
            h('div', { class: 'town-travel-exits', role: 'group', 'aria-label': 'Đi tiếp tới tỉnh bên cạnh' },
                h('span', { class: 'town-travel-label' }, busy ? '🛵 Đang chạy…' : 'Đi tiếp:'), ...exits),
        );
    }

    let toastTimer = 0;
    function toast(message, ms = 2800) {
        el.toast.textContent = message;
        el.toast.hidden = false;
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => { el.toast.hidden = true; }, ms);
        say(message);
    }

    // Chọn một nơi trên bản đồ hay trong sổ: mở thì chạy xe tới, chưa mở thì nhắc.
    function goTo(id) {
        if (!P[id]) return;
        if (world?.busy) return;
        if (id === save.at) {
            if (world) world.recenter();
            if (!isDone(id)) openMission(id);
            else toast(`Bạn đang ở ${P[id].vi}. Chọn tỉnh bên cạnh để đi tiếp.`);
            return;
        }
        if (!isOpen(id)) { toast(lockHint(id), 4200); return; }
        const route = findRoute(save.at, id);
        if (!route) { toast(lockHint(id), 4200); return; }
        closePanel();
        if (!world) { arrive(id); return; }
        world.drive(route, () => arrive(id));
        renderHud();
    }
    function arrive(id) {
        save.at = id;
        persist();
        renderHud();
        renderBook();
        const place = P[id];
        say(`Đã tới ${place.vi}.`);
        if (!isDone(id)) setTimeout(() => { if (save.at === id && !world?.busy) openMission(id); }, world ? 450 : 0);
        else toast(`Đã tới ${place.vi} · ${starText(save.stars[id])}`);
    }

    // ---------- Nhiệm vụ: chào, thẻ từ, câu hỏi ----------
    let mission = null;
    function openPanel(node) {
        el.card.replaceChildren(node);
        el.panel.hidden = false;
        el.card.scrollTop = 0;
        const focusable = el.card.querySelector('[data-autofocus]') || el.card.querySelector('button');
        focusable?.focus({ preventScroll: true });
    }
    function closePanel() {
        if (el.panel.hidden) return;
        el.panel.hidden = true;
        mission = null;
        el.card.replaceChildren();
        el.stage.focus({ preventScroll: true });
        renderHud();
    }

    const iconFor = (kind) => ({
        lakeTower: '🏯', pavilionGate: '⛩️', citadelGate: '🏯', pagodaTower: '🛕', port: '🚢', islandForest: '🏝️', dragonBridge: '🐉',
        coveredBridge: '🌉', market: '🕰️', skyscraper: '🏙️', lighthouse: '🗼', floatingMarket: '🛶', cableBridge: '🌉', peak: '⛰️',
        village: '🏡', monument: '🗿', hillFlag: '🚩', pasture: '🐄', plumTrees: '🌸', stalls: '🏪', karstBay: '⛵', citadelStone: '🧱',
        beach: '🏖️', orchard: '🌳', waterfall: '💦', cave: '🕳️', flagTower: '🚩', pass: '🛣️', terraces: '🌾', teaHills: '🍵',
        lakeIslands: '🏞️', temple: '⛩️', dam: '⚡', pagoda: '🛕', quanHoBoat: '🎶', riceField: '🌾', karstRiver: '🚣', flagBridge: '🌉',
        islandFarm: '🧄', nhaRong: '🛖', chamTowers: '🧱', lakeRound: '🏞️', coffee: '☕', basalt: '🪨', elephant: '🐘', chamTower: '🧱',
        station: '🚂', dunes: '🏜️', forest: '🦌', mountainCable: '🚡', caoDai: '🏛️', coconut: '🥥', pottery: '🏺', lotusPond: '🪷',
        cranes: '🐦', cajuput: '🌲', palmIsland: '🌴', capeMonument: '⛵', windFarm: '🌬️', marker: '🪧',
    })[kind] || '📍';

    function openMission(id) {
        const place = P[id];
        if (!place || world?.busy) return;
        if (id !== save.at) return;
        const welcome = `Welcome to ${place.en}!`;
        mission = { place, step: 'arrive' };
        const merged = place.merged ? h('p', { class: 'town-merged' }, `Từ 1/7/2025 gồm: ${place.merged}.`) : null;
        const note = place.kind === 'islands'
            ? h('p', { class: 'town-merged' }, `${place.vi} là một phần lãnh thổ của Việt Nam, thuộc ${place.id === 'hoang-sa' ? 'thành phố Đà Nẵng' : 'tỉnh Khánh Hòa'}.`)
            : merged;
        openPanel(h('div', { class: 'town-step' },
            h('p', { class: 'town-kicker' }, place.kind === 'islands' ? '⛴️ Nhiệm vụ đặc biệt' : place.kind === 'city' ? '🏙️ Thành phố' : '🏞️ Tỉnh'),
            h('p', { class: 'town-title' }, place.vi),
            h('p', { class: 'town-welcome' }, en(welcome), speakButton(welcome)),
            note,
            h('div', { class: 'town-fact' },
                h('p', {}, en(place.fact[0]), speakButton(place.fact[0])),
                h('p', { class: 'town-vi' }, place.fact[1])),
            h('p', { class: 'town-sub' }, 'Nơi nổi tiếng trên bản đồ:'),
            h('ul', { class: 'town-landmarks' }, place.landmarks.map((lm) => h('li', {},
                h('span', { class: 'town-lm-icon', 'aria-hidden': 'true' }, iconFor(lm.k)),
                h('span', { class: 'town-lm-text' }, en(lm.en), h('span', { class: 'town-vi' }, lm.vi)),
                speakButton(lm.en)))),
            h('div', { class: 'town-actions' },
                h('button', { type: 'button', class: 'button', 'data-autofocus': true, onclick: () => showCards(place) }, `📇 Học ${place.words.length} từ mới →`),
                h('button', { type: 'button', class: 'button secondary', onclick: closePanel }, 'Để sau')),
        ));
        speak(welcome);
    }

    function showCards(place) {
        mission = { place, step: 'cards' };
        const cards = place.words.map(([word, meaning]) => {
            const card = h('div', { class: 'town-flash' },
                h('button', {
                    type: 'button', class: 'town-flash-face', 'aria-pressed': 'false', 'aria-label': `Thẻ ${word}. Chạm để lật xem nghĩa.`,
                    onclick: (event) => {
                        const flipped = card.classList.toggle('flipped');
                        event.currentTarget.setAttribute('aria-pressed', String(flipped));
                        event.currentTarget.setAttribute('aria-label', flipped ? `${word}: ${meaning}` : `Thẻ ${word}. Chạm để lật xem nghĩa.`);
                        if (!flipped) speak(word);
                    },
                },
                h('span', { class: 'front', lang: 'en' }, word),
                h('span', { class: 'back' }, h('span', { lang: 'en' }, word), h('b', {}, meaning))),
                speakButton(word));
            return card;
        });
        openPanel(h('div', { class: 'town-step' },
            h('p', { class: 'town-kicker' }, `📇 Từ mới ở ${shortName(place)}`),
            h('p', { class: 'town-help' }, 'Chạm vào thẻ để lật xem nghĩa tiếng Việt. Bấm 🔊 để nghe đọc.'),
            h('div', { class: 'town-flashes' }, cards),
            h('div', { class: 'town-actions' },
                h('button', { type: 'button', class: 'button', 'data-autofocus': true, onclick: () => startQuiz(place) }, '🙋 Sẵn sàng! Gặp hướng dẫn viên →'),
                h('button', { type: 'button', class: 'button secondary', onclick: () => openMission(place.id) }, '← Quay lại')),
        ));
    }

    const SCRAMBLE_OK = /^[a-z]{3,10}$/i;
    const NEXT_FORM = { mc: canSpeak ? 'listen' : 'scramble', listen: 'mc', scramble: 'mc', mcvi: 'mc' };
    function startQuiz(place) {
        const words = shuffle(place.words.map(([word, meaning]) => ({ en: word, vi: meaning })));
        const scr = words.find((w) => SCRAMBLE_OK.test(w.en)) || words[words.length - 1];
        const rest = words.filter((w) => w !== scr);
        const queue = [
            { type: Math.random() < 0.5 ? 'mc' : 'mcvi', w: rest[0] },
            { type: canSpeak ? 'listen' : 'mcvi', w: rest[1] },
            { type: SCRAMBLE_OK.test(scr.en) ? 'scramble' : 'mc', w: scr },
        ];
        // Ôn lại một từ đã trả lời sai ở tỉnh trước, hỏi theo cách khác.
        const old = save.missed.find((m) => !place.words.some(([word]) => word === m.en));
        if (old) {
            let type = old.next || 'mc';
            if (type === 'scramble' && !SCRAMBLE_OK.test(old.en)) type = 'mcvi';
            if (type === 'listen' && !canSpeak) type = 'mcvi';
            queue.push({ type, w: { en: old.en, vi: old.vi }, review: true });
        }
        mission = { place, step: 'quiz', queue, index: 0, mistakes: 0, total: queue.length };
        askNext();
    }

    function options(target, field) {
        const used = new Set([target.en.toLowerCase(), target.vi.toLowerCase()]);
        const picks = [target];
        for (const cand of shuffle(ALL_WORDS)) {
            if (picks.length === 4) break;
            if (used.has(cand.en.toLowerCase()) || used.has(cand.vi.toLowerCase())) continue;
            // Phương án nhiễu cùng kiểu (một từ hay cụm từ) cho khó đoán hơn.
            if (field === 'en' && picks.length < 3 && (cand.en.includes(' ') !== target.en.includes(' '))) continue;
            used.add(cand.en.toLowerCase());
            used.add(cand.vi.toLowerCase());
            picks.push(cand);
        }
        return shuffle(picks);
    }

    function askNext() {
        const m = mission;
        if (!m || m.step !== 'quiz') return;
        if (m.index >= m.queue.length) { finishMission(); return; }
        const q = m.queue[m.index];
        const progress = h('ol', { class: 'town-dots', 'aria-label': `Câu ${m.index + 1} trên ${m.queue.length}` },
            m.queue.map((item, i) => h('li', { class: i < m.index ? (item.wrong ? 'wrong' : 'right') : i === m.index ? 'now' : '' })));
        const feedback = h('div', { class: 'town-feedback', hidden: true, 'aria-live': 'polite' });
        const body = h('div', { class: 'town-q-body' });
        let ask;
        let askVi;
        let prompt = null;
        if (q.type === 'mc') {
            ask = 'What does this word mean?';
            askVi = 'Từ này nghĩa là gì?';
            prompt = h('p', { class: 'town-prompt' }, en(q.w.en), speakButton(q.w.en, true));
            body.append(choiceList(q, options(q.w, 'vi'), 'vi', feedback));
        } else if (q.type === 'mcvi') {
            ask = 'How do you say this in English?';
            askVi = 'Nói thế nào bằng tiếng Anh?';
            prompt = h('p', { class: 'town-prompt vi' }, q.w.vi);
            body.append(choiceList(q, options(q.w, 'en'), 'en', feedback));
        } else if (q.type === 'listen') {
            ask = 'Listen. Which word do you hear?';
            askVi = 'Nghe và chọn từ bạn nghe thấy.';
            prompt = h('p', { class: 'town-prompt' }, h('button', { type: 'button', class: 'town-speak huge', 'aria-label': 'Nghe lại từ', onclick: () => speak(q.w.en) }, '🔊'), h('span', { class: 'town-hint' }, 'Bấm loa để nghe lại'));
            body.append(choiceList(q, options(q.w, 'en'), 'en', feedback));
            setTimeout(() => { if (mission === m && m.queue[m.index] === q) speak(q.w.en); }, 350);
        } else {
            ask = 'Can you spell this word?';
            askVi = 'Xếp các chữ cái thành từ tiếng Anh.';
            prompt = h('p', { class: 'town-prompt vi' }, q.w.vi);
            body.append(scrambleBoard(q, feedback));
        }
        openPanel(h('div', { class: 'town-step town-quiz' },
            h('div', { class: 'town-quiz-top' },
                h('p', { class: 'town-kicker' }, q.review ? '🔁 Ôn lại từ cũ' : `🎯 Nhiệm vụ ${shortName(m.place)}`),
                progress),
            h('div', { class: 'town-guide' },
                h('span', { class: 'town-guide-face', 'aria-hidden': 'true' }, '👩🏻‍🏫'),
                h('div', { class: 'town-bubble' },
                    h('p', { class: 'town-bubble-name' }, 'Hướng dẫn viên Mai'),
                    h('p', {}, en(ask), speakButton(ask)),
                    h('p', { class: 'town-vi' }, askVi))),
            prompt, body, feedback));
    }

    function choiceList(q, picks, field, feedback) {
        const list = h('ul', { class: `town-choices${field === 'en' ? ' en' : ''}` });
        picks.forEach((pick, i) => {
            const text = field === 'en' ? pick.en : pick.vi;
            list.append(h('li', {}, h('button', {
                type: 'button', class: 'town-choice', lang: field === 'en' ? 'en' : 'vi', 'data-autofocus': i === 0 || null,
                onclick: (event) => {
                    const right = pick.en === q.w.en;
                    for (const button of list.querySelectorAll('button')) {
                        button.disabled = true;
                        if (button.textContent === (field === 'en' ? q.w.en : q.w.vi)) button.classList.add('right');
                    }
                    if (!right) event.currentTarget.classList.add('wrong');
                    answer(q, right, feedback);
                },
            }, text)));
        });
        return list;
    }

    function scrambleBoard(q, feedback) {
        const word = q.w.en.toLowerCase();
        let letters = shuffle([...word]);
        for (let i = 0; i < 5 && letters.join('') === word; i += 1) letters = shuffle([...word]);
        const slots = h('div', { class: 'town-slots', 'aria-label': 'Từ bạn đang xếp' });
        const tiles = h('div', { class: 'town-tiles', role: 'group', 'aria-label': 'Các chữ cái' });
        const placed = [];
        const draw = () => {
            slots.replaceChildren(...[...word].map((_, i) => h('button', {
                type: 'button', class: `town-slot${placed[i] ? ' filled' : ''}`, 'aria-label': placed[i] ? `Bỏ chữ ${placed[i].ch}` : 'Ô trống',
                disabled: !placed[i] || null,
                onclick: () => { const tile = placed.splice(i, 1)[0]; if (tile) tile.used = false; draw(); },
            }, placed[i]?.ch || '')));
            tiles.replaceChildren(...pool.map((tile) => h('button', {
                type: 'button', class: 'town-tile', disabled: tile.used || null, 'aria-label': `Chữ ${tile.ch}`,
                onclick: () => {
                    if (tile.used || placed.length >= word.length) return;
                    tile.used = true;
                    placed.push(tile);
                    draw();
                    if (placed.length === word.length) check();
                },
            }, tile.ch)));
        };
        const pool = letters.map((ch) => ({ ch, used: false }));
        const check = () => {
            const right = placed.map((tile) => tile.ch).join('') === word;
            for (const button of [...slots.children, ...tiles.children, clear]) button.disabled = true;
            slots.classList.add(right ? 'right' : 'wrong');
            answer(q, right, feedback);
        };
        const clear = h('button', {
            type: 'button', class: 'town-clear', onclick: () => { placed.length = 0; pool.forEach((tile) => { tile.used = false; }); draw(); },
        }, '⌫ Xếp lại');
        draw();
        return h('div', { class: 'town-scramble' }, slots, tiles, h('div', { class: 'town-scramble-tools' }, clear, speakButton(q.w.en)));
    }

    function answer(q, right, feedback) {
        const m = mission;
        if (!m) return;
        if (right) {
            speak(q.w.en);
            if (q.review) save.missed = save.missed.filter((item) => item.en !== q.w.en);
            // Đã sửa được trong lượt này: lần ôn sau (ở tỉnh khác) hỏi theo một cách khác nữa.
            if (q.again) {
                const item = save.missed.find((entry) => entry.en === q.w.en);
                if (item) item.next = q.type !== 'scramble' && SCRAMBLE_OK.test(q.w.en) ? 'scramble' : q.type === 'mcvi' ? 'mc' : 'mcvi';
            }
        } else {
            q.wrong = true;
            m.mistakes += 1;
            const next = NEXT_FORM[q.type] || 'mc';
            m.queue.push({ type: next === 'scramble' && !SCRAMBLE_OK.test(q.w.en) ? 'mcvi' : next, w: q.w, again: true });
            save.missed = [{ en: q.w.en, vi: q.w.vi, next }, ...save.missed.filter((item) => item.en !== q.w.en)].slice(0, 20);
        }
        persist();
        feedback.className = `town-feedback ${right ? 'right' : 'wrong'}`;
        feedback.replaceChildren(
            h('p', { class: 'town-feedback-title' }, right ? '✓ Correct! Đúng rồi!' : '✗ Chưa đúng rồi.'),
            h('p', { class: 'town-feedback-word' }, en(q.w.en), speakButton(q.w.en), h('span', { class: 'town-vi' }, `= ${q.w.vi}`)),
            right ? null : h('p', { class: 'town-small' }, 'Lát nữa Mai sẽ hỏi lại từ này theo cách khác nhé.'),
            h('button', {
                type: 'button', class: 'button', 'data-next': true,
                onclick: () => { m.index += 1; askNext(); },
            }, m.index + 1 >= m.queue.length ? 'Xem kết quả →' : 'Câu tiếp →'),
        );
        feedback.hidden = false;
        feedback.querySelector('[data-next]').focus({ preventScroll: true });
        feedback.scrollIntoView?.({ block: 'nearest' });
        say(right ? `Đúng rồi: ${q.w.en}, ${q.w.vi}.` : `Chưa đúng. Đáp án là ${q.w.en}, ${q.w.vi}.`);
    }

    function finishMission() {
        const m = mission;
        const place = m.place;
        const stars = m.mistakes === 0 ? 3 : m.mistakes === 1 ? 2 : 1;
        const before = new Set(D.places.filter((p) => isOpen(p.id)).map((p) => p.id));
        const firstTime = !isDone(place.id);
        save.stars[place.id] = Math.max(save.stars[place.id] || 0, stars);
        persist();
        const opened = D.places.filter((p) => isOpen(p.id) && !before.has(p.id));
        const total = starTotal();
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'town', score: total } }));
        world?.refresh();
        renderHud();
        renderBook();
        const count = doneCount();
        const all = count === TOTAL && firstTime && place.kind !== 'islands';
        mission = { place, step: 'done' };
        const great = stars === 3 ? 'Great job!' : stars === 2 ? 'Well done!' : 'Good try!';
        openPanel(h('div', { class: 'town-step town-result' },
            h('p', { class: 'town-big-stars', 'aria-label': `${stars} trên 3 sao` }, starText(stars)),
            h('p', { class: 'town-title' }, all ? 'Bạn đã đi khắp Việt Nam! 🎉' : `Xong nhiệm vụ ở ${shortName(place)}!`),
            h('p', { class: 'town-welcome' }, en(great), speakButton(great)),
            h('p', {}, m.mistakes === 0 ? 'Không sai câu nào. Tuyệt vời!' : `Bạn trả lời sai ${m.mistakes} lần, đã ôn lại đủ. Làm lại để lấy 3 sao nhé.`),
            h('p', { class: 'town-tally' }, `🏁 ${count}/${TOTAL} tỉnh thành · ${total} ⭐`),
            opened.length ? h('p', { class: 'town-opened' }, `🛣️ Đã mở đường tới: ${opened.map(shortName).join(', ')}`) : null,
            all ? h('p', {}, 'Còn hai nhiệm vụ đặc biệt: đi tàu ra quần đảo Hoàng Sa (từ Đà Nẵng) và quần đảo Trường Sa (từ Khánh Hòa).') : null,
            h('div', { class: 'town-actions' },
                h('button', { type: 'button', class: 'button', 'data-autofocus': true, onclick: closePanel }, '🛵 Lên xe đi tiếp'),
                h('button', { type: 'button', class: 'button secondary', onclick: () => startQuiz(place) }, '↻ Làm lại')),
        ));
        say(`Xong nhiệm vụ ở ${place.vi}: ${stars} sao.`);
    }

    // ---------- Thế giới 3D ----------
    let world = null;

    function createWorld(THREE, M) {
        const S = 12;
        const SEA = -0.55;
        const px = (lon) => (lon - 106) * S * K;
        const pz = (lat) => -(lat - 16) * S;
        const v3 = ([lon, lat], y = 0) => new THREE.Vector3(px(lon), y, pz(lat));
        const v2 = ([lon, lat]) => new THREE.Vector2(px(lon), -pz(lat));

        const renderer = new THREE.WebGLRenderer({ canvas: el.canvas, antialias: !lowPower, powerPreference: 'default' });
        // Giữ nhẹ cho máy: giới hạn mật độ điểm ảnh và dùng bóng đổ đơn giản.
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.5));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFShadowMap;
        renderer.shadowMap.autoUpdate = false;
        renderer.shadowMap.needsUpdate = true;
        const scene = new THREE.Scene();
        const SKY = new THREE.Color('#cdeefc');
        scene.background = SKY;
        scene.fog = new THREE.Fog(SKY, 80, 260);
        const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 2500);
        scene.add(new THREE.HemisphereLight(0xffffff, 0xa8c98f, 1.9));
        const sun = new THREE.DirectionalLight(0xfff1d6, 2.3);
        sun.castShadow = true;
        sun.shadow.mapSize.set(lowPower ? 512 : 1024, lowPower ? 512 : 1024);
        Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 140 });
        sun.shadow.bias = -0.0006;
        sun.shadow.normalBias = 0.03;
        scene.add(sun, sun.target);
        const vcMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
        const pickables = [];

        // --- Mặt nạ đất liền và vùng tỉnh (Voronoi gần đúng quanh tâm + điểm phụ) ---
        const outline = D.outline.map(v2);
        let minX = Infinity; let maxX = -Infinity; let minY = Infinity; let maxY = -Infinity;
        for (const p of outline) { minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x); minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y); }
        minX -= 2; maxX += 2; minY -= 2; maxY += 2;
        const W = maxX - minX;
        const H = maxY - minY;
        const TW = lowPower ? 400 : 640;
        const TH = Math.round((TW * H) / W);
        const toPx = (p) => [((p.x - minX) / W) * TW, ((maxY - p.y) / H) * TH];
        const mask = document.createElement('canvas');
        mask.width = TW; mask.height = TH;
        const mctx = mask.getContext('2d', { willReadFrequently: true });
        mctx.beginPath();
        outline.forEach((p, i) => { const [x, y] = toPx(p); if (i) mctx.lineTo(x, y); else mctx.moveTo(x, y); });
        mctx.closePath();
        mctx.fill();
        const maskData = mctx.getImageData(0, 0, TW, TH).data;
        const onLand = (x, z) => {
            const u = Math.floor(((x - minX) / W) * TW);
            const v = Math.floor(((maxY + z) / H) * TH);
            return u >= 0 && v >= 0 && u < TW && v < TH && maskData[(v * TW + u) * 4 + 3] > 128;
        };

        const regionPlaces = provinces();
        const seeds = [];
        regionPlaces.forEach((place, idx) => {
            for (const ll of [place.at, ...(place.seeds || [])]) {
                const [sx, sy] = toPx(v2(ll));
                seeds.push([sx, sy, idx]);
            }
        });
        // Vùng gần nhất (Voronoi), tính theo ô 16×16 px: chỉ xét các điểm có thể gần nhất với ô đó.
        const region = new Int16Array(TW * TH);
        const sx = Float32Array.from(seeds, (sd) => sd[0]);
        const sy = Float32Array.from(seeds, (sd) => sd[1]);
        const sid = Int16Array.from(seeds, (sd) => sd[2]);
        const BLOCK = 16;
        const cand = new Int32Array(seeds.length);
        for (let by = 0; by < TH; by += BLOCK) {
            for (let bx = 0; bx < TW; bx += BLOCK) {
                const x1 = Math.min(TW, bx + BLOCK) - 1;
                const y1 = Math.min(TH, by + BLOCK) - 1;
                let bound = Infinity;
                for (let s = 0; s < seeds.length; s += 1) {
                    const fx = Math.max(Math.abs(sx[s] - bx), Math.abs(sx[s] - x1));
                    const fy = Math.max(Math.abs(sy[s] - by), Math.abs(sy[s] - y1));
                    bound = Math.min(bound, fx * fx + fy * fy);
                }
                let n = 0;
                for (let s = 0; s < seeds.length; s += 1) {
                    const nx = Math.max(bx - sx[s], 0, sx[s] - x1);
                    const ny = Math.max(by - sy[s], 0, sy[s] - y1);
                    if (nx * nx + ny * ny <= bound) cand[n++] = s;
                }
                for (let y = by; y <= y1; y += 1) {
                    for (let x = bx; x <= x1; x += 1) {
                        let best = Infinity;
                        let id = 0;
                        for (let c = 0; c < n; c += 1) {
                            const s = cand[c];
                            const dx = x - sx[s];
                            const dy = y - sy[s];
                            const d = dx * dx + dy * dy;
                            if (d < best) { best = d; id = sid[s]; }
                        }
                        region[y * TW + x] = id;
                    }
                }
            }
        }
        // Đường ranh giới tỉnh (dày 2 px), tính một lần.
        const edgeMask = new Uint8Array(TW * TH);
        for (let y = 0; y < TH; y += 1) {
            for (let x = 0; x < TW; x += 1) {
                const i = y * TW + x;
                const a = region[i];
                if ((x + 1 < TW && region[i + 1] !== a && maskData[(i + 1) * 4 + 3] > 128)
                    || (y + 1 < TH && region[i + TW] !== a && maskData[(i + TW) * 4 + 3] > 128)
                    || (x > 0 && region[i - 1] !== a && maskData[(i - 1) * 4 + 3] > 128)
                    || (y > 0 && region[i - TW] !== a && maskData[(i - TW) * 4 + 3] > 128)
                    || (x + 2 < TW && region[i + 2] !== a && maskData[(i + 2) * 4 + 3] > 128)) edgeMask[i] = 1;
            }
        }
        // Tô màu: hai tỉnh cạnh nhau không cùng màu.
        const adjacent = regionPlaces.map(() => new Set());
        for (let y = 0; y < TH - 1; y += 1) {
            for (let x = 0; x < TW - 1; x += 1) {
                const i = y * TW + x;
                if (maskData[i * 4 + 3] < 128) continue;
                const a = region[i];
                const r = region[i + 1];
                const d = region[i + TW];
                if (r !== a) { adjacent[a].add(r); adjacent[r].add(a); }
                if (d !== a) { adjacent[a].add(d); adjacent[d].add(a); }
            }
        }
        const PALETTE = ['#c4e59a', '#f4dd8f', '#ade0c4', '#f6c9a2', '#d9ecae', '#bfdcf0'].map((c) => new THREE.Color(c));
        const colorIdx = regionPlaces.map(() => -1);
        regionPlaces.map((_, i) => i).sort((a, b) => adjacent[b].size - adjacent[a].size).forEach((i) => {
            const taken = new Set([...adjacent[i]].map((j) => colorIdx[j]));
            let c = 0;
            while (taken.has(c) && c < PALETTE.length - 1) c += 1;
            colorIdx[i] = c;
        });
        const LOCKED = new THREE.Color('#dfe4d4');
        const GOLD = new THREE.Color('#ffe08a');
        const regionColor = (i) => {
            const id = regionPlaces[i].id;
            const base = PALETTE[colorIdx[i]].clone();
            if (isDone(id)) return base.lerp(GOLD, 0.22);
            if (!isOpen(id)) return base.lerp(LOCKED, 0.42);
            return base;
        };
        const placeColor = (id) => {
            const i = regionPlaces.findIndex((p) => p.id === id);
            return i < 0 ? new THREE.Color('#c4e59a') : regionColor(i);
        };

        const landCanvas = document.createElement('canvas');
        landCanvas.width = TW; landCanvas.height = TH;
        const lctx = landCanvas.getContext('2d');
        const landImage = lctx.createImageData(TW, TH);
        const landTex = new THREE.CanvasTexture(landCanvas);
        landTex.colorSpace = THREE.SRGBColorSpace;
        landTex.anisotropy = 4;
        landTex.repeat.set(1 / W, 1 / H);
        landTex.offset.set(-minX / W, -minY / H);
        const paintLand = () => {
            const colors = regionPlaces.map((_, i) => {
                const hex = regionColor(i).getHex();
                return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
            });
            const data = landImage.data;
            for (let i = 0; i < TW * TH; i += 1) {
                const [r, g, bl] = colors[region[i]];
                const k = edgeMask[i] ? 0.62 : 0;
                data[i * 4] = r + (255 - r) * k;
                data[i * 4 + 1] = g + (255 - g) * k;
                data[i * 4 + 2] = bl + (255 - bl) * k;
                data[i * 4 + 3] = 255;
            }
            lctx.putImageData(landImage, 0, 0);
            // Sông Hồng, sông Tiền, sông Hậu.
            lctx.strokeStyle = '#5fb9ea';
            lctx.lineCap = 'round';
            lctx.lineJoin = 'round';
            lctx.lineWidth = TW / 150;
            for (const river of D.rivers || []) {
                lctx.beginPath();
                river.forEach((ll, i) => { const [x, y] = toPx(v2(ll)); if (i) lctx.lineTo(x, y); else lctx.moveTo(x, y); });
                lctx.stroke();
            }
            landTex.needsUpdate = true;
        };
        paintLand();

        // --- Đất liền Việt Nam ---
        const extrude = (points, depth) => {
            const geo = new THREE.ExtrudeGeometry(new THREE.Shape(points), { depth, bevelEnabled: false });
            geo.rotateX(-Math.PI / 2);
            geo.translate(0, -depth, 0);
            return geo;
        };
        const sideMat = new THREE.MeshLambertMaterial({ color: '#dcc08a' });
        const land = new THREE.Mesh(extrude(outline, 1.6), [new THREE.MeshLambertMaterial({ map: landTex }), sideMat]);
        land.receiveShadow = true;
        scene.add(land);

        // Nước láng giềng: thấp hơn, màu nhạt, không ghi tên.
        const border = D.outline.slice(0, D.northEnd + 1).reverse().concat(D.outline.slice(D.westStart + 1).reverse());
        const nbMat = [new THREE.MeshLambertMaterial({ color: '#e7e5d3' }), new THREE.MeshLambertMaterial({ color: '#d3cbb0' })];
        for (const poly of [[...D.neighbourCoast, ...border], ...D.neighbourIslands]) {
            const mesh = new THREE.Mesh(extrude(poly.map(v2), 1.4), nbMat);
            mesh.position.y = -0.18;
            mesh.receiveShadow = true;
            scene.add(mesh);
        }

        // --- Biển, vùng nước nông quanh bờ ---
        const sea = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000), new THREE.MeshLambertMaterial({ color: '#5cb7e6' }));
        sea.rotation.x = -Math.PI / 2;
        sea.position.y = SEA;
        sea.receiveShadow = true;
        scene.add(sea);
        const SH = { lon0: 95, lon1: 121, lat0: 2, lat1: 28 };
        const shallow = document.createElement('canvas');
        shallow.width = 1024; shallow.height = 1024;
        const sctx = shallow.getContext('2d');
        const shPx = ([lon, lat]) => [((lon - SH.lon0) / (SH.lon1 - SH.lon0)) * 1024, ((SH.lat1 - lat) / (SH.lat1 - SH.lat0)) * 1024];
        const glow = (polys, blur, color) => {
            sctx.save();
            sctx.shadowColor = color;
            sctx.shadowBlur = blur;
            sctx.shadowOffsetX = 2048;
            sctx.fillStyle = '#000';
            for (const poly of polys) {
                sctx.beginPath();
                poly.forEach((ll, i) => { const [x, y] = shPx(ll); if (i) sctx.lineTo(x - 2048, y); else sctx.moveTo(x - 2048, y); });
                sctx.closePath();
                sctx.fill();
            }
            sctx.restore();
        };
        const circlePoly = ([lon, lat], r, n = 8) => Array.from({ length: n }, (_, i) => [lon + Math.cos((i / n) * Math.PI * 2) * r, lat + Math.sin((i / n) * Math.PI * 2) * r]);
        const allLand = [D.outline, [...D.neighbourCoast, ...border], ...D.neighbourIslands,
            ...D.islands.map((isl) => isl.poly || circlePoly(isl.at, Math.max(isl.r, 0.06))),
            ...D.archipelagos.flatMap((g) => g.isles.map(([lon, lat, r]) => circlePoly([lon, lat], Math.max(r * 2.2, 0.09))))];
        glow(allLand, 26, 'rgba(160, 232, 250, 0.9)');
        glow(allLand, 8, 'rgba(205, 246, 255, 0.95)');
        const shallowTex = new THREE.CanvasTexture(shallow);
        shallowTex.colorSpace = THREE.SRGBColorSpace;
        const shallowMesh = new THREE.Mesh(
            new THREE.PlaneGeometry(px(SH.lon1) - px(SH.lon0), pz(SH.lat0) - pz(SH.lat1)),
            new THREE.MeshLambertMaterial({ map: shallowTex, transparent: true, depthWrite: false }),
        );
        shallowMesh.rotation.x = -Math.PI / 2;
        shallowMesh.position.set((px(SH.lon0) + px(SH.lon1)) / 2, SEA + 0.02, (pz(SH.lat0) + pz(SH.lat1)) / 2);
        scene.add(shallowMesh);

        // --- Đảo ven bờ và hai quần đảo ---
        const islandMeshes = [];
        const jitterPoly = ([lon, lat], r, n, seed) => Array.from({ length: n }, (_, i) => {
            const a = (i / n) * Math.PI * 2;
            const k = 0.82 + ((Math.sin(seed * 12.9898 + i * 78.233) * 43758.5453) % 1 + 1) % 1 * 0.3;
            return [lon + (Math.cos(a) * r * k) / K, lat + Math.sin(a) * r * k];
        });
        D.islands.forEach((isl, i) => {
            const poly = isl.poly || jitterPoly(isl.at, Math.max(isl.r, 0.055), 9, i + 1);
            const mat = new THREE.MeshLambertMaterial({ color: placeColor(isl.owner) });
            const mesh = new THREE.Mesh(extrude(poly.map(v2), 1.4), [mat, sideMat]);
            mesh.receiveShadow = true;
            mesh.userData.owner = isl.owner;
            islandMeshes.push(mesh);
            scene.add(mesh);
        });
        const reefMat = new THREE.MeshLambertMaterial({ color: '#bff1fb', transparent: true, opacity: 0.85, depthWrite: false });
        D.archipelagos.forEach((group, g) => {
            const owner = group.id === 'hoang-sa' ? 'da-nang' : 'khanh-hoa';
            const mat = new THREE.MeshLambertMaterial({ color: placeColor(owner) });
            group.isles.forEach(([lon, lat, r], i) => {
                const rr = Math.max(r * 1.4, 0.042);
                const mesh = new THREE.Mesh(extrude(jitterPoly([lon, lat], rr, 8, g * 50 + i).map(v2), 1.2), [mat, sideMat]);
                mesh.userData.owner = owner;
                mesh.receiveShadow = true;
                islandMeshes.push(mesh);
                scene.add(mesh);
                const reef = new THREE.Mesh(new THREE.CircleGeometry(rr * S * 2.1, 16), reefMat);
                reef.rotation.x = -Math.PI / 2;
                reef.position.copy(v3([lon, lat], SEA + 0.04));
                scene.add(reef);
            });
        });

        // --- Chữ: biển tên tỉnh, bảng song ngữ, tên vùng biển ---
        const FONT = '"Baloo 2", "Be Vietnam Pro", system-ui, sans-serif';
        const labels = [];
        const makeLabelTexture = (canvas, draw) => {
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            draw(ctx);
            return canvas;
        };
        const roundRect = (ctx, x, y, w, hh, r) => { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, hh, r) : ctx.rect(x, y, w, hh); };
        const fitFont = (ctx, text, weight, size, max) => {
            let s = size;
            ctx.font = `${weight} ${s}px ${FONT}`;
            while (ctx.measureText(text).width > max && s > 10) { s -= 2; ctx.font = `${weight} ${s}px ${FONT}`; }
            return s;
        };
        // Bảng tên tỉnh: tên Việt to, tên Anh nhỏ; khoá thì mờ.
        const drawPlaceLabel = (canvas, place) => makeLabelTexture(canvas, (ctx) => {
            const done = isDone(place.id);
            const open = isOpen(place.id);
            const cw = canvas.width;
            const main = `${open ? '' : '🔒 '}${shortName(place)}`;
            const sub = done ? `${place.en}  ${starText(save.stars[place.id])}` : place.en;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round';
            fitFont(ctx, main, 800, 62, cw - 30);
            ctx.lineWidth = 12;
            ctx.strokeStyle = 'rgba(255,255,255,0.95)';
            ctx.strokeText(main, cw / 2, 52);
            ctx.fillStyle = open ? '#142957' : '#6b7690';
            ctx.fillText(main, cw / 2, 52);
            fitFont(ctx, sub, 700, 36, cw - 30);
            ctx.lineWidth = 9;
            ctx.strokeText(sub, cw / 2, 108);
            ctx.fillStyle = done ? '#b7791f' : open ? '#2864dc' : '#7b86a0';
            ctx.fillText(sub, cw / 2, 108);
        });
        const drawSign = (canvas, vi, enText) => makeLabelTexture(canvas, (ctx) => {
            const cw = canvas.width;
            const ch = canvas.height;
            roundRect(ctx, 6, 6, cw - 12, ch - 12, 22);
            ctx.fillStyle = '#ffffff';
            ctx.fill();
            ctx.lineWidth = 6;
            ctx.strokeStyle = '#142957';
            ctx.stroke();
            ctx.fillStyle = '#f5823b';
            ctx.fillRect(9, 9, 16, ch - 18);
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#2864dc';
            fitFont(ctx, enText, 800, 44, cw - 70);
            ctx.fillText(enText, cw / 2 + 8, ch * 0.36);
            ctx.fillStyle = '#142957';
            fitFont(ctx, vi, 600, 34, cw - 70);
            ctx.fillText(vi, cw / 2 + 8, ch * 0.7);
        });
        const drawArch = (canvas, lines) => makeLabelTexture(canvas, (ctx) => {
            const cw = canvas.width;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineJoin = 'round';
            lines.forEach(([text, size, color, weight], i) => {
                fitFont(ctx, text, weight, size, cw - 30);
                ctx.lineWidth = 10;
                ctx.strokeStyle = 'rgba(255,255,255,0.95)';
                ctx.strokeText(text, cw / 2, 46 + i * 58);
                ctx.fillStyle = color;
                ctx.fillText(text, cw / 2, 46 + i * 58);
            });
        });
        const addSprite = (canvas, opts) => {
            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
            sprite.renderOrder = 10;
            sprite.center.set(0.5, 0);
            scene.add(sprite);
            const label = { sprite, tex, canvas, aspect: canvas.width / canvas.height, ...opts };
            labels.push(label);
            return label;
        };

        // --- Đường bộ và đường tàu ---
        const roadSamples = [];
        for (const road of ROADS) {
            const y = road.boat ? SEA + 0.06 : 0.05;
            const pts = [P[road.a].at, ...road.via, P[road.b].at].map((ll) => v3(ll, y));
            if (!road.boat && pts.length === 2) {
                // Uốn nhẹ cho đường trông tự nhiên (nếu vẫn nằm trên đất liền).
                const a = pts[0];
                const b = pts[1];
                const mid = a.clone().lerp(b, 0.5);
                const dir = b.clone().sub(a);
                const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize();
                const amount = (((road.index * 37) % 7) - 3) / 3 * dir.length() * 0.07;
                const bent = mid.clone().addScaledVector(perp, amount);
                if (onLand(bent.x, bent.z)) pts.splice(1, 0, bent);
            }
            road.curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
            road.len = road.curve.getLength();
            if (!road.boat) for (const p of road.curve.getSpacedPoints(Math.ceil(road.len / 0.8))) roadSamples.push(p);
        }
        // Lưới tra nhanh khoảng cách tới đường (ô 2 đơn vị).
        const roadGrid = new Map();
        const cellKey = (cx, cz) => cx * 10007 + cz;
        for (const p of roadSamples) {
            const key = cellKey(Math.floor(p.x / 2), Math.floor(p.z / 2));
            if (!roadGrid.has(key)) roadGrid.set(key, []);
            roadGrid.get(key).push(p);
        }
        // Khoảng cách gần nhất tới đường, tối đa `cap` (xa hơn thì trả về cap).
        const roadDist = (x, z, cap = 5) => {
            let best = cap;
            const r = Math.ceil(cap / 2);
            const cx = Math.floor(x / 2);
            const cz = Math.floor(z / 2);
            for (let i = -r; i <= r; i += 1) {
                for (let j = -r; j <= r; j += 1) {
                    const list = roadGrid.get(cellKey(cx + i, cz + j));
                    if (list) for (const p of list) best = Math.min(best, Math.hypot(p.x - x, p.z - z));
                }
            }
            return best;
        };
        const ribbon = (curves, width, y, step, dashed = false) => {
            const pos = [];
            for (const curve of curves) {
                const n = Math.max(2, Math.ceil(curve.getLength() / step));
                const pts = curve.getSpacedPoints(n);
                for (let i = 0; i < pts.length - 1; i += 1) {
                    if (dashed && i % 2) continue;
                    const a = pts[i];
                    const b = pts[i + 1];
                    const d = new THREE.Vector3().subVectors(b, a).setY(0).normalize();
                    const nx = -d.z * width / 2;
                    const nz = d.x * width / 2;
                    const ya = a.y + y;
                    const yb = b.y + y;
                    pos.push(a.x - nx, ya, a.z - nz, b.x + nx, yb, b.z + nz, b.x - nx, yb, b.z - nz,
                        a.x - nx, ya, a.z - nz, a.x + nx, ya, a.z + nz, b.x + nx, yb, b.z + nz);
                }
            }
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
            geo.computeVertexNormals();
            return geo;
        };
        const landCurves = ROADS.filter((r) => !r.boat).map((r) => r.curve);
        const seaCurves = ROADS.filter((r) => r.boat).map((r) => r.curve);
        const roadMeshes = [
            new THREE.Mesh(ribbon(landCurves, 1.0, -0.02, 0.6), new THREE.MeshLambertMaterial({ color: '#f6ecd0' })),
            new THREE.Mesh(ribbon(landCurves, 0.66, 0, 0.6), new THREE.MeshLambertMaterial({ color: '#66718a' })),
            new THREE.Mesh(ribbon(landCurves, 0.08, 0.015, 0.45, true), new THREE.MeshBasicMaterial({ color: '#f9d64b' })),
            new THREE.Mesh(ribbon(seaCurves, 0.22, 0, 0.7, true), new THREE.MeshBasicMaterial({ color: '#ffffff' })),
        ];
        for (const mesh of roadMeshes) { mesh.receiveShadow = true; scene.add(mesh); }

        // --- Bến dừng của từng tỉnh: sân tròn, ghim, bảng tên ---
        const stops = {};
        const plazaGeo = new THREE.CylinderGeometry(1.2, 1.3, 0.14, 24);
        const plazaMat = new THREE.MeshLambertMaterial({ color: '#fbf3dc' });
        const ringGeo = new THREE.TorusGeometry(1.25, 0.07, 6, 32);
        const pinHead = new THREE.SphereGeometry(0.46, 16, 12);
        const pinTip = new THREE.ConeGeometry(0.3, 0.75, 12);
        const starGeo = (() => {
            const s = new THREE.Shape();
            for (let i = 0; i < 10; i += 1) {
                const r = i % 2 ? 0.26 : 0.62;
                const a = Math.PI / 2 + (i * Math.PI) / 5;
                if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            }
            const g = new THREE.ExtrudeGeometry(s, { depth: 0.18, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
            g.center();
            return g;
        })();
        const MAT = {
            open: new THREE.MeshLambertMaterial({ color: '#f5823b' }),
            lock: new THREE.MeshLambertMaterial({ color: '#a3adc2' }),
            done: new THREE.MeshLambertMaterial({ color: '#f9c23c' }),
            here: new THREE.MeshLambertMaterial({ color: '#2864dc' }),
            ring: new THREE.MeshBasicMaterial({ color: '#f5823b', transparent: true, opacity: 0.85 }),
        };
        for (const place of D.places) {
            const island = place.kind === 'islands';
            const pos = v3(place.at, island ? SEA : 0);
            const group = new THREE.Group();
            group.position.copy(pos);
            const plaza = new THREE.Mesh(plazaGeo, island ? reefMat : plazaMat);
            plaza.position.y = 0.04;
            plaza.receiveShadow = true;
            const ring = new THREE.Mesh(ringGeo, MAT.ring);
            ring.rotation.x = -Math.PI / 2;
            ring.position.y = 0.13;
            const pin = new THREE.Group();
            const head = new THREE.Mesh(pinHead, MAT.open);
            head.position.y = 0.75;
            const tip = new THREE.Mesh(pinTip, MAT.open);
            tip.rotation.x = Math.PI;
            tip.position.y = 0.38;
            const starMesh = new THREE.Mesh(starGeo, MAT.done);
            starMesh.position.y = 0.8;
            pin.add(head, tip, starMesh);
            pin.position.y = 1.7;
            for (const mesh of [head, tip, starMesh]) mesh.castShadow = true;
            group.add(plaza, ring, pin);
            scene.add(group);
            const pick = { type: 'place', id: place.id };
            for (const obj of [plaza, head, tip, starMesh]) { obj.userData.pick = pick; pickables.push(obj); }
            const canvas = document.createElement('canvas');
            canvas.width = 440; canvas.height = 140;
            const label = addSprite(canvas, { kind: 'place', id: place.id, pos: pos.clone().setY(3.3), size: 0.075, pick });
            label.sprite.userData.pick = pick;
            pickables.push(label.sprite);
            stops[place.id] = { group, pin, head, tip, starMesh, ring, label, pos };
        }
        const refreshStops = () => {
            for (const place of D.places) {
                const s = stops[place.id];
                const done = isDone(place.id);
                const open = isOpen(place.id);
                const mat = place.id === save.at ? MAT.here : open ? MAT.open : MAT.lock;
                s.head.material = mat;
                s.tip.material = mat;
                s.head.visible = !done;
                s.starMesh.visible = done;
                s.tip.material = done ? MAT.done : mat;
                s.ring.visible = open && !done;
                drawPlaceLabel(s.label.canvas, place);
                s.label.tex.needsUpdate = true;
            }
        };

        // --- Nơi nổi tiếng ---
        const spinners = [];
        const bladeGeo = M.blades();
        const placed = [];
        const stopList = D.places.map((p) => stops[p.id].pos);
        const clearance = (x, z, self) => {
            let score = Infinity;
            score = Math.min(score, roadDist(x, z, 6) - 1.7);
            for (const p of stopList) score = Math.min(score, Math.hypot(p.x - x, p.z - z) - (p === self ? 2.9 : 3.3));
            for (const p of placed) score = Math.min(score, Math.hypot(p.x - x, p.z - z) - 3.1);
            return score;
        };
        for (const place of D.places) {
            const center = stops[place.id].pos;
            place.landmarks.forEach((lm, j) => {
                const water = Boolean(lm.sea || lm.isle);
                let pos = lm.at ? v3(lm.at) : null;
                const valid = (x, z) => (water || lm.island ? true : onLand(x, z));
                if (!pos || (!water && !lm.island && clearance(pos.x, pos.z, center) < 0)) {
                    const from = pos || center;
                    let best = null;
                    let bestScore = -Infinity;
                    for (const r of pos ? [0, 1, 2, 3] : [3.4, 4.3, 5.2]) {
                        for (let a = 0; a < 16; a += 1) {
                            const ang = (a / 16) * Math.PI * 2 + j * 0.7;
                            const x = from.x + Math.cos(ang) * r;
                            const z = from.z + Math.sin(ang) * r;
                            if (!valid(x, z)) continue;
                            const score = Math.min(clearance(x, z, center), 2.5) - r * 0.08 + (z > center.z ? 0.15 : 0);
                            if (score > bestScore) { bestScore = score; best = new THREE.Vector3(x, 0, z); }
                        }
                    }
                    pos = best || center.clone().add(new THREE.Vector3(3.5, 0, 0));
                }
                placed.push(pos);
                const { geo, spin } = M.landmark(lm.k, lm);
                const mesh = new THREE.Mesh(geo, vcMat);
                const s = lm.sea ? 1.0 : 0.85;
                mesh.scale.setScalar(s);
                mesh.position.set(pos.x, water ? SEA + (lm.isle ? 0.55 : 0) : 0, pos.z);
                mesh.rotation.y = (((place.id.length * 7 + j * 3) % 5) - 2) * 0.12;
                mesh.castShadow = true;
                mesh.receiveShadow = true;
                const pick = { type: 'landmark', id: place.id, lm };
                mesh.userData.pick = pick;
                pickables.push(mesh);
                scene.add(mesh);
                for (const sp of spin) {
                    const blade = new THREE.Mesh(bladeGeo, vcMat);
                    blade.position.set(sp.x, sp.y, sp.z).multiplyScalar(s).applyAxisAngle(new THREE.Vector3(0, 1, 0), mesh.rotation.y).add(mesh.position);
                    blade.rotation.y = mesh.rotation.y;
                    blade.scale.setScalar(s);
                    blade.castShadow = true;
                    scene.add(blade);
                    spinners.push(blade);
                }
                geo.computeBoundingBox();
                const top = geo.boundingBox.max.y * s + mesh.position.y;
                const canvas = document.createElement('canvas');
                canvas.width = 480; canvas.height = 150;
                drawSign(canvas, lm.vi, lm.en);
                const label = addSprite(canvas, { kind: 'sign', id: place.id, pos: new THREE.Vector3(pos.x, top + 0.4, pos.z), size: 0.06, pick });
                label.sprite.userData.pick = pick;
                pickables.push(label.sprite);
            });
        }

        // Tên quần đảo (luôn hiện) và tên vùng biển.
        for (const group of D.archipelagos) {
            const canvas = document.createElement('canvas');
            canvas.width = 620; canvas.height = 200;
            const owner = group.id === 'hoang-sa' ? 'Đà Nẵng' : 'Khánh Hòa';
            drawArch(canvas, [[group.vi.toUpperCase(), 52, '#142957', 800], [`(${owner}, Việt Nam)`, 40, '#da251d', 800], [group.en, 34, '#2864dc', 700]]);
            addSprite(canvas, { kind: 'arch', pos: v3(group.label, 1.5), size: 0.085, always: true });
        }
        for (const seaName of D.seas) {
            const canvas = document.createElement('canvas');
            canvas.width = 768; canvas.height = 220;
            const ctx = canvas.getContext('2d');
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = 'rgba(255,255,255,0.88)';
            ctx.font = `italic 800 92px ${FONT}`;
            ctx.fillText(seaName.vi, 384, 80);
            ctx.font = `italic 700 54px ${FONT}`;
            ctx.fillStyle = 'rgba(230,245,255,0.85)';
            ctx.fillText(seaName.en, 384, 172);
            const tex = new THREE.CanvasTexture(canvas);
            tex.colorSpace = THREE.SRGBColorSpace;
            const size = seaName.size * 26;
            const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, (size * 220) / 768), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }));
            plane.rotation.x = -Math.PI / 2;
            plane.position.copy(v3(seaName.at, SEA + 0.08));
            scene.add(plane);
        }

        // --- Đồi núi, cây, ruộng (dựng hàng loạt bằng InstancedMesh) ---
        const rand = (() => { let seed = 20250701; return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; })();
        const coast = D.outline.slice(D.northEnd, D.westStart + 1);
        const coastDist = (lon, lat) => {
            let best = Infinity;
            for (const [a, b] of coast) best = Math.min(best, Math.hypot((a - lon) * K, b - lat));
            return best;
        };
        const freeSpot = (x, z, gap) => {
            for (const p of stopList) if (Math.hypot(p.x - x, p.z - z) < 2.6 + gap) return false;
            for (const p of placed) if (Math.hypot(p.x - x, p.z - z) < 2.3 + gap) return false;
            if (roadDist(x, z, 1.0 + gap) < 1.0 + gap) return false;
            return true;
        };
        const hills = [];
        const trees = [];
        const palms = [];
        const paddies = [];
        const tries = lowPower ? 5200 : 9000;
        for (let i = 0; i < tries; i += 1) {
            const lon = 102.1 + rand() * 7.4;
            const lat = 8.5 + rand() * 15;
            const x = px(lon);
            const z = pz(lat);
            if (!onLand(x, z)) continue;
            const inland = coastDist(lon, lat);
            const redDelta = lon > 105.45 && lon < 107.0 && lat > 19.9 && lat < 21.45;
            const mekong = lat < 11.0 && !(lon > 106.0 && lat > 10.6 && lon < 106.4);
            const highland = (lat > 20.4 && !redDelta) || (lat > 11.2 && lat < 20.4 && inland > 0.28);
            const r = rand();
            if (highland && r < 0.42) {
                if (freeSpot(x, z, 0.9)) hills.push([x, z, 0.9 + rand() * 1.7, 0.7 + rand() * (lat > 20.4 ? 2.6 : 1.8)]);
            } else if ((redDelta || mekong) && r < 0.55) {
                if (freeSpot(x, z, 0.1)) paddies.push([x, z, rand()]);
            } else if (mekong && r < 0.75) {
                if (freeSpot(x, z, 0.2)) palms.push([x, z, 0.7 + rand() * 0.4]);
            } else if (r < (highland ? 0.95 : 0.7)) {
                if (freeSpot(x, z, 0.1)) trees.push([x, z, 0.75 + rand() * 0.55, rand() < (lat > 20 || (lat < 12.4 && lat > 11.2) ? 0.5 : 0.15)]);
            }
        }
        const dummy = new THREE.Object3D();
        const instanced = (geo, mat, items, place) => {
            const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, items.length));
            mesh.count = items.length;
            items.forEach((item, i) => { place(item, i, mesh); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); });
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
            scene.add(mesh);
            return mesh;
        };
        const hillGeo = new THREE.ConeGeometry(1, 1, 6);
        hillGeo.translate(0, 0.5, 0);
        const hillMat = new THREE.MeshLambertMaterial({ flatShading: true });
        const hillColors = ['#6fbf63', '#5aae5a', '#86c96b', '#4f9f55'].map((c) => new THREE.Color(c));
        instanced(hillGeo, hillMat, hills, ([x, z, r, hh], i, mesh) => {
            dummy.position.set(x, -0.05, z);
            dummy.rotation.set(0, rand() * Math.PI, 0);
            dummy.scale.set(r, hh, r * (0.8 + rand() * 0.4));
            mesh.setColorAt(i, hillColors[i % hillColors.length]);
        });
        const treeKit = new M.Kit();
        M.tree(treeKit, 0, 0, 1, 'round');
        const pineKit = new M.Kit();
        M.tree(pineKit, 0, 0, 1, 'pine');
        const palmKit = new M.Kit();
        M.tree(palmKit, 0, 0, 0.8, 'palm');
        const round = trees.filter((t) => !t[3]);
        const pines = trees.filter((t) => t[3]);
        const placeTree = ([x, z, s]) => { dummy.position.set(x, 0, z); dummy.rotation.set(0, rand() * 6, 0); dummy.scale.setScalar(s); };
        instanced(treeKit.build(), vcMat, round, placeTree);
        instanced(pineKit.build(), vcMat, pines, placeTree);
        instanced(palmKit.build(), vcMat, palms, placeTree);
        const paddyGeo = new THREE.BoxGeometry(1.1, 0.06, 0.8);
        paddyGeo.translate(0, 0.03, 0);
        const paddyColors = ['#a8db6f', '#cfe77e', '#e6d36b', '#8fcf63'].map((c) => new THREE.Color(c));
        const paddyMesh = instanced(paddyGeo, new THREE.MeshLambertMaterial(), paddies, ([x, z, t], i, mesh) => {
            dummy.position.set(x, 0, z);
            dummy.rotation.set(0, t * 0.6, 0);
            dummy.scale.setScalar(1);
            mesh.setColorAt(i, paddyColors[i % paddyColors.length]);
        });
        paddyMesh.castShadow = false;

        // Vài đám mây bay trên biển.
        const clouds = [];
        const cloudKit = new M.Kit();
        cloudKit.ball(1.4, 0xffffff, { sx: 1.3 }, 1).ball(1.0, 0xffffff, { x: 1.4, y: -0.2 }, 1).ball(1.1, 0xffffff, { x: -1.3, y: -0.25 }, 1);
        const cloudGeo = cloudKit.build();
        const cloudMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, transparent: true, opacity: 0.92 });
        for (const ll of [[110.2, 19.5], [111.5, 14.8], [109.9, 10.5], [113.6, 17.6], [104.0, 7.4], [116.0, 12.6], [112.8, 6.9]]) {
            const cloud = new THREE.Mesh(cloudGeo, cloudMat);
            cloud.position.copy(v3(ll, 7 + rand() * 3));
            cloud.scale.setScalar(1 + rand());
            clouds.push(cloud);
            scene.add(cloud);
        }

        // --- Xe máy và tàu ---
        const rider = new THREE.Group();
        const bikeMesh = new THREE.Mesh(M.bike(), vcMat);
        bikeMesh.castShadow = true;
        bikeMesh.scale.setScalar(1.25);
        const shipMesh = new THREE.Mesh(M.ship(), vcMat);
        shipMesh.castShadow = true;
        shipMesh.visible = false;
        shipMesh.scale.setScalar(1.5);
        rider.add(bikeMesh, shipMesh);
        const shadowBlob = new THREE.Mesh(new THREE.CircleGeometry(0.8, 16), new THREE.MeshBasicMaterial({ color: '#142957', transparent: true, opacity: 0.18, depthWrite: false }));
        shadowBlob.rotation.x = -Math.PI / 2;
        shadowBlob.position.y = 0.08;
        rider.add(shadowBlob);
        scene.add(rider);
        const parkAt = (id) => {
            const p = stops[id].pos;
            const island = P[id].kind === 'islands';
            rider.position.set(p.x + 0.4, island ? SEA + 0.15 : 0.12, p.z + 0.9);
            bikeMesh.visible = !island;
            shipMesh.visible = island;
            rider.rotation.y = 0.35;
        };
        parkAt(save.at);

        // --- Máy quay ---
        const camState = {
            target: rider.position.clone(), dist: lowPower ? 30 : 26, tilt: 0.86,
            want: { target: rider.position.clone(), dist: lowPower ? 30 : 26, tilt: 0.86 },
            follow: true, mode: 'follow', followDist: lowPower ? 30 : 26,
        };
        const MAPC = { lon0: 101.8, lon1: 115.6, lat0: 7.0, lat1: 23.8 };
        const mapCenter = v3([(MAPC.lon0 + MAPC.lon1) / 2, (MAPC.lat0 + MAPC.lat1) / 2]);
        const mapFit = () => {
            const hh = (MAPC.lat1 - MAPC.lat0) * S;
            const ww = (MAPC.lon1 - MAPC.lon0) * S * K;
            const fov = (camera.fov * Math.PI) / 180;
            const byH = (hh / 2) / Math.tan(fov / 2);
            const byW = (ww / 2) / (Math.tan(fov / 2) * camera.aspect);
            return Math.max(byH, byW) * 1.02;
        };
        const clampTarget = (t) => {
            t.x = Math.min(Math.max(t.x, px(MAPC.lon0)), px(MAPC.lon1));
            t.z = Math.min(Math.max(t.z, pz(MAPC.lat1)), pz(MAPC.lat0));
            return t;
        };
        const setMode = (mode) => {
            camState.mode = mode;
            el.map.setAttribute('aria-pressed', String(mode === 'map'));
            el.map.classList.toggle('on', mode === 'map');
            el.map.setAttribute('aria-label', mode === 'map' ? 'Trở lại chỗ xe máy' : 'Xem toàn bản đồ Việt Nam');
            el.map.title = mode === 'map' ? 'Trở lại chỗ xe máy' : 'Xem toàn bản đồ';
            el.canvas.style.touchAction = mode === 'map' ? 'none' : 'pan-y';
            if (mode === 'map') {
                camState.follow = false;
                camState.want.target.copy(mapCenter);
                camState.want.dist = mapFit();
                camState.want.tilt = 0.32;
            } else {
                camState.follow = true;
                camState.want.dist = camState.followDist;
                camState.want.tilt = 0.86;
            }
            el.recenter.hidden = true;
            if (reduceMotion) snapCamera();
        };
        const snapCamera = () => {
            camState.target.copy(camState.want.target);
            camState.dist = camState.want.dist;
            camState.tilt = camState.want.tilt;
        };
        const zoom = (factor) => {
            const minD = camState.mode === 'map' ? 30 : 11;
            const maxD = camState.mode === 'map' ? mapFit() * 1.15 : 70;
            camState.want.dist = Math.min(maxD, Math.max(minD, camState.want.dist * factor));
            if (camState.mode === 'follow') camState.followDist = camState.want.dist;
        };

        // --- Kích thước, hiển thị, vòng lặp ---
        let width = 0;
        let height = 0;
        const resize = () => {
            const w = el.view.clientWidth;
            const hh = el.view.clientHeight;
            if (!w || !hh || (w === width && hh === height)) return;
            width = w; height = hh;
            renderer.setSize(w, hh, false);
            camera.aspect = w / hh;
            camera.updateProjectionMatrix();
            if (camState.mode === 'map') camState.want.dist = mapFit();
        };
        const ro = new ResizeObserver(resize);
        ro.observe(el.view);
        resize();

        let visible = true;
        let running = false;
        let raf = 0;
        const io = new IntersectionObserver((entries) => { visible = entries.some((entry) => entry.isIntersecting); sync(); });
        io.observe(el.view);
        const sync = () => {
            const should = visible && document.visibilityState === 'visible' && !screens.play.hidden;
            if (should && !running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); }
            if (!should && running) { running = false; cancelAnimationFrame(raf); }
        };
        document.addEventListener('visibilitychange', sync);

        // --- Chạy xe theo đường ---
        let trip = null;
        const api = { busy: false };
        api.drive = (route, done) => {
            const legs = [];
            for (let i = 0; i < route.length - 1; i += 1) {
                const edge = ADJ[route[i]].find((e) => e.to === route[i + 1]);
                legs.push({ road: edge.road, reverse: edge.road.a !== route[i], to: route[i + 1] });
            }
            trip = { legs, leg: 0, t: 0, done };
            api.busy = true;
            if (camState.mode === 'map') setMode('follow');
            camState.follow = true;
            el.recenter.hidden = true;
            save.at = route[0];
            refreshStops();
            say(`Đang chạy tới ${P[route[route.length - 1]].vi}.`);
        };
        const tangent = new THREE.Vector3();
        const stepTrip = (dt) => {
            const leg = trip.legs[trip.leg];
            const speed = (leg.road.boat ? 16 : 13) * (reduceMotion ? 2 : 1);
            trip.t += (dt * speed) / leg.road.len;
            const t = Math.min(1, trip.t);
            const u = leg.reverse ? 1 - t : t;
            const p = leg.road.curve.getPointAt(u);
            leg.road.curve.getTangentAt(u, tangent);
            if (leg.reverse) tangent.negate();
            rider.position.set(p.x, leg.road.boat ? SEA + 0.15 : 0.12, p.z);
            const yaw = Math.atan2(-tangent.z, tangent.x);
            let delta = yaw - rider.rotation.y;
            delta = Math.atan2(Math.sin(delta), Math.cos(delta));
            rider.rotation.y += delta * Math.min(1, dt * 10);
            bikeMesh.visible = !leg.road.boat;
            shipMesh.visible = leg.road.boat;
            bikeMesh.position.y = reduceMotion ? 0 : Math.abs(Math.sin(performance.now() / 90)) * 0.06;
            if (trip.t >= 1) {
                save.at = leg.to;
                refreshStops();
                trip.leg += 1;
                trip.t = 0;
                if (trip.leg >= trip.legs.length) {
                    const done = trip.done;
                    trip = null;
                    api.busy = false;
                    bikeMesh.position.y = 0;
                    parkAt(save.at);
                    refreshStops();
                    done?.();
                }
            }
        };

        // --- Bố trí chữ để không đè nhau ---
        const tmp = new THREE.Vector3();
        let declutterTick = 0;
        const layoutLabels = () => {
            const viewH = height || 1;
            const fovK = 2 * Math.tan((camera.fov * Math.PI) / 360);
            const boxes = [];
            const mapMode = camState.mode === 'map';
            const order = labels.map((label) => {
                const dCam = label.pos.distanceTo(camera.position);
                const near = label.pos.distanceTo(camState.target);
                let pri;
                if (label.kind === 'arch') pri = 0;
                else if (label.kind === 'place') pri = (label.id === save.at ? 0.5 : isOpen(label.id) ? 1 : 2) + near * 0.001;
                else pri = mapMode ? 99 : 3 + near * 0.01;
                return { label, dCam, near, pri };
            }).sort((a, b) => a.pri - b.pri);
            for (const { label, dCam, near } of order) {
                const sp = label.sprite;
                let show = true;
                if (label.kind === 'sign' && (mapMode || (near > 17 && label.id !== save.at) || camState.dist > 46)) show = false;
                if (label.kind === 'place' && !mapMode && near > 70) show = false;
                // Kích thước cố định trên màn hình: chiều cao theo phần trăm khung nhìn.
                const pxH = Math.max(26, Math.min(44, viewH * label.size)) * (mapMode && label.kind === 'place' ? 0.78 : 1);
                const worldH = (pxH / viewH) * dCam * fovK;
                sp.scale.set(worldH * label.aspect, worldH, 1);
                sp.position.copy(label.pos);
                if (show) {
                    tmp.copy(label.pos).project(camera);
                    if (tmp.z > 1 || Math.abs(tmp.x) > 1.2 || Math.abs(tmp.y) > 1.2) show = false;
                    else {
                        const cx = ((tmp.x + 1) / 2) * width;
                        const cy = ((1 - tmp.y) / 2) * height;
                        const w = pxH * label.aspect * 0.82;
                        const box = [cx - w / 2, cy - pxH * 0.95, cx + w / 2, cy];
                        if (!label.always && boxes.some((b) => box[0] < b[2] && box[2] > b[0] && box[1] < b[3] && box[3] > b[1])) show = false;
                        if (show) boxes.push(box);
                    }
                }
                sp.visible = show;
            }
        };

        // --- Vòng lặp vẽ ---
        let last = performance.now();
        let lastDraw = 0;
        let shadowTick = 0;
        const lerpK = (dt, speed) => (reduceMotion ? 1 : 1 - Math.exp(-dt * speed));
        function frame(now) {
            if (!running) return;
            raf = requestAnimationFrame(frame);
            const dt = Math.min(0.05, (now - last) / 1000);
            last = now;
            const time = now / 1000;
            if (trip) stepTrip(dt);
            if (camState.follow) camState.want.target.copy(rider.position);
            const k = lerpK(dt, 4.5);
            camState.target.lerp(camState.want.target, k);
            camState.dist += (camState.want.dist - camState.dist) * k;
            camState.tilt += (camState.want.tilt - camState.tilt) * k;
            camera.position.set(camState.target.x, camState.target.y + Math.cos(camState.tilt) * camState.dist, camState.target.z + Math.sin(camState.tilt) * camState.dist);
            camera.lookAt(camState.target);
            scene.fog.near = camState.dist * 1.5;
            scene.fog.far = camState.dist * 4 + 60;
            sun.position.set(camState.target.x - 18, 40, camState.target.z + 22);
            sun.target.position.copy(camState.target);
            const pinScale = Math.min(2.2, Math.max(1, camState.dist / 40));
            for (const place of D.places) {
                const s = stops[place.id];
                s.pin.scale.setScalar(pinScale);
                s.pin.position.y = 1.7 * pinScale + (reduceMotion ? 0 : Math.sin(time * 2.2 + place.at[0] * 3) * 0.15);
                if (s.starMesh.visible && !reduceMotion) s.starMesh.rotation.y = time * 1.5 + place.at[1];
                if (s.ring.visible) {
                    const pulse = reduceMotion ? 1 : 1 + ((time * 0.8 + place.at[0]) % 1) * 0.35;
                    s.ring.scale.set(pulse, pulse, 1);
                }
            }
            if (!reduceMotion) {
                for (const blade of spinners) blade.rotation.z = time * 2.4;
                for (const cloud of clouds) cloud.position.x += dt * 0.6;
                if (shipMesh.visible) shipMesh.position.y = Math.sin(time * 2.5) * 0.06;
            }
            rider.visible = true;
            // Khi đứng yên (không chạy xe, máy quay đã tới chỗ) chỉ vẽ ~20 hình/giây; khi bảng nhiệm vụ che bản đồ thì ~4 hình/giây.
            const moving = Boolean(trip) || drag || camState.target.distanceToSquared(camState.want.target) > 0.0004 || Math.abs(camState.dist - camState.want.dist) > 0.02;
            const gap = moving ? 0 : (!el.panel.hidden ? 250 : 50);
            if (now - lastDraw < gap) return;
            lastDraw = now;
            if ((declutterTick += 1) % 4 === 1 || reduceMotion) layoutLabels();
            if (moving || (shadowTick += 1) % 10 === 0) renderer.shadowMap.needsUpdate = true;
            renderer.render(scene, camera);
        }

        // --- Chạm, kéo, thu phóng ---
        const raycaster = new THREE.Raycaster();
        const ndc = new THREE.Vector2();
        const pointers = new Map();
        let drag = null;
        const canvasPoint = (event) => {
            const rect = el.canvas.getBoundingClientRect();
            return { x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height, rect };
        };
        const pickAt = (event) => {
            const { x, y, rect } = canvasPoint(event);
            // Ưu tiên bến dừng gần chỗ chạm nhất trên màn hình (ghim nhỏ khó chạm trúng, nhất là trên điện thoại).
            let near = null;
            let nearD = 30;
            for (const place of D.places) {
                const s = stops[place.id];
                for (const yy of [0.1, s.pin.position.y + 0.8 * s.pin.scale.y]) {
                    tmp.copy(s.pos).setY(s.pos.y + yy).project(camera);
                    if (tmp.z > 1) continue;
                    const d = Math.hypot(((tmp.x + 1) / 2 - x) * rect.width, ((1 - tmp.y) / 2 - y) * rect.height);
                    if (d < nearD) { nearD = d; near = place.id; }
                }
            }
            if (near) return { type: 'place', id: near };
            ndc.set(x * 2 - 1, -(y * 2 - 1));
            raycaster.setFromCamera(ndc, camera);
            const hits = raycaster.intersectObjects(pickables.filter((obj) => obj.visible !== false), false);
            const hit = hits.find((item) => item.object.userData.pick);
            return hit ? hit.object.userData.pick : null;
        };
        el.canvas.addEventListener('pointerdown', (event) => {
            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
            el.canvas.setPointerCapture?.(event.pointerId);
            if (pointers.size === 1) drag = { x: event.clientX, y: event.clientY, moved: 0, time: performance.now(), id: event.pointerId };
            else drag = null;
        });
        el.canvas.addEventListener('pointermove', (event) => {
            const prev = pointers.get(event.pointerId);
            if (!prev) return;
            if (pointers.size === 2) {
                const [a, b] = [...pointers.values()];
                const before = Math.hypot(a.x - b.x, a.y - b.y);
                pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
                const [c, d] = [...pointers.values()];
                const after = Math.hypot(c.x - d.x, c.y - d.y);
                if (before > 10 && after > 10) zoom(before / after);
                return;
            }
            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
            if (!drag) return;
            const dx = event.clientX - prev.x;
            const dy = event.clientY - prev.y;
            drag.moved += Math.abs(dx) + Math.abs(dy);
            if (drag.moved < 6) return;
            const rect = el.canvas.getBoundingClientRect();
            const perPx = (camState.dist * 2 * Math.tan((camera.fov * Math.PI) / 360)) / rect.height;
            if (camState.follow) {
                camState.follow = false;
                el.recenter.hidden = camState.mode === 'map';
            }
            camState.want.target.x -= dx * perPx;
            camState.want.target.z -= (dy * perPx) / Math.cos(camState.tilt);
            clampTarget(camState.want.target);
        });
        const endPointer = (event) => {
            const wasTap = drag && drag.id === event.pointerId && drag.moved < 8 && performance.now() - drag.time < 700 && pointers.size === 1;
            pointers.delete(event.pointerId);
            if (event.type === 'pointerup' && wasTap) {
                const pick = pickAt(event);
                if (pick?.type === 'place') goTo(pick.id);
                else if (pick?.type === 'landmark') {
                    speak(pick.lm.en);
                    toast(`${pick.lm.en} · ${pick.lm.vi}`);
                }
            }
            if (pointers.size === 0) drag = null;
        };
        el.canvas.addEventListener('pointerup', endPointer);
        el.canvas.addEventListener('pointercancel', endPointer);
        el.canvas.addEventListener('wheel', (event) => {
            if (document.activeElement !== el.canvas && !document.fullscreenElement) return;
            event.preventDefault();
            zoom(event.deltaY > 0 ? 1.12 : 1 / 1.12);
        }, { passive: false });

        api.setMode = setMode;
        api.toggleMap = () => setMode(camState.mode === 'map' ? 'follow' : 'map');
        api.zoom = zoom;
        api.recenter = () => {
            if (camState.mode === 'map') setMode('follow');
            camState.follow = true;
            el.recenter.hidden = true;
        };
        api.refresh = () => {
            paintLand();
            islandMeshes.forEach((mesh) => mesh.material[0].color.copy(placeColor(mesh.userData.owner)));
            refreshStops();
        };
        api.sync = sync;
        // Toạ độ màn hình (px trong khung) của một bến dừng: dùng cho kiểm thử tự động.
        api.screenOf = (id) => {
            const p = stops[id].pos.clone().setY(0.2).project(camera);
            const rect = el.canvas.getBoundingClientRect();
            return { x: rect.left + ((p.x + 1) / 2) * rect.width, y: rect.top + ((1 - p.y) / 2) * rect.height };
        };
        refreshStops();
        snapCamera();
        setMode('follow');
        snapCamera();
        sync();
        return api;
    }

    // ---------- Bắt đầu ----------
    let booting = null;
    async function boot() {
        el.loading.hidden = false;
        let THREE;
        try {
            THREE = await import('/assets/spage/games/three.module.min.js');
            await loadScript(asset('town-models.js'));
            if (document.fonts?.load) {
                await Promise.race([
                    Promise.all([document.fonts.load('800 40px "Baloo 2"'), document.fonts.load('600 30px "Be Vietnam Pro"')]),
                    new Promise((resolve) => setTimeout(resolve, 500)),
                ]).catch(() => {});
            }
        } catch {
            showFallback('Không tải được phần đồ hoạ 3D. Bạn vẫn học và làm nhiệm vụ được qua Sổ hành trình bên dưới.');
            return;
        }
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) {
            showFallback('Trình duyệt hay máy của bạn chưa bật được đồ hoạ 3D (WebGL). Bạn vẫn học và làm nhiệm vụ được qua Sổ hành trình bên dưới.');
            return;
        }
        // Nhường một nhịp cho chữ "Đang dựng bản đồ" hiện lên trước khi tính toán nặng.
        await new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve, 30)));
        try {
            world = createWorld(THREE, window.MCE_TOWN_MODELS(THREE));
        } catch (error) {
            world = null;
            showFallback('Máy của bạn chưa dựng được bản đồ 3D. Bạn vẫn học và làm nhiệm vụ được qua Sổ hành trình bên dưới.');
            console.error(error);
            return;
        }
        el.loading.hidden = true;
        renderHud();
        if (!isDone(save.at)) setTimeout(() => openMission(save.at), 700);
    }
    function showFallback(message) {
        el.loading.hidden = true;
        el.fallback.hidden = false;
        el.fallback.textContent = `🗺️ ${message}`;
        el.canvas.hidden = true;
        for (const button of [el.map, el.zoomIn, el.zoomOut]) button.hidden = true;
        renderHud();
        if (!isDone(save.at)) openMission(save.at);
    }

    function play() {
        screens.intro.hidden = true;
        screens.play.hidden = false;
        renderHud();
        renderBook();
        el.stage.focus({ preventScroll: true });
        el.stage.scrollIntoView?.({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
        if (world) { world.sync(); return; }
        booting ??= boot();
    }

    // ---------- Sự kiện ----------
    el.start.addEventListener('click', play);
    el.reset.addEventListener('click', async () => {
        const ask = window.mceConfirm ?? ((m) => Promise.resolve(window.confirm(m)));
        if (!(await ask('Xoá hành trình và sao đã có để đi lại từ Hà Nội?', { title: 'Đi lại từ đầu?', ok: 'Xoá và đi lại', cancel: 'Giữ lại', danger: true }))) return;
        save = blank();
        persist();
        world?.refresh();
        renderIntro();
    });
    el.map.addEventListener('click', () => world?.toggleMap());
    el.zoomIn.addEventListener('click', () => world?.zoom(1 / 1.25));
    el.zoomOut.addEventListener('click', () => world?.zoom(1.25));
    el.recenter.addEventListener('click', () => world?.recenter());
    el.fullscreen.hidden = !document.fullscreenEnabled;
    el.fullscreen.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen?.();
        else el.stage.requestFullscreen?.().catch(() => {});
    });
    document.addEventListener('fullscreenchange', () => {
        const on = document.fullscreenElement === el.stage;
        el.stage.classList.toggle('is-full', on);
        el.fullscreen.setAttribute('aria-label', on ? 'Thoát toàn màn hình' : 'Toàn màn hình');
    });
    el.stage.addEventListener('keydown', (event) => {
        if (!el.panel.hidden) {
            if (event.key === 'Escape') { event.preventDefault(); closePanel(); }
            return;
        }
        if (event.target.closest?.('button') && (event.key === 'Enter' || event.key === ' ')) return;
        const dirs = { ArrowUp: Math.PI / 2, KeyW: Math.PI / 2, ArrowDown: -Math.PI / 2, KeyS: -Math.PI / 2, ArrowLeft: Math.PI, KeyA: Math.PI, ArrowRight: 0, KeyD: 0 };
        if (event.code in dirs || event.key in dirs) {
            event.preventDefault();
            if (world?.busy) return;
            const want = dirs[event.code] ?? dirs[event.key];
            let best = null;
            let bestDot = 0.25;
            for (const edge of ADJ[save.at]) {
                const dot = Math.cos(bearing(save.at, edge.to) - want);
                if (dot > bestDot) { bestDot = dot; best = edge.to; }
            }
            if (best) goTo(best);
            else toast('Hướng này không có đường. Thử hướng khác nhé!');
        } else if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openMission(save.at);
        } else if (event.key === 'm' || event.key === 'M') {
            world?.toggleMap();
        } else if (event.key === '+' || event.key === '=') {
            world?.zoom(1 / 1.25);
        } else if (event.key === '-') {
            world?.zoom(1.25);
        }
    });
    el.panel.addEventListener('click', (event) => { if (event.target === el.panel && mission?.step !== 'quiz') closePanel(); });

    // Tải dữ liệu bản đồ (nhẹ) ngay để hiện tiến độ ở phiếu giới thiệu.
    loadScript(asset('town-data.js')).then(() => {
        prepare();
        renderIntro();
        el.start.disabled = false;
        Object.defineProperty(root, 'townProbe', { value: () => world, enumerable: false });
    }).catch(() => {
        el.introProgress.textContent = 'Không tải được dữ liệu trò chơi. Bạn thử tải lại trang nhé.';
    });
    el.start.disabled = true;
    root.hidden = false;
})();
