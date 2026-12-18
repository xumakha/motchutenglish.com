// Vòng quanh thế giới: quả địa cầu 3D (three.js, dựng hoàn toàn bằng code), máy bay bay tới từng nước,
// học tên nước, cờ, thủ đô, thành phố, địa danh, ẩm thực, văn hoá bằng tiếng Anh; đóng dấu hộ chiếu.
// Nguồn dữ liệu (tải khi bấm bắt đầu):
// - world-data.js: 195 quốc gia + hình dạng từ Natural Earth 1:110m (public domain), qua gói world-atlas (ISC).
// - world-content.js: bài học sâu cho các nước lớn và toàn bộ ASEAN (biên soạn riêng).
// - world-flags.webp: cờ từ flag-icons 7.9.0 (MIT, © Panayiotis Lipiridis, github.com/lipis/flag-icons),
//   ghép thành một ảnh 15 cột × 13 hàng, mỗi cờ 120×90, cùng thứ tự với danh sách nước.
// Bản đồ vẽ quần đảo Hoàng Sa và Trường Sa là lãnh thổ Việt Nam.
(() => {
    'use strict';
    const root = document.querySelector('[data-world]');
    if (!root) return;

    const SELF = document.currentScript?.src || '';
    const VERSION = SELF.includes('?') ? SELF.slice(SELF.indexOf('?')) : '';
    const BASE = '/assets/spage/games/';
    const PROGRESS_KEY = 'mce.world.progress';
    const STAMPS_KEY = 'mce.world.stamps';
    const AT_KEY = 'mce.world.at';
    const FLAG_COLS = 15;
    const FLAG_W = 120;
    const FLAG_H = 90;
    const DEG = Math.PI / 180;
    // Máy yếu / điện thoại: giảm độ nét, bỏ khử răng cưa, texture nhỏ hơn để không làm nặng máy.
    const lowPower = Boolean(window.matchMedia?.('(max-width: 700px)').matches) || (navigator.hardwareConcurrency || 8) <= 4;

    const REGIONS = {
        SEA: ['Đông Nam Á', 'Southeast Asia', 'asia'], EA: ['Đông Á', 'East Asia', 'asia'], SA: ['Nam Á', 'South Asia', 'asia'],
        CA: ['Trung Á', 'Central Asia', 'asia'], ME: ['Tây Á – Trung Đông', 'Western Asia', 'asia'],
        NE: ['Bắc Âu', 'Northern Europe', 'europe'], WE: ['Tây Âu', 'Western Europe', 'europe'], SE: ['Nam Âu', 'Southern Europe', 'europe'], EE: ['Đông Âu', 'Eastern Europe', 'europe'],
        NAF: ['Bắc Phi', 'North Africa', 'africa'], WAF: ['Tây Phi', 'West Africa', 'africa'], CAF: ['Trung Phi', 'Central Africa', 'africa'],
        EAF: ['Đông Phi', 'East Africa', 'africa'], SAF: ['Miền nam châu Phi', 'Southern Africa', 'africa'],
        NAM: ['Bắc Mỹ', 'North America', 'america'], CAM: ['Trung Mỹ', 'Central America', 'america'], CAR: ['Vùng Caribe', 'the Caribbean', 'america'], SAM: ['Nam Mỹ', 'South America', 'america'],
        ANZ: ['Úc và New Zealand', 'Oceania', 'oceania'], MEL: ['Melanesia', 'Melanesia', 'oceania'], MIC: ['Micronesia', 'Micronesia', 'oceania'], POL: ['Polynesia', 'Polynesia', 'oceania'],
    };
    const CONTINENTS = [
        { key: 'asia', vi: 'Châu Á', en: 'Asia', icon: '🐼', at: [28, 98] },
        { key: 'europe', vi: 'Châu Âu', en: 'Europe', icon: '🏰', at: [50, 14] },
        { key: 'africa', vi: 'Châu Phi', en: 'Africa', icon: '🦁', at: [4, 20] },
        { key: 'america', vi: 'Châu Mỹ', en: 'the Americas', icon: '🌵', at: [12, -82] },
        { key: 'oceania', vi: 'Châu Đại Dương', en: 'Oceania', icon: '🐨', at: [-18, 152] },
    ];
    // Nước cần "the" trong câu tiếng Anh.
    const THE = new Set(['ph', 'us', 'gb', 'nl', 'bs', 'gm', 'mv', 'mh', 'sb', 'cf', 'do', 'cg', 'cd', 'ae', 'km']);
    const PLACE_SENTENCE = {
        ru: ['Russia is in both Europe and Asia.', 'Nga nằm ở cả châu Âu và châu Á.'],
        tr: ['Turkey is in both Asia and Europe.', 'Thổ Nhĩ Kỳ nằm ở cả châu Á và châu Âu.'],
        eg: ['Egypt is in North Africa, next to Asia.', 'Ai Cập ở Bắc Phi, giáp với châu Á.'],
    };
    const LESSONS = [
        { key: 'name', vi: 'Tên nước và lá cờ', icon: '🚩' },
        { key: 'capital', vi: 'Thủ đô', icon: '🏛️' },
        { key: 'c', vi: 'Thành phố lớn', icon: '🏙️' },
        { key: 'l', vi: 'Địa danh nổi tiếng', icon: '🗺️' },
        { key: 'f', vi: 'Ẩm thực', icon: '🍲' },
        { key: 'k', vi: 'Văn hoá và thể thao', icon: '🎎' },
    ];
    // Quần đảo Hoàng Sa và Trường Sa (Việt Nam): một số đảo tiêu biểu [vĩ độ, kinh độ].
    const HOANG_SA = [[16.83, 112.33], [16.53, 111.6], [16.45, 111.72], [16.97, 112.27], [16.25, 111.95], [15.78, 111.2], [16.67, 112.73]];
    const TRUONG_SA = [[11.43, 114.33], [10.38, 114.36], [10.18, 114.36], [9.88, 114.33], [10.72, 115.82], [8.64, 111.92], [8.85, 112.85], [9.55, 112.9], [11.07, 114.28], [7.9, 113.85]];
    const ISLAND_LABELS = [
        { text: 'Quần đảo Hoàng Sa (Việt Nam)', short: 'Hoàng Sa (Việt Nam)', lat: 16.5, lon: 112.1 },
        { text: 'Quần đảo Trường Sa (Việt Nam)', short: 'Trường Sa (Việt Nam)', lat: 9.9, lon: 114.0 },
    ];
    const PALETTE = ['#ffd56f', '#a3e3a1', '#ffb08a', '#c3b4f8', '#8ad8cc'];

    // ---------- tiện ích ----------
    const $ = (selector) => root.querySelector(selector);
    const el = (tag, props = {}, ...kids) => {
        const node = document.createElement(tag);
        for (const [key, value] of Object.entries(props)) {
            if (value == null || value === false) continue;
            if (key === 'class') node.className = value;
            else if (key === 'text') node.textContent = value;
            else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
            else if (key === 'style') Object.assign(node.style, value);
            else node.setAttribute(key, value === true ? '' : value);
        }
        for (const kid of kids.flat()) if (kid != null && kid !== false) node.append(kid.nodeType ? kid : String(kid));
        return node;
    };
    const shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); [copy[i], copy[j]] = [copy[j], copy[i]]; }
        return copy;
    };
    const fold = (text) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
    const cap1 = (text) => text.charAt(0).toUpperCase() + text.slice(1);
    const readJson = (key) => { try { return JSON.parse(localStorage.getItem(key) || '{}') || {}; } catch { return {}; } };
    const writeJson = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* bộ nhớ bị chặn */ } };
    const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const canSpeak = () => Boolean(window.mceSpeech?.supported);
    const speak = (text) => { if (text && canSpeak()) window.mceSpeech.speak(text); };
    const loadScript = (src) => new Promise((resolve, reject) => {
        const script = el('script', { src });
        script.addEventListener('load', resolve);
        script.addEventListener('error', () => reject(new Error('load ' + src)));
        document.head.append(script);
    });

    let progress = readJson(PROGRESS_KEY); // { iso: { lessonKey: stars } }
    let stamps = readJson(STAMPS_KEY);     // { iso: 'YYYY-MM-DD' }
    const stampCount = () => Object.keys(stamps).length;
    const starCount = () => Object.values(progress).reduce((sum, lessons) => sum + Object.values(lessons).reduce((a, b) => a + (Number(b) || 0), 0), 0);

    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]') };
    const ui = {
        introProgress: $('[data-intro-progress]'), start: $('[data-start]'), stampCount: $('[data-stamp-count]'), starCount: $('[data-star-count]'),
        stage: $('[data-stage]'), canvas: $('[data-canvas]'), labels: $('[data-labels]'), hint: $('[data-hint]'), loading: $('[data-loading]'),
        fallback: $('[data-fallback]'), panel: $('[data-panel]'), passport: $('[data-passport]'), passportSum: $('[data-passport-sum]'),
        stamps: $('[data-stamps]'), live: $('[data-live]'), fullscreen: $('[data-fullscreen]'),
    };
    const announce = (text) => { ui.live.textContent = ''; setTimeout(() => { ui.live.textContent = text; }, 30); };

    const renderIntro = () => {
        const n = stampCount();
        ui.introProgress.textContent = n
            ? `🛂 Hộ chiếu của bạn đã có ${n}/195 dấu · ⭐ ${starCount()} sao. Bay tiếp nào!`
            : '🛂 Hộ chiếu còn trống: chuyến bay đầu tiên xuất phát từ Việt Nam.';
    };
    const renderTop = () => { ui.stampCount.textContent = String(stampCount()); ui.starCount.textContent = String(starCount()); };

    // ---------- dữ liệu ----------
    let countries = [];
    const byIso = new Map();
    let flagImage = null;
    const pools = { capital: [], city: [], l: [], f: [], k: [] };

    const decodeRing = (flat) => {
        const out = []; let x = 0, y = 0;
        for (let i = 0; i < flat.length; i += 2) { x += flat[i]; y += flat[i + 1]; out.push([x / 10, y / 10]); }
        return out;
    };
    const buildData = () => {
        const data = window.MCE_WORLD_DATA;
        const content = window.MCE_WORLD_CONTENT || {};
        countries = data.countries.map(([iso, en, vi, capEn, capVi, region, lat, lon], idx) => {
            const rings = (data.shapes[iso] || []).map(decodeRing);
            let bbox = null;
            for (const ring of rings) for (const [x, y] of ring) {
                if (!bbox) bbox = [x, y, x, y];
                else { bbox[0] = Math.min(bbox[0], x); bbox[1] = Math.min(bbox[1], y); bbox[2] = Math.max(bbox[2], x); bbox[3] = Math.max(bbox[3], y); }
            }
            return { idx, iso, en, vi, capEn, capVi, region, continent: REGIONS[region][2], lat, lon, rings, bbox, color: Number(data.colors[idx]) || 0, rich: content[iso] || null };
        });
        for (const c of countries) byIso.set(c.iso, c);
        // Hoàng Sa, Trường Sa là của Việt Nam: thêm vào để chạm vào cũng chọn Việt Nam.
        byIso.get('vn').islands = [...HOANG_SA, ...TRUONG_SA];
        for (const c of countries) {
            pools.capital.push({ en: c.capEn, vi: c.capVi, c });
            if (!c.rich) continue;
            for (const [en, vi] of c.rich.c || []) pools.city.push({ en, vi, c });
            for (const key of ['l', 'f', 'k']) for (const [en, vi, icon] of c.rich[key] || []) pools[key].push({ en, vi, icon, c });
        }
        window.MCE_WORLD_NEUTRAL = (data.neutral || []).map(decodeRing);
        window.MCE_WORLD_ANTARCTICA = (data.antarctica || []).map(decodeRing);
    };
    const withThe = (c) => (THE.has(c.iso) ? 'the ' : '') + c.en;
    const lessonsOf = (c) => LESSONS.filter((lesson) => lesson.key === 'name' || lesson.key === 'capital' || (c.rich?.[lesson.key]?.length));
    const placeSentence = (c) => {
        if (PLACE_SENTENCE[c.iso]) return PLACE_SENTENCE[c.iso];
        const [regionVi, regionEn] = REGIONS[c.region];
        const continent = CONTINENTS.find((item) => item.key === c.continent);
        if (c.region === 'ANZ') return [`${cap1(withThe(c))} is in Oceania.`, `${c.vi} ở châu Đại Dương.`];
        return [`${cap1(withThe(c))} is in ${regionEn}.`, `${c.vi} ở ${continent.vi.toLowerCase()}, khu vực ${regionVi}.`];
    };
    const itemsOf = (c, key) => {
        if (key === 'name') { const [sent, sentVi] = placeSentence(c); return [{ en: c.en, vi: c.vi, flag: c, sent, sentVi, kind: 'country', c }]; }
        if (key === 'capital') return [{ en: c.capEn, vi: c.capVi, icon: '🏛️', sent: `The capital of ${withThe(c)} is ${c.capEn}.`, sentVi: `Thủ đô của ${c.vi} là ${c.capVi}.`, kind: 'capital', c }];
        if (key === 'c') return c.rich.c.map(([en, vi, lat, lon, sent, sentVi]) => ({ en, vi, lat, lon, icon: '📍', sent, sentVi, kind: 'city', c }));
        return c.rich[key].map(([en, vi, icon, sent, sentVi]) => ({ en, vi, icon, sent, sentVi, kind: key, c }));
    };
    const lessonStars = (c, key) => Number(progress[c.iso]?.[key]) || 0;
    const lessonUnlocked = (c, index) => index === 0 || lessonStars(c, lessonsOf(c)[index - 1].key) > 0;
    const countryDone = (c) => lessonsOf(c).every((lesson) => lessonStars(c, lesson.key) > 0);

    // ---------- cờ ----------
    const flagEl = (c, cls = '', label = true) => {
        const node = el('span', { class: 'world-flag ' + cls, role: label ? 'img' : null, 'aria-label': label ? 'Cờ ' + c.vi : null, 'aria-hidden': label ? null : 'true' });
        node.style.setProperty('--fx', String(c.idx % FLAG_COLS));
        node.style.setProperty('--fy', String(Math.floor(c.idx / FLAG_COLS)));
        return node;
    };
    const speakBtn = (text, label = 'Nghe đọc') => (canSpeak()
        ? el('button', { class: 'world-speak', type: 'button', 'aria-label': `${label}: ${text}`, title: 'Nghe đọc', onclick: (event) => { event.stopPropagation(); speak(text); } }, '🔊')
        : null);
    const enText = (text, cls = '') => el('span', { lang: 'en', class: cls }, text);

    // ---------- trạng thái chơi ----------
    const state = {
        view: 'browse', continent: 'asia', region: '', query: '', current: null, at: null,
        lesson: null, // { c, key, items, cardIndex, phase, queue, asked, total, firstTry, mistakes, points, q }
        tapHandler: null,
    };

    // ======================================================================
    // 3D
    // ======================================================================
    let G = null; // trạng thái quả địa cầu khi có WebGL

    const vecOf = (THREE, lat, lon, r = 1) => {
        const cl = Math.cos(lat * DEG);
        return new THREE.Vector3(cl * Math.cos(lon * DEG) * r, Math.sin(lat * DEG) * r, -cl * Math.sin(lon * DEG) * r);
    };
    const latLonOf = (v) => {
        const n = v.clone().normalize();
        return [Math.asin(Math.max(-1, Math.min(1, n.y))) / DEG, Math.atan2(-n.z, n.x) / DEG];
    };
    const angularDistance = (lat1, lon1, lat2, lon2) => {
        const a = Math.sin((lat2 - lat1) * DEG / 2) ** 2 + Math.cos(lat1 * DEG) * Math.cos(lat2 * DEG) * Math.sin((lon2 - lon1) * DEG / 2) ** 2;
        return 2 * Math.asin(Math.min(1, Math.sqrt(a))) / DEG;
    };
    const inRing = (x, y, ring) => {
        let inside = false;
        for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
            const [xi, yi] = ring[i], [xj, yj] = ring[j];
            if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
        }
        return inside;
    };
    // Nước ở toạ độ (lat, lon): đa giác trước, rồi các nước nhỏ/đảo gần nhất.
    const countryAt = (lat, lon, slack = 2.2) => {
        for (const c of countries) {
            if (!c.bbox || lon < c.bbox[0] || lon > c.bbox[2] || lat < c.bbox[1] || lat > c.bbox[3]) continue;
            let inside = false;
            for (const ring of c.rings) if (inRing(lon, lat, ring)) inside = !inside;
            if (inside) return c;
        }
        let best = null, bestD = slack;
        for (const c of countries) {
            const points = c.rings.length ? (c.islands || []) : [[c.lat, c.lon], ...(c.islands || [])];
            for (const [plat, plon] of points) {
                const d = angularDistance(lat, lon, plat, plon);
                if (d < bestD) { bestD = d; best = c; }
            }
        }
        return best;
    };

    const drawMap = (ctx, W, H, opts = {}) => {
        const X = (lon) => (lon + 180) / 360 * W;
        const Y = (lat) => (90 - lat) / 180 * H;
        const k = W / 4096;
        if (!G.paths) {
            const ringPath = (path, ring) => { ring.forEach(([lon, lat], i) => (i ? path.lineTo(X(lon), Y(lat)) : path.moveTo(X(lon), Y(lat)))); path.closePath(); };
            const dots = (path, points, r) => { for (const [lat, lon] of points) { path.moveTo(X(lon) + r, Y(lat)); path.arc(X(lon), Y(lat), r, 0, Math.PI * 2); } };
            G.paths = new Map();
            for (const c of countries) {
                const path = new Path2D();
                for (const ring of c.rings) ringPath(path, ring);
                if (!c.rings.length) dots(path, [[c.lat, c.lon]], 9 * k);
                if (c.islands) dots(path, c.islands, 5.5 * k);
                G.paths.set(c.iso, path);
            }
            G.neutral = new Path2D(); for (const ring of window.MCE_WORLD_NEUTRAL) ringPath(G.neutral, ring);
            G.ice = new Path2D(); for (const ring of window.MCE_WORLD_ANTARCTICA) ringPath(G.ice, ring);
        }
        // biển
        const sea = ctx.createLinearGradient(0, 0, 0, H);
        sea.addColorStop(0, '#d6f0ff'); sea.addColorStop(0.3, '#8fd3f7'); sea.addColorStop(0.5, '#7ccaf3'); sea.addColorStop(0.7, '#8fd3f7'); sea.addColorStop(1, '#d6f0ff');
        ctx.fillStyle = sea; ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 2 * k;
        ctx.beginPath();
        for (let lon = -180; lon <= 180; lon += 30) { ctx.moveTo(X(lon), 0); ctx.lineTo(X(lon), H); }
        for (let lat = -60; lat <= 60; lat += 30) { ctx.moveTo(0, Y(lat)); ctx.lineTo(W, Y(lat)); }
        ctx.stroke();
        ctx.setLineDash([10 * k, 12 * k]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3 * k;
        ctx.beginPath(); ctx.moveTo(0, Y(0)); ctx.lineTo(W, Y(0)); ctx.stroke(); ctx.setLineDash([]);
        // viền bờ biển (nét mực dày phía dưới)
        ctx.lineJoin = 'round'; ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(20,41,87,.5)'; ctx.lineWidth = 7 * k; ctx.fillStyle = '#142957';
        for (const path of G.paths.values()) ctx.stroke(path);
        ctx.stroke(G.neutral); ctx.stroke(G.ice);
        // đất liền
        ctx.fillStyle = '#e9e4d6'; ctx.fill(G.neutral, 'evenodd');
        ctx.fillStyle = '#f7fbff'; ctx.fill(G.ice, 'evenodd');
        for (const c of countries) {
            const hl = c.iso === opts.highlight;
            const done = Boolean(stamps[c.iso]);
            ctx.fillStyle = hl ? '#f5823b' : PALETTE[c.color % PALETTE.length];
            ctx.fill(G.paths.get(c.iso), 'evenodd');
            if (done && !hl) { ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill(G.paths.get(c.iso), 'evenodd'); }
        }
        // biên giới
        ctx.strokeStyle = 'rgba(255,255,255,.95)'; ctx.lineWidth = 2.4 * k;
        for (const path of G.paths.values()) ctx.stroke(path);
        ctx.stroke(G.neutral);
        if (opts.highlight && G.paths.has(opts.highlight)) {
            ctx.strokeStyle = '#142957'; ctx.lineWidth = 4 * k; ctx.stroke(G.paths.get(opts.highlight));
        }
    };

    async function init3D() {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) throw new Error('no webgl');
        const THREE = await import(BASE + 'three.module.min.js');
        const canvas = ui.canvas;
        const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowPower, alpha: true, powerPreference: 'default' });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowPower ? 1.25 : 1.5));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(35, 1, 0.05, 50);
        scene.add(camera);
        scene.add(new THREE.HemisphereLight(0xffffff, 0x9fb4e0, 1.9));
        const sun = new THREE.DirectionalLight(0xfff4e0, 1.5);
        sun.position.set(-2.5, 2.5, 3);
        camera.add(sun);

        G = { THREE, renderer, scene, camera, canvas, paths: null };
        // bản đồ vẽ lên canvas làm texture
        const big = !lowPower && renderer.capabilities.maxTextureSize >= 4096 ? 4096 : 2048;
        const mapCanvas = document.createElement('canvas');
        mapCanvas.width = big; mapCanvas.height = big / 2;
        G.mapCanvas = mapCanvas;
        G.mapCtx = mapCanvas.getContext('2d');
        drawMap(G.mapCtx, mapCanvas.width, mapCanvas.height, {});
        const texture = new THREE.CanvasTexture(mapCanvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        G.texture = texture;
        const globe = new THREE.Mesh(new THREE.SphereGeometry(1, lowPower ? 64 : 80, lowPower ? 40 : 56), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.95, metalness: 0 }));
        scene.add(globe);
        G.globe = globe;

        // quầng khí quyển
        const glow = new THREE.Mesh(new THREE.SphereGeometry(1.0, 48, 32), new THREE.ShaderMaterial({
            transparent: true, depthWrite: false,
            uniforms: { tint: { value: new THREE.Color(0xbfe8ff) } },
            vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
            fragmentShader: 'uniform vec3 tint; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(vN, vV), 0.0), 2.6); gl_FragColor = vec4(tint, f * 0.85); }',
        }));
        glow.scale.setScalar(1.004);
        scene.add(glow);
        const halo = new THREE.Mesh(new THREE.SphereGeometry(1.0, 48, 32), new THREE.ShaderMaterial({
            transparent: true, depthWrite: false, side: THREE.BackSide, blending: THREE.AdditiveBlending,
            uniforms: { tint: { value: new THREE.Color(0x7cc8ff) } },
            vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
            fragmentShader: 'uniform vec3 tint; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(max(0.0, 0.62 + dot(vN, vV)), 3.0); gl_FragColor = vec4(tint * f, f); }',
        }));
        halo.scale.setScalar(1.16);
        scene.add(halo);

        // mây hoạt hình
        const clouds = new THREE.Group();
        const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, transparent: true, opacity: 0.92 });
        const puffGeo = new THREE.IcosahedronGeometry(1, 1);
        const cloudSpots = [[38, 150], [-12, 70], [8, -30], [52, -40], [-40, -120], [20, -150], [-30, 20], [60, 60], [2, 165], [-55, 100], [30, 0], [-20, -60]];
        for (const [lat, lon] of cloudSpots) {
            const cloud = new THREE.Group();
            const count = 3 + Math.floor(Math.random() * 3);
            for (let i = 0; i < count; i += 1) {
                const puff = new THREE.Mesh(puffGeo, cloudMat);
                const s = 0.022 + Math.random() * 0.018;
                puff.scale.set(s * 1.25, s, s);
                puff.position.set((i - count / 2) * 0.028, Math.random() * 0.01, (Math.random() - 0.5) * 0.02);
                cloud.add(puff);
            }
            const n = vecOf(THREE, lat, lon);
            cloud.position.copy(n.clone().multiplyScalar(1.09));
            cloud.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
            cloud.rotateY(Math.random() * Math.PI);
            clouds.add(cloud);
        }
        scene.add(clouds);
        G.clouds = clouds; G.cloudMat = cloudMat;

        // máy bay nhỏ
        const plane = new THREE.Group();
        const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, flatShading: true, ...extra });
        const white = mat(0xffffff), blue = mat(0x2864dc), orange = mat(0xf5823b), ink = mat(0x142957), sunMat = mat(0xf9d64b);
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.11, 1.0, 12), white); body.rotation.x = Math.PI / 2; plane.add(body);
        const nose = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 8), blue); nose.position.z = 0.5; nose.scale.set(1, 1, 0.8); plane.add(nose);
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.32, 12), white); tail.rotation.x = -Math.PI / 2; tail.position.z = -0.66; plane.add(tail);
        const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.158, 0.09, 12), blue); stripe.rotation.x = Math.PI / 2; stripe.position.z = 0.16; plane.add(stripe);
        const wing = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.05, 0.32), orange); wing.position.set(0, -0.02, 0.06); plane.add(wing);
        for (const side of [-1, 1]) {
            const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.34), sunMat); tip.position.set(side * 0.76, -0.02, 0.06); plane.add(tip);
        }
        const stab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.18), orange); stab.position.set(0, 0.02, -0.66); plane.add(stab);
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.3, 0.22), blue); fin.position.set(0, 0.17, -0.66); plane.add(fin);
        const cockpit = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), ink); cockpit.position.set(0, 0.11, 0.26); cockpit.scale.set(1, 0.7, 1.5); plane.add(cockpit);
        const prop = new THREE.Group(); prop.position.z = 0.64;
        prop.add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 0.03), ink));
        prop.add(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.03), ink));
        const hub = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), sunMat); prop.add(hub);
        plane.add(prop);
        const planeWrap = new THREE.Group(); planeWrap.add(plane); plane.scale.setScalar(0.058);
        scene.add(planeWrap);
        G.plane = planeWrap; G.planeModel = plane; G.prop = prop;

        // khói sau máy bay
        G.puffs = [];
        const puffMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
        const smallPuff = new THREE.SphereGeometry(0.007, 8, 6);
        for (let i = 0; i < 40; i += 1) { const m = new THREE.Mesh(smallPuff, puffMat.clone()); m.visible = false; scene.add(m); G.puffs.push({ mesh: m, life: 0 }); }

        // cờ cắm ở nước đang đến
        const flagCanvas = document.createElement('canvas'); flagCanvas.width = FLAG_W; flagCanvas.height = FLAG_H;
        const flagTex = new THREE.CanvasTexture(flagCanvas); flagTex.colorSpace = THREE.SRGBColorSpace;
        const flagGeo = new THREE.PlaneGeometry(0.1, 0.075, 10, 1);
        flagGeo.translate(0.05, 0, 0);
        const flagMesh = new THREE.Mesh(flagGeo, new THREE.MeshStandardMaterial({ map: flagTex, side: THREE.DoubleSide, roughness: 0.8 }));
        flagMesh.position.y = 0.1;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.15, 6), ink); pole.position.y = 0.075;
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 6), sunMat); knob.position.y = 0.15;
        const flagPin = new THREE.Group(); flagPin.add(pole, knob, flagMesh); flagPin.visible = false;
        scene.add(flagPin);
        G.flagPin = flagPin; G.flagMesh = flagMesh; G.flagCanvas = flagCanvas; G.flagTex = flagTex; G.flagBase = flagGeo.attributes.position.array.slice();

        // ghim thành phố
        G.pins = [];
        G.pinGroup = new THREE.Group(); scene.add(G.pinGroup);
        G.pinMats = { head: mat(0xf5823b), stem: ink, done: mat(0x1f9d55) };

        // camera quỹ đạo
        G.cam = { lat: 16, lon: 106, dist: 3.4, vLat: 0, vLon: 0 };
        G.tween = null;
        G.flight = null;
        G.planeAt = { lat: 16, lon: 106, heading: 0 };
        G.labelNodes = new Map();
        G.raycaster = new THREE.Raycaster();
        G.clock = new THREE.Clock();
        G.hideClues = false;
        G.highlight = null;
        bindControls();
        observeVisibility();
        resize();
        new ResizeObserver(resize).observe(ui.stage);
        return true;
    }

    const fitDist = () => {
        const aspect = Math.max(0.3, G.camera.aspect);
        const t = Math.tan(G.camera.fov * DEG / 2);
        return Math.min(7, 1.12 / (t * Math.min(1, aspect)) + 0.05);
    };
    const minDist = () => 1.4;
    const maxDist = () => Math.max(4.2, fitDist() * 1.25);

    const resize = () => {
        if (!G) return;
        const w = Math.max(1, ui.canvas.clientWidth), h = Math.max(1, ui.canvas.clientHeight);
        G.renderer.setSize(w, h, false);
        G.camera.aspect = w / h;
        G.camera.updateProjectionMatrix();
        G.cam.dist = Math.min(G.cam.dist, maxDist());
        wake();
    };

    const setMap = (highlight) => {
        if (!G) return;
        G.highlight = highlight;
        drawMap(G.mapCtx, G.mapCanvas.width, G.mapCanvas.height, { highlight: G.hideClues ? null : highlight });
        G.texture.needsUpdate = true;
        wake();
    };

    const flyCamera = (lat, lon, dist, duration = 1.2) => {
        if (!G) return;
        const from = { lat: G.cam.lat, lon: G.cam.lon, dist: G.cam.dist };
        let dLon = ((lon - from.lon + 540) % 360) - 180;
        G.tween = { from, to: { lat: Math.max(-70, Math.min(70, lat)), lon: from.lon + dLon, dist: Math.min(maxDist(), Math.max(minDist(), dist)) }, t: 0, dur: reduced() ? 0.01 : duration };
        G.cam.vLat = 0; G.cam.vLon = 0;
        wake();
    };
    const zoomFor = (c) => {
        if (!c.bbox) return 2.1;
        const span = Math.max(c.bbox[2] - c.bbox[0], (c.bbox[3] - c.bbox[1]) * 1.4);
        return Math.min(fitDist(), Math.max(2.15, 1.7 + span / 34));
    };

    const flyPlaneTo = (c, done) => {
        if (!G) { done?.(); return; }
        const { THREE } = G;
        const from = G.plane.position.lengthSq() > 0.5 ? G.plane.position.clone().normalize() : vecOf(THREE, G.planeAt.lat, G.planeAt.lon);
        const to = vecOf(THREE, c.lat, c.lon);
        const angle = from.angleTo(to);
        G.flagPin.visible = false;
        if (angle < 0.01 || reduced()) {
            G.planeAt = { lat: c.lat, lon: c.lon, heading: G.planeAt.heading };
            flyCamera(c.lat - 4, c.lon, zoomFor(c), reduced() ? 0.01 : 1);
            setTimeout(() => { plantFlag(c); done?.(); }, reduced() ? 0 : 500);
            return;
        }
        const dur = Math.min(3.6, Math.max(1.5, 1.1 + angle * 0.9));
        G.flight = { from, to, angle, t: 0, dur, c, done, camFrom: { ...G.cam }, lastPuff: 0 };
        G.tween = null;
        wake();
    };
    const plantFlag = (c) => {
        if (!G) return;
        const ctx = G.flagCanvas.getContext('2d');
        ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, FLAG_W, FLAG_H);
        if (flagImage) ctx.drawImage(flagImage, (c.idx % FLAG_COLS) * FLAG_W, Math.floor(c.idx / FLAG_COLS) * FLAG_H, FLAG_W, FLAG_H, 0, 0, FLAG_W, FLAG_H);
        G.flagTex.needsUpdate = true;
        // cột cờ nghiêng về phía camera (camera nhìn từ phía nam lên) để lá cờ không bị nhìn thẳng từ trên xuống
        const { THREE } = G;
        const n = vecOf(THREE, c.lat, c.lon);
        const south = vecOf(THREE, c.lat - 1, c.lon).sub(n).normalize();
        const up = n.clone().multiplyScalar(Math.cos(0.8)).add(south.multiplyScalar(Math.sin(0.8))).normalize();
        let east = new THREE.Vector3(0, 1, 0).cross(n).normalize();
        if (east.lengthSq() < 0.5) east = new THREE.Vector3(1, 0, 0);
        const z = new THREE.Vector3().crossVectors(east, up).normalize();
        const x = new THREE.Vector3().crossVectors(up, z).normalize();
        G.flagPin.position.copy(n);
        G.flagPin.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, up, z));
        G.flagPin.scale.setScalar(0.01);
        G.flagPin.userData.grow = 0;
        G.flagPin.visible = !G.hideClues;
        wake();
    };

    const setPins = (items) => {
        if (!G) return;
        const { THREE } = G;
        for (const pin of G.pins) G.pinGroup.remove(pin.obj);
        G.pins = [];
        for (const item of items) {
            const obj = new THREE.Group();
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.05, 6), G.pinMats.stem); stem.position.y = 0.025;
            const head = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 8), G.pinMats.head); head.position.y = 0.055;
            obj.add(stem, head);
            const n = vecOf(THREE, item.lat, item.lon);
            obj.position.copy(n);
            obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
            G.pinGroup.add(obj);
            G.pins.push({ obj, head, item, n, top: n.clone().multiplyScalar(1.055), label: true });
        }
        wake();
    };
    const setPinLabels = (show) => { if (G) { for (const pin of G.pins) pin.label = show; wake(); } };

    // Ẩn mọi gợi ý (tô màu, cờ, máy bay, nhãn) khi hỏi "chạm vào…".
    const setClues = (hidden) => {
        if (!G) return;
        G.hideClues = hidden;
        G.flagPin.visible = !hidden && G.flagPin.userData.planted !== false && Boolean(state.current);
        G.plane.visible = !hidden;
        setMap(G.highlight);
    };

    // ---------- điều khiển ----------
    const pointers = new Map();
    let gesture = null;
    const ndcOf = (event) => {
        const rect = ui.canvas.getBoundingClientRect();
        // getBoundingClientRect và clientX cùng hệ toạ độ (kể cả khi body có zoom), nên chia theo tỉ lệ là đúng.
        return { x: ((event.clientX - rect.left) / rect.width) * 2 - 1, y: -(((event.clientY - rect.top) / rect.height) * 2 - 1), rect };
    };
    const pickAt = (ndc) => {
        const { THREE } = G;
        G.raycaster.setFromCamera(new THREE.Vector2(ndc.x, ndc.y), G.camera);
        const hit = G.raycaster.intersectObject(G.globe, false)[0];
        if (!hit) return null;
        const [lat, lon] = latLonOf(hit.point);
        return { lat, lon };
    };
    const screenOf = (v) => {
        const p = v.clone().project(G.camera);
        return { x: (p.x + 1) / 2 * ui.canvas.clientWidth, y: (1 - p.y) / 2 * ui.canvas.clientHeight, front: v.dot(G.camera.position) > 1.0 + (v.length() - 1) * 0.5 };
    };
    const pinAt = (ndc) => {
        const w = ui.canvas.clientWidth, h = ui.canvas.clientHeight;
        const px = (ndc.x + 1) / 2 * w, py = (1 - ndc.y) / 2 * h;
        let best = null, bestD = 34;
        for (const pin of G.pins) {
            const s = screenOf(pin.top);
            if (!s.front) continue;
            const d = Math.hypot(s.x - px, s.y - py);
            if (d < bestD) { bestD = d; best = pin; }
        }
        return best;
    };
    const rotateBy = (dx, dy) => {
        const h = ui.canvas.clientHeight || 400;
        const t = Math.tan(G.camera.fov * DEG / 2);
        const radiusPx = (h / 2) / (t * Math.sqrt(Math.max(0.05, G.cam.dist * G.cam.dist - 1)));
        G.cam.lon -= (dx / radiusPx) / DEG;
        G.cam.lat = Math.max(-75, Math.min(75, G.cam.lat + (dy / radiusPx) / DEG));
        return [(dx / radiusPx) / DEG, (dy / radiusPx) / DEG];
    };
    const zoomBy = (factor) => {
        G.tween = null;
        G.cam.dist = Math.min(maxDist(), Math.max(minDist(), 1 + (G.cam.dist - 1) * factor));
        wake();
    };
    function bindControls() {
        const canvas = ui.canvas;
        canvas.addEventListener('pointerdown', (event) => {
            canvas.setPointerCapture?.(event.pointerId);
            pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
            G.tween = null; G.cam.vLat = 0; G.cam.vLon = 0;
            if (pointers.size === 1) gesture = { startX: event.clientX, startY: event.clientY, time: performance.now(), moved: 0, ndc: ndcOf(event) };
            else gesture = { pinch: true, moved: 99 };
            hideTooltip();
        });
        canvas.addEventListener('pointermove', (event) => {
            const prev = pointers.get(event.pointerId);
            if (!prev) { if (event.pointerType === 'mouse') hover(event); return; }
            const zoom = (ui.canvas.getBoundingClientRect().width / ui.canvas.clientWidth) || 1;
            if (pointers.size === 1) {
                const dx = (event.clientX - prev.x) / zoom, dy = (event.clientY - prev.y) / zoom;
                const [vLon, vLat] = rotateBy(dx, dy);
                G.cam.vLon = -vLon; G.cam.vLat = vLat;
                if (gesture) gesture.moved += Math.abs(dx) + Math.abs(dy);
            } else if (pointers.size === 2) {
                const [a, b] = [...pointers.values()];
                const before = Math.hypot(a.x - b.x, a.y - b.y);
                prev.x = event.clientX; prev.y = event.clientY;
                const [c, d] = [...pointers.values()];
                const after = Math.hypot(c.x - d.x, c.y - d.y);
                if (before > 10 && after > 10) zoomBy(before / after);
            }
            prev.x = event.clientX; prev.y = event.clientY;
            wake();
        });
        const end = (event) => {
            if (!pointers.has(event.pointerId)) return;
            pointers.delete(event.pointerId);
            if (pointers.size === 0 && gesture && !gesture.pinch && gesture.moved < 8 && performance.now() - gesture.time < 700) {
                G.cam.vLat = 0; G.cam.vLon = 0;
                onGlobeTap(gesture.ndc);
            }
            if (pointers.size === 0) gesture = null;
        };
        canvas.addEventListener('pointerup', end);
        canvas.addEventListener('pointercancel', (event) => { pointers.delete(event.pointerId); gesture = null; });
        canvas.addEventListener('pointerleave', (event) => { if (event.pointerType === 'mouse') hideTooltip(); });
        canvas.addEventListener('wheel', (event) => { event.preventDefault(); zoomBy(Math.exp(event.deltaY * 0.0012)); }, { passive: false });
        canvas.addEventListener('keydown', (event) => {
            const step = 24;
            const keys = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
            if (keys[event.key]) { event.preventDefault(); G.tween = null; rotateBy(-keys[event.key][0], -keys[event.key][1]); wake(); }
            else if (event.key === '+' || event.key === '=') { event.preventDefault(); zoomBy(0.8); }
            else if (event.key === '-' || event.key === '_') { event.preventDefault(); zoomBy(1.25); }
        });
        root.querySelectorAll('[data-zoom]').forEach((button) => button.addEventListener('click', () => {
            if (button.dataset.zoom === 'in') zoomBy(0.75);
            else if (button.dataset.zoom === 'out') zoomBy(1.33);
            else flyCamera(G.planeAt.lat - 4, G.planeAt.lon, state.current ? zoomFor(state.current) : 2.6, 0.9);
        }));
    }

    // chú thích tên nước khi rê chuột (máy tính)
    let tooltip = null; let hoverQueued = false; let hoverEvent = null;
    const hideTooltip = () => { if (tooltip) tooltip.hidden = true; };
    const hover = (event) => {
        hoverEvent = event;
        if (hoverQueued) return;
        hoverQueued = true;
        requestAnimationFrame(() => {
            hoverQueued = false;
            if (!G || G.hideClues || state.view === 'lesson' || G.flight) { hideTooltip(); return; }
            const ndc = ndcOf(hoverEvent);
            const at = pickAt(ndc);
            const c = at && countryAt(at.lat, at.lon, 1.2);
            if (!c) { hideTooltip(); ui.canvas.style.cursor = 'grab'; return; }
            ui.canvas.style.cursor = 'pointer';
            tooltip ||= ui.labels.appendChild(el('span', { class: 'world-tooltip' }));
            tooltip.hidden = false;
            tooltip.textContent = `${c.en} · ${c.vi}`;
            const scale = ui.canvas.clientWidth / ndc.rect.width;
            tooltip.style.transform = `translate(${(hoverEvent.clientX - ndc.rect.left) * scale}px, ${(hoverEvent.clientY - ndc.rect.top) * scale - 14}px) translate(-50%, -100%)`;
        });
    };

    const onGlobeTap = (ndc) => {
        if (G.flight) return;
        if (state.tapHandler) { state.tapHandler(ndc); return; }
        if (state.view === 'lesson') return;
        const at = pickAt(ndc);
        if (!at) return;
        const c = countryAt(at.lat, at.lon);
        if (c) selectCountry(c, true);
    };

    // ---------- vòng lặp vẽ ----------
    let raf = 0; let visible = true; let lastActive = performance.now(); let lastDraw = 0;
    const running = () => G && visible && !document.hidden && !screens.play.hidden;
    const wake = () => { lastActive = performance.now(); if (!raf && running()) { G.clock.getDelta(); raf = requestAnimationFrame(frame); } };
    function observeVisibility() {
        if ('IntersectionObserver' in window) {
            new IntersectionObserver((entries) => { visible = entries.some((entry) => entry.isIntersecting); wake(); }).observe(ui.stage);
        }
        document.addEventListener('visibilitychange', wake);
    }
    const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
    const tangentBasis = (THREE, n, forward) => {
        const y = n.clone().normalize();
        const z = forward.clone().sub(y.clone().multiplyScalar(forward.dot(y))).normalize();
        const x = new THREE.Vector3().crossVectors(y, z).normalize();
        return new THREE.Matrix4().makeBasis(x, y, z);
    };
    const slerp = (THREE, a, b, t, angle) => {
        if (angle < 1e-4) return a.clone();
        const s = Math.sin(angle);
        return a.clone().multiplyScalar(Math.sin((1 - t) * angle) / s).add(b.clone().multiplyScalar(Math.sin(t * angle) / s));
    };
    let elapsed = 0;
    function frame(now = performance.now()) {
        raf = 0;
        if (!running()) return;
        // Đứng yên (không bay, không kéo, không xoay máy quay): chỉ vẽ ~15 hình/giây cho máy bay lượn,
        // và nghỉ hẳn sau vài giây; mọi thao tác sẽ đánh thức lại.
        const busy = G.flight || G.tween || pointers.size || Math.abs(G.cam.vLon) > 0.01 || Math.abs(G.cam.vLat) > 0.01 || (G.flagPin.visible && (G.flagPin.userData.grow || 0) < 1);
        if (!busy) {
            if (now - lastActive > (reduced() ? 600 : 6000)) return;
            if (now - lastDraw < 66) { raf = requestAnimationFrame(frame); return; }
        }
        lastDraw = now;
        const { THREE } = G;
        const dt = Math.min(0.1, G.clock.getDelta());
        elapsed += dt;
        const calm = reduced();
        // quán tính kéo
        if (!pointers.size && (Math.abs(G.cam.vLon) > 0.01 || Math.abs(G.cam.vLat) > 0.01) && !G.tween) {
            G.cam.lon += G.cam.vLon * 0.9; G.cam.lat = Math.max(-75, Math.min(75, G.cam.lat + G.cam.vLat * 0.9));
            G.cam.vLon *= 0.9; G.cam.vLat *= 0.9;
            lastActive = performance.now();
        }
        if (G.tween) {
            const tw = G.tween; tw.t = Math.min(1, tw.t + dt / tw.dur);
            const e = easeInOut(tw.t);
            G.cam.lat = tw.from.lat + (tw.to.lat - tw.from.lat) * e;
            G.cam.lon = tw.from.lon + (tw.to.lon - tw.from.lon) * e;
            G.cam.dist = tw.from.dist + (tw.to.dist - tw.from.dist) * e;
            if (tw.t >= 1) G.tween = null;
            lastActive = performance.now();
        }
        // máy bay
        const plane = G.plane;
        if (G.flight) {
            const f = G.flight;
            f.t = Math.min(1, f.t + dt / f.dur);
            const e = easeInOut(f.t);
            const p = slerp(THREE, f.from, f.to, e, f.angle);
            const ahead = slerp(THREE, f.from, f.to, Math.min(1, e + 0.01), f.angle);
            const alt = 1.05 + Math.min(0.32, f.angle * 0.22) * Math.sin(Math.PI * e);
            plane.position.copy(p.clone().normalize().multiplyScalar(alt));
            const forward = ahead.clone().sub(p);
            if (forward.lengthSq() > 1e-10) plane.quaternion.setFromRotationMatrix(tangentBasis(THREE, p, forward));
            // camera bám theo, lùi ra giữa chặng
            const [lat, lon] = latLonOf(slerp(THREE, f.from, f.to, Math.max(0, e - 0.06), f.angle));
            let dLon = ((lon - f.camFrom.lon + 540) % 360) - 180;
            const k = Math.min(1, f.t * 1.6);
            G.cam.lat = f.camFrom.lat + ((lat - 4) - f.camFrom.lat) * k;
            G.cam.lon = f.camFrom.lon + dLon * k;
            const target = zoomFor(f.c);
            G.cam.dist = f.camFrom.dist + (target - f.camFrom.dist) * e + Math.min(1.2, f.angle * 0.55) * Math.sin(Math.PI * e);
            if (elapsed - f.lastPuff > 0.045) {
                f.lastPuff = elapsed;
                const puff = G.puffs.find((item) => item.life <= 0);
                if (puff) {
                    puff.life = 1;
                    puff.mesh.visible = true;
                    puff.mesh.position.copy(plane.position).add(forward.clone().normalize().multiplyScalar(-0.05));
                }
            }
            if (f.t >= 1) {
                G.flight = null;
                G.planeAt = { lat: f.c.lat, lon: f.c.lon, heading: 0 };
                G.cam.lon = ((G.cam.lon + 540) % 360) - 180;
                plantFlag(f.c);
                f.done?.();
            }
            lastActive = performance.now();
        } else {
            // lượn vòng nhỏ trên điểm đến
            const center = vecOf(THREE, G.planeAt.lat, G.planeAt.lon);
            const east = new THREE.Vector3(0, 1, 0).cross(center).normalize();
            if (east.lengthSq() < 0.5) east.set(1, 0, 0);
            const north = center.clone().cross(east).normalize();
            const a = calm ? 0.6 : elapsed * 0.7;
            const r = 0.06;
            const pos = center.clone().add(east.clone().multiplyScalar(Math.cos(a) * r)).add(north.clone().multiplyScalar(Math.sin(a) * r));
            const fwd = east.clone().multiplyScalar(-Math.sin(a)).add(north.clone().multiplyScalar(Math.cos(a)));
            plane.position.copy(pos.normalize().multiplyScalar(1.07 + (calm ? 0 : Math.sin(elapsed * 2) * 0.004)));
            const m = tangentBasis(THREE, plane.position, fwd);
            plane.quaternion.setFromRotationMatrix(m);
            G.planeModel.rotation.z = calm ? 0 : -0.35; // nghiêng cánh khi lượn
        }
        if (G.flight) G.planeModel.rotation.z = 0;
        if (!calm) G.prop.rotation.z += dt * 30;
        for (const puff of G.puffs) {
            if (puff.life <= 0) continue;
            puff.life -= dt * 1.5;
            if (puff.life <= 0) { puff.mesh.visible = false; continue; }
            puff.mesh.scale.setScalar(0.5 + (1 - puff.life) * 0.9);
            puff.mesh.material.opacity = puff.life * 0.8;
        }
        // cờ mọc lên và bay phấp phới
        if (G.flagPin.visible) {
            const grow = G.flagPin.userData.grow = Math.min(1, (G.flagPin.userData.grow || 0) + dt * 2.2);
            G.flagPin.scale.setScalar(0.8 * (calm ? 1 : 0.01 + 0.99 * (1 - (1 - grow) ** 3)));
            if (!calm) {
                const pos = G.flagMesh.geometry.attributes.position;
                for (let i = 0; i < pos.count; i += 1) {
                    const x = G.flagBase[i * 3];
                    pos.array[i * 3 + 2] = Math.sin(x * 60 - elapsed * 5) * 0.006 * (x / 0.1);
                }
                pos.needsUpdate = true;
            }
        }
        // mây trôi, mờ khi phóng to
        if (!calm) G.clouds.rotation.y += dt * 0.012;
        G.cloudMat.opacity = Math.max(0, Math.min(0.92, (G.cam.dist - 1.6) * 0.9));
        G.clouds.visible = G.cloudMat.opacity > 0.02;
        // ghim to hơn khi nhìn từ xa để dễ chạm
        const pinScale = Math.max(0.6, Math.min(1.6, (G.cam.dist - 1) * 0.95));
        for (const pin of G.pins) { pin.obj.scale.setScalar(pinScale); pin.top.copy(pin.n).multiplyScalar(1 + 0.055 * pinScale); }
        // camera
        const camPos = vecOf(THREE, G.cam.lat, G.cam.lon, G.cam.dist);
        G.camera.position.copy(camPos);
        G.camera.lookAt(0, 0, 0);
        G.renderer.render(G.scene, G.camera);
        updateLabels();
        // đứng yên (không bay, không kéo) thì vẫn vẽ chậm cho máy bay lượn; giảm chuyển động thì dừng hẳn
        raf = requestAnimationFrame(frame);
    }

    const labelNode = (key, cls, text) => {
        let node = G.labelNodes.get(key);
        if (!node) { node = ui.labels.appendChild(el('span', { class: 'world-label ' + cls })); G.labelNodes.set(key, node); }
        if (node.textContent !== text) node.textContent = text;
        return node;
    };
    const placeLabel = (node, v, dy = 0, side = false) => {
        const s = screenOf(v);
        node.hidden = !s.front || s.x < -20 || s.y < -20 || s.x > ui.canvas.clientWidth + 20 || s.y > ui.canvas.clientHeight + 40;
        // Nhãn bên cạnh (quần đảo): đặt bên phải điểm, nếu tràn mép thì chỉ dồn sát mép phải (không lật sang trái
        // để khỏi đè lên đất liền nước khác); chừa chỗ cho cột nút phóng to ở góc trên bên phải.
        const left = side ? Math.max(s.x - 24, Math.min(s.x + 10, ui.canvas.clientWidth - (s.y < 170 ? 56 : 6) - node.offsetWidth)) : s.x;
        if (s.front) node.style.transform = side
            ? `translate(${left.toFixed(1)}px, ${(s.y + dy).toFixed(1)}px) translate(0, -50%)`
            : `translate(${s.x.toFixed(1)}px, ${(s.y + dy).toFixed(1)}px) translate(-50%, -100%)`;
    };
    function updateLabels() {
        const { THREE } = G;
        const seen = new Set();
        const show = (key, cls, text, v, dy) => { seen.add(key); placeLabel(labelNode(key, cls, text), v, dy); };
        const c = state.current;
        if (c && !G.hideClues && !G.flight && /^(browse|country|result)$/.test(root.dataset.mode || '')) show('country', 'is-country', c.en === c.vi ? c.en : `${c.en} · ${c.vi}`, vecOf(THREE, c.lat, c.lon, 1.0), -46);
        G.pins.forEach((pin, i) => { if (pin.label) show('pin' + i, 'is-city', pin.item.en, pin.top, -6); });
        if (!G.hideClues && (G.cam.dist < 3.3 || c?.iso === 'vn')) {
            const near = angularDistance(G.cam.lat, G.cam.lon, 13, 112) < 55;
            const short = ui.canvas.clientWidth < 520;
            if (near) ISLAND_LABELS.forEach((label, i) => { seen.add('island' + i); placeLabel(labelNode('island' + i, 'is-island', short ? label.short : label.text), vecOf(THREE, label.lat, label.lon, 1.0), 0, true); });
        }
        for (const [key, node] of G.labelNodes) if (!seen.has(key)) node.hidden = true;
    }

    // ======================================================================
    // Bảng điều khiển (panel)
    // ======================================================================
    const panel = ui.panel;
    const setPanel = (...nodes) => { panel.replaceChildren(...nodes); panel.scrollTop = 0; };
    const showHint = (text) => { ui.hint.textContent = text || ''; ui.hint.hidden = !text; };
    const isNarrow = () => root.clientWidth < 760;
    const setMode = (mode) => { root.dataset.mode = mode; requestAnimationFrame(resize); };

    // --- chọn điểm đến ---
    const countryButton = (c) => {
        const stars = lessonsOf(c).reduce((sum, lesson) => sum + lessonStars(c, lesson.key), 0);
        const max = lessonsOf(c).length * 3;
        return el('li', {}, el('button', { class: 'world-country' + (stamps[c.iso] ? ' is-stamped' : '') + (state.current === c ? ' is-current' : ''), type: 'button', onclick: () => selectCountry(c, true) },
            flagEl(c, 'world-flag-sm', false),
            el('span', { class: 'world-country-names' }, enText(c.en, 'world-country-en'), el('span', { class: 'world-country-vi' }, c.vi)),
            el('span', { class: 'world-country-meta' },
                stamps[c.iso] ? el('span', { class: 'world-mini-stamp', title: 'Đã có dấu hộ chiếu' }, '🛂') : null,
                c.rich ? el('span', { class: 'world-badge', title: 'Có 6 bài học' }, '6 bài') : null,
                stars ? el('span', { class: 'world-stars-mini' }, `⭐${stars}/${max}`) : null)));
    };
    function renderBrowse() {
        state.view = 'browse';
        setMode('browse');
        setPins([]);
        showHint(G ? '👆 Kéo để xoay · chạm một nước để bay tới' : '');
        const continent = CONTINENTS.find((item) => item.key === state.continent);
        const regionKeys = Object.keys(REGIONS).filter((key) => REGIONS[key][2] === state.continent);
        const q = fold(state.query.trim());
        const list = countries.filter((c) => (q
            ? fold(c.en).includes(q) || fold(c.vi).includes(q) || fold(c.capEn).includes(q) || fold(c.capVi).includes(q)
            : c.continent === state.continent && (!state.region || c.region === state.region)));
        const done = countries.filter((c) => c.continent === state.continent && stamps[c.iso]).length;
        const total = countries.filter((c) => c.continent === state.continent).length;
        const search = el('input', { class: 'world-search', type: 'search', placeholder: 'Tìm nước hoặc thủ đô…', 'aria-label': 'Tìm nước hoặc thủ đô', value: state.query, autocomplete: 'off' });
        search.addEventListener('input', () => {
            state.query = search.value;
            const pos = search.selectionStart;
            renderBrowse();
            const again = panel.querySelector('.world-search');
            again.focus(); again.setSelectionRange(pos, pos);
        });
        setPanel(
            el('p', { class: 'world-panel-title' }, el('span', { 'aria-hidden': 'true' }, '🧭'), ' Chọn điểm đến'),
            search,
            q ? null : el('div', { class: 'world-tabs', role: 'group', 'aria-label': 'Châu lục' }, CONTINENTS.map((item) => el('button', {
                type: 'button', class: 'world-tab', 'aria-pressed': String(item.key === state.continent),
                onclick: () => { state.continent = item.key; state.region = ''; renderBrowse(); flyCamera(item.at[0], item.at[1], Math.max(2.6, fitDist() * 0.85), 1.1); },
            }, el('span', { 'aria-hidden': 'true' }, item.icon), ' ', item.vi))),
            q ? null : el('div', { class: 'world-chips', role: 'group', 'aria-label': 'Khu vực' },
                el('button', { type: 'button', class: 'world-chip', 'aria-pressed': String(!state.region), onclick: () => { state.region = ''; renderBrowse(); } }, 'Tất cả'),
                regionKeys.map((key) => el('button', {
                    type: 'button', class: 'world-chip', 'aria-pressed': String(state.region === key),
                    onclick: () => {
                        state.region = key; renderBrowse();
                        const members = countries.filter((c) => c.region === key);
                        const lat = members.reduce((s, c) => s + c.lat, 0) / members.length;
                        const x = members.reduce((s, c) => s + Math.cos(c.lon * DEG), 0), y = members.reduce((s, c) => s + Math.sin(c.lon * DEG), 0);
                        flyCamera(lat - 3, Math.atan2(y, x) / DEG, 2.3, 1);
                    },
                }, REGIONS[key][0]))),
            el('p', { class: 'world-list-sum' }, q ? `${list.length} kết quả` : `${continent.vi} (${continent.en}): ${done}/${total} nước đã có dấu`),
            list.length ? el('ul', { class: 'world-countries' }, list.map(countryButton)) : el('p', { class: 'world-empty' }, 'Không tìm thấy nước nào. Thử gõ tên tiếng Anh hoặc tiếng Việt.'),
        );
    }

    function selectCountry(c, fly) {
        if (state.lesson) return;
        hideTooltip();
        state.current = c;
        state.continent = c.continent;
        try { localStorage.setItem(AT_KEY, c.iso); } catch { /* bỏ qua */ }
        setMap(c.iso);
        announce(`Bay tới ${c.vi}.`);
        renderCountry(true);
        if (fly && G) {
            const arrived = () => { if (state.current === c && state.view === 'country') { renderCountry(false); speak(c.en); } };
            flyPlaneTo(c, arrived);
        } else if (G) {
            G.planeAt = { lat: c.lat, lon: c.lon, heading: 0 };
            flyCamera(c.lat - 4, c.lon, zoomFor(c), 0.01);
            plantFlag(c);
        }
    }

    function renderCountry(flying = false) {
        const c = state.current;
        state.view = 'country';
        setMode('country');
        setPins([]);
        showHint(flying && G ? `✈️ Đang bay tới ${c.vi}…` : '');
        const [regionVi, regionEn] = REGIONS[c.region];
        const lessons = lessonsOf(c);
        const nextIndex = lessons.findIndex((lesson) => lessonStars(c, lesson.key) === 0);
        setPanel(
            el('button', { class: 'world-back', type: 'button', onclick: () => { state.current = null; setMap(null); if (G) G.flagPin.visible = false; renderBrowse(); } }, '← Chọn nước khác'),
            el('div', { class: 'world-country-head' },
                flagEl(c, 'world-flag-lg'),
                el('div', {},
                    el('p', { class: 'world-country-title' }, enText(c.en), speakBtn(c.en)),
                    el('p', { class: 'world-country-sub' }, c.vi, ' · ', regionVi),
                    stamps[c.iso] ? el('p', { class: 'world-stamped-note' }, `🛂 Đã đóng dấu ngày ${stamps[c.iso].split('-').reverse().join('/')}`) : null)),
            el('p', { class: 'world-list-sum' }, c.rich ? `${lessons.length} bài học, học lần lượt từ trên xuống:` : 'Học 2 bài để nhận dấu hộ chiếu:'),
            el('ol', { class: 'world-lessons' }, lessons.map((lesson, index) => {
                const stars = lessonStars(c, lesson.key);
                const open = lessonUnlocked(c, index);
                return el('li', {}, el('button', {
                    type: 'button', class: 'world-lesson' + (index === nextIndex ? ' is-next' : '') + (stars ? ' is-done' : ''), disabled: !open,
                    onclick: () => startLesson(c, lesson.key),
                },
                el('span', { class: 'world-lesson-icon', 'aria-hidden': 'true' }, open ? lesson.icon : '🔒'),
                el('span', { class: 'world-lesson-name' }, `${index + 1}. ${lesson.vi}`),
                el('span', { class: 'world-lesson-stars', 'aria-label': `${stars} trên 3 sao` }, '★'.repeat(stars) + '☆'.repeat(3 - stars))));
            })),
            !c.rich ? el('p', { class: 'world-note' }, `Mẹo: các nước có nhãn “6 bài” (như Việt Nam, Nhật Bản, Pháp…) có thêm bài thành phố, địa danh, ẩm thực, văn hoá.`) : null,
            el('p', { class: 'world-note small' }, `${cap1(withThe(c))} is in ${c.region === 'ANZ' ? 'Oceania' : regionEn}.`),
        );
        const next = panel.querySelector('.world-lesson.is-next') || panel.querySelector('.world-lesson:not(:disabled)');
        if (!flying) next?.focus({ preventScroll: true });
    }

    // --- bài học ---
    const FORMS = {
        country: ['listenFlag', 'flagName', 'scramble', 'tap', 'viName'],
        capital: ['listenText', 'capitalOf', 'countryOf', 'scramble', 'tapCapital'],
        city: ['listenText', 'tapCity', 'meaning', 'gap', 'scramble'],
        other: ['listenPick', 'meaning', 'gap', 'scramble'],
    };
    const formsFor = (item) => FORMS[item.kind] || FORMS.other;
    const lettersOf = (text) => text.replace(/^the /i, '').replace(/[^\p{L}]/gu, '');
    const gapOf = (item) => {
        for (const term of [item.en, item.en.replace(/^the /i, '')]) {
            const index = item.sent.toLowerCase().indexOf(term.toLowerCase());
            if (index >= 0) return { before: item.sent.slice(0, index), after: item.sent.slice(index + term.length), term: item.sent.slice(index, index + term.length) };
        }
        return null;
    };
    const squash = (text) => fold(text.replace(/^the /i, '')).replace(/[^a-z]/g, '');
    // Nghĩa tiếng Việt đã chứa sẵn từ tiếng Anh (vd. "Osaka", "thịt xiên nướng (satay)") thì không dùng làm gợi ý.
    const trivial = (item) => squash(item.vi).includes(squash(item.en));
    const maskVi = (item) => {
        const index = fold(item.sentVi).indexOf(fold(item.vi));
        return index < 0 ? null : item.sentVi.slice(0, index) + '_____' + item.sentVi.slice(index + item.vi.length);
    };
    const formOk = (item, form) => {
        if (form.startsWith('listen')) return canSpeak();
        if ((form === 'meaning' || form === 'viName') && trivial(item)) return false;
        if (form === 'scramble' && trivial(item) && item.kind !== 'country' && item.kind !== 'capital' && !maskVi(item)) return false;
        if (form.startsWith('tap')) return Boolean(G) && (form !== 'tapCity' || item.lat != null);
        if (form === 'scramble') { const n = lettersOf(item.en).length; return n >= 3 && n <= 12 && !/\d/.test(item.en); }
        if (form === 'gap') return Boolean(gapOf(item));
        return true;
    };
    const buildQueue = (items) => {
        const queue = [];
        const perItem = items.length === 1 ? 4 : 2;
        items.forEach((item, i) => {
            const forms = formsFor(item).filter((form) => formOk(item, form));
            const rotated = items.length === 1 ? forms : [...forms.slice(i % forms.length), ...forms.slice(0, i % forms.length)];
            rotated.slice(0, perItem).forEach((form, round) => queue.push({ item, form, round, retry: 0 }));
        });
        queue.sort((a, b) => a.round - b.round);
        return queue;
    };

    function startLesson(c, key) {
        const items = itemsOf(c, key);
        state.lesson = { c, key, items, cardIndex: 0, phase: 'cards', queue: [], asked: 0, total: 0, firstTry: 0, mistakes: 0, points: 0, q: null, used: new Map() };
        state.view = 'lesson';
        if (key === 'c') setPins(items);
        renderCard();
    }
    const lessonHead = () => {
        const L = state.lesson;
        const lesson = LESSONS.find((item) => item.key === L.key);
        return el('div', { class: 'world-lesson-head' },
            el('button', { class: 'world-back', type: 'button', onclick: quitLesson }, '← ' + L.c.vi),
            el('p', { class: 'world-lesson-title' }, el('span', { 'aria-hidden': 'true' }, lesson.icon), ' ', lesson.vi));
    };
    function quitLesson() {
        state.lesson = null; state.tapHandler = null;
        setClues(false);
        renderCountry(false);
        if (G && state.current) flyCamera(state.current.lat - 4, state.current.lon, zoomFor(state.current), 0.8);
    }

    function renderCard() {
        const L = state.lesson;
        setMode('cards');
        const item = L.items[L.cardIndex];
        const last = L.cardIndex === L.items.length - 1;
        showHint('');
        setPinLabels(true);
        if (G && item.lat != null) flyCamera(item.lat - 2, item.lon, 2.0, 0.9);
        const visual = item.flag ? flagEl(item.flag, 'world-flag-xl') : el('span', { class: 'world-card-icon', 'aria-hidden': 'true' }, item.icon);
        const card = el('div', { class: 'world-card' },
            el('p', { class: 'world-card-count' }, `Thẻ ${L.cardIndex + 1}/${L.items.length}`),
            visual,
            el('p', { class: 'world-card-word' }, enText(item.en), speakBtn(item.en)),
            trivial(item) ? null : el('p', { class: 'world-card-vi' }, item.vi),
            el('div', { class: 'world-card-sentence' },
                el('p', {}, enText(item.sent), speakBtn(item.sent, 'Nghe cả câu')),
                el('p', { class: 'world-card-sentence-vi' }, item.sentVi)));
        const nav = el('div', { class: 'world-actions' },
            L.cardIndex > 0 ? el('button', { class: 'button secondary', type: 'button', onclick: () => { L.cardIndex -= 1; renderCard(); } }, '← Thẻ trước') : null,
            el('button', { class: 'button world-next', type: 'button', onclick: () => { if (last) startExercises(); else { L.cardIndex += 1; renderCard(); } } }, last ? 'Làm bài tập →' : 'Thẻ tiếp →'));
        setPanel(lessonHead(), card, nav);
        nav.querySelector('.world-next').focus({ preventScroll: true });
        speak(item.en);
        announce(`${item.en}: ${item.vi}`);
    }

    function startExercises() {
        const L = state.lesson;
        L.phase = 'quiz';
        L.queue = buildQueue(L.items);
        L.total = L.queue.length;
        nextQuestion();
    }

    // Phương án nhiễu: cùng khu vực trước, rồi cùng châu lục, rồi bất kỳ.
    const nearFirst = (c, list, getC = (x) => x) => {
        const same = (fn) => shuffle(list.filter((x) => fn(getC(x))));
        return [...same((o) => o.region === c.region), ...same((o) => o.region !== c.region && o.continent === c.continent), ...same((o) => o.continent !== c.continent)];
    };
    const optionsFrom = (answer, candidates, keyOf, n = 4) => {
        const seen = new Set([keyOf(answer)]);
        const out = [answer];
        for (const cand of candidates) {
            const key = keyOf(cand);
            if (seen.has(key)) continue;
            seen.add(key); out.push(cand);
            if (out.length >= n) break;
        }
        return shuffle(out);
    };
    const countryOptions = (c) => optionsFrom(c, nearFirst(c, countries.filter((o) => o !== c)), (o) => o.iso);
    const textOptions = (item) => {
        const c = item.c;
        let pool;
        if (item.kind === 'capital') pool = nearFirst(c, pools.capital.filter((o) => o.c !== c), (o) => o.c);
        else if (item.kind === 'city') pool = [...shuffle(state.lesson.items.filter((o) => o !== item)), ...shuffle(pools.city.filter((o) => o.c !== c)), ...nearFirst(c, pools.capital.filter((o) => o.c !== c), (o) => o.c)];
        else if (item.kind === 'country') pool = nearFirst(c, countries.filter((o) => o !== c));
        else pool = [...shuffle(state.lesson.items.filter((o) => o !== item)), ...shuffle(pools[item.kind].filter((o) => o.c !== c))];
        return optionsFrom(item, pool, (o) => fold(o.en.replace(/^the /i, '')));
    };

    function nextQuestion() {
        const L = state.lesson;
        state.tapHandler = null;
        if (!L.queue.length) { finishLesson(); return; }
        const q = L.queue.shift();
        L.q = q;
        L.asked += 1;
        // nhớ các kiểu câu đã hỏi cho mỗi mục để câu hỏi lại dùng kiểu khác
        if (!L.used.has(q.item)) L.used.set(q.item, new Set());
        L.used.get(q.item).add(q.form);
        setClues(q.form.startsWith('tap'));
        if (q.form.startsWith('tap')) renderTap(q); else renderQuestion(q);
    }

    const progressBar = () => {
        const L = state.lesson;
        const doneCount = L.asked - 1;
        const total = Math.max(L.total, doneCount + L.queue.length + 1);
        return el('div', { class: 'world-quiz-top' },
            el('span', { class: 'world-quiz-count' }, L.q.retry ? '🔁 Hỏi lại' : `Câu ${Math.min(L.asked, L.total)}/${L.total}`),
            el('span', { class: 'world-quiz-bar', 'aria-hidden': 'true' }, el('span', { style: { width: `${Math.round(doneCount / total * 100)}%` } })),
            el('span', { class: 'world-quiz-points' }, `⭐ ${L.points}`));
    };

    function renderQuestion(q) {
        const L = state.lesson;
        setMode('quiz');
        showHint('');
        setPinLabels(true);
        const item = q.item;
        const c = item.c;
        let label = '', prompt = null, options = [], render = null, answerKey = null, keyOf = null;
        const listen = (text) => el('button', { class: 'world-listen', type: 'button', onclick: () => speak(text), 'aria-label': 'Nghe lại' }, el('span', { 'aria-hidden': 'true' }, '🔊'), ' Nghe lại');
        switch (q.form) {
            case 'listenFlag':
                label = 'Nghe tên nước rồi chọn lá cờ đúng';
                prompt = listen(item.en);
                options = countryOptions(c); keyOf = (o) => o.iso; answerKey = c.iso;
                render = (o, i) => [flagEl(o, 'world-flag-opt', false), el('span', { class: 'sr-only' }, `Lá cờ số ${i + 1}`)];
                break;
            case 'flagName':
                label = 'Đây là cờ của nước nào?';
                prompt = flagEl(c, 'world-flag-q', false);
                options = countryOptions(c); keyOf = (o) => o.iso; answerKey = c.iso;
                render = (o) => [enText(o.en)];
                break;
            case 'viName':
                label = 'Tên tiếng Anh của nước này là gì?';
                prompt = el('span', { class: 'world-q-vi' }, c.vi);
                options = countryOptions(c); keyOf = (o) => o.iso; answerKey = c.iso;
                render = (o) => [enText(o.en)];
                break;
            case 'capitalOf':
                label = `Thủ đô của ${c.vi} là gì?`;
                prompt = el('span', { class: 'world-q-en' }, enText(`What is the capital of ${withThe(c)}?`), speakBtn(`What is the capital of ${withThe(c)}?`));
                options = textOptions(item); keyOf = (o) => fold(o.en); answerKey = fold(item.en);
                render = (o) => [enText(o.en)];
                break;
            case 'countryOf':
                label = `${item.en} là thủ đô của nước nào?`;
                prompt = el('span', { class: 'world-q-en' }, enText(`${item.en} is the capital of …`), speakBtn(item.en));
                options = countryOptions(c); keyOf = (o) => o.iso; answerKey = c.iso;
                render = (o) => [flagEl(o, 'world-flag-sm', false), enText(o.en)];
                break;
            case 'listenText':
                label = 'Nghe rồi chọn từ đúng';
                prompt = listen(item.en);
                options = textOptions(item); keyOf = (o) => fold(o.en); answerKey = fold(item.en);
                render = (o) => [enText(o.en)];
                break;
            case 'listenPick':
                label = 'Nghe rồi chọn hình đúng';
                prompt = listen(item.en);
                options = optionsFrom(item, [...shuffle(L.items.filter((o) => o !== item)), ...shuffle(pools[item.kind].filter((o) => o.c !== c))], (o) => o.icon + '|' + fold(o.vi));
                keyOf = (o) => o.icon + '|' + fold(o.vi); answerKey = keyOf(item);
                render = (o) => [el('span', { class: 'world-opt-icon', 'aria-hidden': 'true' }, o.icon), el('span', {}, o.vi)];
                break;
            case 'meaning':
                label = 'Chọn từ tiếng Anh đúng nghĩa';
                prompt = el('span', { class: 'world-q-vi' }, item.icon ? el('span', { class: 'world-q-icon', 'aria-hidden': 'true' }, item.icon) : null, item.vi);
                options = textOptions(item); keyOf = (o) => fold(o.en.replace(/^the /i, '')); answerKey = keyOf(item);
                render = (o) => [enText(o.en)];
                break;
            case 'gap': {
                const gap = gapOf(item);
                label = 'Chọn từ điền vào chỗ trống';
                prompt = el('span', { class: 'world-q-gap' }, el('span', { lang: 'en' }, gap.before, el('span', { class: 'world-blank' }, '_____'), gap.after), el('span', { class: 'world-q-gap-vi' }, item.sentVi));
                const strip = !/^the /i.test(gap.term);
                options = textOptions(item); keyOf = (o) => fold(o.en.replace(/^the /i, '')); answerKey = keyOf(item);
                render = (o) => [enText(strip ? o.en.replace(/^the /i, '') : o.en)];
                break;
            }
            case 'scramble':
                renderScramble(q);
                return;
            default:
                break;
        }
        const list = el('ol', { class: 'world-options' + (q.form === 'listenFlag' ? ' is-flags' : '') + (q.form === 'listenPick' ? ' is-pics' : '') });
        options.forEach((o, i) => {
            const button = el('button', { class: 'world-option', type: 'button', 'data-key': keyOf(o) },
                el('span', { class: 'world-option-key', 'aria-hidden': 'true' }, String(i + 1)), ...render(o, i));
            button.addEventListener('click', () => {
                const right = keyOf(o) === answerKey;
                list.querySelectorAll('button').forEach((b) => { b.disabled = true; if (b.dataset.key === answerKey) b.classList.add('is-right'); });
                if (!right) button.classList.add('is-wrong');
                answer(right, o);
            });
            list.append(el('li', {}, button));
        });
        setPanel(lessonHead(), progressBar(), el('div', { class: 'world-question' }, el('p', { class: 'world-q-label' }, label), el('div', { class: 'world-q-main' }, prompt)), list, el('div', { class: 'world-feedback', 'data-feedback': '', hidden: true }));
        if (q.form.startsWith('listen')) setTimeout(() => speak(item.en), 250);
        list.querySelector('button')?.focus({ preventScroll: true });
        announce(label);
    }

    function renderScramble(q) {
        const item = q.item;
        const target = item.en.replace(/^the /i, '');
        const letters = [...target].filter((ch) => /\p{L}/u.test(ch)).map((ch) => ch.toUpperCase());
        let tiles = shuffle(letters.map((ch, i) => ({ ch, i })));
        if (tiles.map((t) => t.ch).join('') === letters.join('') && letters.length > 2) tiles = [...tiles.slice(1), tiles[0]];
        const picked = [];
        const slots = el('p', { class: 'world-slots', lang: 'en', 'aria-label': 'Các chữ đã xếp' });
        const tileBox = el('div', { class: 'world-tiles', role: 'group', 'aria-label': 'Các chữ cái' });
        const clue = item.flag ? flagEl(item.flag, 'world-flag-q', false) : el('span', { class: 'world-q-icon', 'aria-hidden': 'true' }, item.icon);
        let clueText = item.vi;
        if (item.kind === 'capital') clueText = `Thủ đô của ${item.c.vi}`;
        else if (item.kind === 'country' && trivial(item)) clueText = `Một nước ở ${REGIONS[item.c.region][0]}`;
        else if (trivial(item)) clueText = maskVi(item) || '';
        const draw = () => {
            slots.replaceChildren();
            let k = 0;
            for (const ch of target) {
                if (!/\p{L}/u.test(ch)) { slots.append(el('span', { class: 'world-slot-gap' }, ch === ' ' ? '' : ch)); continue; }
                const p = picked[k];
                slots.append(el('span', { class: 'world-slot' + (p ? ' is-filled' : '') }, p ? p.ch : ''));
                k += 1;
            }
            tileBox.querySelectorAll('button').forEach((b) => { b.disabled = picked.includes(tiles[Number(b.dataset.i)]) || done; });
        };
        let done = false;
        tiles.forEach((tile, i) => tileBox.append(el('button', { type: 'button', class: 'world-tile', 'data-i': String(i), onclick: () => {
            if (done) return;
            picked.push(tile); draw();
            if (picked.length === letters.length) {
                done = true;
                const right = picked.map((t) => t.ch).join('') === letters.join('');
                slots.classList.add(right ? 'is-right' : 'is-wrong');
                draw();
                undo.disabled = true;
                answer(right, null);
            }
        } }, tile.ch)));
        const undo = el('button', { class: 'world-undo', type: 'button', onclick: () => { if (!done && picked.length) { picked.pop(); draw(); } } }, '⌫ Xoá chữ cuối');
        draw();
        setPanel(lessonHead(), progressBar(),
            el('div', { class: 'world-question' }, el('p', { class: 'world-q-label' }, 'Xếp các chữ cái thành từ tiếng Anh'), el('div', { class: 'world-q-main' }, clue, el('span', { class: 'world-q-vi' + (clueText.length > 30 ? ' is-long' : '') }, clueText))),
            slots, tileBox, el('div', { class: 'world-actions' }, undo), el('div', { class: 'world-feedback', 'data-feedback': '', hidden: true }));
        tileBox.querySelector('button')?.focus({ preventScroll: true });
        announce('Xếp các chữ cái thành từ tiếng Anh: ' + item.vi);
    }

    function renderTap(q) {
        const L = state.lesson;
        const item = q.item;
        const c = item.c;
        setMode('tap');
        let label, main, hint;
        if (q.form === 'tapCity') {
            setPinLabels(false);
            label = `Chạm vào ghim của thành phố ${item.vi} trên quả địa cầu`;
            main = el('span', { class: 'world-q-en' }, enText(item.en), speakBtn(item.en));
            hint = `👆 Chạm vào ghim: ${item.en}`;
            flyCamera(c.lat - 2, c.lon, Math.max(1.6, zoomFor(c) - 0.4), 0.9);
        } else {
            label = q.form === 'tapCapital' ? `Chạm vào nước có thủ đô là ${item.en}` : `Chạm vào ${c.vi} trên quả địa cầu`;
            main = el('span', { class: 'world-q-en' }, enText(item.en), speakBtn(item.en));
            hint = `👆 Chạm vào: ${item.en}`;
            // xoay lệch đi một chút để bạn tự tìm
            const off = 22 + Math.random() * 18;
            const sign = Math.random() < 0.5 ? -1 : 1;
            flyCamera(c.lat * 0.6, c.lon + sign * off, Math.max(2.5, Math.min(fitDist(), zoomFor(c) + 0.8, 3.3)), 1);
        }
        showHint(hint);
        let hinted = false;
        const help = el('button', { class: 'button secondary', type: 'button', onclick: () => {
            hinted = true; help.disabled = true;
            flyCamera(c.lat - 3, c.lon, q.form === 'tapCity' ? 2 : Math.max(2.2, zoomFor(c) + 0.6), 0.9);
            showHint(hint + ' (đã xoay tới gần)');
        } }, '💡 Gợi ý');
        setPanel(lessonHead(), progressBar(),
            el('div', { class: 'world-question' }, el('p', { class: 'world-q-label' }, label), el('div', { class: 'world-q-main' }, main)),
            el('p', { class: 'world-tap-note' }, 'Kéo để xoay, phóng to nếu nước nhỏ quá. Chạm một lần để chọn.'),
            el('div', { class: 'world-actions' }, help),
            el('div', { class: 'world-feedback', 'data-feedback': '', hidden: true }));
        if (isNarrow()) ui.stage.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
        state.tapHandler = (ndc) => {
            let right = false, tapped = null;
            if (q.form === 'tapCity') {
                const pin = pinAt(ndc);
                if (!pin) { showHint(hint + ' · chạm đúng vào ghim màu cam'); return; }
                right = pin.item === item;
                tapped = pin.item;
                pin.head.material = right ? G.pinMats.done : G.pinMats.head;
            } else {
                const at = pickAt(ndc);
                if (!at) return;
                tapped = countryAt(at.lat, at.lon);
                // nước nhỏ khó chạm trúng bằng ngón tay: chạm gần điểm giữa của nước (trên màn hình) cũng tính là đúng
                const target = screenOf(vecOf(G.THREE, c.lat, c.lon));
                const px = (ndc.x + 1) / 2 * ui.canvas.clientWidth, py = (1 - ndc.y) / 2 * ui.canvas.clientHeight;
                const close = target.front && Math.hypot(target.x - px, target.y - py) < 22;
                if (!tapped && !close) { showHint(hint + ' · bạn vừa chạm vào biển'); return; }
                right = tapped === c || close;
                if (right) tapped = c;
            }
            state.tapHandler = null;
            help.disabled = true;
            setClues(false);
            setPinLabels(true);
            if (q.form !== 'tapCity') flyCamera(c.lat - 4, c.lon, zoomFor(c), 0.9);
            answer(right, tapped, hinted);
        };
        announce(label);
    }

    function answer(right, chosen, hinted = false) {
        const L = state.lesson;
        const q = L.q;
        const item = q.item;
        state.tapHandler = null;
        if (right) {
            const gain = q.retry || hinted ? 5 : 10;
            L.points += gain;
            if (!q.retry && !hinted) L.firstTry += 1;
            speak(item.en);
        } else {
            L.mistakes += 1;
            if (q.retry < 2) {
                const used = L.used.get(item) || new Set();
                used.add(q.form); L.used.set(item, used);
                const forms = formsFor(item).filter((form) => formOk(item, form) && form !== q.form);
                const fresh = forms.filter((form) => !used.has(form));
                const form = (fresh.length ? fresh : forms)[0] || q.form;
                L.queue.push({ item, form, round: 9, retry: q.retry + 1 });
            }
        }
        const fb = panel.querySelector('[data-feedback]');
        let wrongNote = null;
        if (!right && chosen) {
            if (chosen.iso) wrongNote = el('p', { class: 'world-fb-note' }, 'Bạn chọn: ', enText(chosen.en), ` (${chosen.vi})`);
            else if (chosen.en && chosen.en !== item.en) wrongNote = el('p', { class: 'world-fb-note' }, 'Bạn chọn: ', enText(chosen.en), chosen.vi ? ` (${chosen.vi})` : '');
        }
        const cont = el('button', { class: 'button world-next', type: 'button', onclick: nextQuestion }, L.queue.length ? 'Câu tiếp →' : 'Xem kết quả →');
        fb.replaceChildren(
            el('p', { class: 'world-fb-title' }, right ? (q.retry || hinted ? '✅ Đúng rồi! +5' : '✅ Chính xác! +10') : '❌ Chưa đúng rồi'),
            wrongNote,
            el('p', { class: 'world-fb-answer' }, item.flag ? flagEl(item.flag, 'world-flag-sm', false) : (item.icon ? el('span', { 'aria-hidden': 'true' }, item.icon) : null), enText(item.en), speakBtn(item.en), el('span', { class: 'world-fb-vi' }, item.vi)),
            !right ? el('p', { class: 'world-fb-note' }, q.retry < 2 ? '🔁 Câu này sẽ được hỏi lại theo kiểu khác.' : 'Ghi nhớ nhé, mình học tiếp!') : null,
            el('div', { class: 'world-actions' }, cont));
        fb.hidden = false;
        fb.classList.toggle('is-right', right);
        fb.classList.toggle('is-wrong', !right);
        showHint(right ? '🎉 Đúng rồi!' : '');
        cont.focus({ preventScroll: true });
        if (isNarrow() || state.lesson.q.form.startsWith('tap')) fb.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
        announce(right ? `Đúng rồi. ${item.en}: ${item.vi}` : `Chưa đúng. Đáp án là ${item.en}: ${item.vi}`);
    }

    function finishLesson() {
        const L = state.lesson;
        const c = L.c;
        const stars = L.mistakes === 0 ? 3 : L.mistakes <= 2 ? 2 : 1;
        const before = lessonStars(c, L.key);
        const wasDone = countryDone(c);
        progress[c.iso] = { ...(progress[c.iso] || {}), [L.key]: Math.max(before, stars) };
        writeJson(PROGRESS_KEY, progress);
        let newStamp = false;
        if (!wasDone && countryDone(c) && !stamps[c.iso]) {
            const d = new Date();
            stamps[c.iso] = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
            writeJson(STAMPS_KEY, stamps);
            newStamp = true;
            setMap(c.iso);
        }
        renderTop();
        const score = Math.max(0, Math.round(L.points));
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'world', score } }));
        state.lesson = null; state.tapHandler = null;
        state.view = 'result';
        setClues(false);
        setPins([]);
        setMode('result');
        showHint('');
        const lessons = lessonsOf(c);
        const index = lessons.findIndex((lesson) => lesson.key === L.key);
        const next = lessons[index + 1];
        const lesson = lessons[index];
        const actions = el('div', { class: 'world-actions' },
            next ? el('button', { class: 'button world-next', type: 'button', onclick: () => startLesson(c, next.key) }, `Bài tiếp: ${next.vi} →`) : null,
            el('button', { class: 'button ' + (next ? 'secondary' : 'world-next'), type: 'button', onclick: () => { state.current = c; renderCountry(false); } }, next ? 'Về danh sách bài' : `Xong ${c.vi}`),
            !next ? el('button', { class: 'button secondary', type: 'button', onclick: () => { state.current = null; setMap(null); if (G) G.flagPin.visible = false; renderBrowse(); } }, '🧭 Bay tới nước khác') : null);
        setPanel(
            el('div', { class: 'world-result' },
                el('p', { class: 'world-result-stars', 'aria-label': `${stars} trên 3 sao` }, [1, 2, 3].map((n) => el('span', { class: n <= stars ? 'is-on' : '' }, '★'))),
                el('p', { class: 'world-result-title' }, stars === 3 ? 'Tuyệt vời!' : stars === 2 ? 'Giỏi lắm!' : 'Hoàn thành!'),
                el('p', {}, `Bài “${lesson.vi}” của ${c.vi}: đúng ngay lần đầu ${L.firstTry}/${L.total} câu · +${score} điểm.`),
                newStamp ? el('div', { class: 'world-stamp-big', role: 'img', 'aria-label': `Dấu hộ chiếu ${c.vi}` },
                    flagEl(c, 'world-flag-sm', false), el('span', { lang: 'en', class: 'world-stamp-name' }, c.en.toUpperCase()), el('span', { class: 'world-stamp-date' }, stamps[c.iso].split('-').reverse().join('.'))) : null,
                newStamp ? el('p', { class: 'world-result-stamp' }, `🛂 Đã đóng dấu hộ chiếu ${c.vi}! Bạn có ${stampCount()}/195 nước.`) : null),
            actions);
        actions.querySelector('button')?.focus({ preventScroll: true });
        announce(`Hoàn thành bài ${lesson.vi}, được ${stars} sao.` + (newStamp ? ` Đã đóng dấu hộ chiếu ${c.vi}.` : ''));
    }

    // --- hộ chiếu ---
    function openPassport() {
        const list = countries.filter((c) => stamps[c.iso]).sort((a, b) => (stamps[a.iso] < stamps[b.iso] ? -1 : 1));
        ui.passportSum.textContent = list.length
            ? `${list.length}/195 nước · ` + CONTINENTS.map((item) => `${item.vi} ${countries.filter((c) => c.continent === item.key && stamps[c.iso]).length}/${countries.filter((c) => c.continent === item.key).length}`).join(' · ')
            : 'Chưa có dấu nào. Học xong các bài của một nước để nhận dấu đầu tiên!';
        ui.stamps.replaceChildren(...list.map((c, i) => el('li', { class: 'world-stamp', style: { '--tilt': `${((i * 37) % 13) - 6}deg` } },
            flagEl(c, 'world-flag-sm'), el('span', { lang: 'en', class: 'world-stamp-name' }, c.en), c.vi !== c.en ? el('span', { class: 'world-stamp-vi' }, c.vi) : null,
            el('span', { class: 'world-stamp-date' }, stamps[c.iso].split('-').reverse().join('.')))));
        ui.passport.hidden = false;
        root.querySelector('[data-close-passport]').focus();
    }
    const closePassport = () => { ui.passport.hidden = true; root.querySelector('[data-open-passport]').focus(); };
    root.querySelector('[data-open-passport]').addEventListener('click', openPassport);
    root.querySelector('[data-close-passport]').addEventListener('click', closePassport);
    ui.passport.addEventListener('click', (event) => { if (event.target === ui.passport) closePassport(); });
    root.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && !ui.passport.hidden) { closePassport(); return; }
        if (screens.play.hidden || !ui.passport.hidden || /^(INPUT|TEXTAREA|SELECT)$/.test(event.target.tagName)) return;
        if (/^[1-4]$/.test(event.key) && !event.ctrlKey && !event.metaKey && !event.altKey) {
            const button = panel.querySelectorAll('.world-option')[Number(event.key) - 1];
            if (button && !button.disabled) { event.preventDefault(); button.click(); }
        }
    });

    // --- toàn màn hình ---
    if (root.requestFullscreen && document.fullscreenEnabled !== false) {
        ui.fullscreen.addEventListener('click', () => {
            if (document.fullscreenElement) document.exitFullscreen?.();
            else root.requestFullscreen().catch(() => {});
        });
        document.addEventListener('fullscreenchange', () => {
            const on = document.fullscreenElement === root;
            ui.fullscreen.setAttribute('aria-label', on ? 'Thoát toàn màn hình' : 'Toàn màn hình');
            ui.fullscreen.textContent = on ? '✕' : '⛶';
            requestAnimationFrame(resize);
        });
    } else {
        ui.fullscreen.hidden = true;
    }

    // ---------- bắt đầu ----------
    let started = false;
    async function start() {
        if (started) return;
        started = true;
        ui.start.disabled = true;
        screens.intro.hidden = true;
        screens.play.hidden = false;
        root.classList.add('is-playing');
        renderTop();
        ui.panel.replaceChildren(el('p', { class: 'world-empty' }, 'Đang chuẩn bị bản đồ…'));
        try {
            const flags = new Promise((resolve) => {
                const img = new Image();
                img.addEventListener('load', () => resolve(img));
                img.addEventListener('error', () => resolve(null));
                img.src = BASE + 'world-flags.webp' + VERSION;
            });
            await Promise.all([loadScript(BASE + 'world-data.js' + VERSION), loadScript(BASE + 'world-content.js' + VERSION)]);
            buildData();
            flagImage = await flags;
        } catch {
            ui.loading.hidden = true;
            ui.panel.replaceChildren(el('p', { class: 'world-empty' }, 'Không tải được dữ liệu bản đồ. Hãy tải lại trang để thử lại nhé.'));
            return;
        }
        try {
            await init3D();
        } catch (error) {
            console.info('Vòng quanh thế giới: không bật được 3D, chuyển sang danh sách.', error?.message || error);
            G = null;
            root.classList.add('is-flat');
            ui.fallback.hidden = false;
            ui.canvas.hidden = true;
            root.querySelector('.world-zoom').hidden = true;
        }
        ui.loading.hidden = true;
        const at = byIso.get(localStorage.getItem(AT_KEY) || '') || byIso.get('vn');
        state.continent = at.continent;
        if (G) {
            G.planeAt = { lat: at.lat, lon: at.lon, heading: 0 };
            G.cam.lat = at.lat - 4; G.cam.lon = at.lon - 40; G.cam.dist = fitDist() * 1.15;
            flyCamera(at.lat - 4, at.lon, fitDist(), 1.6);
            wake();
        }
        renderBrowse();
        announce('Quả địa cầu đã sẵn sàng. Chọn một nước để bay tới.');
    }
    ui.start.addEventListener('click', start);

    // Thử nghiệm tự động: cho phép đọc trạng thái (không ảnh hưởng người chơi).
    root.mceWorld = { state, countries: () => countries, screenOfLatLon: (lat, lon) => (G ? screenOf(vecOf(G.THREE, lat, lon, 1)) : null), pins: () => (G ? G.pins.map((p) => ({ en: p.item.en, ...screenOf(p.top) })) : []), has3D: () => Boolean(G) };

    renderIntro();
    root.hidden = false;
})();
