// Khủng long chạy: đưa chú khủng long vào làn có từ tiếng Anh đúng với nghĩa tiếng Việt đang hiện.
(() => {
    const root = document.querySelector('[data-runner]');
    if (!root) return;

    const LANES = 3;
    const HEARTS = 3;
    const PER_LEVEL = 5;
    const BEST_KEY = 'mce.runner.best';
    const C = { ink: '#142957', blue: '#2864dc', blueDark: '#1c4fb8', orange: '#f5823b', sun: '#f9d64b', sunSoft: '#fff5cb', sky: '#eaf2ff', green: '#1f9d55', red: '#d64545', white: '#ffffff' };
    let pool;
    try { pool = JSON.parse(root.dataset.words || '[]').map(([word, meaning]) => ({ word, meaning })); } catch { return; }
    if (pool.length < 8) return;

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        hearts: $('[data-hearts]'), score: $('[data-score]'), level: $('[data-level]'), pause: $('[data-pause]'), meaning: $('[data-meaning]'),
        stage: $('[data-stage]'), canvas: $('[data-canvas]'), toast: $('[data-toast]'), paused: $('[data-paused]'), resume: $('[data-resume]'),
        live: $('[data-live]'), best: $('[data-best]'),
    };
    const ctx = el.canvas.getContext('2d');
    const canSpeak = Boolean(window.mceSpeech?.supported);
    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const reduceMotion = () => Boolean(motionQuery?.matches);

    let W = 640;
    let H = 320;
    let groundTop = 80;
    let laneH = 80;
    let state = 'intro'; // intro | playing | paused | over
    let frame = 0;
    let last = 0;
    let time = 0;
    let deck = [];
    let cursor = 0;
    let wave = null;
    let leftovers = [];
    let effects = [];
    let score = 0;
    let level = 1;
    let correct = 0;
    let hearts = HEARTS;
    let missed = [];
    let scroll = 0;
    let hurtUntil = 0;
    let happyUntil = 0;
    let endTimer = null;
    let toastTimer = null;
    const dino = { lane: 1, y: 0 };

    const shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };
    const norm = (text) => text.trim().toLowerCase();
    const readBest = () => {
        try { const value = Number(localStorage.getItem(BEST_KEY)); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
    };
    const writeBest = (value) => { try { localStorage.setItem(BEST_KEY, String(value)); } catch { /* bộ nhớ bị chặn */ } };
    const say = (message) => { el.live.textContent = message; };
    const speak = (text) => { if (canSpeak) window.mceSpeech.speak(text); };
    const laneY = (lane) => groundTop + laneH * (lane + 0.5);
    const dinoScale = () => Math.min(laneH / 66, 1.45);
    const dinoX = () => Math.max(48 * dinoScale() + 6, W * 0.13);
    // Thời gian một viên đá chạy hết màn hình (giây): giảm dần theo cấp, như nhau trên mọi bề rộng màn hình.
    const travelTime = () => Math.max(1.75, 5.2 * 0.86 ** (level - 1));
    const speed = () => (W * 0.9) / travelTime();

    function show(name) {
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
    }

    function showBest() {
        const best = readBest();
        el.best.hidden = best === null;
        el.best.textContent = best === null ? '' : `Kỷ lục của bạn: ${best} điểm`;
    }

    function resize() {
        const width = Math.round(el.stage.clientWidth);
        if (!width) return;
        W = Math.max(280, width);
        H = Math.round(Math.min(380, Math.max(270, W * 0.46)));
        groundTop = Math.round(H * 0.2);
        laneH = (H - groundTop - 8) / LANES;
        // Trang có CSS zoom: nhân thêm để nét vẽ không bị mờ.
        const zoom = Number.parseFloat(getComputedStyle(document.body).zoom) || 1;
        const scale = Math.min(3, (window.devicePixelRatio || 1) * zoom);
        el.canvas.style.height = `${H}px`;
        el.canvas.width = Math.round(W * scale);
        el.canvas.height = Math.round(H * scale);
        ctx.setTransform(scale, 0, 0, scale, 0, 0);
        el.canvas.dataset.lanes = [0, 1, 2].map((lane) => Math.round(laneY(lane))).join(',');
        el.canvas.dataset.h = String(H);
        dino.y = laneY(dino.lane);
        draw();
    }

    function renderHud() {
        el.hearts.textContent = '❤️'.repeat(hearts) + '🤍'.repeat(HEARTS - hearts);
        el.hearts.setAttribute('aria-label', `Còn ${hearts} tim`);
        el.score.textContent = String(score);
        el.level.textContent = String(level);
    }

    function toast(text) {
        clearTimeout(toastTimer);
        el.toast.textContent = text;
        el.toast.classList.remove('show');
        void el.toast.offsetWidth;
        el.toast.classList.add('show');
        toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1300);
    }

    function nextEntry() {
        if (cursor >= deck.length) { deck = shuffle(pool); cursor = 0; }
        const entry = deck[cursor];
        cursor += 1;
        return entry;
    }

    function spawnWave() {
        const entry = nextEntry();
        const count = level >= 3 ? 3 : 2;
        const taken = new Set([norm(entry.meaning)]);
        const words = new Set([entry.word]);
        const wrong = [];
        for (const candidate of shuffle(pool)) {
            if (wrong.length === count - 1) break;
            if (words.has(candidate.word) || taken.has(norm(candidate.meaning))) continue;
            taken.add(norm(candidate.meaning));
            words.add(candidate.word);
            wrong.push(candidate);
        }
        const lanes = shuffle([0, 1, 2]).slice(0, count);
        ctx.font = labelFont();
        const items = [entry, ...wrong].map((item, i) => ({
            lane: lanes[i], word: item.word, meaning: item.meaning, correct: i === 0,
            width: Math.max(laneH * 1.1, ctx.measureText(item.word).width + 34), gone: false, cracked: false,
        }));
        wave = { entry, items, x: W + 30, resolved: false };
        el.meaning.textContent = entry.meaning;
        el.meaning.classList.remove('flash');
        void el.meaning.offsetWidth;
        el.meaning.classList.add('flash');
        say(`Tìm từ có nghĩa: ${entry.meaning}. Các từ: ${items.slice().sort((a, b) => a.lane - b.lane).map((item) => `làn ${item.lane + 1}: ${item.word}`).join(', ')}.`);
    }

    const labelFont = () => `800 ${Math.round(Math.min(20, Math.max(14, laneH * 0.27)))}px "Be Vietnam Pro", system-ui, sans-serif`;

    function burst(x, y, color, text) {
        effects.push({ x, y, color, text, born: time });
    }

    function loseHeart(reason) {
        hearts -= 1;
        hurtUntil = time + 1.1;
        if (!missed.some((entry) => entry.word === wave.entry.word)) missed.push(wave.entry);
        renderHud();
        el.stage.classList.remove('hit');
        void el.stage.offsetWidth;
        el.stage.classList.add('hit');
        say(`${reason} Từ đúng là ${wave.entry.word}. Còn ${hearts} tim.`);
        if (hearts <= 0) {
            state = 'ending';
            endTimer = setTimeout(endGame, 900);
        }
    }

    function resolveWave() {
        wave.resolved = true;
        const lane = Math.round((dino.y - groundTop) / laneH - 0.5);
        const hit = wave.items.find((item) => item.lane === lane);
        const x = dinoX() + laneH * 0.4;
        if (hit?.correct) {
            hit.gone = true;
            correct += 1;
            const gained = 10 * level;
            score += gained;
            happyUntil = time + 0.6;
            burst(x, laneY(lane), C.green, `+${gained}`);
            speak(hit.word);
            say(`Đúng! ${hit.word}: ${hit.meaning}. +${gained} điểm.`);
            if (correct % PER_LEVEL === 0) {
                level += 1;
                toast(`Cấp ${level}! Nhanh hơn rồi`);
                say(`Lên cấp ${level}!`);
            }
            renderHud();
        } else if (hit) {
            hit.cracked = true;
            burst(x, laneY(lane), C.red, '✕');
            loseHeart(`Ôi, đâm vào ${hit.word} (${hit.meaning}).`);
        } else {
            const right = wave.items.find((item) => item.correct);
            burst(x, laneY(right.lane), C.orange, 'Lỡ!');
            loseHeart('Lỡ mất từ đúng rồi!');
        }
        leftovers.push(wave);
        if (state === 'playing') spawnWave();
        else wave = null;
    }

    function update(dt) {
        time += dt;
        const v = speed();
        scroll += v * dt;
        // Khủng long trượt nhanh sang làn mới.
        const targetY = laneY(dino.lane);
        dino.y = reduceMotion() ? targetY : dino.y + (targetY - dino.y) * Math.min(1, dt * 18);
        if (Math.abs(dino.y - targetY) < 0.5) dino.y = targetY;
        if (wave && state === 'playing') {
            wave.x -= v * dt;
            if (!wave.resolved && wave.x <= dinoX() + laneH * 0.35) resolveWave();
        }
        leftovers.forEach((old) => { old.x -= v * dt; });
        leftovers = leftovers.filter((old) => old.x + 200 > 0);
        effects = effects.filter((effect) => time - effect.born < 0.9);
    }

    // ---------- Vẽ ----------
    function roundRect(x, y, w, h, r) {
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h);
    }

    function drawBackground() {
        const sky = ctx.createLinearGradient(0, 0, 0, groundTop);
        sky.addColorStop(0, '#cfe1ff');
        sky.addColorStop(1, C.sky);
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, groundTop + 2);
        // Mặt trời và mây (trôi chậm)
        ctx.fillStyle = C.sun;
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(W - 46, groundTop * 0.48, Math.min(22, groundTop * 0.3), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        const cloudShift = reduceMotion() ? 0 : scroll * 0.08;
        for (let i = 0; i < 4; i += 1) {
            const span = W + 160;
            const x = ((i * span) / 4 + 60 - cloudShift) % span;
            const cx = (x < -80 ? x + span : x);
            const cy = groundTop * (i % 2 ? 0.35 : 0.6);
            ctx.fillStyle = C.white;
            ctx.beginPath();
            ctx.ellipse(cx, cy, 26, 9, 0, 0, Math.PI * 2);
            ctx.ellipse(cx + 14, cy - 6, 14, 9, 0, 0, Math.PI * 2);
            ctx.fill();
        }
        // Đồi xa
        const hillShift = reduceMotion() ? 0 : (scroll * 0.25) % 240;
        ctx.fillStyle = '#b9d8a8';
        ctx.beginPath();
        ctx.moveTo(0, groundTop + 2);
        for (let x = -hillShift; x < W + 240; x += 240) {
            ctx.quadraticCurveTo(x + 60, groundTop - 26, x + 120, groundTop);
            ctx.quadraticCurveTo(x + 180, groundTop - 14, x + 240, groundTop);
        }
        ctx.lineTo(W, groundTop + 2);
        ctx.fill();
        // 3 làn đường
        const laneColors = ['#fff3c4', '#ffeaa8', '#fff3c4'];
        for (let lane = 0; lane < LANES; lane += 1) {
            ctx.fillStyle = laneColors[lane];
            ctx.fillRect(0, groundTop + lane * laneH, W, laneH + 1);
        }
        ctx.fillStyle = C.ink;
        ctx.fillRect(0, groundTop, W, 2);
        ctx.fillRect(0, H - 8, W, 8);
        // Vạch chia làn chạy theo tốc độ
        const dash = 34;
        const offset = reduceMotion() ? 0 : scroll % (dash * 2);
        ctx.fillStyle = 'rgba(20, 41, 87, .22)';
        for (let lane = 1; lane < LANES; lane += 1) {
            const y = groundTop + lane * laneH - 1.5;
            for (let x = -offset; x < W; x += dash * 2) ctx.fillRect(x, y, dash, 3);
        }
        // Sỏi nhỏ trên đường
        ctx.fillStyle = 'rgba(245, 130, 59, .35)';
        for (let i = 0; i < 14; i += 1) {
            const span = W + 40;
            const x = ((i * 97 + 30 - (reduceMotion() ? 0 : scroll)) % span + span) % span - 20;
            const y = groundTop + ((i * 53) % (laneH * LANES - 10)) + 5;
            ctx.beginPath();
            ctx.arc(x, y, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawStone(item, x) {
        if (item.gone) return;
        const y = laneY(item.lane);
        const h = Math.min(laneH * 0.72, 54);
        const w = item.width;
        const left = x - w / 2 + (item.cracked && !reduceMotion() ? Math.sin(time * 60) * 2 : 0);
        // Bóng
        ctx.fillStyle = 'rgba(20, 41, 87, .14)';
        ctx.beginPath();
        ctx.ellipse(x, y + h / 2 + 2, w / 2, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Viên đá
        ctx.fillStyle = C.ink;
        roundRect(left + 3, y - h / 2 + 4, w, h, h * 0.42);
        ctx.fill();
        ctx.fillStyle = item.cracked ? '#f4c7c7' : '#d9e5fb';
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2;
        roundRect(left, y - h / 2, w, h, h * 0.42);
        ctx.fill();
        ctx.stroke();
        // Đốm sáng và viên ngọc nhỏ
        ctx.fillStyle = 'rgba(255, 255, 255, .8)';
        ctx.beginPath();
        ctx.ellipse(left + h * 0.42, y - h * 0.26, h * 0.16, h * 0.07, -0.4, 0, Math.PI * 2);
        ctx.fill();
        const gx = left + w - 12;
        const gy = y - h / 2 + 2;
        ctx.fillStyle = C.sun;
        ctx.beginPath();
        ctx.moveTo(gx, gy - 7);
        ctx.lineTo(gx + 6, gy);
        ctx.lineTo(gx, gy + 7);
        ctx.lineTo(gx - 6, gy);
        ctx.closePath();
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.stroke();
        if (item.cracked) {
            ctx.strokeStyle = C.red;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x - 6, y - h / 2 + 2);
            ctx.lineTo(x + 2, y - 4);
            ctx.lineTo(x - 4, y + 4);
            ctx.lineTo(x + 4, y + h / 2 - 2);
            ctx.stroke();
        }
        ctx.fillStyle = C.ink;
        ctx.font = labelFont();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(item.word, x, y + 1);
    }

    function drawDino() {
        const s = dinoScale();
        const x = dinoX();
        const running = state === 'playing' && !reduceMotion();
        const bob = running ? Math.abs(Math.sin(time * 12)) * -3 * s : 0;
        const y = dino.y + bob;
        const hurt = time < hurtUntil;
        if (hurt && Math.floor(time * 12) % 2 === 0) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2.5;
        // Bóng dưới chân
        ctx.fillStyle = 'rgba(20, 41, 87, .16)';
        ctx.beginPath();
        ctx.ellipse(0, 31 - bob / s, 24, 5, 0, 0, Math.PI * 2);
        ctx.fill();
        // Chân (đung đưa khi chạy)
        const step = running ? Math.sin(time * 14) : 0;
        const leg = (dx, phase) => {
            ctx.save();
            ctx.translate(dx, 14);
            ctx.rotate(phase * 0.5);
            ctx.fillStyle = C.blueDark;
            roundRect(-5, 0, 10, 16, 5);
            ctx.fill();
            ctx.stroke();
            ctx.restore();
        };
        leg(-8, -step);
        // Đuôi
        ctx.fillStyle = C.blue;
        ctx.beginPath();
        ctx.moveTo(-18, -2);
        ctx.quadraticCurveTo(-40, 2 + step * 2, -44, 14);
        ctx.quadraticCurveTo(-30, 14, -14, 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        // Gai lưng màu cam
        ctx.fillStyle = C.orange;
        [[-16, -10], [-6, -17], [5, -19]].forEach(([sx, sy]) => {
            ctx.beginPath();
            ctx.moveTo(sx - 6, sy + 5);
            ctx.quadraticCurveTo(sx, sy - 8, sx + 6, sy + 5);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
        });
        // Thân
        ctx.fillStyle = C.blue;
        ctx.beginPath();
        ctx.ellipse(-2, 4, 22, 17, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Bụng vàng
        ctx.fillStyle = C.sun;
        ctx.beginPath();
        ctx.ellipse(4, 9, 12, 9, -0.2, 0, Math.PI * 2);
        ctx.fill();
        leg(8, step);
        // Tay nhỏ
        ctx.fillStyle = C.blue;
        ctx.beginPath();
        ctx.ellipse(16, 6, 6, 3.5, 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Đầu
        ctx.beginPath();
        ctx.ellipse(18, -16, 17, 14, -0.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Má hồng
        ctx.fillStyle = 'rgba(255, 140, 160, .75)';
        ctx.beginPath();
        ctx.ellipse(24, -8, 4, 2.6, 0, 0, Math.PI * 2);
        ctx.fill();
        // Mắt
        ctx.fillStyle = C.white;
        ctx.beginPath();
        ctx.ellipse(22, -20, 6, 6.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.stroke();
        if (hurt) {
            ctx.beginPath();
            ctx.moveTo(19, -23); ctx.lineTo(25, -17);
            ctx.moveTo(25, -23); ctx.lineTo(19, -17);
            ctx.stroke();
        } else {
            ctx.fillStyle = C.ink;
            ctx.beginPath();
            ctx.arc(23.5, -19.5, 3.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = C.white;
            ctx.beginPath();
            ctx.arc(24.6, -21, 1.1, 0, Math.PI * 2);
            ctx.fill();
        }
        // Miệng: cười, há to khi vừa ăn đúng
        ctx.strokeStyle = C.ink;
        ctx.lineWidth = 2;
        if (time < happyUntil) {
            ctx.fillStyle = '#c0392b';
            ctx.beginPath();
            ctx.ellipse(30, -10, 4.5, 4, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(28, -12, 5, 0.25 * Math.PI, 0.8 * Math.PI);
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawEffects() {
        effects.forEach((effect) => {
            const age = (time - effect.born) / 0.9;
            const rise = reduceMotion() ? 0 : age * 34;
            ctx.globalAlpha = Math.max(0, 1 - age);
            if (effect.color === C.green && !reduceMotion()) {
                ctx.fillStyle = C.sun;
                for (let i = 0; i < 8; i += 1) {
                    const angle = (i / 8) * Math.PI * 2;
                    const r = 10 + age * 36;
                    ctx.beginPath();
                    ctx.arc(effect.x + Math.cos(angle) * r, effect.y + Math.sin(angle) * r, 3.5 * (1 - age) + 1, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.font = `900 ${Math.round(Math.max(18, laneH * 0.34))}px "Baloo 2", system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 4;
            ctx.strokeStyle = C.white;
            ctx.strokeText(effect.text, effect.x + 26, effect.y - laneH * 0.45 - rise);
            ctx.fillStyle = effect.color;
            ctx.fillText(effect.text, effect.x + 26, effect.y - laneH * 0.45 - rise);
            ctx.globalAlpha = 1;
        });
    }

    function draw() {
        ctx.clearRect(0, 0, W, H);
        drawBackground();
        ctx.globalAlpha = 0.5;
        leftovers.forEach((old) => old.items.forEach((item) => drawStone(item, old.x)));
        ctx.globalAlpha = 1;
        if (wave) wave.items.forEach((item) => drawStone(item, wave.x));
        drawDino();
        drawEffects();
    }

    function loop(now) {
        const dt = Math.min(0.05, (now - last) / 1000 || 0);
        last = now;
        if (state === 'playing' || state === 'ending') update(dt);
        draw();
        if (state === 'playing' || state === 'ending') frame = requestAnimationFrame(loop);
    }

    // ---------- Điều khiển ----------
    function moveTo(lane) {
        if (state !== 'playing') return;
        dino.lane = Math.max(0, Math.min(LANES - 1, lane));
        el.canvas.dataset.lane = String(dino.lane);
    }

    function pause() {
        if (state !== 'playing') return;
        state = 'paused';
        cancelAnimationFrame(frame);
        el.paused.hidden = false;
        el.pause.setAttribute('aria-label', 'Chạy tiếp');
        el.pause.textContent = '▶';
        say('Đã tạm dừng.');
        el.resume.focus({ preventScroll: true });
    }

    function resume() {
        if (state !== 'paused') return;
        state = 'playing';
        el.paused.hidden = true;
        el.pause.setAttribute('aria-label', 'Tạm dừng');
        el.pause.textContent = '❚❚';
        last = performance.now();
        frame = requestAnimationFrame(loop);
    }

    function startGame() {
        clearTimeout(endTimer);
        cancelAnimationFrame(frame);
        deck = shuffle(pool);
        cursor = 0;
        score = 0;
        level = 1;
        correct = 0;
        hearts = HEARTS;
        missed = [];
        leftovers = [];
        effects = [];
        time = 0;
        hurtUntil = 0;
        happyUntil = 0;
        dino.lane = 1;
        el.canvas.dataset.lane = '1';
        show('play');
        el.paused.hidden = true;
        el.pause.textContent = '❚❚';
        el.pause.setAttribute('aria-label', 'Tạm dừng');
        resize();
        renderHud();
        state = 'playing';
        spawnWave();
        last = performance.now();
        frame = requestAnimationFrame(loop);
        root.scrollIntoView({ block: 'start' });
        el.canvas.focus?.({ preventScroll: true });
    }

    function endGame() {
        cancelAnimationFrame(frame);
        state = 'over';
        wave = null;
        const previous = readBest();
        const newBest = score > 0 && (previous === null || score > previous);
        if (newBest) writeBest(score);
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'runner', score } }));
        const best = newBest ? score : (previous ?? 0);
        $('[data-over-emoji]').textContent = correct >= 20 ? '🏆' : correct >= 8 ? '🦖' : '💪';
        $('[data-over-headline]').textContent = correct >= 20 ? 'Khủng long siêu tốc!' : correct >= 8 ? 'Chạy giỏi lắm!' : 'Hết tim rồi! Chạy lại nhé!';
        $('[data-over-score]').textContent = String(score);
        $('[data-over-level]').textContent = String(level);
        $('[data-over-correct]').textContent = String(correct);
        $('[data-over-best]').textContent = `${best} điểm`;
        $('[data-new-best]').hidden = !newBest;
        const list = $('[data-missed]');
        list.replaceChildren(...missed.map((entry) => {
            const item = document.createElement('li');
            const word = document.createElement('b');
            word.lang = 'en';
            word.textContent = entry.word;
            const meaning = document.createElement('span');
            meaning.lang = 'vi';
            meaning.textContent = entry.meaning;
            item.append(word, meaning);
            if (canSpeak) {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'runner-speak';
                button.textContent = '🔊';
                button.setAttribute('aria-label', `Nghe phát âm ${entry.word}`);
                button.addEventListener('click', () => speak(entry.word));
                item.append(button);
            }
            return item;
        }));
        $('[data-missed-box]').hidden = missed.length === 0;
        show('over');
        showBest();
        say(`Hết tim! ${score} điểm, cấp ${level}, ${correct} từ đúng.`);
        screens.over.querySelector('[data-start]').focus({ preventScroll: true });
    }

    root.querySelectorAll('[data-start]').forEach((button) => button.addEventListener('click', startGame));
    root.querySelectorAll('[data-move]').forEach((button) => button.addEventListener('click', () => moveTo(dino.lane + Number(button.dataset.move))));
    el.pause.addEventListener('click', () => (state === 'paused' ? resume() : pause()));
    el.resume.addEventListener('click', resume);

    document.addEventListener('keydown', (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
        if (state === 'paused' && (event.key === 'p' || event.key === 'P' || event.key === 'Escape')) { event.preventDefault(); resume(); return; }
        if (state !== 'playing') return;
        const up = ['ArrowUp', 'ArrowLeft', 'w', 'W'].includes(event.key);
        const down = ['ArrowDown', 'ArrowRight', 's', 'S'].includes(event.key);
        const pick = ['1', '2', '3'].indexOf(event.key);
        if (up || down) { event.preventDefault(); moveTo(dino.lane + (up ? -1 : 1)); return; }
        if (pick >= 0) { event.preventDefault(); moveTo(pick); return; }
        if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') { event.preventDefault(); pause(); }
    });

    // Vuốt lên/xuống để đổi làn, chạm vào một làn để nhảy tới làn đó.
    // Tính theo tỉ lệ trong khung canvas nên đúng cả khi trang có CSS zoom.
    let swipe = null;
    el.canvas.addEventListener('pointerdown', (event) => {
        if (state !== 'playing') return;
        swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    el.canvas.addEventListener('pointerup', (event) => {
        if (!swipe || swipe.id !== event.pointerId || state !== 'playing') { swipe = null; return; }
        const rect = el.canvas.getBoundingClientRect();
        const dy = event.clientY - swipe.y;
        const dx = event.clientX - swipe.x;
        swipe = null;
        if (Math.abs(dy) > rect.height * 0.08 && Math.abs(dy) > Math.abs(dx)) { moveTo(dino.lane + (dy < 0 ? -1 : 1)); return; }
        const y = ((event.clientY - rect.top) / rect.height) * H;
        if (y < groundTop) return;
        moveTo(Math.floor((y - groundTop) / laneH));
    });
    el.canvas.addEventListener('pointercancel', () => { swipe = null; });

    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    if ('ResizeObserver' in window) new ResizeObserver(() => resize()).observe(el.stage);
    else window.addEventListener('resize', resize);

    showBest();
    root.hidden = false;
})();
