// Bắn từ vũ trụ: gõ đúng từ tiếng Anh trên thiên thạch để tên lửa bắn hạ trước khi nó đâm vào.
(() => {
    const root = document.querySelector('[data-typing-game]');
    if (!root) return;

    const pool = JSON.parse(root.dataset.words || '[]')
        .map(([word, meaning]) => ({ word: String(word).toLowerCase(), meaning: String(meaning) }))
        .filter((entry) => /^[a-z]{3,9}$/.test(entry.word));
    if (pool.length < 20) return;

    const LIVES = 5;
    const HEAL_EVERY = 5; // bắn hạ đủ 5 thiên thạch thì hồi 1 mạng (nếu đang thiếu)
    const KILLS_PER_LEVEL = 8;
    const BEST_KEY = 'mce.typing.best';
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const $ = (selector) => root.querySelector(selector);
    const stage = $('[data-stage]');
    const canvas = $('[data-canvas]');
    const ctx = canvas.getContext('2d');
    const input = $('[data-input]');
    const screens = { intro: $('[data-screen="intro"]'), paused: $('[data-screen="paused"]'), over: $('[data-screen="over"]') };
    const el = {
        hud: $('[data-hud]'), hearts: $('[data-hearts]'), level: $('[data-level]'), combo: $('[data-combo]'),
        comboWrap: $('[data-combo-wrap]'), score: $('[data-score]'), typed: $('[data-typed]'), hint: $('[data-hint]'),
        pause: $('[data-pause]'), fullscreen: $('[data-fullscreen]'), sound: $('[data-sound]'), live: $('[data-live]'),
        best: $('[data-best]'), overEmoji: $('[data-over-emoji]'), overHeadline: $('[data-over-headline]'),
        newBest: $('[data-new-best]'), overScore: $('[data-over-score]'), overKills: $('[data-over-kills]'),
        overAccuracy: $('[data-over-accuracy]'), overWpm: $('[data-over-wpm]'), missedWrap: $('[data-missed-wrap]'),
        missed: $('[data-missed]'),
    };
    const fontFamily = getComputedStyle(root).fontFamily || 'system-ui, sans-serif';

    // ---------- trạng thái ----------
    let W = 800;
    let H = 480;
    let dpr = 1;
    let state = 'intro'; // intro | playing | paused | over
    let meteors = [];
    let bolts = [];
    let missiles = [];
    let particles = [];
    let rings = [];
    let floaters = [];
    let banner = null;
    let target = null;
    let lives = LIVES;
    let level = 1;
    let kills = 0;
    let score = 0;
    let streak = 0;
    let correctKeys = 0;
    let wrongKeys = 0;
    let playTime = 0;
    let spawnTimer = 0;
    let shake = 0;
    let hurt = 0;
    let typoFlash = 0;
    let rocketAngle = 0;
    let missed = [];
    let usedWords = new Set();
    let soundOn = true;
    let nextId = 1;
    let clock = 0;

    const rocket = () => ({ x: W / 2, y: H - 64 });
    const multiplier = () => Math.min(5, 1 + Math.floor(streak / 5));
    const travelTime = () => Math.max(4.2, 12 * 0.9 ** (level - 1));
    const spawnEvery = () => Math.max(0.85, 2.6 * 0.88 ** (level - 1));
    const maxOnScreen = () => Math.min(7, 2 + level);
    const rand = (min, max) => min + Math.random() * (max - min);

    // ---------- âm thanh ----------
    let audio = null;
    const sfx = (kind) => {
        if (!soundOn) return;
        try {
            audio ??= new (window.AudioContext || window.webkitAudioContext)();
            if (audio.state === 'suspended') audio.resume();
            const now = audio.currentTime;
            const gain = audio.createGain();
            gain.connect(audio.destination);
            if (kind === 'boom') {
                const length = Math.floor(audio.sampleRate * 0.35);
                const buffer = audio.createBuffer(1, length, audio.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 2;
                const noise = audio.createBufferSource();
                const filter = audio.createBiquadFilter();
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(1800, now);
                filter.frequency.exponentialRampToValueAtTime(200, now + 0.35);
                noise.buffer = buffer;
                noise.connect(filter).connect(gain);
                gain.gain.setValueAtTime(0.22, now);
                noise.start(now);
                return;
            }
            const osc = audio.createOscillator();
            osc.connect(gain);
            const tone = {
                zap: ['square', 980, 320, 0.05, 0.035],
                miss: ['triangle', 190, 120, 0.12, 0.09],
                hit: ['sawtooth', 160, 50, 0.4, 0.12],
                up: ['triangle', 520, 1040, 0.25, 0.08],
                heal: ['sine', 660, 1320, 0.3, 0.09],
            }[kind];
            if (!tone) return;
            const [type, from, to, length, volume] = tone;
            osc.type = type;
            osc.frequency.setValueAtTime(from, now);
            osc.frequency.exponentialRampToValueAtTime(to, now + length);
            gain.gain.setValueAtTime(volume, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + length);
            osc.start(now);
            osc.stop(now + length + 0.02);
        } catch { /* trình duyệt chặn âm thanh */ }
    };
    const speak = (word) => { if (soundOn && window.mceSpeech?.supported) window.mceSpeech.speak(word); };
    const announce = (text) => { el.live.textContent = text; };

    // ---------- kích thước ----------
    const resize = () => {
        const full = document.fullscreenElement === stage;
        W = Math.max(280, stage.clientWidth);
        H = full ? Math.max(320, stage.clientHeight) : Math.round(Math.min(540, Math.max(400, W * 0.6)));
        dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.style.height = `${H}px`;
        if (!full) stage.style.height = `${H}px`;
        else stage.style.height = '';
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        makeStars();
        meteors.forEach((m) => { m.x = Math.min(W - 20, Math.max(20, m.x)); });
    };

    // ---------- nền ----------
    let stars = [];
    const makeStars = () => {
        const count = Math.round((W * H) / 5200);
        stars = Array.from({ length: count }, () => ({
            x: Math.random() * W, y: Math.random() * H, z: rand(0.3, 1), tw: rand(0, Math.PI * 2),
        }));
    };

    const drawBackground = (dt) => {
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#08162e');
        sky.addColorStop(0.55, '#0f3352');
        sky.addColorStop(1, '#165a68');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);

        // vầng sáng cam ở góc trên phải
        const glow = ctx.createRadialGradient(W * 0.86, H * 0.12, 10, W * 0.86, H * 0.12, W * 0.45);
        glow.addColorStop(0, 'rgba(255, 145, 90, .35)');
        glow.addColorStop(1, 'rgba(255, 145, 90, 0)');
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        // sao trôi chậm (gần thì nhanh hơn)
        const drift = state === 'playing' ? 18 : 6;
        for (const star of stars) {
            star.y += drift * star.z * dt;
            if (star.y > H) { star.y -= H; star.x = Math.random() * W; }
            star.tw += dt * 2;
            const alpha = 0.35 + 0.45 * star.z * (0.6 + 0.4 * Math.sin(star.tw));
            ctx.fillStyle = `rgba(230, 244, 255, ${alpha})`;
            ctx.fillRect(star.x, star.y, star.z * 2, star.z * 2);
        }

        // mặt trăng lớn góc dưới trái
        const mx = W * 0.08;
        const my = H + W * 0.06;
        const mr = Math.max(120, W * 0.2);
        const moon = ctx.createRadialGradient(mx + mr * 0.3, my - mr * 0.5, mr * 0.1, mx, my, mr);
        moon.addColorStop(0, '#ffe8a3');
        moon.addColorStop(1, '#f0b95a');
        ctx.fillStyle = moon;
        ctx.beginPath();
        ctx.arc(mx, my, mr, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(160, 110, 40, .25)';
        [[0.35, -0.55, 0.12], [0.6, -0.25, 0.08], [0.1, -0.75, 0.07]].forEach(([dx, dy, r]) => {
            ctx.beginPath();
            ctx.arc(mx + dx * mr, my + dy * mr, r * mr, 0, Math.PI * 2);
            ctx.fill();
        });
    };

    // ---------- tên lửa ----------
    const drawRocket = (dt) => {
        const { x, y } = rocket();
        const aim = target && !target.doomed ? Math.atan2(target.x - x, -(target.y - y)) : 0;
        const wanted = Math.max(-0.7, Math.min(0.7, aim));
        rocketAngle += (wanted - rocketAngle) * Math.min(1, dt * 12);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rocketAngle);
        // lửa
        const flame = 18 + Math.sin(clock * 40) * 4 + Math.random() * 3;
        const fire = ctx.createLinearGradient(0, 26, 0, 26 + flame);
        fire.addColorStop(0, '#fff3b0');
        fire.addColorStop(0.5, '#ffb347');
        fire.addColorStop(1, 'rgba(255, 90, 60, 0)');
        ctx.fillStyle = fire;
        ctx.beginPath();
        ctx.moveTo(-9, 26);
        ctx.quadraticCurveTo(0, 26 + flame * 1.4, 9, 26);
        ctx.fill();
        // cánh
        ctx.fillStyle = '#ef5350';
        ctx.strokeStyle = '#7a1f1f';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(-14, 6); ctx.lineTo(-28, 28); ctx.lineTo(-12, 24); ctx.closePath();
        ctx.moveTo(14, 6); ctx.lineTo(28, 28); ctx.lineTo(12, 24); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // thân
        const body = ctx.createLinearGradient(-16, 0, 16, 0);
        body.addColorStop(0, '#dfe7f2');
        body.addColorStop(0.45, '#ffffff');
        body.addColorStop(1, '#b9c6d8');
        ctx.fillStyle = body;
        ctx.strokeStyle = '#1e2a44';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -38);
        ctx.bezierCurveTo(18, -24, 17, 10, 13, 27);
        ctx.lineTo(-13, 27);
        ctx.bezierCurveTo(-17, 10, -18, -24, 0, -38);
        ctx.fill(); ctx.stroke();
        // mũi đỏ
        ctx.fillStyle = '#ef5350';
        ctx.beginPath();
        ctx.moveTo(0, -38);
        ctx.bezierCurveTo(9, -31, 12, -24, 13, -20);
        ctx.lineTo(-13, -20);
        ctx.bezierCurveTo(-12, -24, -9, -31, 0, -38);
        ctx.fill(); ctx.stroke();
        // cửa sổ
        ctx.fillStyle = '#4fc3f7';
        ctx.beginPath(); ctx.arc(0, -4, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.75)';
        ctx.beginPath(); ctx.arc(-2.5, -6.5, 2.4, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    };
    const noseOf = () => {
        const { x, y } = rocket();
        return { x: x + Math.sin(rocketAngle) * 38, y: y - Math.cos(rocketAngle) * 38 };
    };

    // ---------- thiên thạch ----------
    const pickWord = () => {
        const busy = new Set(meteors.filter((m) => !m.doomed).map((m) => m.word[0]));
        const longest = level <= 2 ? 5 : level <= 4 ? 7 : 9;
        const fits = (entry, strict) => !busy.has(entry.word[0]) && !usedWords.has(entry.word) && (!strict || entry.word.length <= longest);
        let options = pool.filter((entry) => fits(entry, true));
        if (options.length === 0) options = pool.filter((entry) => fits(entry, false));
        if (options.length === 0) { usedWords = new Set(); options = pool.filter((entry) => !busy.has(entry.word[0])); }
        if (options.length === 0) return null;
        const entry = options[Math.floor(Math.random() * options.length)];
        usedWords.add(entry.word);
        return entry;
    };
    const spawn = () => {
        const entry = pickWord();
        if (!entry) return;
        const r = rand(20, 30);
        const x = rand(Math.min(90, W / 4), Math.max(W - 90, (W * 3) / 4));
        const y = -r - 10;
        const goal = rocket();
        const dist = Math.hypot(goal.x - x, goal.y - y);
        const speed = dist / travelTime();
        const shape = Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2, k: rand(0.78, 1.08) }));
        const craters = Array.from({ length: 3 }, () => ({ a: rand(0, Math.PI * 2), d: rand(0.1, 0.55), s: rand(0.12, 0.22) }));
        meteors.push({
            id: nextId++, ...entry, x, y, r, rot: rand(0, Math.PI * 2), spin: rand(-1.2, 1.2),
            vx: ((goal.x - x) / dist) * speed, vy: ((goal.y - y) / dist) * speed,
            typed: 0, doomed: false, shape, craters, wobble: 0, born: clock,
        });
    };

    const roundRect = (x, y, w, h, r) => {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
    };

    const drawMeteor = (m) => {
        const locked = m === target;
        const sway = m.wobble > 0 ? Math.sin(clock * 60) * m.wobble * 6 : 0;
        const x = m.x + sway;
        // đuôi lửa ngược hướng bay
        const speed = Math.hypot(m.vx, m.vy) || 1;
        const tx = x - (m.vx / speed) * m.r * 3.2;
        const ty = m.y - (m.vy / speed) * m.r * 3.2;
        const tail = ctx.createLinearGradient(x, m.y, tx, ty);
        tail.addColorStop(0, 'rgba(255, 170, 80, .55)');
        tail.addColorStop(1, 'rgba(255, 120, 60, 0)');
        ctx.strokeStyle = tail;
        ctx.lineCap = 'round';
        ctx.lineWidth = m.r * 1.3;
        ctx.beginPath(); ctx.moveTo(x, m.y); ctx.lineTo(tx, ty); ctx.stroke();

        ctx.save();
        ctx.translate(x, m.y);
        ctx.rotate(m.rot);
        const rock = ctx.createRadialGradient(-m.r * 0.35, -m.r * 0.35, m.r * 0.1, 0, 0, m.r * 1.1);
        rock.addColorStop(0, locked ? '#c7a183' : '#a98468');
        rock.addColorStop(1, locked ? '#6d4c3d' : '#5b3f32');
        ctx.fillStyle = rock;
        ctx.strokeStyle = '#2b1d17';
        ctx.lineWidth = 2;
        ctx.beginPath();
        m.shape.forEach((p, i) => {
            const px = Math.cos(p.a) * m.r * p.k;
            const py = Math.sin(p.a) * m.r * p.k;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        });
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(40, 25, 18, .35)';
        m.craters.forEach((c) => {
            ctx.beginPath();
            ctx.arc(Math.cos(c.a) * m.r * c.d, Math.sin(c.a) * m.r * c.d, m.r * c.s, 0, Math.PI * 2);
            ctx.fill();
        });
        ctx.restore();

        if (locked) {
            ctx.save();
            ctx.translate(x, m.y);
            ctx.rotate(clock * 2.5);
            ctx.strokeStyle = '#ffd54f';
            ctx.lineWidth = 2.5;
            ctx.setLineDash([8, 7]);
            ctx.beginPath(); ctx.arc(0, 0, m.r + 9, 0, Math.PI * 2); ctx.stroke();
            ctx.restore();
        }

        // nhãn từ
        ctx.font = `800 ${W < 480 ? 15 : 17}px ${fontFamily}`;
        const done = m.word.slice(0, m.typed);
        const rest = m.word.slice(m.typed);
        const wDone = ctx.measureText(done).width;
        const wAll = ctx.measureText(m.word).width;
        const padX = 10;
        const pillW = wAll + padX * 2;
        const pillH = W < 480 ? 26 : 28;
        const px = Math.max(4, Math.min(W - pillW - 4, x - pillW / 2));
        const py = m.y - m.r - pillH - 10;
        ctx.save();
        if (locked) { ctx.shadowColor = 'rgba(255, 213, 79, .9)'; ctx.shadowBlur = 14; }
        ctx.fillStyle = locked ? '#fffbea' : 'rgba(255, 255, 255, .94)';
        roundRect(px, py, pillW, pillH, pillH / 2);
        ctx.fill();
        ctx.restore();
        ctx.lineWidth = locked ? 3 : 1.5;
        ctx.strokeStyle = locked ? '#ffb300' : 'rgba(30, 42, 68, .5)';
        roundRect(px, py, pillW, pillH, pillH / 2);
        ctx.stroke();
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f4511e';
        ctx.fillText(done, px + padX, py + pillH / 2 + 1);
        ctx.fillStyle = '#1e2a44';
        ctx.fillText(rest, px + padX + wDone, py + pillH / 2 + 1);
        // nghĩa tiếng Việt
        ctx.font = `700 ${W < 480 ? 11 : 12}px ${fontFamily}`;
        const meaning = m.meaning.length > 28 ? `${m.meaning.slice(0, 27)}…` : m.meaning;
        const mw = ctx.measureText(meaning).width + 12;
        const mx = Math.max(4, Math.min(W - mw - 4, x - mw / 2));
        ctx.fillStyle = 'rgba(8, 22, 46, .72)';
        roundRect(mx, py + pillH + 3, mw, 17, 8.5);
        ctx.fill();
        ctx.fillStyle = '#d6ecff';
        ctx.fillText(meaning, mx + 6, py + pillH + 12);
    };

    // ---------- hiệu ứng ----------
    const burst = (x, y, colors, count) => {
        const n = reduceMotion ? Math.ceil(count / 3) : count;
        for (let i = 0; i < n; i += 1) {
            const a = rand(0, Math.PI * 2);
            const s = rand(60, 260);
            particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.35, 0.8), max: 0.8, size: rand(2, 5), color: colors[i % colors.length] });
        }
        rings.push({ x, y, r: 6, life: 0.4 });
    };
    const floatText = (x, y, text, color) => floaters.push({ x, y, text, color, life: 1 });

    // ---------- gõ phím ----------
    const typo = () => {
        wrongKeys += 1;
        streak = 0;
        typoFlash = 0.25;
        if (target) target.wobble = 0.3;
        sfx('miss');
        updateHud();
    };
    const handleLetter = (ch) => {
        if (state !== 'playing') return;
        if (!target) {
            const { x, y } = rocket();
            const options = meteors.filter((m) => !m.doomed && m.word[0] === ch);
            if (options.length === 0) { typo(); return; }
            options.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y));
            target = options[0];
            announce(`Mục tiêu: ${target.word}`);
        } else if (target.word[target.typed] !== ch) {
            // Gõ sai giữa chừng: xoá hết, phải gõ lại từ chữ đầu.
            const m = target;
            if (m.typed > 0) floatText(m.x, m.y - m.r - 12, 'Gõ lại từ đầu!', '#ff8a80');
            typo();
            m.typed = 0;
            m.wobble = 0.3;
            target = null;
            updateTyped();
            return;
        }
        target.typed += 1;
        correctKeys += 1;
        const nose = noseOf();
        bolts.push({ x1: nose.x, y1: nose.y, x2: target.x, y2: target.y, life: 0.12 });
        sfx('zap');
        if (target.typed === target.word.length) complete(target);
        updateTyped();
    };
    const backspace = () => {
        if (state !== 'playing' || !target) return;
        target.typed -= 1;
        if (target.typed <= 0) { target.typed = 0; target = null; }
        updateTyped();
    };
    const releaseTarget = () => {
        if (!target) return;
        target.typed = 0;
        target = null;
        updateTyped();
    };
    const complete = (m) => {
        m.doomed = true;
        target = null;
        streak += 1;
        kills += 1;
        const points = (10 + m.word.length * 3) * multiplier();
        score += points;
        m.points = points;
        const nose = noseOf();
        missiles.push({ x: nose.x, y: nose.y, m, trail: [] });
        speak(m.word);
        announce(`Bắn hạ ${m.word}: ${m.meaning}`);
        if (kills % HEAL_EVERY === 0 && lives < LIVES) {
            lives += 1;
            floatText(m.x, m.y + m.r + 18, '+1 ❤️', '#ff8fa3');
            announce(`Hồi một mạng, còn ${lives}`);
            sfx('heal');
        }
        if (kills % KILLS_PER_LEVEL === 0) {
            level += 1;
            banner = { text: `Cấp ${level}!`, life: 1.6 };
            sfx('up');
        }
        updateHud();
    };
    const explode = (m) => {
        burst(m.x, m.y, ['#ffd54f', '#ff8a65', '#fff3e0', '#a1887f'], 22);
        floatText(m.x, m.y - m.r - 20, `+${m.points}`, '#ffe082');
        sfx('boom');
        shake = Math.max(shake, 4);
    };
    const crash = (m) => {
        lives -= 1;
        streak = 0;
        hurt = 0.45;
        shake = 12;
        if (target === m) target = null;
        missed.push({ word: m.word, meaning: m.meaning });
        const { x, y } = rocket();
        burst(x, y - 10, ['#ff5252', '#ffab40', '#ffffff'], 26);
        sfx('hit');
        announce(lives > 0 ? `Mất một mạng, còn ${lives}` : 'Hết mạng');
        updateHud();
        updateTyped();
        if (lives <= 0) gameOver();
    };

    // ---------- vòng lặp ----------
    const update = (dt) => {
        playTime += dt;
        spawnTimer -= dt;
        const active = meteors.filter((m) => !m.doomed).length;
        if ((spawnTimer <= 0 && active < maxOnScreen()) || active === 0) {
            spawn();
            spawnTimer = spawnEvery() * rand(0.8, 1.2);
        }
        const { x: rx, y: ry } = rocket();
        for (const m of meteors) {
            m.x += m.vx * dt;
            m.y += m.vy * dt;
            m.rot += m.spin * dt;
            m.wobble = Math.max(0, m.wobble - dt);
            if (!m.doomed && Math.hypot(m.x - rx, m.y - ry) < m.r + 24) {
                m.dead = true;
                crash(m);
                if (state !== 'playing') return;
            }
        }
        for (const missile of missiles) {
            const dx = missile.m.x - missile.x;
            const dy = missile.m.y - missile.y;
            const dist = Math.hypot(dx, dy);
            const step = 1400 * dt;
            missile.trail.push({ x: missile.x, y: missile.y });
            if (missile.trail.length > 8) missile.trail.shift();
            if (dist <= step + missile.m.r * 0.5) {
                missile.done = true;
                missile.m.dead = true;
                explode(missile.m);
            } else {
                missile.x += (dx / dist) * step;
                missile.y += (dy / dist) * step;
            }
        }
        missiles = missiles.filter((missile) => !missile.done);
        meteors = meteors.filter((m) => !m.dead && m.y < H + 80);
    };

    const updateEffects = (dt) => {
        for (const p of particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; p.life -= dt; }
        particles = particles.filter((p) => p.life > 0);
        for (const ring of rings) { ring.r += 260 * dt; ring.life -= dt; }
        rings = rings.filter((ring) => ring.life > 0);
        for (const f of floaters) { f.y -= 40 * dt; f.life -= dt; }
        floaters = floaters.filter((f) => f.life > 0);
        for (const bolt of bolts) bolt.life -= dt;
        bolts = bolts.filter((bolt) => bolt.life > 0);
        if (banner) { banner.life -= dt; if (banner.life <= 0) banner = null; }
        shake = Math.max(0, shake - dt * 30);
        hurt = Math.max(0, hurt - dt);
        typoFlash = Math.max(0, typoFlash - dt);
    };

    const draw = (dt) => {
        ctx.save();
        if (shake > 0 && !reduceMotion) ctx.translate(rand(-shake, shake), rand(-shake, shake));
        drawBackground(dt);
        for (const m of meteors) if (m !== target) drawMeteor(m);
        if (target) drawMeteor(target);
        for (const bolt of bolts) {
            ctx.strokeStyle = `rgba(128, 222, 234, ${bolt.life / 0.12})`;
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(bolt.x1, bolt.y1); ctx.lineTo(bolt.x2, bolt.y2); ctx.stroke();
        }
        for (const missile of missiles) {
            missile.trail.forEach((point, i) => {
                ctx.fillStyle = `rgba(255, 213, 79, ${(i + 1) / missile.trail.length * 0.6})`;
                ctx.beginPath(); ctx.arc(point.x, point.y, 2 + i * 0.4, 0, Math.PI * 2); ctx.fill();
            });
            ctx.fillStyle = '#fffde7';
            ctx.beginPath(); ctx.arc(missile.x, missile.y, 5, 0, Math.PI * 2); ctx.fill();
        }
        drawRocket(dt);
        for (const ring of rings) {
            ctx.strokeStyle = `rgba(255, 236, 179, ${ring.life / 0.4})`;
            ctx.lineWidth = 3;
            ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2); ctx.stroke();
        }
        for (const p of particles) {
            ctx.globalAlpha = Math.max(0, p.life / p.max);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        }
        ctx.globalAlpha = 1;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const f of floaters) {
            ctx.globalAlpha = Math.min(1, f.life * 1.5);
            ctx.font = `900 22px ${fontFamily}`;
            ctx.lineWidth = 4;
            ctx.strokeStyle = '#1e2a44';
            ctx.strokeText(f.text, f.x, f.y);
            ctx.fillStyle = f.color;
            ctx.fillText(f.text, f.x, f.y);
        }
        ctx.globalAlpha = 1;
        if (banner) {
            ctx.globalAlpha = Math.min(1, banner.life);
            ctx.font = `900 ${W < 480 ? 34 : 48}px ${fontFamily}`;
            ctx.lineWidth = 6;
            ctx.strokeStyle = '#1e2a44';
            ctx.strokeText(banner.text, W / 2, H * 0.4);
            ctx.fillStyle = '#ffd54f';
            ctx.fillText(banner.text, W / 2, H * 0.4);
            ctx.globalAlpha = 1;
        }
        ctx.restore();
        if (hurt > 0) {
            const edge = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
            edge.addColorStop(0, 'rgba(255, 60, 60, 0)');
            edge.addColorStop(1, `rgba(255, 60, 60, ${hurt})`);
            ctx.fillStyle = edge;
            ctx.fillRect(0, 0, W, H);
        }
    };

    let last = 0;
    let visible = true;
    let frame = 0;
    const loop = (time) => {
        frame = 0;
        const dt = Math.min(0.05, last ? (time - last) / 1000 : 0);
        last = time;
        clock += dt;
        if (state === 'playing') update(dt);
        if (state !== 'paused') updateEffects(dt);
        draw(state === 'paused' ? 0 : dt);
        schedule();
    };
    const schedule = () => {
        if (!frame && visible) frame = requestAnimationFrame(loop);
    };
    if ('IntersectionObserver' in window) {
        // Chỉ tự tạm dừng khi màn chơi khuất hẳn hơn 1 giây (bàn phím ảo bật lên có thể làm khuất trong chốc lát).
        let hideTimer = 0;
        new IntersectionObserver(([entry]) => {
            clearTimeout(hideTimer);
            if (entry.isIntersecting) {
                visible = true;
                last = 0;
                schedule();
            } else {
                hideTimer = setTimeout(() => {
                    if (state === 'playing') pause();
                    visible = false;
                }, 1000);
            }
        }).observe(stage);
    }

    // ---------- giao diện ----------
    const updateHud = () => {
        el.hearts.textContent = '❤️'.repeat(Math.max(0, lives)) + '🤍'.repeat(Math.max(0, LIVES - lives));
        el.hearts.setAttribute('aria-label', `Còn ${lives} mạng`);
        el.level.textContent = String(level);
        el.combo.textContent = String(multiplier());
        el.comboWrap.classList.toggle('is-hot', multiplier() > 1);
        el.score.textContent = String(score);
    };
    const updateTyped = () => {
        if (target) {
            el.typed.textContent = target.word.slice(0, target.typed).toUpperCase();
            el.typed.hidden = false;
        } else {
            el.typed.textContent = '';
            el.typed.hidden = true;
        }
    };
    const show = (name) => {
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
    };
    const readBest = () => {
        try { const value = Number(localStorage.getItem(BEST_KEY)); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
    };
    const writeBest = (value) => { try { localStorage.setItem(BEST_KEY, String(value)); } catch { /* bộ nhớ bị chặn */ } };
    const showBest = () => {
        const best = readBest();
        el.best.hidden = !best;
        if (best) el.best.textContent = `🏆 Kỷ lục của bạn: ${best} điểm`;
    };

    const focusInput = () => { try { input.focus({ preventScroll: true }); } catch { input.focus(); } };

    const start = () => {
        meteors = []; bolts = []; missiles = []; particles = []; rings = []; floaters = [];
        target = null; banner = { text: 'Cấp 1', life: 1.2 };
        lives = LIVES; level = 1; kills = 0; score = 0; streak = 0;
        correctKeys = 0; wrongKeys = 0; playTime = 0; spawnTimer = 0.6; missed = []; usedWords = new Set();
        state = 'playing';
        show(null);
        el.hud.hidden = false;
        el.hint.hidden = false;
        updateHud();
        updateTyped();
        if (stage.getBoundingClientRect().top < 0 || stage.getBoundingClientRect().bottom > window.innerHeight) {
            root.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
        }
        focusInput();
        last = 0;
        schedule();
    };
    const pause = () => {
        if (state !== 'playing') return;
        state = 'paused';
        show('paused');
        screens.paused.querySelector('[data-resume]').focus();
    };
    const resume = () => {
        if (state !== 'paused') return;
        state = 'playing';
        show(null);
        last = 0;
        focusInput();
        schedule();
    };
    const gameOver = () => {
        state = 'over';
        target = null;
        updateTyped();
        el.hint.hidden = true;
        const best = readBest();
        const isBest = score > 0 && (!best || score > best);
        if (isBest) writeBest(score);
        // Báo kết quả cho tài khoản (nếu đã đăng nhập): ghi kỷ lục, chuỗi ngày, nhiệm vụ.
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'typing', score } }));
        const accuracy = correctKeys + wrongKeys > 0 ? Math.round((correctKeys / (correctKeys + wrongKeys)) * 100) : 0;
        const wpm = playTime > 5 ? Math.round((correctKeys / 5) / (playTime / 60)) : 0;
        el.overEmoji.textContent = kills >= 24 ? '🏆' : kills >= 10 ? '🚀' : '☄️';
        el.overHeadline.textContent = kills >= 24 ? 'Phi công xuất sắc!' : kills >= 10 ? 'Bắn giỏi lắm!' : 'Thiên thạch đã thắng lần này';
        el.newBest.hidden = !isBest;
        el.overScore.textContent = String(score);
        el.overKills.textContent = `${kills} từ`;
        el.overAccuracy.textContent = `${accuracy}%`;
        el.overWpm.textContent = `${wpm} từ/phút`;
        el.missed.replaceChildren();
        const seen = new Set();
        missed.filter((item) => !seen.has(item.word) && seen.add(item.word)).forEach((item) => {
            const li = document.createElement('li');
            const word = document.createElement('b');
            word.lang = 'en';
            word.textContent = item.word;
            li.append(word, ` · ${item.meaning} `);
            if (window.mceSpeech?.supported) {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'typing-say';
                button.textContent = '🔊';
                button.setAttribute('aria-label', `Nghe phát âm ${item.word}`);
                button.addEventListener('click', () => window.mceSpeech.speak(item.word));
                li.append(button);
            }
            el.missed.append(li);
        });
        el.missedWrap.hidden = seen.size === 0;
        show('over');
        screens.over.querySelector('[data-start]').focus();
        announce(`Hết lượt. ${score} điểm, bắn hạ ${kills} từ.`);
    };

    // ---------- sự kiện ----------
    root.querySelectorAll('[data-start]').forEach((button) => button.addEventListener('click', start));
    $('[data-resume]').addEventListener('click', resume);
    $('[data-quit]').addEventListener('click', () => { state = 'playing'; gameOver(); });
    el.pause.addEventListener('click', () => (state === 'playing' ? pause() : resume()));
    el.sound.addEventListener('click', () => {
        soundOn = !soundOn;
        el.sound.textContent = soundOn ? '🔊' : '🔇';
        el.sound.setAttribute('aria-pressed', String(soundOn));
        focusInput();
    });
    el.fullscreen.addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen?.();
        else stage.requestFullscreen?.().catch(() => {});
        focusInput();
    });
    document.addEventListener('fullscreenchange', () => { resize(); focusInput(); });
    canvas.addEventListener('pointerdown', () => { if (state === 'playing') focusInput(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });

    const isOtherField = (node) => node && node !== input && /^(INPUT|TEXTAREA|SELECT)$/.test(node.tagName);
    document.addEventListener('keydown', (event) => {
        if (state !== 'playing' || event.ctrlKey || event.metaKey || event.altKey) return;
        if (isOtherField(event.target)) return;
        if (/^[a-z]$/i.test(event.key)) {
            event.preventDefault();
            handleLetter(event.key.toLowerCase());
        } else if (event.key === 'Backspace') {
            event.preventDefault();
            backspace();
        } else if (event.key === 'Escape') {
            event.preventDefault();
            releaseTarget();
        }
    });
    // Bàn phím ảo trên điện thoại không gửi keydown có chữ: đọc từ ô nhập ẩn.
    // Ô luôn giữ một ký tự gác "·": bị xoá nghĩa là người dùng bấm Backspace.
    const SENTINEL = '·';
    input.value = SENTINEL;
    input.addEventListener('input', () => {
        const value = input.value;
        if (!value.startsWith(SENTINEL)) backspace();
        for (const ch of value.replace(SENTINEL, '').toLowerCase()) if (/[a-z]/.test(ch)) handleLetter(ch);
        input.value = SENTINEL;
    });

    if ('ResizeObserver' in window) new ResizeObserver(() => resize()).observe(stage);
    window.addEventListener('resize', resize);

    showBest();
    updateHud();
    resize();
    root.hidden = false;
    resize();
    schedule();
})();
