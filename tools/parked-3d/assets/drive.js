// Lái Xe Tiếng Anh: thị trấn 3D (three.js, dựng hoàn toàn bằng khối cơ bản). Khách chỉ đường bằng tiếng Anh,
// người chơi chọn hướng ở mỗi ngã tư, dừng khi đèn đỏ / biển STOP, chọn lối ra ở vòng xuyến rồi tìm đúng toà nhà.
(() => {
    'use strict';
    const root = document.querySelector('[data-drive]');
    if (!root) return;

    const $ = (selector) => root.querySelector(selector);
    const $$ = (selector) => [...root.querySelectorAll(selector)];
    const canSpeak = Boolean(window.mceSpeech?.supported);
    const speak = (text) => { if (canSpeak && text) window.mceSpeech.speak(text); };
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const STORE = { progress: 'mce.drive.progress', review: 'mce.drive.review', vi: 'mce.drive.vi', seen: 'mce.drive.seen' };
    const load = (key, fallback) => { try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch { return fallback; } };
    const save = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* bộ nhớ bị chặn */ } };
    const esc = (text) => String(text).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    const cap = (text) => text.charAt(0).toUpperCase() + text.slice(1);
    const rand = (n) => Math.floor(Math.random() * n);
    const pick = (list) => list[rand(list.length)];
    const shuffle = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i -= 1) { const j = rand(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

    // ---------------------------------------------------------------- Nội dung học
    const PLACES = {
        bakery: ['bakery', 'tiệm bánh mì', '🥐'], school: ['school', 'trường học', '🏫'], hospital: ['hospital', 'bệnh viện', '🏥'],
        park: ['park', 'công viên', '🌳'], library: ['library', 'thư viện', '📚'], cinema: ['cinema', 'rạp chiếu phim', '🎬'],
        post: ['post office', 'bưu điện', '📮'], supermarket: ['supermarket', 'siêu thị', '🛒'], bank: ['bank', 'ngân hàng', '🏦'],
        police: ['police station', 'đồn cảnh sát', '🚓'], pharmacy: ['pharmacy', 'hiệu thuốc', '💊'], restaurant: ['restaurant', 'nhà hàng', '🍝'],
        zoo: ['zoo', 'sở thú', '🦁'], museum: ['museum', 'bảo tàng', '🏛️'], station: ['train station', 'ga tàu hỏa', '🚆'],
        cafe: ['café', 'quán cà phê', '☕'], bookshop: ['bookshop', 'hiệu sách', '📖'], hotel: ['hotel', 'khách sạn', '🏨'],
        fire: ['fire station', 'trạm cứu hỏa', '🚒'], pool: ['swimming pool', 'bể bơi', '🏊'], toyshop: ['toy shop', 'cửa hàng đồ chơi', '🧸'],
        flowers: ['flower shop', 'cửa hàng hoa', '💐'],
    };
    const PLACE_KEYS = Object.keys(PLACES);
    const ORD = ['first', 'second', 'third'];
    const ORD_VI = ['thứ nhất', 'thứ hai', 'thứ ba'];
    const SIDE_EN = { L: 'left', R: 'right' };
    const SIDE_VI = { L: 'trái', R: 'phải' };

    // Mỗi cụm từ: id → tiếng Anh, tiếng Việt, biểu tượng, lời giải thích.
    function phrase(id) {
        const [kind, a, b] = id.split('-');
        const side = SIDE_EN[a];
        const sideVi = SIDE_VI[a];
        switch (kind) {
            case 'straight': return { en: 'Go straight on.', vi: 'Đi thẳng.', icon: '⬆️', tip: '“Go straight on” là đi thẳng qua ngã tư, không rẽ.' };
            case 'left': return { en: 'Turn left.', vi: 'Rẽ trái.', icon: '⬅️', tip: '“Turn left” là rẽ sang phía tay trái của bạn (tay trái khi ngồi lái).' };
            case 'right': return { en: 'Turn right.', vi: 'Rẽ phải.', icon: '➡️', tip: '“Turn right” là rẽ sang phía tay phải của bạn.' };
            case 'ord': {
                const n = Number(b);
                return {
                    en: `Take the ${ORD[n - 1]} ${side}.`, vi: `Rẽ ${sideVi} ở chỗ rẽ ${ORD_VI[n - 1]}.`, icon: `${n}${a === 'L' ? '⬅️' : '➡️'}`,
                    tip: n === 1 ? `Đếm các chỗ có đường rẽ ${sideVi}: rẽ ngay ở chỗ đầu tiên.`
                        : `Đếm các chỗ có đường rẽ ${sideVi}: đi thẳng qua ${n - 1} chỗ đầu, rẽ ở chỗ ${ORD_VI[n - 1]}. (${ORD.slice(0, n).join(', ')} = ${ORD_VI.slice(0, n).join(', ')})`,
                };
            }
            case 'end': return { en: `At the end of the road, turn ${side}.`, vi: `Đi đến cuối đường rồi rẽ ${sideVi}.`, icon: '⛔', tip: `“At the end of the road” là ở cuối đường, chỗ phía trước hết lối đi. Tới đó thì rẽ ${sideVi}.` };
            case 'lights': return { en: `Turn ${side} at the traffic lights.`, vi: `Đến chỗ đèn giao thông thì rẽ ${sideVi}.`, icon: '🚦', tip: `“Traffic lights” là đèn giao thông. Đi tới ngã tư có đèn rồi mới rẽ ${sideVi}.` };
            case 'atstop': return { en: `Turn ${side} at the stop sign.`, vi: `Đến chỗ biển STOP thì rẽ ${sideVi}.`, icon: '🛑', tip: `“Stop sign” là biển STOP. Tới ngã tư có biển STOP: dừng lại, rồi rẽ ${sideVi}.` };
            case 'ring': {
                const n = Number(a);
                return { en: `At the roundabout, take the ${ORD[n - 1]} exit.`, vi: `Đến vòng xuyến, đi ra ở lối ra ${ORD_VI[n - 1]}.`, icon: `🔄${n}`, tip: `“Exit” là lối ra. Vào vòng xuyến, đi theo chiều xe chạy và đếm lối ra: 1, 2, 3… Ra ở lối ${ORD_VI[n - 1]}.` };
            }
            case 'on': return { en: `It's on your ${side}.`, vi: `Nó ở bên tay ${sideVi} bạn.`, icon: a === 'L' ? '👈' : '👉', tip: `“On your ${side}” là ở phía tay ${sideVi} của bạn.` };
            case 'corner': return { en: "It's on the corner.", vi: 'Nó ở góc đường.', icon: '📐', tip: '“On the corner” là ở góc đường, toà nhà sát ngã tư.' };
            case 'next': return { en: "It's next to the bank.", vi: 'Nó ở cạnh ngân hàng.', icon: '↔️', tip: '“Next to” là ở ngay cạnh, sát bên, cùng một phía đường.' };
            case 'opp': return { en: "It's opposite the park.", vi: 'Nó ở đối diện công viên.', icon: '↕️', tip: '“Opposite” là đối diện: ở phía bên kia đường, ngay trước mặt.' };
            case 'between': return { en: "It's between the café and the hotel.", vi: 'Nó ở giữa quán cà phê và khách sạn.', icon: '⏸️', tip: '“Between A and B” là ở giữa A và B (A một bên, B một bên).' };
            case 'redlight': return { en: 'Stop at the red light.', vi: 'Dừng lại khi đèn đỏ.', icon: '🔴', tip: 'Đèn đỏ thì phải dừng: bấm ✋ Stop (phím cách) trước khi xe tới vạch dừng. Đèn xanh thì đi tiếp.' };
            case 'stopsign': return { en: 'Stop at the stop sign.', vi: 'Dừng lại ở biển STOP.', icon: '🛑', tip: 'Gặp biển STOP luôn phải dừng hẳn ở vạch, kể cả khi đường vắng. Bấm ✋ Stop (phím cách).' };
            case 'noleft': return { en: 'No left turn.', vi: 'Cấm rẽ trái.', icon: '🚫', tip: 'Biển “No left turn” (mũi tên rẽ trái bị gạch đỏ): không được rẽ trái ở ngã tư này.' };
            case 'noentry': return { en: 'No entry.', vi: 'Cấm đi vào.', icon: '⛔', tip: 'Biển “No entry” (tròn đỏ, vạch trắng): không được đi vào đường này.' };
            case 'oneway': return { en: 'One way.', vi: 'Đường một chiều.', icon: '⬆️', tip: '“One way” là đường một chiều: xe chỉ được đi theo hướng mũi tên.' };
            case 'ringahead': return { en: 'Roundabout ahead.', vi: 'Phía trước có vòng xuyến.', icon: '🔄', tip: '“Roundabout” là vòng xuyến, “ahead” là ở phía trước.' };
            default: return { en: id, vi: id, icon: '❓', tip: '' };
        }
    }

    const LEVELS = [
        { name: 'Trái, phải, đi thẳng', icon: '⬆️', min: 2, max: 3, cards: ['straight', 'left', 'right', 'on-L', 'on-R'] },
        { name: 'Chỗ rẽ thứ mấy?', icon: '🔢', min: 3, max: 5, cards: ['ord-L-1', 'ord-R-2', 'ord-L-3', 'end-R', 'corner'] },
        { name: 'Đèn giao thông, biển báo', icon: '🚦', min: 3, max: 5, cards: ['redlight', 'lights-L', 'stopsign', 'atstop-R', 'noleft', 'noentry', 'oneway'] },
        { name: 'Vòng xuyến', icon: '🔄', min: 2, max: 4, ring: true, cards: ['ringahead', 'ring-1', 'ring-2', 'ring-3'] },
        { name: 'Chỉ đường đầy đủ', icon: '🏠', min: 4, max: 6, ring: true, house: true, cards: ['next', 'opp', 'between', 'corner'] },
    ];
    const MISSIONS = 3;
    const PASSENGERS = [
        ['Lily', '👧', '#f2a65a', '#6b3e1f'], ['Mr Brown', '👨‍🦳', '#e8b98f', '#d9d9d9'], ['Grandma Rose', '👵', '#f0c7a0', '#f4f4f4'],
        ['Tom', '👦', '#d9a066', '#3b2416'], ['Dr Lee', '👩‍⚕️', '#f0c7a0', '#1d1d1d'], ['Mai', '👩', '#f0c7a0', '#2a1a12'],
        ['Ben', '🧑', '#c98b5b', '#1d1d1d'], ['Officer Sam', '👮', '#e8b98f', '#2a2a2a'], ['Anna', '👱‍♀️', '#f6d3b3', '#f2c94c'],
    ];
    const HOMES = [
        ['My house', 'Nhà tôi', 'Hello! Can you take me home, please?', 'Chào bạn! Bạn chở tôi về nhà được không?'],
        ["My friend's house", 'Nhà bạn tôi', "Hi! Please take me to my friend's house.", 'Chào bạn! Làm ơn chở tôi tới nhà bạn tôi.'],
        ["My grandma's house", 'Nhà bà tôi', "Hello! I'm visiting my grandma. Can you take me there?", 'Chào bạn! Tôi đi thăm bà. Bạn chở tôi tới đó được không?'],
    ];

    // ---------------------------------------------------------------- Bản đồ thị trấn (5 × 5 ngã tư)
    const S = 44;          // khoảng cách giữa hai ngã tư
    const HALF = 5;        // nửa bề rộng đường
    const LANE = 2.4;      // xe chạy làn bên phải
    const N = 5;
    const LOT = 10.5;      // khoảng cách giữa các lô trong một khối nhà
    const SIDE_OFF = 11.5; // từ tim đường tới tâm lô
    const STOPD = 9.6;     // tâm xe dừng cách tâm ngã tư
    const EXITD = 8.6;
    const RING = '2,2';
    const RING_R = 8.6, RING_OUT = 12.5, RING_IN = 4.8, RING_STOP = 15.1, RING_DELTA = 0.42;
    const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // Bắc, Đông, Nam, Tây
    const jkey = (i, j) => `${i},${j}`;
    const jpos = (i, j) => [(i - 2) * S, (j - 2) * S];
    const inGrid = (i, j) => i >= 0 && j >= 0 && i < N && j < N;
    const right = (d) => (d + 1) % 4;
    const outDir = (d, m) => (m === 'L' ? (d + 3) % 4 : m === 'R' ? (d + 1) % 4 : d);
    const roadExists = (i, j, d) => inGrid(i + DIRS[d][0], j + DIRS[d][1]);
    const segKey = (i, j, d) => { const a = jkey(i, j); const b = jkey(i + DIRS[d][0], j + DIRS[d][1]); return a < b ? `${a}|${b}` : `${b}|${a}`; };
    const LIGHTS = new Set(['1,1', '3,1', '1,3', '3,3', '2,0']);
    const STOPS = new Set(['0,2', '4,2', '2,4']);
    const NO_LEFT = new Set(['1,2,1', '3,2,3', '2,3,0']); // ngã tư + hướng xe đang chạy
    const ONE_WAY = { [segKey(1, 4, 1)]: 1, [segKey(4, 0, 2)]: 2 };
    const oneWayOk = (i, j, d) => { const k = segKey(i, j, d); return !(k in ONE_WAY) || ONE_WAY[k] === d; };
    const stopDist = (i, j) => (jkey(i, j) === RING ? RING_STOP : STOPD);
    const exitDist = (i, j) => (jkey(i, j) === RING ? RING_STOP : EXITD);

    // Lô đất: 16 khối nhà, mỗi khối 8 lô (4 góc + 4 giữa). Bỏ 4 lô góc sát vòng xuyến.
    const lots = [];
    const lotAt = new Map();
    const posKey = (x, z) => `${x.toFixed(1)},${z.toFixed(1)}`;
    (() => {
        let seed = 20261218;
        const rng = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
        for (let bi = 0; bi < 4; bi += 1) {
            for (let bj = 0; bj < 4; bj += 1) {
                const cx = (bi - 1.5) * S;
                const cz = (bj - 1.5) * S;
                for (let u = -1; u <= 1; u += 1) {
                    for (let v = -1; v <= 1; v += 1) {
                        if (u === 0 && v === 0) continue;
                        const x = cx + u * LOT;
                        const z = cz + v * LOT;
                        if (u !== 0 && v !== 0 && Math.hypot(x, z) < 18) continue; // góc sát vòng xuyến
                        const faces = u !== 0 && v !== 0 ? [[0, v], [u, 0]] : [[u, v]];
                        const lot = { id: lots.length, x, z, faces, type: 'house', top: 6, seed: rng() };
                        lots.push(lot);
                        lotAt.set(posKey(x, z), lot);
                    }
                }
            }
        }
        // Mỗi loại địa điểm xuất hiện 2 lần, rải ngẫu nhiên (cố định theo seed), không trùng loại trong cùng khối.
        const order = lots.map((lot) => lot.id).sort((a, b) => lots[a].seed - lots[b].seed);
        const blockOf = (lot) => `${Math.floor((lot.x + 2 * S) / S)},${Math.floor((lot.z + 2 * S) / S)}`;
        const used = new Map();
        let cursor = 0;
        for (let round = 0; round < 2; round += 1) {
            for (const key of PLACE_KEYS) {
                for (let tries = 0; tries < lots.length; tries += 1) {
                    const lot = lots[order[(cursor + tries) % order.length]];
                    const block = blockOf(lot);
                    if (lot.type !== 'house' || used.get(block)?.has(key) || (used.get(block)?.size ?? 0) >= 4) continue;
                    lot.type = key;
                    if (!used.has(block)) used.set(block, new Set());
                    used.get(block).add(key);
                    cursor = (cursor + tries + 7) % order.length;
                    break;
                }
            }
        }
    })();

    // 6 lô hai bên một đoạn đường (đi từ ngã tư i,j theo hướng d): bên trái/phải, vị trí 0–2 theo chiều xe chạy.
    function segmentLots(i, j, d) {
        const [ax, az] = jpos(i, j);
        const f = DIRS[d];
        const r = DIRS[right(d)];
        const mx = ax + f[0] * S / 2;
        const mz = az + f[1] * S / 2;
        const out = [];
        for (const [side, sgn] of [['L', -1], ['R', 1]]) {
            for (let k = -1; k <= 1; k += 1) {
                const lot = lotAt.get(posKey(mx + r[0] * sgn * SIDE_OFF + f[0] * k * LOT, mz + r[1] * sgn * SIDE_OFF + f[1] * k * LOT));
                if (lot) out.push({ lot, side, pos: k + 1 });
            }
        }
        return out;
    }

    // ---------------------------------------------------------------- Sinh lộ trình và lời chỉ đường
    function walk(level) {
        const cfg = LEVELS[level - 1];
        const n = cfg.min + rand(cfg.max - cfg.min + 1);
        const i = rand(N); const j = rand(N); const d = rand(4);
        const pi = i - DIRS[d][0]; const pj = j - DIRS[d][1];
        if (!inGrid(pi, pj) || !oneWayOk(pi, pj, d) || jkey(i, j) === RING || jkey(pi, pj) === RING) return null;
        const visited = new Set([jkey(pi, pj), jkey(i, j)]);
        const decisions = [];
        let ci = i; let cj = j; let cd = d;
        for (let k = 0; k < n; k += 1) {
            const ring = jkey(ci, cj) === RING;
            let options = ring ? [1, 2, 3].map((e) => ({ move: e, out: (cd + e) % 4, kind: 'ring' }))
                : [['L', outDir(cd, 'L')], ['S', cd], ['S', cd], ['R', outDir(cd, 'R')]].map(([move, out]) => ({ move, out, kind: 'junction' }));
            options = options.filter((o) => {
                if (!roadExists(ci, cj, o.out) || !oneWayOk(ci, cj, o.out)) return false;
                if (o.move === 'L' && NO_LEFT.has(`${ci},${cj},${cd}`)) return false;
                const nk = jkey(ci + DIRS[o.out][0], cj + DIRS[o.out][1]);
                if (visited.has(nk)) return false;
                return k === n - 1 || cfg.ring || nk !== RING;
            });
            if (!options.length) return null;
            const o = pick(options);
            decisions.push({ i: ci, j: cj, d: cd, move: o.move, out: o.out, kind: o.kind });
            const ni = ci + DIRS[o.out][0]; const nj = cj + DIRS[o.out][1];
            visited.add(jkey(ni, nj));
            if (k === n - 1) return { start: { i, j, d }, decisions, final: { i: ci, j: cj, d: o.out } };
            ci = ni; cj = nj; cd = o.out;
        }
        return null;
    }

    function buildSteps(route, level) {
        const steps = [];
        let run = [];
        const sideBlocked = (r, m) => {
            const out = outDir(r.d, m);
            return roadExists(r.i, r.j, out) && (!oneWayOk(r.i, r.j, out) || (m === 'L' && NO_LEFT.has(`${r.i},${r.j},${r.d}`)));
        };
        const flush = () => { if (run.length) { steps.push({ ids: ['straight'], decs: run }); run = []; } };
        for (const dec of route.decisions) {
            if (dec.kind === 'ring') { flush(); steps.push({ ids: [`ring-${dec.move}`], decs: [dec] }); continue; }
            if (dec.move === 'S') {
                if (level === 1) steps.push({ ids: ['straight'], decs: [dec] }); else run.push(dec);
                continue;
            }
            const m = dec.move;
            if (level === 1) { steps.push({ ids: [m === 'L' ? 'left' : 'right'], decs: [dec] }); continue; }
            const jk = jkey(dec.i, dec.j);
            let id;
            if (level >= 3 && LIGHTS.has(jk) && !run.some((r) => LIGHTS.has(jkey(r.i, r.j)))) id = `lights-${m}`;
            else if (level >= 3 && STOPS.has(jk) && !run.some((r) => STOPS.has(jkey(r.i, r.j)))) id = `atstop-${m}`;
            else if (!run.length && !roadExists(dec.i, dec.j, dec.d)) id = `end-${m}`;
            else {
                if (run.some((r) => sideBlocked(r, m))) return null;
                const count = run.filter((r) => roadExists(r.i, r.j, outDir(r.d, m))).length + 1;
                if (count > 3) return null;
                id = `ord-${m}-${count}`;
            }
            steps.push({ ids: [id], decs: [...run, dec] });
            run = [];
        }
        flush();
        steps.push({ ids: route.target.ids, decs: [], final: true, en: route.target.en, vi: route.target.vi });
        steps.forEach((step, index) => {
            step.decs.forEach((dec) => { dec.step = index; });
            if (!step.final) Object.assign(step, phrase(step.ids[0]));
        });
        return steps;
    }

    function finalTarget(route, level) {
        const f = route.final;
        const cands = segmentLots(f.i, f.j, f.d);
        if (cands.length < 3) return null;
        const typeCount = (type) => cands.filter((c) => c.lot.type === type).length;
        if (!LEVELS[level - 1].house) {
            const named = cands.filter((c) => c.lot.type !== 'house' && typeCount(c.lot.type) === 1);
            if (!named.length) return null;
            const t = pick(named);
            const [en, vi] = PLACES[t.lot.type];
            const corner = level >= 2 && t.pos !== 1 && Math.random() < 0.5;
            return {
                cands, index: cands.indexOf(t), place: t.lot.type,
                en: corner ? `The ${en} is on the corner, on your ${SIDE_EN[t.side]}.` : `The ${en} is on your ${SIDE_EN[t.side]}.`,
                vi: corner ? `${cap(vi)} ở góc đường, bên tay ${SIDE_VI[t.side]} bạn.` : `${cap(vi)} ở bên tay ${SIDE_VI[t.side]} bạn.`,
                ids: corner ? ['corner', `on-${t.side}`] : [`on-${t.side}`],
                request: [`Hi! Can you take me to the ${en}, please?`, `Chào bạn! Bạn chở tôi tới ${vi} được không?`],
            };
        }
        // Màn 5: một ngôi nhà không có biển tên, tả bằng vị trí so với các toà nhà xung quanh.
        const houses = cands.filter((c) => c.lot.type === 'house');
        const named = (c) => c && c.lot.type !== 'house';
        const near = (c) => cands.filter((o) => o.side === c.side && Math.abs(o.pos - c.pos) === 1);
        const opposite = (c) => cands.find((o) => o.side !== c.side && o.pos === c.pos);
        const options = [];
        for (const t of shuffle(houses)) {
            const clauses = [];
            for (const nb of near(t)) {
                if (!named(nb)) continue;
                const X = nb.lot.type;
                clauses.push({ id: 'next', order: 2, en: `next to the ${PLACES[X][0]}`, vi: `cạnh ${PLACES[X][1]}`, test: (c) => near(c).some((o) => o.lot.type === X) });
            }
            const op = opposite(t);
            if (named(op)) {
                const X = op.lot.type;
                clauses.push({ id: 'opp', order: 3, en: `opposite the ${PLACES[X][0]}`, vi: `đối diện ${PLACES[X][1]}`, test: (c) => opposite(c)?.lot.type === X });
            }
            const nbs = near(t);
            if (t.pos === 1 && nbs.length === 2 && nbs.every(named) && nbs[0].lot.type !== nbs[1].lot.type) {
                const [X, Y] = nbs.map((c) => c.lot.type);
                const pair = [X, Y].sort().join();
                clauses.push({ id: 'between', order: 2, en: `between the ${PLACES[X][0]} and the ${PLACES[Y][0]}`, vi: `giữa ${PLACES[X][1]} và ${PLACES[Y][1]}`,
                    test: (c) => c.pos === 1 && near(c).length === 2 && near(c).map((o) => o.lot.type).sort().join() === pair });
            }
            if (t.pos !== 1) clauses.push({ id: 'corner', order: 1, en: 'on the corner', vi: 'góc đường', test: (c) => c.pos !== 1 });
            clauses.push({ id: `on-${t.side}`, order: 0, en: `on your ${SIDE_EN[t.side]}`, vi: `bên tay ${SIDE_VI[t.side]} bạn`, test: (c) => c.side === t.side });
            const unique = (set) => cands.filter((c) => set.every((cl) => cl.test(c))).length === 1;
            const core = clauses.filter((cl) => ['next', 'opp', 'between'].includes(cl.id));
            core.forEach((cl) => { if (unique([cl])) options.push({ t, set: [cl] }); });
            clauses.forEach((a, ai) => clauses.forEach((b, bi) => {
                if (bi <= ai || (!core.includes(a) && !core.includes(b)) || a.id === b.id) return;
                if (unique([a, b]) && !unique([a]) && !unique([b])) options.push({ t, set: [a, b] });
            }));
        }
        if (!options.length) return null;
        const reviewIds = Object.keys(load(STORE.review, {}));
        const scored = options.map((o) => ({ o, score: Math.random() + o.set.filter((cl) => reviewIds.includes(cl.id)).length * 1.5 + (o.set.length === 2 ? 0.3 : 0) }));
        scored.sort((a, b) => b.score - a.score);
        const { t, set } = scored[0].o;
        const clauses = [...set].sort((a, b) => a.order - b.order);
        const home = pick(HOMES);
        return {
            cands, index: cands.indexOf(t), place: 'house', home,
            en: `${home[0]} is ${clauses.map((cl) => cl.en).join(', ')}.`,
            vi: `${home[1]} ở ${clauses.map((cl) => cl.vi).join(', ')}.`,
            ids: clauses.map((cl) => cl.id),
            request: [home[2], home[3]],
        };
    }

    function makeRoute(level) {
        const review = load(STORE.review, {});
        let best = null;
        let found = 0;
        for (let tries = 0; tries < 4000 && found < 30; tries += 1) {
            const route = walk(level);
            if (!route) continue;
            route.target = finalTarget(route, level);
            if (!route.target) continue;
            const steps = buildSteps(route, level);
            if (!steps || steps.length > 6) continue;
            const ids = steps.flatMap((s) => s.ids);
            const hasRing = route.decisions.some((d) => d.kind === 'ring');
            if (level === 2 && !ids.some((id) => /^ord-.-[23]$/.test(id) || id.startsWith('end-'))) continue;
            if (level === 3 && !route.decisions.some((d) => LIGHTS.has(jkey(d.i, d.j)) || STOPS.has(jkey(d.i, d.j)))) continue;
            if (level === 4 && !hasRing) continue;
            found += 1;
            const score = Math.random() + ids.filter((id) => review[id]).length * 2
                + (level === 3 ? route.decisions.filter((d) => LIGHTS.has(jkey(d.i, d.j)) || STOPS.has(jkey(d.i, d.j))).length * 0.4 : 0);
            if (!best || score > best.score) best = { route, steps, score };
        }
        if (!best) return null;
        const { route, steps } = best;
        route.steps = steps;
        let firstLights = true;
        route.signals = route.decisions.map((dec) => {
            const jk = jkey(dec.i, dec.j);
            if (dec.kind === 'ring') return 'ring';
            if (LIGHTS.has(jk)) {
                if (level < 3) return 'green';
                const red = firstLights || Math.random() < 0.55;
                firstLights = false;
                return red ? 'red' : 'green';
            }
            if (STOPS.has(jk)) return level < 3 ? 'autostop' : 'stop';
            return 'none';
        });
        return route;
    }

    // ---------------------------------------------------------------- Giao diện
    const screens = Object.fromEntries($$('[data-screen]').map((el) => [el.dataset.screen, el]));
    const el = {
        progress: $('[data-progress]'), levels: $('[data-levels]'), cont: $('[data-continue]'), nogl: $('[data-nogl]'),
        cardsKicker: $('[data-cards-kicker]'), cardsTitle: $('[data-cards-title]'), card: $('[data-card]'), cardIcon: $('[data-card-icon]'),
        cardEn: $('[data-card-en]'), cardVi: $('[data-card-vi]'), cardTip: $('[data-card-tip]'), cardCount: $('[data-card-count]'),
        cardPrev: $('[data-card-prev]'), cardNext: $('[data-card-next]'), cardSkip: $('[data-card-skip]'),
        quiz: $('[data-quiz]'), quizLabel: $('[data-quiz-label]'), quizQ: $('[data-quiz-q]'), quizOptions: $('[data-quiz-options]'), quizFeedback: $('[data-quiz-feedback]'),
        view: $('[data-view]'), canvas: $('[data-canvas]'), tags: $('[data-tags]'), stage: $('[data-stage]'),
        hudLevel: $('[data-hud-level]'), hudMistakes: $('[data-hud-mistakes]'), signal: $('[data-signal]'), toast: $('[data-toast]'),
        overlay: $('[data-overlay]'), dialogEmoji: $('[data-dialog-emoji]'), dialogTitle: $('[data-dialog-title]'), dialogBody: $('[data-dialog-body]'), dialogOk: $('[data-dialog-ok]'),
        loading: $('[data-loading]'), nowLabel: $('[data-now-label]'), nowEn: $('[data-now-en]'), nowVi: $('[data-now-vi]'),
        avatar: $('[data-avatar]'), pname: $('[data-pname]'), request: $('[data-request]'), requestVi: $('[data-request-vi]'),
        steps: $('[data-steps]'), place: $('[data-place]'), toggleVi: $('[data-toggle-vi]'), live: $('[data-live]'),
        resultStars: $('[data-result-stars]'), resultTitle: $('[data-result-title]'), resultDetail: $('[data-result-detail]'),
        resultLearned: $('[data-result-learned]'), resultPhrases: $('[data-result-phrases]'), resultReview: $('[data-result-review]'), resultMissed: $('[data-result-missed]'),
        resultNext: $('[data-result-next]'),
    };
    const pads = Object.fromEntries($$('[data-pad]').map((p) => [p.dataset.pad, p]));
    const moveKeys = $$('[data-move]');
    let current = 'intro';
    let showVi = Boolean(load(STORE.vi, false));
    const say = (text) => { el.live.textContent = text; };

    function show(name) {
        current = name;
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
        if (name !== 'play') stopLoop();
    }

    const progress = () => load(STORE.progress, {});
    const starsOf = (level, mission) => Number(progress()[`${level}-${mission}`] || 0);
    const levelStars = (level) => Array.from({ length: MISSIONS }, (_, m) => starsOf(level, m + 1)).reduce((a, b) => a + b, 0);
    const levelDone = (level) => Array.from({ length: MISSIONS }, (_, m) => starsOf(level, m + 1)).every((s) => s > 0);
    const unlocked = (level) => level === 1 || levelDone(level - 1);
    const nextMission = (level) => { for (let m = 1; m <= MISSIONS; m += 1) if (!starsOf(level, m)) return m; return 1; };

    function renderIntro() {
        const total = LEVELS.reduce((sum, _, i) => sum + levelStars(i + 1), 0);
        el.progress.textContent = total ? `Bạn đã có ${total}/${LEVELS.length * MISSIONS * 3} ⭐` : `5 màn, mỗi màn ${MISSIONS} nhiệm vụ. Mỗi nhiệm vụ được tối đa 3 ⭐.`;
        let resume = 1;
        for (let L = 1; L <= LEVELS.length; L += 1) if (unlocked(L) && !levelDone(L)) { resume = L; break; }
        if (LEVELS.every((_, i) => levelDone(i + 1))) resume = LEVELS.length;
        el.cont.dataset.level = String(resume);
        el.cont.textContent = total ? `▶ Chơi tiếp: Màn ${resume} · nhiệm vụ ${nextMission(resume)}` : '▶ Chơi ngay';
        el.levels.replaceChildren(...LEVELS.map((cfg, index) => {
            const L = index + 1;
            const li = document.createElement('li');
            const open = unlocked(L);
            const stars = levelStars(L);
            li.innerHTML = `<button type="button" class="drive-level${open ? '' : ' locked'}" data-level="${L}" ${open ? '' : 'aria-disabled="true"'}>
                <span class="drive-level-icon" aria-hidden="true">${open ? cfg.icon : '🔒'}</span>
                <span class="drive-level-text"><span class="drive-level-name">Màn ${L}: ${esc(cfg.name)}</span>
                <span class="drive-level-stars" aria-label="${stars} trên ${MISSIONS * 3} sao">${'★'.repeat(stars)}<span class="off">${'★'.repeat(MISSIONS * 3 - stars)}</span></span></span></button>`;
            return li;
        }));
    }

    // ---- Thẻ học và câu đố
    const flow = { level: 1, mission: 1, cards: [], index: 0, quiz: [], quizIndex: 0, answered: false, then: null, practice: false, practiceWrong: 0 };

    function startLevel(level, withCards) {
        flow.level = level;
        flow.mission = nextMission(level);
        if (withCards) showCards(level); else preMission();
    }

    function showCards(level) {
        flow.cards = LEVELS[level - 1].cards;
        flow.index = 0;
        el.cardsKicker.textContent = `Màn ${level} · ${LEVELS[level - 1].name}`;
        el.cardsTitle.textContent = 'Học trước các cụm từ của màn này';
        el.card.hidden = false;
        el.quiz.hidden = true;
        el.cardSkip.hidden = false;
        el.cardSkip.textContent = 'Bỏ qua, vào lái luôn';
        show('cards');
        renderCard();
        const seen = load(STORE.seen, []);
        if (!seen.includes(level)) save(STORE.seen, [...seen, level]);
    }

    function renderCard() {
        const id = flow.cards[flow.index];
        const p = phrase(id);
        el.cardIcon.textContent = p.icon;
        el.cardEn.textContent = p.en;
        el.cardVi.textContent = p.vi;
        el.cardTip.textContent = p.tip;
        el.cardCount.textContent = `Thẻ ${flow.index + 1}/${flow.cards.length}`;
        el.cardPrev.hidden = false;
        el.cardPrev.disabled = flow.index === 0;
        el.cardNext.textContent = flow.index === flow.cards.length - 1 ? (gl === false ? 'Làm câu đố →' : '▶ Vào lái') : 'Thẻ tiếp →';
        speak(p.en);
    }

    function reviewQueue() {
        const review = load(STORE.review, {});
        const allowed = new Set(LEVELS.slice(0, flow.level).flatMap((cfg) => cfg.cards));
        const known = (id) => allowed.has(id) || /^(ord|end|lights|atstop|ring|on)-/.test(id) || ['straight', 'left', 'right', 'corner', 'next', 'opp', 'between'].includes(id);
        return Object.entries(review).filter(([id, n]) => n > 0 && known(id)).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
    }

    function startQuiz(ids, label, then) {
        flow.quiz = ids.map((id) => makeQuestion(id));
        flow.quizIndex = 0;
        flow.then = then;
        el.cardsKicker.textContent = `Màn ${flow.level} · nhiệm vụ ${flow.mission}/${MISSIONS}`;
        el.cardsTitle.textContent = label;
        el.card.hidden = true;
        el.quiz.hidden = false;
        el.cardPrev.hidden = true;
        el.cardSkip.hidden = !flow.practice ? false : true;
        el.cardSkip.textContent = 'Bỏ qua câu đố';
        show('cards');
        renderQuestion();
    }

    function makeQuestion(id) {
        const p = phrase(id);
        const family = id.split('-')[0];
        const pool = [...new Set([...LEVELS.flatMap((cfg) => cfg.cards), 'straight', 'left', 'right', 'ord-L-2', 'ord-R-1', 'ord-R-3', 'end-L', 'on-L', 'on-R', 'ring-1', 'ring-2', 'ring-3', 'lights-R', 'atstop-L'])]
            .filter((other) => other !== id && phrase(other).vi !== p.vi);
        const same = shuffle(pool.filter((other) => other.split('-')[0] === family));
        const rest = shuffle(pool.filter((other) => other.split('-')[0] !== family));
        const distractors = [...same, ...rest].slice(0, 2);
        return { id, p, options: shuffle([id, ...distractors]) };
    }

    function renderQuestion() {
        const q = flow.quiz[flow.quizIndex];
        flow.answered = false;
        el.quizLabel.textContent = `Câu ${flow.quizIndex + 1}/${flow.quiz.length} · Câu tiếng Anh này nghĩa là gì?`;
        el.quizQ.textContent = q.p.en;
        el.quizFeedback.textContent = '';
        el.quizFeedback.className = 'drive-quiz-feedback';
        el.quizOptions.replaceChildren(...q.options.map((id, index) => {
            const li = document.createElement('li');
            li.innerHTML = `<button class="drive-option" type="button" data-option="${esc(id)}"><span class="drive-option-key">${'ABC'[index]}</span><span lang="vi">${esc(phrase(id).vi)}</span></button>`;
            return li;
        }));
        el.cardCount.textContent = '';
        el.cardNext.textContent = 'Tiếp →';
        el.cardNext.disabled = true;
        speak(q.p.en);
    }

    function answerQuestion(id) {
        if (flow.answered) return;
        flow.answered = true;
        const q = flow.quiz[flow.quizIndex];
        const right = id === q.id;
        $$('[data-option]').forEach((button) => {
            button.disabled = true;
            if (button.dataset.option === q.id) button.classList.add('right');
            else if (button.dataset.option === id) button.classList.add('wrong');
        });
        el.quizFeedback.className = `drive-quiz-feedback ${right ? 'ok' : 'bad'}`;
        el.quizFeedback.textContent = right ? `✓ Đúng rồi! ${q.p.tip}` : `✗ Chưa đúng. “${q.p.en}” = ${q.p.vi} ${q.p.tip}`;
        const review = load(STORE.review, {});
        if (right) { if (review[q.id]) { review[q.id] -= 1; if (review[q.id] <= 0) delete review[q.id]; } } else { review[q.id] = (review[q.id] || 0) + 1; flow.practiceWrong += 1; }
        if (!flow.practice || !right) save(STORE.review, review);
        el.cardNext.disabled = false;
        el.cardNext.focus({ preventScroll: true });
    }

    function preMission() {
        if (gl === false) {
            flow.practice = true;
            flow.practiceWrong = 0;
            startQuiz(shuffle(LEVELS[flow.level - 1].cards), 'Câu đố cụm từ của màn (bản không có 3D)', practiceResult);
            return;
        }
        const queue = reviewQueue();
        flow.practice = false;
        if (queue.length) startQuiz(queue, 'Ôn lại cụm từ bạn từng nhầm (hỏi theo cách khác)', startMission);
        else startMission();
    }

    function practiceResult() {
        const total = LEVELS[flow.level - 1].cards.length;
        const stars = flow.practiceWrong === 0 ? 3 : flow.practiceWrong <= 2 ? 2 : 1;
        el.resultStars.textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
        el.resultTitle.textContent = 'Xong câu đố!';
        el.resultDetail.textContent = `Đúng ${total - flow.practiceWrong}/${total} câu. Mở trang này trên máy có hỗ trợ 3D để lái xe thật trong thị trấn nhé.`;
        el.resultLearned.hidden = true;
        el.resultReview.hidden = true;
        el.resultNext.hidden = flow.level >= LEVELS.length;
        el.resultNext.textContent = 'Màn tiếp →';
        el.resultNext.dataset.action = 'level';
        show('result');
    }

    el.cardPrev.addEventListener('click', () => { if (flow.index > 0) { flow.index -= 1; renderCard(); } });
    el.cardNext.addEventListener('click', () => {
        if (!el.quiz.hidden) {
            if (!flow.answered) return;
            if (flow.quizIndex < flow.quiz.length - 1) { flow.quizIndex += 1; renderQuestion(); } else flow.then?.();
            return;
        }
        if (flow.index < flow.cards.length - 1) { flow.index += 1; renderCard(); } else preMission();
    });
    el.cardSkip.addEventListener('click', () => { if (!el.quiz.hidden) flow.then?.(); else preMission(); });
    el.quizOptions.addEventListener('click', (event) => { const b = event.target.closest('[data-option]'); if (b) answerQuestion(b.dataset.option); });
    $('[data-card-speak]').addEventListener('click', () => speak(el.cardEn.textContent));
    $('[data-quiz-speak]').addEventListener('click', () => speak(el.quizQ.textContent));
    el.levels.addEventListener('click', (event) => {
        const b = event.target.closest('[data-level]');
        if (!b) return;
        const L = Number(b.dataset.level);
        if (!unlocked(L)) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); say(`Màn ${L} còn khoá: hoàn thành màn ${L - 1} trước nhé.`); b.title = `Hoàn thành màn ${L - 1} để mở`; return; }
        startLevel(L, true);
    });
    el.cont.addEventListener('click', () => {
        const L = Number(el.cont.dataset.level || 1);
        startLevel(L, !load(STORE.seen, []).includes(L));
    });
    root.addEventListener('click', (event) => { const b = event.target.closest('[data-say]'); if (b) speak(b.dataset.say); });

    // ---------------------------------------------------------------- Trạng thái nhiệm vụ
    const game = { route: null, passenger: null, decIdx: 0, mistakes: 0, missed: new Set(), phase: 'idle', stepIdx: -1 };
    let ap = null;   // ngã tư sắp tới
    let ring = null; // đang trong vòng xuyến
    let pendingMistake = null;
    const CRUISE = 11, TURNV = 6.5, RINGV = 7, ACC = 6, BRAKE = 11;

    function renderPanel() {
        const { route, passenger } = game;
        el.avatar.textContent = passenger[1];
        el.pname.textContent = passenger[0];
        el.request.textContent = route.target.request[0];
        el.requestVi.textContent = route.target.request[1];
        el.steps.replaceChildren(...route.steps.map((step, index) => {
            const li = document.createElement('li');
            li.dataset.step = String(index);
            li.innerHTML = `<span class="drive-step-n" aria-hidden="true">${step.final ? '📍' : index + 1}</span>
                <span class="drive-step-text"><span lang="en">${esc(step.en)}</span><span class="drive-step-vi" lang="vi">${esc(step.vi)}</span></span>
                <button class="drive-speak small" type="button" data-say="${esc(step.en)}" aria-label="Nghe: ${esc(step.en)}">🔊</button>`;
            return li;
        }));
        const t = route.target;
        if (t.place === 'house') {
            el.place.innerHTML = `<span aria-hidden="true">🏠</span> <span lang="en">${esc(t.home[0].toLowerCase())}</span> = ${esc(t.home[1].toLowerCase())} <span class="subtle">(nhà không có biển tên: tìm theo vị trí)</span>`;
        } else {
            const [en, vi, icon] = PLACES[t.place];
            el.place.innerHTML = `<span aria-hidden="true">${icon}</span> <span lang="en">the ${esc(en)}</span> = ${esc(vi)} <button class="drive-speak small" type="button" data-say="the ${esc(en)}" aria-label="Nghe: the ${esc(en)}">🔊</button>`;
        }
        el.place.hidden = false;
        applyVi();
    }

    function applyVi() {
        root.classList.toggle('show-vi', showVi);
        el.toggleVi.setAttribute('aria-pressed', String(showVi));
        el.toggleVi.textContent = showVi ? '💬 Ẩn tiếng Việt' : '💬 Hiện tiếng Việt';
        el.requestVi.hidden = !showVi;
        el.nowVi.hidden = !showVi || !el.nowVi.textContent;
    }
    el.toggleVi.addEventListener('click', () => { showVi = !showVi; save(STORE.vi, showVi); applyVi(); });

    function setStep(index) {
        if (!game.route) return;
        const steps = game.route.steps;
        game.stepIdx = index;
        $$('[data-step]').forEach((li) => {
            const i = Number(li.dataset.step);
            li.classList.toggle('current', i === index);
            li.classList.toggle('done', i < index);
        });
        const step = steps[index];
        el.nowLabel.textContent = step.final ? 'Tới nơi rồi! Khách nói' : `Bước ${index + 1}/${steps.length - 1}`;
        el.nowEn.textContent = step.en;
        el.nowVi.textContent = step.vi;
        applyVi();
        say(step.en);
    }

    function updateHud() {
        el.hudLevel.textContent = `Màn ${flow.level} · nhiệm vụ ${flow.mission}/${MISSIONS}`;
        el.hudMistakes.textContent = game.mistakes ? `❌ ${game.mistakes} lỗi` : '✨ 0 lỗi';
    }

    let toastTimer = 0;
    function toast(text, ms = 2200) {
        el.toast.textContent = text;
        el.toast.hidden = false;
        toastTimer = ms / 1000;
    }

    function showPad(name) {
        Object.entries(pads).forEach(([key, pad]) => { pad.hidden = key !== name; });
    }

    function updatePad() {
        moveKeys.forEach((key) => {
            const m = key.dataset.move;
            key.classList.toggle('chosen', Boolean(ap && ap.choice === m && !ap.committed));
            const na = Boolean(ap && !ap.committed && ap.dec.kind !== 'ring' && !roadExists(ap.dec.i, ap.dec.j, outDir(ap.dec.d, m)));
            key.classList.toggle('na', na);
        });
        $('[data-stop]').classList.toggle('chosen', Boolean(ap && ap.stopPressed && !ap.released && !ap.auto));
        const ringFlag = ring ? ring.flag : ap?.dec.kind === 'ring' ? Boolean(ap.ringFlag) : null;
        $$('[data-ring]').forEach((key) => key.classList.toggle('chosen', ringFlag !== null && (key.dataset.ring === 'exit') === ringFlag));
    }

    async function startMission() {
        const route = makeRoute(flow.level);
        if (!route) { toast('Không tạo được lộ trình, thử lại nhé.'); return; }
        game.route = route;
        game.passenger = pick(PASSENGERS);
        game.decIdx = 0;
        game.mistakes = 0;
        game.missed = new Set();
        game.phase = 'loading';
        pendingMistake = null;
        ring = null;
        show('play');
        el.overlay.hidden = true;
        renderPanel();
        updateHud();
        setStep(0);
        el.nowLabel.textContent = 'Khách vừa lên xe';
        el.nowEn.textContent = route.target.request[0];
        el.nowVi.textContent = route.target.request[1];
        applyVi();
        showPad('go');
        el.loading.hidden = false;
        const ok = await ensure3D();
        el.loading.hidden = true;
        if (!ok) { gl = false; el.nogl.hidden = false; preMission(); return; }
        placeCarAtStart();
        game.phase = 'ready';
        startLoop();
        speak(`${route.target.request[0]} ${route.steps.map((s) => s.en).join(' ')}`);
        $('[data-go]').focus({ preventScroll: true });
    }

    function go() {
        if (game.phase !== 'ready') return;
        game.phase = 'drive';
        showPad(game.route.decisions[0].kind === 'ring' ? 'ring' : 'turn');
        setStep(game.route.decisions[0].step);
        updatePad();
    }

    // ---------------------------------------------------------------- 3D
    let gl = null; // null = chưa thử, false = không có WebGL
    let T = null;
    let W = null; // thế giới 3D
    const path = { x: [], z: [], lim: [], cum: [] };
    const car = { s: 0, v: 0, yaw: 0, x: 0, z: 0, spin: 0 };

    function webglOk() {
        try { const c = document.createElement('canvas'); return Boolean(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
    }

    async function ensure3D() {
        if (W) return true;
        if (gl === false || !webglOk()) return false;
        try {
            T = await import('/assets/spage/games/three.module.min.js');
            await Promise.race([document.fonts?.load?.('900 40px "Baloo 2"'), new Promise((r) => setTimeout(r, 1200))]).catch(() => {});
            W = buildWorld();
            gl = true;
            return true;
        } catch (error) {
            console.warn('drive: 3D unavailable', error);
            return false;
        }
    }

    // --- Đường đi của xe: một polyline dài dần
    function pReset(x, z) { path.x = [x]; path.z = [z]; path.lim = [CRUISE]; path.cum = [0]; }
    function pAdd(x, z, lim = CRUISE) {
        const n = path.x.length - 1;
        const d = Math.hypot(x - path.x[n], z - path.z[n]);
        if (d < 0.01) return;
        path.x.push(x); path.z.push(z); path.lim.push(lim); path.cum.push(path.cum[n] + d);
    }
    const pEnd = () => path.cum[path.cum.length - 1];
    const pLast = () => [path.x[path.x.length - 1], path.z[path.z.length - 1]];
    function pBez(p1, t1, lim) {
        const p0 = pLast();
        const n = path.x.length - 1;
        const t0 = n > 0 ? norm2(path.x[n] - path.x[n - 1], path.z[n] - path.z[n - 1]) : t1;
        const a = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) * 0.42;
        const c0 = [p0[0] + t0[0] * a, p0[1] + t0[1] * a];
        const c1 = [p1[0] - t1[0] * a, p1[1] - t1[1] * a];
        for (let k = 1; k <= 18; k += 1) {
            const t = k / 18; const u = 1 - t;
            pAdd(u * u * u * p0[0] + 3 * u * u * t * c0[0] + 3 * u * t * t * c1[0] + t * t * t * p1[0],
                u * u * u * p0[1] + 3 * u * u * t * c0[1] + 3 * u * t * t * c1[1] + t * t * t * p1[1], lim);
        }
    }
    function pArc(a0, a1, lim) {
        const steps = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.1));
        for (let k = 1; k <= steps; k += 1) { const a = a0 + (a1 - a0) * k / steps; pAdd(Math.cos(a) * RING_R, Math.sin(a) * RING_R, lim); }
    }
    function norm2(x, z) { const l = Math.hypot(x, z) || 1; return [x / l, z / l]; }
    function pAt(s) {
        const cum = path.cum;
        let lo = 0; let hi = cum.length - 1;
        if (s >= cum[hi]) { lo = Math.max(0, hi - 1); } else {
            while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] <= s) lo = mid; else hi = mid; }
        }
        const i1 = Math.min(lo + 1, cum.length - 1);
        const span = cum[i1] - cum[lo] || 1;
        const t = Math.min(1, Math.max(0, (s - cum[lo]) / span));
        return { x: path.x[lo] + (path.x[i1] - path.x[lo]) * t, z: path.z[lo] + (path.z[i1] - path.z[lo]) * t, hx: path.x[i1] - path.x[lo], hz: path.z[i1] - path.z[lo], lim: path.lim[i1] };
    }

    const stopLine = (dec) => {
        const [jx, jz] = jpos(dec.i, dec.j); const f = DIRS[dec.d]; const r = DIRS[right(dec.d)]; const sd = stopDist(dec.i, dec.j);
        return [jx - f[0] * sd + r[0] * LANE, jz - f[1] * sd + r[1] * LANE];
    };

    function setupApproach() {
        const dec = game.route.decisions[game.decIdx];
        const sig = game.route.signals[game.decIdx];
        ap = { dec, sig, stopS: pEnd(), choice: null, committed: false, stopPressed: sig === 'autostop', auto: sig === 'autostop', stopped: false, released: !['red', 'stop', 'autostop'].includes(sig), wait: 0, warned: false };
        const jk = jkey(dec.i, dec.j);
        if (LIGHTS.has(jk)) setJunctionLights(jk, dec.d, sig !== 'red');
        if (game.phase !== 'ready' && game.phase !== 'loading') showPad(dec.kind === 'ring' ? 'ring' : 'turn');
        updatePad();
    }

    function placeCarAtStart() {
        const route = game.route;
        const first = route.decisions[0];
        const sl = stopLine(first);
        const f = DIRS[first.d];
        const back = S - stopDist(first.i, first.j) - EXITD - 6;
        pReset(sl[0] - f[0] * back, sl[1] - f[1] * back);
        pAdd(sl[0], sl[1]);
        car.s = 0; car.v = 0;
        resetLights();
        setupApproach();
        poseCar(true);
        snapCamera();
        W.passenger.visible = false;
        W.target.visible = false;
        W.carGroup.visible = true;
        setTags([]);
    }

    function resetToJunction() {
        const dec = game.route.decisions[game.decIdx];
        const sl = stopLine(dec);
        const f = DIRS[dec.d];
        const back = Math.min(20, S - stopDist(dec.i, dec.j) - EXITD - 2);
        pReset(sl[0] - f[0] * back, sl[1] - f[1] * back);
        pAdd(sl[0], sl[1]);
        car.s = 0; car.v = 0;
        ring = null;
        pendingMistake = null;
        setupApproach();
        poseCar(true);
        snapCamera();
        setTags([]);
        game.phase = 'drive';
        showPad(dec.kind === 'ring' ? 'ring' : 'turn');
        setStep(dec.step);
        speak(game.route.steps[dec.step].en);
    }

    function choose(m) {
        if (game.phase === 'ready') { go(); }
        if (game.phase !== 'drive' || !ap || ap.committed) return;
        if (ap.dec.kind === 'ring') {
            if (m === 'L') toast('🔄 Ở vòng xuyến, xe luôn đi vòng rồi ra ở một lối ra.');
            else ringExit(m === 'R');
            return;
        }
        if (!roadExists(ap.dec.i, ap.dec.j, outDir(ap.dec.d, m))) { toast(m === 'S' ? 'Phía trước hết đường rồi!' : `Ở ngã tư này không có đường bên ${SIDE_VI[m]}.`); return; }
        ap.choice = m;
        updatePad();
    }

    function pressStop() {
        if (game.phase === 'ready') { toast('Bấm ▶ Xuất phát trước đã.'); return; }
        if (game.phase !== 'drive' || !ap) return;
        if (ap.released || ap.auto) {
            toast(ap.dec.kind === 'ring' ? 'Vòng xuyến không có đèn: cứ đi tiếp.' : LIGHTS.has(jkey(ap.dec.i, ap.dec.j)) ? '🟢 Đèn xanh: không cần dừng, cứ đi tiếp!' : 'Đường trống, không có đèn đỏ hay biển STOP: cứ đi tiếp!');
            return;
        }
        if (!ap.stopPressed) { ap.stopPressed = true; toast(ap.sig === 'red' ? '✋ Dừng lại chờ đèn xanh. Giỏi lắm!' : '✋ Dừng lại ở biển STOP. Giỏi lắm!', 1800); }
        updatePad();
    }

    function commitTurn() {
        const dec = ap.dec;
        const m = ap.choice;
        ap.committed = true;
        const out = outDir(dec.d, m);
        const [jx, jz] = jpos(dec.i, dec.j);
        const f2 = DIRS[out]; const r2 = DIRS[right(out)];
        const ed = EXITD;
        const ep = [jx + f2[0] * ed + r2[0] * LANE, jz + f2[1] * ed + r2[1] * LANE];
        if (m === 'S') pAdd(ep[0], ep[1], CRUISE); else pBez(ep, f2, TURNV);
        const forbidden = m === 'L' && NO_LEFT.has(`${dec.i},${dec.j},${dec.d}`) ? 'noleft' : !oneWayOk(dec.i, dec.j, out) ? 'noentry' : null;
        if (forbidden || m !== dec.move) {
            const at = pEnd() + 4;
            pAdd(ep[0] + f2[0] * 14, ep[1] + f2[1] * 14, CRUISE * 0.7);
            pendingMistake = { at, kind: forbidden || 'turn', chosen: m };
            game.phase = 'wrong';
            updatePad();
            return;
        }
        advance();
    }

    function advance() {
        game.decIdx += 1;
        const decs = game.route.decisions;
        if (game.decIdx < decs.length) {
            const next = decs[game.decIdx];
            const sl = stopLine(next);
            pAdd(sl[0], sl[1], CRUISE);
            setupApproach();
            setStep(next.step);
            if (game.route.steps[next.step] !== game.route.steps[decs[game.decIdx - 1].step]) speak(game.route.steps[next.step].en);
            else toast('✓ Đúng rồi! Tiếp tục…', 1300);
        } else {
            const f = game.route.final;
            const [ax, az] = jpos(f.i, f.j);
            const d = DIRS[f.d]; const r = DIRS[right(f.d)];
            pAdd(ax + d[0] * S / 2 + r[0] * LANE, az + d[1] * S / 2 + r[1] * LANE, CRUISE * 0.8);
            ap = null;
            game.phase = 'arrive';
            setStep(game.route.steps.length - 1);
            speak(game.route.steps[game.route.steps.length - 1].en);
        }
        updatePad();
    }

    const ringAngle = (k) => ring.phi0 - k * Math.PI / 2 + RING_DELTA;
    function commitRing() {
        const dec = ap.dec;
        ap.committed = true;
        const f = DIRS[dec.d];
        const phi0 = Math.atan2(-f[1], -f[0]);
        const thIn = phi0 - RING_DELTA;
        pBez([Math.cos(thIn) * RING_R, Math.sin(thIn) * RING_R], [Math.sin(thIn), -Math.cos(thIn)], RINGV);
        ring = { phi0, exitNo: 1, flag: Boolean(ap.ringFlag), dec, th: thIn };
        pArc(thIn, ringAngle(1), RINGV);
        ring.th = ringAngle(1);
        game.phase = 'ring';
        showPad('ring');
        ringTags();
        updatePad();
        toast('🔄 Vào vòng xuyến! Đếm lối ra rồi bấm “Ra ở lối này”.', 2600);
    }

    function ringTags() {
        const list = [1, 2, 3].map((k) => {
            const e = (ring.dec.d + k) % 4;
            const span = document.createElement('span');
            span.className = `drive-tag exit${k === ring.exitNo ? ' next' : ''}${k < ring.exitNo ? ' past' : ''}`;
            span.textContent = `${k}`;
            span.setAttribute('aria-hidden', 'true');
            return { el: span, x: DIRS[e][0] * 16 + DIRS[right(e)][0] * 5.5, y: 2.6, z: DIRS[e][1] * 16 + DIRS[right(e)][1] * 5.5 };
        });
        setTags(list);
    }

    function ringTick() {
        if (pEnd() - car.s > 4.5) return;
        const k = ring.exitNo;
        if (ring.flag) {
            const e = (ring.dec.d + k) % 4;
            const ep = [DIRS[e][0] * RING_STOP + DIRS[right(e)][0] * LANE, DIRS[e][1] * RING_STOP + DIRS[right(e)][1] * LANE];
            pBez(ep, DIRS[e], RINGV);
            setTags([]);
            showPad('turn');
            const dec = ring.dec;
            ring = null;
            if (k !== dec.move) {
                const at = pEnd() + 3;
                pAdd(ep[0] + DIRS[e][0] * 14, ep[1] + DIRS[e][1] * 14, CRUISE * 0.7);
                pendingMistake = { at, kind: 'ring', chosen: k };
                game.phase = 'wrong';
                return;
            }
            game.phase = 'drive';
            advance();
            return;
        }
        if (k === ring.dec.move) { showMistake({ kind: 'ringmiss', chosen: k }); return; }
        ring.exitNo += 1;
        const th = ringAngle(ring.exitNo);
        pArc(ring.th, th, RINGV);
        ring.th = th;
        ringTags();
        updatePad();
    }

    function ringExit(flag) {
        if (game.phase === 'drive' && ap && ap.dec.kind === 'ring' && !ap.committed) { ap.ringFlag = flag; updatePad(); return; }
        if (game.phase !== 'ring' || !ring) return;
        ring.flag = flag;
        updatePad();
        if (flag) say(`Sẽ ra ở lối ra số ${ring.exitNo}`);
    }

    // ---- Lỗi
    const MOVE_VI = { L: 'rẽ trái', R: 'rẽ phải', S: 'đi thẳng' };
    function showMistake(info) {
        game.phase = 'mistake';
        game.mistakes += 1;
        updateHud();
        car.v = 0;
        const route = game.route;
        const dec = route.decisions[game.decIdx];
        const step = info.kind === 'pick' ? route.steps[route.steps.length - 1] : route.steps[dec.step];
        let what;
        let extra = [];
        let emoji = '🙈';
        let title = 'Ối, chưa đúng đường!';
        switch (info.kind) {
            case 'turn': what = `Bạn đã <b>${MOVE_VI[info.chosen]}</b>, nhưng khách nói:`; break;
            case 'noleft': what = 'Ở ngã tư này có biển <b lang="en">No left turn</b>: cấm rẽ trái! Khách nói:'; extra = ['noleft']; emoji = '🚫'; title = 'Cấm rẽ trái!'; break;
            case 'noentry': what = 'Đường đó có biển <b lang="en">No entry</b>: đường một chiều, cấm đi vào! Khách nói:'; extra = ['noentry']; emoji = '⛔'; title = 'Cấm đi vào!'; break;
            case 'redlight': what = 'Đèn đỏ mà xe chưa dừng! Hãy bấm ✋ Stop (phím cách) trước vạch dừng.'; extra = ['redlight']; emoji = '🚦'; title = 'Vượt đèn đỏ!'; break;
            case 'stopsign': what = 'Có biển STOP mà xe chưa dừng! Hãy bấm ✋ Stop (phím cách) trước vạch dừng.'; extra = ['stopsign']; emoji = '🛑'; title = 'Phải dừng ở biển STOP!'; break;
            case 'ring': what = `Bạn ra ở <b>lối ra thứ ${info.chosen}</b>, nhưng khách nói:`; emoji = '🔄'; title = 'Nhầm lối ra rồi!'; break;
            case 'ringmiss': what = `Xe vừa đi qua <b>lối ra thứ ${info.chosen}</b> mà bạn chưa bấm “Ra ở lối này”. Khách nói:`; emoji = '🔄'; title = 'Lỡ mất lối ra!'; break;
            case 'pick': {
                const lot = route.target.cands[info.chosen].lot;
                what = lot.type === 'house' ? 'Bạn chọn một ngôi nhà khác. Khách nói:' : `Bạn chọn <b lang="en">the ${esc(PLACES[lot.type][0])}</b> (${esc(PLACES[lot.type][1])}). Khách nói:`;
                emoji = '🤔'; title = 'Chưa đúng toà nhà!';
                break;
            }
            default: what = 'Khách nói:';
        }
        const rule = extra.length && ['redlight', 'stopsign'].includes(extra[0]);
        const ids = rule ? extra : [...extra, ...step.ids];
        ids.forEach((id) => game.missed.add(id));
        const review = load(STORE.review, {});
        ids.forEach((id) => { review[id] = (review[id] || 0) + 1; });
        save(STORE.review, review);
        const main = rule ? phrase(extra[0]) : step;
        const tips = [...new Set(ids)].map((id) => {
            const p = phrase(id);
            return `<li><span lang="en"><b>${esc(['next', 'opp', 'between'].includes(id) ? termOf(id) : p.en)}</b></span> ${esc(p.tip)}</li>`;
        }).join('');
        el.dialogEmoji.textContent = emoji;
        el.dialogTitle.textContent = title;
        el.dialogBody.innerHTML = `<p>${what}</p>
            <p class="drive-dialog-phrase"><span lang="en">${esc(main.en)}</span> <button class="drive-speak small" type="button" data-say="${esc(main.en)}" aria-label="Nghe lại">🔊</button></p>
            <p class="drive-dialog-vi" lang="vi">= ${esc(main.vi)}</p><ul class="drive-dialog-tips">${tips}</ul>`;
        el.dialogOk.textContent = info.kind === 'pick' ? '↺ Chọn lại' : '↺ Quay lại ngã tư, thử lại';
        el.overlay.hidden = false;
        el.overlay.dataset.kind = info.kind;
        speak(main.en);
        el.dialogOk.focus({ preventScroll: true });
        say(`${title} ${main.en}`);
    }
    const termOf = (id) => ({ next: 'next to', opp: 'opposite', between: 'between … and …' }[id]);

    el.dialogOk.addEventListener('click', () => {
        el.overlay.hidden = true;
        if (el.overlay.dataset.kind === 'pick') { game.phase = 'pick'; return; }
        resetToJunction();
    });

    // ---- Chọn toà nhà
    function startPick() {
        game.phase = 'pick';
        showPad('pick');
        const t = game.route.target;
        setTags(t.cands.map((c, index) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'drive-tag pick';
            b.innerHTML = c.lot.type === 'house' ? `${index + 1}` : `${index + 1}<small lang="en">${esc(PLACES[c.lot.type][0])}</small>`;
            const label = c.lot.type === 'house' ? 'một ngôi nhà' : `the ${PLACES[c.lot.type][0]}`;
            b.setAttribute('aria-label', `Toà nhà số ${index + 1}: ${label}, bên ${SIDE_VI[c.side]}`);
            b.dataset.pick = String(index);
            b.addEventListener('mousedown', (event) => event.preventDefault());
            return { el: b, x: c.lot.x, y: c.lot.top + 1.6, z: c.lot.z };
        }));
        say('Tới nơi. Chọn toà nhà khách cần đến.');
    }

    function handlePick(index) {
        if (game.phase !== 'pick') return;
        const t = game.route.target;
        if (!t.cands[index]) return;
        const tagEl = tagList[index]?.el;
        if (index !== t.index) {
            tagEl?.classList.add('wrong');
            showMistake({ kind: 'pick', chosen: index });
            return;
        }
        tagEl?.classList.add('right');
        succeed();
    }

    function succeed() {
        game.phase = 'done';
        const t = game.route.target;
        const lot = t.cands[t.index].lot;
        W.target.position.set(lot.x, 0.4, lot.z);
        W.target.visible = true;
        W.passenger.visible = true;
        const side = DIRS[right(game.route.final.d)];
        const sgn = t.cands[t.index].side === 'R' ? 1 : -1;
        W.walk = { t: 0, from: [car.x + side[0] * sgn * 1.6, car.z + side[1] * sgn * 1.6], to: [lot.x - (lot.x - car.x) * 0.45, lot.z - (lot.z - car.z) * 0.45] };
        confetti();
        speak('Thank you! Here we are.');
        toast('🎉 Đúng rồi! Cảm ơn bác tài!', 2000);
        timers.push({ t: reduceMotion ? 1.2 : 2.2, fn: finishMission });
    }

    function confetti() {
        if (reduceMotion) return;
        const colors = ['#f5823b', '#f9d64b', '#2864dc', '#2fb36b', '#e84f8a'];
        for (let k = 0; k < 36; k += 1) {
            const bit = document.createElement('span');
            bit.className = 'drive-confetti';
            bit.style.left = `${10 + Math.random() * 80}%`;
            bit.style.background = colors[k % colors.length];
            bit.style.animationDelay = `${Math.random() * 0.4}s`;
            bit.style.setProperty('--dx', `${(Math.random() - 0.5) * 160}px`);
            bit.style.setProperty('--rot', `${Math.random() * 720 - 360}deg`);
            el.view.append(bit);
            setTimeout(() => bit.remove(), 2600);
        }
    }

    function finishMission() {
        const L = flow.level; const M = flow.mission;
        const stars = game.mistakes === 0 ? 3 : game.mistakes <= 2 ? 2 : 1;
        const prog = progress();
        prog[`${L}-${M}`] = Math.max(Number(prog[`${L}-${M}`] || 0), stars);
        save(STORE.progress, prog);
        const review = load(STORE.review, {});
        const used = [...new Set(game.route.steps.flatMap((s) => s.ids))];
        used.forEach((id) => { if (review[id] && !game.missed.has(id)) { review[id] -= 1; if (review[id] <= 0) delete review[id]; } });
        save(STORE.review, review);
        const score = stars * 100 + (L - 1) * 50;
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'drive', score } }));

        const t = game.route.target;
        const dest = t.place === 'house' ? t.home[1].toLowerCase() : PLACES[t.place][1];
        el.resultStars.innerHTML = `<span class="on">${'★'.repeat(stars)}</span><span class="off">${'★'.repeat(3 - stars)}</span>`;
        el.resultStars.setAttribute('aria-label', `${stars} trên 3 sao`);
        el.resultTitle.textContent = stars === 3 ? 'Tuyệt vời! Không sai lần nào!' : stars === 2 ? 'Giỏi lắm! Khách đã tới nơi.' : 'Tới nơi rồi! Luyện thêm chút nữa nhé.';
        el.resultDetail.textContent = `${game.passenger[0]} đã tới ${dest}. Màn ${L}, nhiệm vụ ${M}/${MISSIONS} · ${game.mistakes ? `sai ${game.mistakes} lần` : 'không sai lần nào'} · +${score} điểm.`;
        const item = (en, vi) => `<li><span lang="en">${esc(en)}</span> <button class="drive-speak small" type="button" data-say="${esc(en)}" aria-label="Nghe: ${esc(en)}">🔊</button> <span class="vi" lang="vi">${esc(vi)}</span></li>`;
        el.resultPhrases.innerHTML = [item(t.request[0], t.request[1]), ...game.route.steps.map((s) => item(s.en, s.vi))].join('');
        el.resultLearned.hidden = false;
        const missed = [...game.missed];
        el.resultMissed.innerHTML = missed.map((id) => { const p = phrase(id); return item(p.en, p.vi); }).join('');
        el.resultReview.hidden = missed.length === 0;
        const last = M >= MISSIONS;
        el.resultNext.hidden = last && L >= LEVELS.length;
        el.resultNext.textContent = last ? `Màn ${L + 1} →` : 'Nhiệm vụ tiếp →';
        el.resultNext.dataset.action = last ? 'level' : 'mission';
        show('result');
        el.resultNext.hidden || el.resultNext.focus({ preventScroll: true });
    }

    $('[data-result-next]').addEventListener('click', () => {
        if (el.resultNext.dataset.action === 'level') { startLevel(Math.min(LEVELS.length, flow.level + 1), true); return; }
        flow.mission = Math.min(MISSIONS, flow.mission + 1);
        preMission();
    });
    $('[data-result-retry]').addEventListener('click', () => preMission());
    $('[data-result-levels]').addEventListener('click', () => { renderIntro(); show('intro'); });
    $('[data-quit]').addEventListener('click', () => { window.mceSpeech?.stop?.(); renderIntro(); show('intro'); });

    // ---- Nút điều khiển
    root.addEventListener('mousedown', (event) => { if (event.target.closest('.drive-key')) event.preventDefault(); });
    moveKeys.forEach((key) => key.addEventListener('click', () => choose(key.dataset.move)));
    $('[data-stop]').addEventListener('click', pressStop);
    $('[data-go]').addEventListener('click', go);
    $$('[data-ring]').forEach((key) => key.addEventListener('click', () => ringExit(key.dataset.ring === 'exit')));
    $('[data-now-speak]').addEventListener('click', () => speak(el.nowEn.textContent));
    $('[data-speak-all]').addEventListener('click', () => game.route && speak(`${game.route.target.request[0]} ${game.route.steps.map((s) => s.en).join(' ')}`));
    el.tags.addEventListener('click', (event) => { const b = event.target.closest('[data-pick]'); if (b) handlePick(Number(b.dataset.pick)); });
    $('[data-fullscreen]').addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen?.();
        else el.stage.requestFullscreen?.().catch(() => toast('Trình duyệt không cho toàn màn hình.'));
    });

    document.addEventListener('keydown', (event) => {
        if (current !== 'play' || event.altKey || event.ctrlKey || event.metaKey) return;
        const target = event.target;
        if (target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
        if ((event.key === ' ' || event.key === 'Enter') && target instanceof HTMLButtonElement && root.contains(target) && !target.closest('.drive-key')) return;
        if (!inView) return;
        if (!el.overlay.hidden) return;
        let handled = true;
        const key = event.key;
        if (game.phase === 'ready' && (key === 'Enter' || key === 'ArrowUp')) go();
        else if (game.phase === 'ring' || (game.phase === 'drive' && ap?.dec.kind === 'ring' && !ap.committed)) {
            if (key === 'ArrowRight' || key === 'Enter') ringExit(true);
            else if (key === 'ArrowUp' || key === 'ArrowLeft') ringExit(false);
            else if (key === ' ') pressStop();
            else handled = false;
        } else if (game.phase === 'pick' && /^[1-6]$/.test(key)) handlePick(Number(key) - 1);
        else if (key === 'ArrowLeft') choose('L');
        else if (key === 'ArrowUp') choose('S');
        else if (key === 'ArrowRight') choose('R');
        else if (key === ' ') pressStop();
        else handled = false;
        if (handled) event.preventDefault();
    });

    // ---- Nhãn HTML gắn vào điểm 3D (số toà nhà, số lối ra)
    let tagList = [];
    function setTags(list) {
        tagList = list;
        el.tags.replaceChildren(...list.map((t) => t.el));
        if (W) updateTags();
    }
    function updateTags() {
        if (!tagList.length) return;
        const v = new T.Vector3();
        for (const t of tagList) {
            v.set(t.x, t.y, t.z).project(W.camera);
            const visible = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
            t.el.style.visibility = visible ? 'visible' : 'hidden';
            t.el.style.left = `${((v.x + 1) / 2) * 100}%`;
            t.el.style.top = `${((1 - v.y) / 2) * 100}%`;
        }
    }

    // Chạm vào chính toà nhà (không chỉ vào số): tính theo tỉ lệ trong khung nên đúng cả khi trang bị zoom.
    el.canvas.addEventListener('click', (event) => {
        if (game.phase !== 'pick' || !W) return;
        const rect = el.canvas.getBoundingClientRect();
        const ndc = new T.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -(((event.clientY - rect.top) / rect.height) * 2 - 1));
        W.raycaster.setFromCamera(ndc, W.camera);
        const hit = W.raycaster.intersectObjects([W.town, W.ground], false)[0];
        if (!hit) return;
        const cands = game.route.target.cands;
        let best = -1; let bestD = 6.5;
        cands.forEach((c, index) => { const d = Math.hypot(c.lot.x - hit.point.x, c.lot.z - hit.point.z); if (d < bestD) { bestD = d; best = index; } });
        if (best >= 0) handlePick(best);
    });

    // ---------------------------------------------------------------- Vòng lặp
    let raf = 0;
    let lastTime = 0;
    let inView = true;
    let running = false;
    const timers = [];
    function startLoop() { running = true; if (!raf && inView && !document.hidden) { lastTime = performance.now(); raf = requestAnimationFrame(frame); } }
    function stopLoop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; }
    function frame(now) {
        raf = 0;
        if (!running || !inView || document.hidden) return;
        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        tick(dt);
        W.renderer.render(W.scene, W.camera);
        updateTags();
        raf = requestAnimationFrame(frame);
    }
    document.addEventListener('visibilitychange', () => { if (!document.hidden && running) startLoop(); });
    if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
            inView = entries[0].isIntersecting;
            if (inView && running) startLoop();
        }).observe(el.view);
    }

    function tick(dt) {
        for (let k = timers.length - 1; k >= 0; k -= 1) { timers[k].t -= dt; if (timers[k].t <= 0) { const fn = timers[k].fn; timers.splice(k, 1); fn(); } }
        if (toastTimer > 0) { toastTimer -= dt; if (toastTimer <= 0) el.toast.hidden = true; }
        const moving = ['drive', 'wrong', 'ring', 'arrive'].includes(game.phase);
        // tốc độ
        const rem = pEnd() - car.s;
        const ahead = Math.min(pAt(car.s).lim, pAt(car.s + 5).lim);
        let target = moving ? Math.min(ahead, Math.sqrt(2 * BRAKE * Math.max(0, rem - 0.05))) : 0;
        if (ap && !ap.committed && ap.stopPressed && !ap.released) target = Math.min(target, Math.sqrt(2 * BRAKE * 0.8 * Math.max(0, ap.stopS - car.s - 0.05)));
        car.v += Math.max(-BRAKE * 1.8 * dt, Math.min(ACC * dt, target - car.v));
        if (car.v < 0) car.v = 0;
        car.s = Math.min(pEnd(), car.s + car.v * dt);

        if (game.phase === 'drive' && ap && !ap.committed) approachTick(dt);
        if (game.phase === 'ring' && ring) ringTick();
        if (game.phase === 'wrong' && pendingMistake && car.s >= pendingMistake.at) showMistake(pendingMistake);
        if (game.phase === 'arrive' && pEnd() - car.s < 0.2 && car.v < 0.2) startPick();
        signalTick();
        poseCar(false);
        cameraTick(dt);
        worldTick(dt);
    }

    function approachTick(dt) {
        const remain = ap.stopS - car.s;
        const needStop = !ap.released;
        if (needStop && !ap.stopPressed && remain < 3.2) { showMistake({ kind: ap.sig === 'red' ? 'redlight' : 'stopsign' }); return; }
        if (needStop && ap.stopPressed && !ap.stopped && remain < 0.8 && car.v < 0.3) {
            ap.stopped = true;
            ap.wait = ap.sig === 'red' ? 1.6 : 1.0;
            if (ap.auto) toast('🛑 Biển STOP: xe tự dừng một chút. Từ màn 3, bạn tự bấm ✋ Stop nhé!', 2600);
        }
        if (ap.stopped && !ap.released) {
            ap.wait -= dt;
            if (ap.wait <= 0) {
                ap.released = true;
                if (ap.sig === 'red') { setJunctionLights(jkey(ap.dec.i, ap.dec.j), ap.dec.d, true); toast('🟢 Đèn xanh rồi, đi thôi!', 1500); }
                if (!ap.choice && ap.dec.kind !== 'ring') toast('Chọn hướng đi: ⬅ ⬆ ➡', 2000);
                updatePad();
            }
        }
        if (!ap.released) return;
        if (ap.dec.kind === 'ring') { if (remain < 6) commitRing(); return; }
        if (ap.choice && remain < 9) commitTurn();
        else if (!ap.choice && remain < 0.6 && car.v < 0.2 && !ap.warned) { ap.warned = true; toast('Xe đang chờ: chọn ⬅ Turn left, ⬆ Straight on hay ➡ Turn right.', 3000); }
    }

    function signalTick() {
        let text = '';
        if (game.phase === 'drive' && ap && !ap.committed) {
            const remain = ap.stopS - car.s;
            if (remain < 36) {
                if (ap.sig === 'red' && !ap.released) text = ap.stopped ? '🔴 Đang chờ đèn xanh…' : '🔴 Đèn đỏ phía trước';
                else if ((ap.sig === 'stop' || ap.sig === 'autostop') && !ap.released) text = ap.stopped ? '🛑 Dừng ở biển STOP…' : '🛑 Biển STOP phía trước';
                else if (ap.sig === 'green') text = '🟢 Đèn xanh';
                else if (ap.sig === 'ring') text = '🔄 Roundabout ahead';
            }
        } else if (game.phase === 'ring' && ring) text = `🔄 Lối ra sắp tới: số ${ring.exitNo}`;
        if (el.signal.textContent !== text) { el.signal.textContent = text; el.signal.hidden = !text; }
    }

    function poseCar(snap) {
        const p = pAt(car.s);
        car.x = p.x; car.z = p.z;
        const yaw = Math.atan2(p.hx, p.hz);
        if (snap) car.yaw = yaw;
        else { let d = yaw - car.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); car.yaw += d * Math.min(1, 0.35); }
        W.carGroup.position.set(car.x, 0, car.z);
        W.carGroup.rotation.y = car.yaw;
        car.spin += car.v * 0.03;
        W.wheels.forEach((w) => { w.rotation.x = car.spin * 2.2; });
    }

    const camPos = { x: 0, y: 30, z: 30 };
    const camLook = { x: 0, y: 0, z: 0 };
    function cameraGoal() {
        if (game.phase === 'pick' || game.phase === 'done' || (game.phase === 'mistake' && el.overlay.dataset.kind === 'pick')) {
            const f = game.route.final; const [ax, az] = jpos(f.i, f.j); const d = DIRS[f.d];
            const mx = ax + d[0] * S / 2; const mz = az + d[1] * S / 2;
            const back = W.portrait ? 40 : 30;
            return { p: [mx - d[0] * back, W.portrait ? 17 : 12, mz - d[1] * back], l: [mx + d[0] * 6, 2, mz + d[1] * 6] };
        }
        const fx = Math.sin(car.yaw); const fz = Math.cos(car.yaw);
        const back = W.portrait ? 15 : 13;
        return { p: [car.x - fx * back, W.portrait ? 10.5 : 8.5, car.z - fz * back], l: [car.x + fx * 8, 1, car.z + fz * 8] };
    }
    function snapCamera() {
        const g = cameraGoal();
        [camPos.x, camPos.y, camPos.z] = g.p; [camLook.x, camLook.y, camLook.z] = g.l;
        W.camera.position.set(camPos.x, camPos.y, camPos.z); W.camera.lookAt(camLook.x, camLook.y, camLook.z);
    }
    function cameraTick(dt) {
        const g = cameraGoal();
        const k = reduceMotion ? 1 - Math.exp(-dt * 10) : 1 - Math.exp(-dt * 3.2);
        camPos.x += (g.p[0] - camPos.x) * k; camPos.y += (g.p[1] - camPos.y) * k; camPos.z += (g.p[2] - camPos.z) * k;
        camLook.x += (g.l[0] - camLook.x) * k; camLook.y += (g.l[1] - camLook.y) * k; camLook.z += (g.l[2] - camLook.z) * k;
        W.camera.position.set(camPos.x, camPos.y, camPos.z);
        W.camera.lookAt(camLook.x, camLook.y, camLook.z);
    }

    function worldTick(dt) {
        W.time += dt;
        if (!reduceMotion) W.clouds.forEach((c) => { c.position.x += dt * c.userData.v; if (c.position.x > 240) c.position.x = -240; });
        if (W.target.visible) { W.target.rotation.y += dt * 1.5; W.target.position.y = 0.5 + (reduceMotion ? 0 : Math.sin(W.time * 4) * 0.15); }
        if (W.walk && W.passenger.visible) {
            const w = W.walk;
            w.t = Math.min(1, w.t + dt / 1.6);
            const x = w.from[0] + (w.to[0] - w.from[0]) * w.t; const z = w.from[1] + (w.to[1] - w.from[1]) * w.t;
            W.passenger.position.set(x, 0.35 + (reduceMotion ? 0 : Math.abs(Math.sin(w.t * Math.PI * 6)) * 0.35), z);
            W.passenger.rotation.y = Math.atan2(w.to[0] - w.from[0], w.to[1] - w.from[1]);
        }
        W.fountain && (W.fountain.rotation.y += dt * 0.6);
    }

    // ---------------------------------------------------------------- Dựng thế giới
    function resetLights() { if (!W) return; Object.keys(W.lamps).forEach((jk) => setJunctionLights(jk, 0, true)); }
    function setJunctionLights(jk, heading, green) {
        const set = W?.lamps[jk];
        if (!set) return;
        Object.entries(set).forEach(([d, lamp]) => {
            const go = (Number(d) % 2 === heading % 2) ? green : !green;
            lamp.r.material = go ? W.lampMat.rOff : W.lampMat.rOn;
            lamp.g.material = go ? W.lampMat.gOn : W.lampMat.gOff;
        });
    }

    function buildWorld() {
        const renderer = new T.WebGLRenderer({ canvas: el.canvas, antialias: true, powerPreference: 'high-performance' });
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        const scene = new T.Scene();
        const sky = new T.Color('#bfe6ff');
        scene.background = sky;
        scene.fog = new T.Fog(sky, 90, 230);
        const camera = new T.PerspectiveCamera(50, 16 / 10, 0.5, 600);
        scene.add(new T.HemisphereLight('#f3f8ff', '#8fbf6a', 2.1));
        const sun = new T.DirectionalLight('#fff2d6', 2.2);
        sun.position.set(60, 120, 40);
        scene.add(sun);

        // --- Gộp khối tĩnh thành ít lượt vẽ
        const V = new T.Vector3(); const Nn = new T.Vector3(); const M4 = new T.Matrix4(); const M3 = new T.Matrix3();
        const Q = new T.Quaternion(); const E = new T.Euler(); const P = new T.Vector3(); const SC = new T.Vector3(); const COL = new T.Color();
        const G = {
            box: new T.BoxGeometry(1, 1, 1).toNonIndexed(),
            cyl: new T.CylinderGeometry(1, 1, 1, 10).toNonIndexed(),
            cyl6: new T.CylinderGeometry(1, 1, 1, 6).toNonIndexed(),
            cone4: new T.ConeGeometry(1, 1, 4).toNonIndexed(),
            cone8: new T.ConeGeometry(1, 1, 8).toNonIndexed(),
            ico: new T.IcosahedronGeometry(1, 0),
            plane: new T.PlaneGeometry(1, 1).toNonIndexed(),
        };
        const batch = () => ({ p: [], n: [], c: [], uv: [] });
        const town = batch(); const signs = batch(); const roadSigns = batch();
        function put(b, geo, color, x, y, z, sx, sy, sz, ry = 0, rx = 0, rz = 0, uvRect = null) {
            E.set(rx, ry, rz, 'YXZ'); Q.setFromEuler(E);
            M4.compose(P.set(x, y, z), Q, SC.set(sx, sy, sz));
            M3.getNormalMatrix(M4);
            const pos = geo.attributes.position.array; const nor = geo.attributes.normal.array; const uv = geo.attributes.uv?.array;
            if (color) COL.set(color);
            for (let i = 0, k = 0; i < pos.length; i += 3, k += 2) {
                V.set(pos[i], pos[i + 1], pos[i + 2]).applyMatrix4(M4); b.p.push(V.x, V.y, V.z);
                Nn.set(nor[i], nor[i + 1], nor[i + 2]).applyMatrix3(M3).normalize(); b.n.push(Nn.x, Nn.y, Nn.z);
                if (color) b.c.push(COL.r, COL.g, COL.b);
                if (uvRect) b.uv.push(uvRect[0] + uv[k] * (uvRect[2] - uvRect[0]), uvRect[1] + uv[k + 1] * (uvRect[3] - uvRect[1]));
            }
        }
        const box = (b, color, x, y0, z, w, h, d, ry = 0) => put(b, G.box, color, x, y0 + h / 2, z, w, h, d, ry);
        function toMesh(b, material) {
            const g = new T.BufferGeometry();
            g.setAttribute('position', new T.Float32BufferAttribute(b.p, 3));
            g.setAttribute('normal', new T.Float32BufferAttribute(b.n, 3));
            if (b.c.length) g.setAttribute('color', new T.Float32BufferAttribute(b.c, 3));
            if (b.uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(b.uv, 2));
            g.computeBoundingSphere();
            return new T.Mesh(g, material);
        }

        // --- Bảng tên toà nhà vẽ trên canvas (một ảnh ghép)
        const atlas = document.createElement('canvas');
        atlas.width = 1024; atlas.height = 1024;
        const ctx = atlas.getContext('2d');
        const CW = 256; const CH = 96;
        const placeCell = {};
        const roundRect = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
        const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
        PLACE_KEYS.forEach((key, index) => {
            const col = index % 4; const row = Math.floor(index / 4);
            const x = col * CW; const y = row * CH;
            ctx.save();
            roundRect(x + 5, y + 5, CW - 10, CH - 10, 18);
            ctx.fillStyle = '#ffffff'; ctx.fill();
            ctx.lineWidth = 6; ctx.strokeStyle = '#142957'; ctx.stroke();
            ctx.font = `54px ${EMOJI_FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
            ctx.fillText(PLACES[key][2], x + 48, y + CH / 2 + 3);
            ctx.fillStyle = '#142957'; ctx.textAlign = 'left';
            const name = PLACES[key][0].toUpperCase();
            const maxW = CW - 98;
            let size = 40;
            ctx.font = `800 ${size}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
            while (ctx.measureText(name).width > maxW && size > 30) { size -= 2; ctx.font = `800 ${size}px "Baloo 2", "Be Vietnam Pro", sans-serif`; }
            if (ctx.measureText(name).width > maxW && name.includes(' ')) {
                const [a, ...b] = name.split(' ');
                size = 32;
                ctx.font = `800 ${size}px "Baloo 2", "Be Vietnam Pro", sans-serif`;
                while (Math.max(ctx.measureText(a).width, ctx.measureText(b.join(' ')).width) > maxW && size > 18) { size -= 2; ctx.font = `800 ${size}px "Baloo 2", "Be Vietnam Pro", sans-serif`; }
                ctx.fillText(a, x + 88, y + CH / 2 - size * 0.5 + 3);
                ctx.fillText(b.join(' '), x + 88, y + CH / 2 + size * 0.5 + 3);
            } else {
                while (ctx.measureText(name).width > maxW && size > 16) { size -= 2; ctx.font = `800 ${size}px "Baloo 2", "Be Vietnam Pro", sans-serif`; }
                ctx.fillText(name, x + 88, y + CH / 2 + 4);
            }
            ctx.restore();
            placeCell[key] = [x / 1024, 1 - (y + CH) / 1024, (x + CW) / 1024, 1 - y / 1024];
        });
        // Biển báo giao thông: vùng phía dưới ảnh ghép, ô 128 × 128.
        const roadCell = {};
        const RS = 128; const RY = 6 * CH + 16;
        const drawRoad = (name, index, draw) => {
            const x = (index % 8) * RS; const y = RY + Math.floor(index / 8) * RS;
            ctx.save(); ctx.translate(x + RS / 2, y + RS / 2); draw(); ctx.restore();
            roadCell[name] = [x / 1024, 1 - (y + RS) / 1024, (x + RS) / 1024, 1 - y / 1024];
        };
        const circle = (r, fill) => { ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); };
        drawRoad('stop', 0, () => {
            ctx.beginPath();
            for (let k = 0; k < 8; k += 1) { const a = Math.PI / 8 + k * Math.PI / 4; ctx.lineTo(Math.cos(a) * 60, Math.sin(a) * 60); }
            ctx.closePath(); ctx.fillStyle = '#ffffff'; ctx.fill();
            ctx.beginPath();
            for (let k = 0; k < 8; k += 1) { const a = Math.PI / 8 + k * Math.PI / 4; ctx.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); }
            ctx.closePath(); ctx.fillStyle = '#d62f2f'; ctx.fill();
            ctx.fillStyle = '#fff'; ctx.font = '900 34px "Baloo 2", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('STOP', 0, 3);
        });
        drawRoad('noentry', 1, () => { circle(60, '#ffffff'); circle(55, '#d62f2f'); ctx.fillStyle = '#fff'; ctx.fillRect(-38, -10, 76, 20); });
        drawRoad('noleft', 2, () => {
            circle(60, '#d62f2f'); circle(48, '#ffffff');
            ctx.strokeStyle = '#142957'; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath(); ctx.moveTo(12, 30); ctx.lineTo(12, -6); ctx.quadraticCurveTo(12, -14, 2, -14); ctx.lineTo(-16, -14); ctx.stroke();
            ctx.fillStyle = '#142957'; ctx.beginPath(); ctx.moveTo(-32, -14); ctx.lineTo(-14, -30); ctx.lineTo(-14, 2); ctx.closePath(); ctx.fill();
            ctx.strokeStyle = '#d62f2f'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(-34, -34); ctx.lineTo(34, 34); ctx.stroke();
        });
        drawRoad('oneway', 3, () => {
            ctx.fillStyle = '#ffffff'; roundRect(-58, -40, 116, 80, 10); ctx.fill();
            ctx.fillStyle = '#2864dc'; roundRect(-53, -35, 106, 70, 8); ctx.fill();
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-40, -6); ctx.lineTo(18, -6); ctx.lineTo(18, -20); ctx.lineTo(44, 0); ctx.lineTo(18, 20); ctx.lineTo(18, 6); ctx.lineTo(-40, 6); ctx.closePath(); ctx.fill();
            ctx.font = '900 18px "Baloo 2", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('ONE WAY', -6, 28);
        });
        drawRoad('ring', 4, () => {
            circle(60, '#ffffff'); circle(55, '#2864dc');
            ctx.strokeStyle = '#fff'; ctx.lineWidth = 9;
            for (let k = 0; k < 3; k += 1) {
                const a0 = k * (Math.PI * 2 / 3) + 0.25; const a1 = a0 + 1.45;
                ctx.beginPath(); ctx.arc(0, 0, 28, a0, a1); ctx.stroke();
                const hx = Math.cos(a1) * 28; const hy = Math.sin(a1) * 28; const tx = -Math.sin(a1); const ty = Math.cos(a1);
                ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(hx + tx * 14, hy + ty * 14); ctx.lineTo(hx - tx * 2 + Math.cos(a1) * 12, hy - ty * 2 + Math.sin(a1) * 12); ctx.lineTo(hx - tx * 2 - Math.cos(a1) * 12, hy - ty * 2 - Math.sin(a1) * 12); ctx.closePath(); ctx.fill();
            }
        });
        drawRoad('taxi', 5, () => {
            ctx.fillStyle = '#142957'; roundRect(-60, -26, 120, 52, 10); ctx.fill();
            ctx.fillStyle = '#f9d64b'; ctx.font = '900 40px "Baloo 2", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('TAXI', 0, 3);
        });
        const atlasTex = new T.CanvasTexture(atlas);
        atlasTex.colorSpace = T.SRGBColorSpace;
        atlasTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

        const sign = (b, cell, x, y, z, w, h, ry) => put(b, G.plane, null, x, y, z, w, h, 1, ry, 0, 0, cell);

        // --- Mặt đất, đường, vỉa hè
        const C = { grass: '#8fd16a', asphalt: '#5a6276', walk: '#ece5d3', curb: '#cfc7b2', line: '#ffffff', lawn: '#a9dc7f', trunk: '#8b5e3c', door: '#7a4b2a', glass: '#a8dcff', ink: '#142957' };
        const EDGE = 2 * S + HALF;
        box(town, C.asphalt, 0, -0.1, 0, EDGE * 2, 0.1, EDGE * 2);
        // Khối nhà (bỏ góc sát vòng xuyến)
        for (let bi = 0; bi < 4; bi += 1) {
            for (let bj = 0; bj < 4; bj += 1) {
                const cx = (bi - 1.5) * S; const cz = (bj - 1.5) * S; const hs = S / 2 - HALF;
                const nearRing = (bi === 1 || bi === 2) && (bj === 1 || bj === 2);
                if (!nearRing) { box(town, C.curb, cx, 0, cz, hs * 2, 0.3, hs * 2); box(town, C.walk, cx, 0.3, cz, hs * 2 - 0.4, 0.05, hs * 2 - 0.4); }
                else {
                    // hình chữ L: chừa một góc 9 × 9 cho vòng xuyến
                    const sx = bi === 1 ? 1 : -1; const sz = bj === 1 ? 1 : -1; const cut = 9;
                    const big = hs * 2 - cut;
                    box(town, C.curb, cx - sx * cut / 2, 0, cz, big, 0.3, hs * 2);
                    box(town, C.walk, cx - sx * cut / 2, 0.3, cz, big - 0.4, 0.05, hs * 2 - 0.4);
                    box(town, C.curb, cx + sx * (hs - cut / 2), 0, cz - sz * cut / 2, cut, 0.3, big);
                    box(town, C.walk, cx + sx * (hs - cut / 2), 0.3, cz - sz * cut / 2, cut - 0.4, 0.05, big - 0.4);
                    // bồn cỏ ở góc (dưới vòng xuyến)
                    box(town, C.grass, cx + sx * (hs - cut / 2), -0.05, cz + sz * (hs - cut / 2), cut, 0.065, cut);
                }
                // vườn giữa khối
                box(town, C.lawn, cx, 0.36, cz, 7.6, 0.05, 7.6);
                tree(cx - 1.8, cz - 1.5, 1.1); tree(cx + 2, cz + 1.8, 0.9);
                put(town, G.cyl, '#d8a24a', cx + 1.9, 0.6, cz - 2, 0.6, 0.5, 0.6);
            }
        }
        // Vạch kẻ đường
        for (let i = 0; i < N; i += 1) {
            for (let j = 0; j < N; j += 1) {
                const [jx, jz] = jpos(i, j);
                for (const d of [1, 2]) {
                    if (!roadExists(i, j, d)) continue;
                    const f = DIRS[d];
                    const a = jkey(i, j) === RING ? RING_OUT + 1 : HALF + 3;
                    const b = jkey(i + f[0], j + f[1]) === RING ? S - RING_OUT - 1 : S - HALF - 3;
                    const oneWay = segKey(i, j, d) in ONE_WAY;
                    for (let t = a; t < b - 1; t += 4) {
                        const L = Math.min(2.2, b - t);
                        if (!oneWay) box(town, C.line, jx + f[0] * (t + L / 2), 0, jz + f[1] * (t + L / 2), f[0] ? L : 0.28, 0.02, f[0] ? 0.28 : L);
                    }
                    if (oneWay) {
                        // mũi tên một chiều vẽ trên mặt đường
                        const dir = ONE_WAY[segKey(i, j, d)]; const fd = DIRS[dir];
                        for (const t of [S * 0.3, S * 0.7]) {
                            const x = jx + f[0] * t; const z = jz + f[1] * t; const ry = Math.atan2(fd[0], fd[1]);
                            put(town, G.box, C.line, x - fd[0] * 1, 0.01, z - fd[1] * 1, 0.5, 0.02, 3.2, ry);
                            put(town, G.cone4, C.line, x + fd[0] * 1.2, 0.01, z + fd[1] * 1.2, 1.2, 0.02, 1.2, ry + Math.PI / 4, 0, 0);
                        }
                    }
                }
                if (jkey(i, j) === RING) continue;
                // vạch đi bộ
                for (let d = 0; d < 4; d += 1) {
                    if (!roadExists(i, j, d)) continue;
                    const f = DIRS[d]; const r = DIRS[right(d)];
                    for (let k = -3; k <= 3; k += 1) {
                        const x = jx + f[0] * (HALF + 1.3) + r[0] * k * 1.35; const z = jz + f[1] * (HALF + 1.3) + r[1] * k * 1.35;
                        box(town, C.line, x, 0, z, f[0] ? 2.2 : 0.7, 0.02, f[0] ? 0.7 : 2.2);
                    }
                    if (LIGHTS.has(jkey(i, j)) || STOPS.has(jkey(i, j))) {
                        // vạch dừng ở làn đi vào (phía bên phải của xe đang đi tới)
                        const ad = (d + 2) % 4; const rr = DIRS[right(ad)];
                        const x = jx + f[0] * (HALF + 2.7) + rr[0] * HALF / 2; const z = jz + f[1] * (HALF + 2.7) + rr[1] * HALF / 2;
                        box(town, C.line, x, 0, z, f[0] ? 0.45 : HALF - 0.2, 0.025, f[0] ? HALF - 0.2 : 0.45);
                    }
                }
            }
        }
        // Vòng xuyến
        put(town, G.cyl, C.asphalt, 0, 0.0125, 0, RING_OUT, 0.025, RING_OUT);
        put(town, G.cyl, '#f2f2f2', 0, 0.12, 0, RING_IN + 0.3, 0.3, RING_IN + 0.3);
        put(town, G.cyl, C.grass, 0, 0.2, 0, RING_IN, 0.35, RING_IN);
        for (let k = 0; k < 28; k += 1) {
            const a = k / 28 * Math.PI * 2;
            if (k % 2 === 0) put(town, G.box, C.line, Math.cos(a) * (RING_OUT - 0.4), 0.035, Math.sin(a) * (RING_OUT - 0.4), 0.3, 0.02, 1.2, -a);
            put(town, G.ico, ['#ff8fb1', '#f9d64b', '#ffffff'][k % 3], Math.cos(a) * (RING_IN - 0.6), 0.5, Math.sin(a) * (RING_IN - 0.6), 0.35, 0.3, 0.35);
        }
        // đài phun nước
        put(town, G.cyl, '#d9d4c7', 0, 0.55, 0, 2.4, 0.5, 2.4);
        put(town, G.cyl, '#5fc3ff', 0, 0.82, 0, 2.1, 0.06, 2.1);
        put(town, G.cyl, '#d9d4c7', 0, 1.6, 0, 0.35, 1.8, 0.35);
        put(town, G.cyl, '#d9d4c7', 0, 2.5, 0, 1.1, 0.25, 1.1);

        // Cây và đồi ngoài thị trấn
        function tree(x, z, s = 1, kind = 0, base = 0.35) {
            put(town, G.cyl6, C.trunk, x, base + 0.9 * s, z, 0.28 * s, 1.8 * s, 0.28 * s);
            if (kind === 1) {
                put(town, G.cone8, '#3f9d4a', x, base + 2.6 * s, z, 1.5 * s, 2.4 * s, 1.5 * s);
                put(town, G.cone8, '#4caf50', x, base + 3.7 * s, z, 1.1 * s, 1.8 * s, 1.1 * s);
            } else {
                put(town, G.ico, ['#5cbf60', '#4caf50', '#7ccf5a'][Math.floor(Math.abs(x * 7 + z * 3)) % 3], x, base + 2.7 * s, z, 1.6 * s, 1.5 * s, 1.6 * s);
            }
        }
        {
            let seed = 99;
            const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
            for (let k = 0; k < 170; k += 1) {
                const a = r() * Math.PI * 2; const dist = EDGE + 6 + r() * 110;
                let x = Math.cos(a) * dist; let z = Math.sin(a) * dist;
                x = Math.max(-260, Math.min(260, x)); z = Math.max(-260, Math.min(260, z));
                if (Math.abs(x) < EDGE + 4 && Math.abs(z) < EDGE + 4) continue;
                tree(x, z, 0.9 + r() * 0.8, r() < 0.4 ? 1 : 0, -0.12);
            }
            for (let k = 0; k < 14; k += 1) {
                const a = k / 14 * Math.PI * 2 + r() * 0.2; const dist = 230 + r() * 40;
                put(town, G.ico, k % 2 ? '#7cc45a' : '#8fd16a', Math.cos(a) * dist, -8, Math.sin(a) * dist, 40 + r() * 30, 26 + r() * 20, 40 + r() * 30);
            }
        }

        // --- Toà nhà
        const HOUSE_WALLS = ['#ffd9a8', '#c4e4ff', '#ffc9d6', '#d7f0c2', '#e6d9ff', '#fff0a6', '#ffe0cc', '#d1f2ee'];
        const ROOFS = ['#e2574c', '#5a7bd8', '#8b5e3c', '#2f9e6e', '#f5823b', '#7b4fd6'];
        const SHOP = {
            bakery: ['#ffe2b8', '#f5823b', '#ffffff'], cafe: ['#e9cfae', '#2f9e6e', '#ffffff'], pharmacy: ['#ffffff', '#2fb36b', '#e9fff1'],
            bookshop: ['#cfe0ff', '#2864dc', '#ffffff'], toyshop: ['#ffd1e6', '#e84f8a', '#fff3a6'], flowers: ['#f3ffe0', '#e84f8a', '#8fd16a'],
            restaurant: ['#ffd0b8', '#d64545', '#ffffff'], supermarket: ['#e6f4ff', '#2864dc', '#f9d64b'],
        };
        const CIVIC = {
            bank: { wall: '#eef0f5', trim: '#f9d64b', h: 7.5, cols: 4 }, hospital: { wall: '#ffffff', trim: '#e2574c', h: 10 },
            police: { wall: '#cfe0ff', trim: '#2864dc', h: 7 }, library: { wall: '#d99a6c', trim: '#7a4b2a', h: 7.5, cols: 2 },
            school: { wall: '#f9d64b', trim: '#e2574c', h: 7.5 }, museum: { wall: '#efe6d2', trim: '#b49a6a', h: 7.5, cols: 4 },
            cinema: { wall: '#6b4fc8', trim: '#f9d64b', h: 7.5 }, post: { wall: '#f7e3a1', trim: '#d64545', h: 6.8 },
            fire: { wall: '#e2574c', trim: '#ffffff', h: 6.8 }, station: { wall: '#c8a27a', trim: '#5a6b8c', h: 6.8 },
            hotel: { wall: '#ffb3a7', trim: '#7b4fd6', h: 12.5 },
        };
        const Y0 = 0.35;
        for (const lot of lots) {
            const front = lot.faces[0];
            const ry = Math.atan2(front[0], front[1]);
            const cs = Math.cos(ry); const sn = Math.sin(ry);
            const at = (lx, lz) => [lot.x + lx * cs + lz * sn, lot.z - lx * sn + lz * cs];
            const fb = (color, lx, y0, lz, w, h, d) => { const [x, z] = at(lx, lz); box(town, color, x, y0, z, w, h, d, ry); };
            const fput = (geo, color, lx, y, lz, sx, sy, sz, dry = 0) => { const [x, z] = at(lx, lz); put(town, geo, color, x, y, z, sx, sy, sz, ry + dry); };
            const signAt = (lx, y, lz, dry, w = 5.4) => { const [x, z] = at(lx, lz); sign(signs, placeCell[lot.type], x, y, z, w, w * 3 / 8, ry + dry); };
            // dấu hướng mặt bên (góc phố) theo trục x của lô
            const sideSign = lot.faces[1] ? Math.sign(lot.faces[1][0] * cs - lot.faces[1][1] * sn) : 0;
            const r = lot.seed;
            if (lot.type === 'house') {
                const wall = HOUSE_WALLS[Math.floor(r * 97) % HOUSE_WALLS.length];
                const roof = ROOFS[Math.floor(r * 53) % ROOFS.length];
                const h = 3.4 + (Math.floor(r * 31) % 3) * 0.8;
                fb(C.lawn, 0, Y0, 0, 8.4, 0.06, 8.4);
                fb(wall, 0, Y0, -0.6, 6.4, h, 5.6);
                fput(G.cone4, roof, 0, Y0 + h + 1.25, -0.6, 4.9, 2.5, 4.9, Math.PI / 4);
                fb(C.door, 0, Y0, 2.22, 1.2, 2.1, 0.14);
                fb(C.glass, -1.9, Y0 + h * 0.42, 2.22, 1.3, 1.1, 0.12);
                fb(C.glass, 1.9, Y0 + h * 0.42, 2.22, 1.3, 1.1, 0.12);
                fb('#ffffff', -1.9, Y0 + h * 0.42 - 0.1, 2.32, 1.5, 0.14, 0.12);
                fb('#ffffff', 1.9, Y0 + h * 0.42 - 0.1, 2.32, 1.5, 0.14, 0.12);
                if (r > 0.5) fb('#9b6b4d', 1.6, Y0 + h + 0.5, -1.4, 0.7, 2.0, 0.7);
                fb('#e8dcc6', 0, Y0 + 0.02, 3.4, 1.3, 0.05, 1.8);
                // hàng rào trắng thấp
                for (const sx of [-1, 1]) fb('#ffffff', sx * 2.6, Y0, 3.9, 2.6, 0.6, 0.18);
                if (r < 0.45) { const [tx, tz] = at(-3, -3); tree(tx, tz, 0.6); }
                lot.top = Y0 + h + 2.5;
                continue;
            }
            if (SHOP[lot.type]) {
                const [wall, stripe, stripe2] = SHOP[lot.type];
                const h = 6.4; const w = 7.6; const d = 6.4; const zf = -0.5 + d / 2;
                fb(wall, 0, Y0, -0.5, w, h, d);
                fb(stripe, 0, Y0 + h, -0.5, w + 0.3, 0.4, d + 0.3);
                const wide = lot.type === 'supermarket';
                fb(C.glass, wide ? -0.9 : -1.6, Y0 + 0.5, zf + 0.04, wide ? 4.6 : 3.2, 2.1, 0.1);
                fb(C.door, wide ? 2.6 : 2.0, Y0, zf + 0.05, 1.3, 2.4, 0.12);
                for (let k = 0; k < 6; k += 1) {
                    const lx = -w / 2 + w / 12 + k * w / 6;
                    fb(k % 2 ? stripe2 : stripe, lx, Y0 + 2.85, zf + 0.75, w / 6, 0.22, 1.5);
                    fb(k % 2 ? stripe2 : stripe, lx, Y0 + 2.45, zf + 1.48, w / 6, 0.5, 0.08);
                }
                fb('#ffffff', 0, Y0 + 3.4, zf + 0.02, 6.0, 2.5, 0.06);
                signAt(0, Y0 + 4.6, zf + 0.12, 0, 5.6);
                if (sideSign) signAt(sideSign * (w / 2 + 0.06), Y0 + 4.6, -0.5, sideSign * Math.PI / 2, 5.0);
                if (lot.type === 'pharmacy') { fb('#2fb36b', 0, Y0 + h + 0.4, -0.5, 0.5, 1.6, 0.4); fb('#2fb36b', 0, Y0 + h + 0.95, -0.5, 1.6, 0.5, 0.4); }
                if (lot.type === 'flowers') for (let k = -1; k <= 1; k += 1) { fb('#8b5e3c', k * 1.2 - 1.6, Y0, zf + 2.4, 0.9, 0.5, 0.7); fput(G.ico, ['#ff8fb1', '#f9d64b', '#e84f8a'][k + 1], k * 1.2 - 1.6, Y0 + 0.85, zf + 2.4, 0.55, 0.45, 0.55); }
                if (lot.type === 'cafe') { fput(G.cyl, '#ffffff', -2.4, Y0 + 0.75, zf + 2.6, 0.55, 0.08, 0.55); fput(G.cyl6, '#999999', -2.4, Y0 + 0.37, zf + 2.6, 0.06, 0.75, 0.06); fput(G.cone8, '#2f9e6e', -2.4, Y0 + 2.2, zf + 2.6, 1.3, 0.6, 1.3); fput(G.cyl6, '#dddddd', -2.4, Y0 + 1.4, zf + 2.6, 0.05, 1.3, 0.05); }
                if (lot.type === 'bakery') { fput(G.cyl, '#d8a24a', -1.6, Y0 + 1.3, zf + 0.25, 0.35, 0.3, 0.35); fput(G.cyl, '#c98a3a', -0.8, Y0 + 1.3, zf + 0.25, 0.3, 0.25, 0.3); }
                lot.top = Y0 + h + 0.6;
                continue;
            }
            if (CIVIC[lot.type]) {
                const c = CIVIC[lot.type];
                const w = 8.2; const d = 7.2; const zf = -0.5 + d / 2;
                fb(c.wall, 0, Y0, -0.5, w, c.h, d);
                fb(c.trim, 0, Y0 + c.h, -0.5, w + 0.3, 0.45, d + 0.3);
                fb(C.door, 0, Y0, zf + 0.05, 1.6, 2.5, 0.14);
                fb('#ffffff', 0, Y0 + 2.6, zf + 0.02, 6.0, 2.5, 0.06);
                signAt(0, Y0 + 3.85, zf + 0.12, 0, 5.6);
                if (sideSign) signAt(sideSign * (w / 2 + 0.06), Y0 + 3.85, -0.5, sideSign * Math.PI / 2, 5.0);
                for (let y = Y0 + 5.6; y < Y0 + c.h - 1; y += 2.3) {
                    for (const lx of [-2.6, 0, 2.6]) { fb(C.glass, lx, y, zf + 0.04, 1.4, 1.3, 0.1); fb('#ffffff', lx, y - 0.12, zf + 0.12, 1.6, 0.14, 0.1); }
                }
                if (c.cols) for (let k = 0; k < c.cols; k += 1) { const lx = c.cols === 2 ? (k ? 1.6 : -1.6) : -3 + k * 2; fput(G.cyl, '#ffffff', lx, Y0 + 1.25, zf + 1.1, 0.32, 2.5, 0.32); }
                if (c.cols) fb('#ffffff', 0, Y0 + 2.5, zf + 0.6, w, 0.15, 1.4);
                if (lot.type === 'museum' || lot.type === 'bank') fput(G.cone4, c.trim, 0, Y0 + c.h + 1.1, -0.5, 6.0, 1.8, 6.0, Math.PI / 4);
                if (lot.type === 'hospital') { fb('#e2574c', 0, Y0 + c.h - 1.9, zf + 0.06, 0.6, 1.8, 0.1); fb('#e2574c', 0, Y0 + c.h - 1.3, zf + 0.06, 1.8, 0.6, 0.1); fb('#e2574c', 0, Y0 + c.h + 0.45, -0.5, 3.2, 0.12, 3.2); }
                if (lot.type === 'police') { fb('#2864dc', -0.4, Y0 + c.h + 0.45, -0.5, 0.6, 0.5, 0.6); fb('#e2574c', 0.4, Y0 + c.h + 0.45, -0.5, 0.6, 0.5, 0.6); }
                if (lot.type === 'school') { fb('#ffffff', 0, Y0 + c.h - 1.6, zf + 0.06, 1.5, 1.5, 0.1); fb(C.ink, 0.25, Y0 + c.h - 0.9, zf + 0.12, 0.5, 0.12, 0.06); fb(C.ink, 0, Y0 + c.h - 1.2, zf + 0.12, 0.12, 0.7, 0.06); fb('#888888', 3.4, Y0, zf + 1.6, 0.12, 6, 0.12); fb('#e2574c', 3.85, Y0 + 5, zf + 1.6, 0.9, 0.6, 0.06); fput(G.cone4, '#e2574c', 0, Y0 + c.h + 1.3, -0.5, 6.0, 2.2, 6.0, Math.PI / 4); }
                if (lot.type === 'cinema') for (let k = 0; k < 7; k += 1) fput(G.ico, '#fff6b0', -3 + k, Y0 + 5.15, zf + 0.15, 0.16, 0.16, 0.16);
                if (lot.type === 'post') fput(G.cyl, '#d64545', 3.3, Y0 + 0.7, zf + 1.6, 0.38, 1.4, 0.38);
                if (lot.type === 'fire') fb('#f4f4f4', -0.2, Y0, zf + 0.05, 3.4, 2.4, 0.1);
                if (lot.type === 'station') { fb(c.trim, -3, Y0, -0.5, 2.4, c.h + 3.4, 2.4); fb('#ffffff', -3, Y0 + c.h + 1.5, -0.5 + 1.22, 1.5, 1.5, 0.08); fb(C.ink, -3, Y0 + c.h + 2.2, -0.5 + 1.28, 0.12, 0.6, 0.05); fput(G.cone4, '#5a6b8c', -3, Y0 + c.h + 4.2, -0.5, 2.0, 1.6, 2.0, Math.PI / 4); }
                if (lot.type === 'hotel') fb('#7b4fd6', 0, Y0 + 2.4, zf + 1.0, 4, 0.2, 2.0);
                if (lot.type === 'library') fput(G.cone4, '#7a4b2a', 0, Y0 + c.h + 1.0, -0.5, 6.0, 1.6, 6.0, Math.PI / 4);
                lot.top = Y0 + c.h + (lot.type === 'station' ? 4.5 : 1.4);
                continue;
            }
            // khu ngoài trời: công viên, sở thú, bể bơi
            const postSign = (lx, lz, dry) => {
                const [px, pz] = at(lx, lz);
                put(town, G.cyl6, '#8b5e3c', px + Math.cos(ry + dry) * 1.6, Y0 + 1.6, pz - Math.sin(ry + dry) * 1.6, 0.12, 3.2, 0.12);
                put(town, G.cyl6, '#8b5e3c', px - Math.cos(ry + dry) * 1.6, Y0 + 1.6, pz + Math.sin(ry + dry) * 1.6, 0.12, 3.2, 0.12);
                const dx = Math.sin(ry + dry) * 0.1; const dz = Math.cos(ry + dry) * 0.1;
                sign(signs, placeCell[lot.type], px + dx, Y0 + 3.1, pz + dz, 4.6, 4.6 * 3 / 8, ry + dry);
                box(town, '#ffffff', px, Y0 + 2.1, pz, 4.9, 2.0, 0.1, ry + dry);
            };
            if (lot.type === 'park') {
                fb(C.grass, 0, Y0, 0, 8.8, 0.08, 8.8);
                fb('#e8dcc6', 0, Y0 + 0.02, 0.5, 1.4, 0.08, 7.6);
                const [ax, az] = at(-2.5, -2); tree(ax, az, 1.0); const [bx, bz] = at(2.6, -1.4); tree(bx, bz, 0.8, 1); const [cx2, cz2] = at(2.6, 2.2); tree(cx2, cz2, 0.7);
                fput(G.cyl, '#5fc3ff', -2.4, Y0 + 0.12, 2.0, 1.4, 0.06, 1.0);
                fb('#8b5e3c', 1.8, Y0 + 0.5, -2.9, 1.8, 0.15, 0.6); fb('#8b5e3c', 1.8, Y0 + 0.65, -3.2, 1.8, 0.6, 0.12);
            } else if (lot.type === 'zoo') {
                fb('#b9e08f', 0, Y0, 0, 8.8, 0.08, 8.8);
                for (let k = -4; k <= 4; k += 1) { fb('#8b5e3c', k, Y0, -4.2, 0.15, 1.2, 0.15); fb('#8b5e3c', -4.2, Y0, k, 0.15, 1.2, 0.15); fb('#8b5e3c', 4.2, Y0, k, 0.15, 1.2, 0.15); }
                fb('#8b5e3c', 0, Y0 + 0.9, -4.2, 8.4, 0.12, 0.12); fb('#8b5e3c', -4.2, Y0 + 0.9, 0, 0.12, 0.12, 8.4); fb('#8b5e3c', 4.2, Y0 + 0.9, 0, 0.12, 0.12, 8.4);
                // hươu cao cổ
                fb('#f2b134', -1.2, Y0 + 1.6, -1.2, 1.0, 1.0, 2.0); for (const [lx, lz] of [[-1.6, -0.4], [-0.8, -0.4], [-1.6, -2.0], [-0.8, -2.0]]) fb('#f2b134', lx, Y0, lz, 0.25, 1.6, 0.25);
                fb('#f2b134', -1.2, Y0 + 2.4, -0.4, 0.4, 2.4, 0.4); fb('#f2b134', -1.2, Y0 + 4.6, -0.1, 0.5, 0.5, 0.9); fb('#8b5e3c', -1.2, Y0 + 5.1, -0.3, 0.12, 0.3, 0.12);
                for (const [lx, ly, lz] of [[-1.5, 2.3, -1.6], [-0.9, 2.0, -0.8], [-1.3, 3.2, -0.2]]) fput(G.box, '#a0632b', lx, Y0 + ly, lz, 0.3, 0.3, 0.3);
                // voi
                fb('#9aa5b5', 2.0, Y0 + 0.8, -1.6, 1.8, 1.3, 2.4); fb('#9aa5b5', 2.0, Y0 + 1.1, -0.1, 1.2, 1.1, 0.8); fb('#9aa5b5', 2.0, Y0 + 0.3, 0.35, 0.3, 1.0, 0.3);
                for (const [lx, lz] of [[1.4, -0.7], [2.6, -0.7], [1.4, -2.5], [2.6, -2.5]]) fb('#9aa5b5', lx, Y0, lz, 0.45, 0.9, 0.45);
                lot.top = Y0 + 5.4;
            } else {
                fb('#dff3ff', 0, Y0, 0, 8.8, 0.1, 8.8);
                fb('#ffffff', 0, Y0, -0.6, 7.0, 0.3, 5.4);
                fb('#4fb8ff', 0, Y0 + 0.05, -0.6, 6.4, 0.3, 4.8);
                fb('#f5823b', -2.4, Y0 + 0.4, -0.6, 0.12, 0.05, 4.6); fb('#f5823b', 2.4, Y0 + 0.4, -0.6, 0.12, 0.05, 4.6);
                fput(G.cyl6, '#dddddd', 3.6, Y0 + 1.1, 2.9, 0.06, 2.2, 0.06); fput(G.cone8, '#e84f8a', 3.6, Y0 + 2.3, 2.9, 1.4, 0.6, 1.4);
                fput(G.ico, '#f9d64b', 1.0, Y0 + 0.5, -1.0, 0.45, 0.2, 0.45);
            }
            postSign(0, 3.9, 0);
            if (sideSign) postSign(sideSign * 3.9, -1.2, sideSign * Math.PI / 2);
            lot.top = Math.max(lot.top === 6 ? 0 : lot.top, Y0 + 3.8);
        }

        // --- Đèn giao thông, biển báo
        const lampMat = {
            rOn: new T.MeshBasicMaterial({ color: '#ff3b30' }), rOff: new T.MeshLambertMaterial({ color: '#4a2323' }),
            gOn: new T.MeshBasicMaterial({ color: '#2ee67a' }), gOff: new T.MeshLambertMaterial({ color: '#1d3d2b' }),
            yOff: new T.MeshLambertMaterial({ color: '#4a4320' }),
        };
        const lampGeo = new T.SphereGeometry(0.24, 12, 8);
        const lamps = {};
        const dynamic = new T.Group();
        const cornerPos = (i, j, d, along, lateral) => { const [jx, jz] = jpos(i, j); const f = DIRS[d]; const r = DIRS[right(d)]; return [jx - f[0] * along + r[0] * lateral, jz - f[1] * along + r[1] * lateral]; };
        const roadSign = (cell, x, z, facing, h = 2.7, size = 1.5) => {
            put(town, G.cyl6, '#9aa3b5', x, Y0 + h / 2, z, 0.08, h, 0.08);
            const ry = Math.atan2(facing[0], facing[1]);
            sign(roadSigns, roadCell[cell], x + facing[0] * 0.07, Y0 + h, z + facing[1] * 0.07, size, size, ry);
            put(town, G.box, '#9aa3b5', x, Y0 + h, z, size * 0.8, size * 0.8, 0.05, ry);
        };
        for (let i = 0; i < N; i += 1) {
            for (let j = 0; j < N; j += 1) {
                const jk = jkey(i, j);
                for (let d = 0; d < 4; d += 1) {
                    // d = hướng của xe đi tới ngã tư; đường đến từ phía sau phải tồn tại
                    const back = (d + 2) % 4;
                    if (!roadExists(i, j, back) || !oneWayOk(i + DIRS[back][0], j + DIRS[back][1], d)) continue;
                    const f = DIRS[d];
                    const facing = [-f[0], -f[1]];
                    const [px, pz] = cornerPos(i, j, d, HALF + 1.1, HALF + 1.0);
                    if (LIGHTS.has(jk)) {
                        put(town, G.cyl6, '#3a4252', px, Y0 + 2.2, pz, 0.13, 4.4, 0.13);
                        const ry = Math.atan2(facing[0], facing[1]);
                        put(town, G.box, '#1f2430', px, Y0 + 4.6, pz, 0.75, 2.1, 0.5, ry);
                        put(town, G.box, '#f9d64b', px - facing[0] * 0.05, Y0 + 4.6, pz - facing[1] * 0.05, 0.95, 2.3, 0.4, ry);
                        const mk = (y, mat) => { const m = new T.Mesh(lampGeo, mat); m.position.set(px + facing[0] * 0.27, Y0 + y, pz + facing[1] * 0.27); dynamic.add(m); return m; };
                        const set = { r: mk(5.25, lampMat.rOff), y: mk(4.6, lampMat.yOff), g: mk(3.95, lampMat.gOn) };
                        (lamps[jk] ||= {})[d] = set;
                    } else if (STOPS.has(jk)) {
                        roadSign('stop', px, pz, facing);
                    } else if (NO_LEFT.has(`${i},${j},${d}`)) {
                        roadSign('noleft', px, pz, facing);
                    }
                    // biển “vòng xuyến phía trước”
                    if (jk === RING) { const [sx, sz] = cornerPos(i, j, d, 26, HALF + 1.0); roadSign('ring', sx, sz, facing); }
                }
            }
        }
        // Đường một chiều: biển “No entry” ở đầu bị cấm, “One way” ở đầu được đi.
        for (const [key, dir] of Object.entries(ONE_WAY)) {
            const [a, b] = key.split('|').map((s) => s.split(',').map(Number));
            const from = dir === outDirBetween(a, b) ? a : b; const to = from === a ? b : a;
            const f = DIRS[dir];
            const [tx, tz] = jpos(to[0], to[1]); const [fx, fz] = jpos(from[0], from[1]);
            const rIn = DIRS[right((dir + 2) % 4)];
            for (const sgn of [1, -1]) roadSign('noentry', tx - f[0] * (HALF + 2) + rIn[0] * (HALF + 0.9) * sgn, tz - f[1] * (HALF + 2) + rIn[1] * (HALF + 0.9) * sgn, f);
            const rOk = DIRS[right(dir)];
            roadSign('oneway', fx + f[0] * (HALF + 2.5) + rOk[0] * (HALF + 0.9), fz + f[1] * (HALF + 2.5) + rOk[1] * (HALF + 0.9), [-f[0], -f[1]], 2.7, 1.6);
        }
        function outDirBetween(a, b) { const dx = b[0] - a[0]; const dz = b[1] - a[1]; return DIRS.findIndex(([x, z]) => x === dx && z === dz); }

        // --- Lưới tĩnh
        const flat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true });
        const townMesh = toMesh(town, flat);
        scene.add(townMesh);
        const signMat = new T.MeshBasicMaterial({ map: atlasTex });
        scene.add(toMesh(signs, signMat));
        scene.add(toMesh(roadSigns, new T.MeshBasicMaterial({ map: atlasTex, transparent: true, alphaTest: 0.4 })));
        scene.add(dynamic);
        const ground = new T.Mesh(new T.PlaneGeometry(900, 900), new T.MeshLambertMaterial({ color: C.grass }));
        ground.rotation.x = -Math.PI / 2;
        ground.position.y = -0.12;
        scene.add(ground);

        // Mây
        const clouds = [];
        const cloudMat = new T.MeshLambertMaterial({ color: '#ffffff', flatShading: true });
        const icoGeo = new T.IcosahedronGeometry(1, 0);
        for (let k = 0; k < 9; k += 1) {
            const g = new T.Group();
            for (let p = 0; p < 4; p += 1) { const m = new T.Mesh(icoGeo, cloudMat); m.position.set(p * 3.2 - 5, Math.sin(p * 2) * 0.8, (p % 2) * 1.5); m.scale.setScalar(2.6 + (p % 3) * 0.8); g.add(m); }
            g.position.set(-220 + k * 55, 45 + (k % 3) * 8, -150 + ((k * 73) % 300));
            g.userData.v = 1.5 + (k % 3);
            scene.add(g); clouds.push(g);
        }

        // --- Taxi
        const carGroup = new T.Group();
        const lam = (color) => new T.MeshLambertMaterial({ color, flatShading: true });
        const add = (parent, geo, mat, x, y, z, sx, sy, sz) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); parent.add(m); return m; };
        const boxGeo = new T.BoxGeometry(1, 1, 1);
        const yellow = lam('#f9d64b'); const darkGlass = lam('#2b3f6e'); const black = lam('#22283a'); const white = lam('#ffffff');
        add(carGroup, boxGeo, yellow, 0, 0.85, 0, 2.3, 0.95, 4.3);
        add(carGroup, boxGeo, lam('#f5823b'), 0, 0.42, 0, 2.36, 0.2, 4.36);
        add(carGroup, boxGeo, yellow, 0, 1.68, -0.3, 2.0, 0.8, 2.3);
        add(carGroup, boxGeo, darkGlass, 0, 1.66, 0.86, 1.8, 0.62, 0.06);
        add(carGroup, boxGeo, darkGlass, 0, 1.66, -1.46, 1.8, 0.62, 0.06);
        add(carGroup, boxGeo, darkGlass, 1.01, 1.66, -0.3, 0.06, 0.6, 2.0);
        add(carGroup, boxGeo, darkGlass, -1.01, 1.66, -0.3, 0.06, 0.6, 2.0);
        for (let k = 0; k < 8; k += 1) for (const sx of [1.16, -1.16]) add(carGroup, boxGeo, k % 2 ? white : black, sx, 0.95, -1.75 + k * 0.5, 0.04, 0.22, 0.5);
        add(carGroup, boxGeo, white, 0, 2.25, -0.3, 0.95, 0.36, 0.5);
        const taxiSign = new T.Mesh(new T.PlaneGeometry(0.9, 0.36), new T.MeshBasicMaterial({ map: atlasTex }));
        const tc = roadCell.taxi; const tuv = taxiSign.geometry.attributes.uv;
        for (let k = 0; k < tuv.count; k += 1) tuv.setXY(k, tc[0] + tuv.getX(k) * (tc[2] - tc[0]), tc[1] + (0.3 + tuv.getY(k) * 0.4) * (tc[3] - tc[1]));
        for (const s of [1, -1]) { const m = taxiSign.clone(); m.position.set(0, 2.25, -0.3 + s * 0.26); if (s < 0) m.rotation.y = Math.PI; carGroup.add(m); }
        add(carGroup, boxGeo, lam('#fff7c2'), 0.72, 0.9, 2.16, 0.45, 0.25, 0.06);
        add(carGroup, boxGeo, lam('#fff7c2'), -0.72, 0.9, 2.16, 0.45, 0.25, 0.06);
        add(carGroup, boxGeo, lam('#e2574c'), 0.75, 0.95, -2.16, 0.4, 0.22, 0.06);
        add(carGroup, boxGeo, lam('#e2574c'), -0.75, 0.95, -2.16, 0.4, 0.22, 0.06);
        add(carGroup, boxGeo, lam('#c9ced8'), 0, 0.55, 2.2, 2.2, 0.25, 0.15);
        add(carGroup, boxGeo, lam('#c9ced8'), 0, 0.55, -2.2, 2.2, 0.25, 0.15);
        const wheelGeo = new T.CylinderGeometry(0.48, 0.48, 0.38, 14); wheelGeo.rotateZ(Math.PI / 2);
        const hubGeo = new T.BoxGeometry(0.4, 0.2, 0.2);
        const wheels = [];
        for (const [x, z] of [[1.08, 1.35], [-1.08, 1.35], [1.08, -1.35], [-1.08, -1.35]]) {
            const w = new T.Group(); w.position.set(x, 0.48, z);
            w.add(new T.Mesh(wheelGeo, black));
            const hub = new T.Mesh(hubGeo, lam('#c9ced8')); w.add(hub);
            carGroup.add(w); wheels.push(w);
        }
        // khách ngồi ghế sau
        const pas = PASSENGERS[0];
        add(carGroup, new T.SphereGeometry(0.32, 12, 8), lam(pas[2]), 0.45, 1.75, -0.9, 1, 1, 1);
        add(carGroup, new T.SphereGeometry(0.34, 12, 8), lam(pas[3]), 0.45, 1.88, -0.98, 1, 0.8, 1);
        const shadow = new T.Mesh(new T.PlaneGeometry(2.8, 5), new T.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.18, depthWrite: false }));
        shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.02; carGroup.add(shadow);
        scene.add(carGroup);

        // Khách bước xuống và ngôi sao đánh dấu nơi đến
        const passenger = new T.Group();
        add(passenger, new T.CylinderGeometry(0.35, 0.45, 1.1, 10), lam('#2864dc'), 0, 0.55, 0, 1, 1, 1);
        add(passenger, new T.SphereGeometry(0.36, 12, 8), lam('#f0c7a0'), 0, 1.4, 0, 1, 1, 1);
        add(passenger, new T.SphereGeometry(0.38, 12, 8), lam('#3b2416'), 0, 1.55, -0.06, 1, 0.75, 1);
        passenger.visible = false; scene.add(passenger);
        const target = new T.Group();
        const starShape = new T.Shape();
        for (let k = 0; k < 10; k += 1) { const a = k / 10 * Math.PI * 2 - Math.PI / 2; const r = k % 2 ? 0.55 : 1.3; if (k) starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
        const star = new T.Mesh(new T.ExtrudeGeometry(starShape, { depth: 0.35, bevelEnabled: false }), new T.MeshBasicMaterial({ color: '#f9d64b' }));
        star.position.y = 9.5; target.add(star);
        const ringMesh = new T.Mesh(new T.RingGeometry(4.6, 5.4, 40), new T.MeshBasicMaterial({ color: '#f9d64b', transparent: true, opacity: 0.85, side: T.DoubleSide }));
        ringMesh.rotation.x = -Math.PI / 2; ringMesh.position.y = 0.1; target.add(ringMesh);
        target.visible = false; scene.add(target);

        const world = { renderer, scene, camera, carGroup, wheels, town: townMesh, ground, lamps, lampMat, clouds, passenger, target, time: 0, raycaster: new T.Raycaster(), portrait: false, walk: null };
        // Kích thước canvas theo khung chứa
        const resize = () => {
            const w = Math.max(1, el.view.clientWidth); const h = Math.max(1, el.view.clientHeight);
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            world.portrait = w / h < 1.15;
            camera.fov = world.portrait ? 62 : 50;
            camera.updateProjectionMatrix();
            if (!running && W) { renderer.render(scene, camera); updateTags(); }
        };
        if ('ResizeObserver' in window) new ResizeObserver(resize).observe(el.view); else window.addEventListener('resize', resize);
        world.resize = resize;
        resize();
        return world;
    }

    // ---------------------------------------------------------------- Khởi động
    if (!webglOk()) { gl = false; el.nogl.hidden = false; }
    renderIntro();
    applyVi();
    show('intro');
    root.hidden = false;

    // Chỉ dùng khi kiểm thử tự động: ?drive-test trên URL thì để lộ trạng thái để đọc.
    if (/[?&]drive-test\b/.test(location.search)) {
        window.__driveTest = { game, flow, get ap() { return ap; }, get ring() { return ring; }, car, makeRoute, lots, segmentLots };
    }
})();
