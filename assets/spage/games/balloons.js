// Bóng bay từ vựng: chạm đúng quả bóng mang từ tiếng Anh theo nghĩa tiếng Việt trước khi nó bay mất.
(() => {
    const root = document.querySelector('[data-balloons]');
    if (!root) return;

    const LIVES = 3;
    const BEST_KEY = 'mce.balloons.best';
    const COLORS = [
        { fill: '#2864dc', text: '#fff' }, { fill: '#f5823b', text: '#fff' }, { fill: '#f9d64b', text: '#142957' },
        { fill: '#2ec993', text: '#0f3d2c' }, { fill: '#ff6fa5', text: '#fff' }, { fill: '#8b5cf6', text: '#fff' },
    ];
    const pool = JSON.parse(root.dataset.words || '[]').map(([word, meaning]) => ({ word, meaning }));
    if (pool.length < 8) return;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        hearts: $('[data-hearts]'), popped: $('[data-popped]'), score: $('[data-score]'), meaning: $('[data-meaning]'),
        stage: $('[data-stage]'), field: $('[data-field]'), toast: $('[data-toast]'), paused: $('[data-paused]'),
        live: $('[data-live]'), best: $('[data-best]'), pause: $('[data-pause]'),
    };
    const canSpeak = Boolean(window.mceSpeech?.supported);

    let state = 'intro';   // intro | playing | paused | over
    let balloons = [];     // { node, word, meaning, x, y, speed, target, wave, gone, sway }
    let wave = 0;
    let target = null;     // { word, meaning }
    let waveStart = 0;     // thời điểm (giây chơi) bắt đầu đợt bóng hiện tại
    let playTime = 0;      // tổng giây đã chơi (không tính lúc tạm dừng)
    let lastFrame = 0;
    let frame = 0;
    let lives = LIVES;
    let score = 0;
    let popped = 0;
    let missed = [];       // [{ word, meaning }]
    let recent = [];       // các từ mục tiêu gần đây, tránh lặp lại
    let toastTimer = null;
    let escapeLimit = -96;

    const shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };
    const readBest = () => {
        try { const value = Number(localStorage.getItem(BEST_KEY)); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
    };
    const writeBest = (value) => { try { localStorage.setItem(BEST_KEY, String(value)); } catch { /* bộ nhớ bị chặn */ } };
    const say = (message) => { el.live.textContent = message; };
    const speak = (word) => { if (canSpeak) window.mceSpeech.speak(word); };

    function show(name) {
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
    }

    function showBest() {
        const best = readBest();
        el.best.hidden = best === null;
        el.best.textContent = best === null ? '' : `Kỷ lục của bạn: ${best} điểm`;
    }

    function renderHud() {
        el.hearts.textContent = '❤️'.repeat(lives) + '🤍'.repeat(LIVES - lives);
        el.hearts.setAttribute('aria-label', `Còn ${lives} mạng`);
        el.popped.textContent = String(popped);
        el.score.textContent = String(score);
    }

    function toast(message, kind) {
        clearTimeout(toastTimer);
        el.toast.textContent = message;
        el.toast.className = `balloons-toast ${kind}`;
        el.toast.hidden = false;
        toastTimer = setTimeout(() => { el.toast.hidden = true; }, 1500);
    }

    function addMissed(item) {
        if (!missed.some((entry) => entry.word === item.word)) missed.push(item);
    }

    // Thời gian (giây) để một quả bóng bay hết chiều cao màn chơi: giảm dần khi nổ được nhiều bóng.
    const crossTime = () => Math.max(3.4, 8 - popped * 0.2);
    const waveSize = (lanes) => Math.min(lanes, popped < 5 ? 3 : popped < 12 ? 4 : 5);
    const stageSize = () => ({ width: el.stage.clientWidth, height: el.stage.clientHeight });
    const balloonWidth = () => parseFloat(getComputedStyle(el.stage).getPropertyValue('--size')) || 100;

    function makeBalloon(item, color) {
        const node = document.createElement('button');
        node.type = 'button';
        node.className = 'balloon';
        node.style.setProperty('--b', color.fill);
        node.style.setProperty('--t', color.text);
        node.setAttribute('aria-label', `Bóng bay: ${item.word}`);
        const body = document.createElement('span');
        body.className = 'balloon-body';
        const word = document.createElement('span');
        word.className = 'balloon-word';
        word.lang = 'en';
        word.textContent = item.word;
        if (item.word.length >= 8) word.classList.add('long');
        else if (item.word.length >= 6) word.classList.add('mid');
        body.append(word);
        const string = document.createElement('span');
        string.className = 'balloon-string';
        string.setAttribute('aria-hidden', 'true');
        node.append(body, string);
        return node;
    }

    function pickTarget() {
        const fresh = pool.filter((item) => !recent.includes(item.word));
        const next = fresh[Math.floor(Math.random() * fresh.length)] ?? pool[0];
        recent = [...recent, next.word].slice(-Math.min(20, pool.length - 6));
        return next;
    }

    function startWave() {
        wave += 1;
        target = pickTarget();
        waveStart = playTime;
        const { width, height } = stageSize();
        const size = balloonWidth();
        // Bóng đúng coi như bay mất khi thân bóng đã gần hết khỏi mép trên.
        escapeLimit = -(size * 1.2 - 24);
        const lanes = Math.max(3, Math.min(6, Math.floor(width / (size + 14))));
        const count = waveSize(lanes);
        const laneWidth = width / lanes;
        const chosenLanes = shuffle([...Array(lanes).keys()]).slice(0, count);
        const distractors = shuffle(pool.filter((item) => item.word !== target.word)).slice(0, count - 1);
        const items = shuffle([{ ...target, target: true }, ...distractors.map((item) => ({ ...item, target: false }))]);
        const colors = shuffle(COLORS);
        const speed = (height + 220) / crossTime();
        items.forEach((item, i) => {
            const node = makeBalloon(item, colors[i % colors.length]);
            const jitter = (Math.random() - 0.5) * Math.max(0, laneWidth - size - 8);
            const balloon = {
                node, word: item.word, meaning: item.meaning, target: item.target, wave, gone: false,
                x: laneWidth * (chosenLanes[i] + 0.5) + jitter,
                // Bắt đầu ngay dưới mép dưới, lệch nhau để không bay thành một hàng.
                y: height - 30 + (item.target ? Math.random() * 80 : Math.random() * 140),
                speed: speed * (item.target ? 1 : 0.9 + Math.random() * 0.2),
                sway: Math.random() * Math.PI * 2,
            };
            node.addEventListener('pointerdown', (event) => { event.preventDefault(); tap(balloon); });
            node.addEventListener('click', () => tap(balloon));
            el.field.append(node);
            balloons.push(balloon);
            place(balloon);
        });
        el.meaning.textContent = target.meaning;
        el.meaning.classList.remove('flash');
        void el.meaning.offsetWidth;
        el.meaning.classList.add('flash');
        say(`Tìm từ có nghĩa: ${target.meaning}`);
    }

    function place(balloon) {
        const sway = reduceMotion ? 0 : Math.sin(playTime * 1.6 + balloon.sway) * 6;
        balloon.node.style.transform = `translate(${(balloon.x + sway).toFixed(1)}px, ${balloon.y.toFixed(1)}px) translateX(-50%)`;
    }

    // Cho các bóng còn lại của đợt cũ bay vụt lên rồi biến mất (không bấm được nữa).
    function releaseWave(number) {
        balloons.forEach((balloon) => {
            if (balloon.wave !== number || balloon.gone) return;
            balloon.gone = true;
            balloon.speed *= 3.5;
            balloon.node.classList.add('leaving');
            balloon.node.disabled = true;
            balloon.node.tabIndex = -1;
        });
    }

    function remove(balloon) {
        balloon.node.remove();
        balloons = balloons.filter((item) => item !== balloon);
    }

    function burst(balloon, kind, label) {
        balloon.gone = true;
        balloon.speed = 0;
        balloon.node.disabled = true;
        balloon.node.classList.add(kind === 'good' ? 'popped' : 'wrong');
        if (label) {
            const tag = document.createElement('span');
            tag.className = `balloon-points ${kind}`;
            tag.textContent = label;
            balloon.node.append(tag);
        }
        setTimeout(() => remove(balloon), reduceMotion ? 250 : 650);
    }

    function tap(balloon) {
        if (state !== 'playing' || balloon.gone) return;
        if (balloon.target) {
            const fraction = Math.max(0, 1 - (playTime - waveStart) / crossTime());
            const gained = 10 + Math.round(20 * fraction);
            score += gained;
            popped += 1;
            burst(balloon, 'good', `+${gained}`);
            speak(balloon.word);
            say(`Đúng! ${balloon.word}: ${balloon.meaning}. Cộng ${gained} điểm.`);
            releaseWave(balloon.wave);
            renderHud();
            startWave();
            return;
        }
        burst(balloon, 'bad', '✗');
        addMissed(target);
        toast(`✗ “${balloon.word}” là “${balloon.meaning}”`, 'bad');
        loseLife(`Sai rồi, ${balloon.word} nghĩa là ${balloon.meaning}.`);
    }

    function loseLife(message) {
        lives -= 1;
        renderHud();
        el.stage.classList.remove('hurt');
        void el.stage.offsetWidth;
        el.stage.classList.add('hurt');
        say(`${message} Còn ${lives} mạng.`);
        if (lives <= 0) endGame();
    }

    function escaped(balloon) {
        releaseWave(balloon.wave);
        addMissed(target);
        toast(`💨 Bay mất rồi! Đáp án: ${balloon.word}`, 'bad');
        speak(balloon.word);
        loseLife(`Bóng đúng đã bay mất. Đáp án là ${balloon.word}.`);
        if (state === 'playing') startWave();
    }

    function tick(now) {
        if (state !== 'playing') return;
        const dt = Math.min(0.05, (now - lastFrame) / 1000);
        lastFrame = now;
        playTime += dt;
        for (const balloon of [...balloons]) {
            balloon.y -= balloon.speed * dt;
            place(balloon);
            if (balloon.y < escapeLimit && balloon.target && !balloon.gone && balloon.wave === wave) {
                escaped(balloon);
                if (state !== 'playing') return;
            } else if (balloon.y < -280) {
                remove(balloon);
            }
        }
        frame = requestAnimationFrame(tick);
    }

    function run() {
        cancelAnimationFrame(frame);
        lastFrame = performance.now();
        frame = requestAnimationFrame(tick);
    }

    function startGame() {
        cancelAnimationFrame(frame);
        el.field.replaceChildren();
        balloons = [];
        wave = 0;
        lives = LIVES;
        score = 0;
        popped = 0;
        playTime = 0;
        missed = [];
        recent = [];
        el.toast.hidden = true;
        el.paused.hidden = true;
        el.stage.classList.remove('hurt');
        state = 'playing';
        show('play');
        renderHud();
        startWave();
        root.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
        run();
    }

    function pause() {
        if (state !== 'playing') return;
        state = 'paused';
        cancelAnimationFrame(frame);
        el.paused.hidden = false;
        say('Tạm dừng.');
        $('[data-resume]').focus();
    }

    function resume() {
        if (state !== 'paused') return;
        state = 'playing';
        el.paused.hidden = true;
        run();
    }

    function endGame() {
        cancelAnimationFrame(frame);
        clearTimeout(toastTimer);
        state = 'over';
        const previous = readBest();
        const newBest = score > 0 && (previous === null || score > previous);
        if (newBest) writeBest(score);
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'balloons', score } }));
        const best = newBest ? score : (previous ?? 0);
        $('[data-over-emoji]').textContent = popped >= 25 ? '🏆' : popped >= 10 ? '🎉' : '🎈';
        $('[data-over-headline]').textContent = popped >= 25 ? 'Cao thủ bóng bay!' : popped >= 10 ? 'Làm tốt lắm!' : 'Cố gắng thêm nhé!';
        $('[data-over-score]').textContent = String(score);
        $('[data-over-popped]').textContent = String(popped);
        $('[data-over-best]').textContent = `${best} điểm`;
        $('[data-new-best]').hidden = !newBest;
        const list = $('[data-missed]');
        list.replaceChildren(...missed.map((item) => {
            const li = document.createElement('li');
            const word = document.createElement('b');
            word.lang = 'en';
            word.textContent = item.word;
            li.append(word, ` – ${item.meaning}`);
            if (canSpeak) {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'balloons-say';
                button.textContent = '🔊';
                button.setAttribute('aria-label', `Nghe ${item.word}`);
                button.addEventListener('pointerdown', () => window.mceSpeech.prepare?.(item.word));
                button.addEventListener('click', () => speak(item.word));
                li.prepend(button);
            }
            return li;
        }));
        $('[data-missed-wrap]').hidden = missed.length === 0;
        say(`Hết mạng. Bạn được ${score} điểm, nổ ${popped} quả bóng.`);
        setTimeout(() => {
            if (state !== 'over') return;
            el.field.replaceChildren();
            balloons = [];
            show('over');
            showBest();
            screens.over.querySelector('[data-start]').focus();
        }, 700);
    }

    root.querySelectorAll('[data-start]').forEach((button) => button.addEventListener('click', startGame));
    el.pause.addEventListener('click', pause);
    $('[data-resume]').addEventListener('click', resume);
    $('[data-quit]').addEventListener('click', () => { if (state === 'paused') endGame(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    document.addEventListener('keydown', (event) => {
        if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
        if (event.key === 'Escape' || event.key === 'p' || event.key === 'P') {
            if (state === 'playing') { event.preventDefault(); pause(); } else if (state === 'paused' && event.key !== 'Escape') { event.preventDefault(); resume(); }
        }
    });

    showBest();
    root.hidden = false;
})();
