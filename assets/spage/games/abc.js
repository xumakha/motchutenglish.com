// Bảng chữ cái ABC: học 26 chữ cái (nghe đọc + từ ví dụ) và chơi tìm chữ theo tiếng đọc.
(() => {
    const root = document.querySelector('[data-abc]');
    if (!root) return;

    const ALPHABET = [
        ['A', 'apple', '🍎', 'quả táo'], ['B', 'ball', '⚽', 'quả bóng'], ['C', 'cat', '🐱', 'con mèo'],
        ['D', 'dog', '🐶', 'con chó'], ['E', 'elephant', '🐘', 'con voi'], ['F', 'fish', '🐟', 'con cá'],
        ['G', 'giraffe', '🦒', 'hươu cao cổ'], ['H', 'hat', '👒', 'cái mũ'], ['I', 'ice cream', '🍦', 'kem'],
        ['J', 'juice', '🧃', 'nước ép'], ['K', 'kite', '🪁', 'con diều'], ['L', 'lion', '🦁', 'sư tử'],
        ['M', 'monkey', '🐵', 'con khỉ'], ['N', 'nest', '🪺', 'cái tổ chim'], ['O', 'orange', '🍊', 'quả cam'],
        ['P', 'pig', '🐷', 'con lợn'], ['Q', 'queen', '👸', 'nữ hoàng'], ['R', 'rabbit', '🐰', 'con thỏ'],
        ['S', 'sun', '☀️', 'mặt trời'], ['T', 'tiger', '🐯', 'con hổ'], ['U', 'umbrella', '☂️', 'cái ô'],
        ['V', 'violin', '🎻', 'đàn vi-ô-lông'], ['W', 'watermelon', '🍉', 'quả dưa hấu'], ['X', 'xylophone', '🎶', 'đàn mộc cầm'],
        ['Y', 'yo-yo', '🪀', 'con quay yo-yo'], ['Z', 'zebra', '🦓', 'ngựa vằn'],
    ].map(([letter, word, emoji, meaning]) => ({ letter, word, emoji, meaning }));
    const ROUNDS = 10;
    const POINTS = [10, 6, 3];      // điểm theo số lần chọn sai trước khi đúng
    const TONES = 5;
    const BEST_KEY = 'mce.abc.best';

    const $ = (selector) => root.querySelector(selector);
    const screens = ['intro', 'learn', 'find', 'over'].reduce((all, name) => ({ ...all, [name]: $(`[data-screen="${name}"]`) }), {});
    const tabs = $('[data-tabs]');
    const live = $('[data-live]');
    const speech = window.mceSpeech?.supported ? window.mceSpeech : null;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let mode = 'intro';
    let index = 0;          // chữ đang học
    let auto = false;       // đang tự đọc A → Z
    let token = 0;          // huỷ chuỗi đọc cũ khi người dùng thao tác
    let rounds = [];
    let round = 0;
    let misses = [];
    let solved = false;
    let score = 0;
    let firstTry = 0;
    let nextTimer = null;
    let lastMiss = null;    // chữ vừa chọn sai, để rung một lần

    const say = (message) => { live.textContent = message; };
    const wait = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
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

    // Đọc một câu; trả về Promise xong khi đọc hết (hoặc ước lượng thời gian nếu máy không có giọng đọc).
    function speakOne(text) {
        if (!speech) return wait(900);
        return new Promise((resolve) => {
            let done = false;
            const finish = () => { if (!done) { done = true; resolve(); } };
            speech.speak(text, { onend: finish });
            setTimeout(finish, 6000);
        });
    }

    // Chuỗi đọc của một chữ: "A." → "apple." → "A is for apple."
    async function readLetter(position, current) {
        const { letter, word } = ALPHABET[position];
        for (const [text, gap] of [[`${letter}.`, 800], [`${word}.`, 800], [`${letter} is for ${word}.`, 1000]]) {
            if (current !== token) return false;
            await speakOne(text);
            if (current !== token) return false;
            await wait(gap);
        }
        return current === token;
    }

    function show(name) {
        mode = name;
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
        tabs.hidden = name === 'intro' || name === 'over';
        tabs.querySelectorAll('[data-open]').forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.open === name)));
    }

    function stopReading() {
        token += 1;
        clearTimeout(nextTimer);
        if (auto) setAuto(false);
    }

    /* ---------- Học chữ cái ---------- */
    const letterButtons = ALPHABET.map((entry, position) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = `abc-letter tone-${position % TONES}`;
        button.textContent = entry.letter;
        button.setAttribute('aria-label', `Chữ ${entry.letter}`);
        button.addEventListener('click', () => { stopReading(); selectLetter(position, true); });
        return button;
    });
    $('[data-letters]').append(...letterButtons);
    $('[data-strip]').append(...ALPHABET.map((entry, position) => {
        const span = document.createElement('span');
        span.className = `tone-${position % TONES}`;
        span.textContent = entry.letter;
        return span;
    }));

    function selectLetter(position, read) {
        index = (position + ALPHABET.length) % ALPHABET.length;
        const entry = ALPHABET[index];
        $('[data-upper]').textContent = entry.letter;
        $('[data-lower]').textContent = entry.letter.toLowerCase();
        $('[data-emoji]').textContent = entry.emoji;
        $('[data-phrase]').textContent = `${entry.letter} is for ${entry.word}`;
        $('[data-meaning]').textContent = entry.meaning;
        const card = $('[data-card]');
        card.className = `abc-card tone-${index % TONES}`;
        if (!reducedMotion) { card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); }
        card.setAttribute('aria-label', `Chữ ${entry.letter}: ${entry.letter} is for ${entry.word}, ${entry.meaning}. Chạm để nghe.`);
        letterButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
        say(`Chữ ${entry.letter}. ${entry.letter} is for ${entry.word}, ${entry.meaning}.`);
        if (read) readLetter(index, ++token);
    }

    function setAuto(on) {
        auto = on;
        const button = $('[data-auto]');
        button.setAttribute('aria-pressed', String(on));
        button.textContent = on ? '■ Dừng' : '▶ Tự đọc A → Z';
        button.classList.toggle('stop', on);
    }

    async function autoRead() {
        const current = ++token;
        while (auto && current === token) {
            const finished = await readLetter(index, current);
            if (!finished || !auto || current !== token) return;
            if (index === ALPHABET.length - 1) { setAuto(false); return; }
            selectLetter(index + 1, false);
        }
    }

    $('[data-card]').addEventListener('click', () => { stopReading(); readLetter(index, token); });
    $('[data-prev]').addEventListener('click', () => { stopReading(); selectLetter(index - 1, true); });
    $('[data-next]').addEventListener('click', () => { stopReading(); selectLetter(index + 1, true); });
    $('[data-auto]').addEventListener('click', () => {
        if (auto) { stopReading(); return; }
        if (index === ALPHABET.length - 1) selectLetter(0, false);
        setAuto(true);
        autoRead();
    });

    function openLearn() {
        stopReading();
        show('learn');
        selectLetter(index, false);
    }

    /* ---------- Tìm chữ cái ---------- */
    const letters = ALPHABET.map((entry) => entry.letter);
    const makeRounds = () => shuffle(letters).slice(0, ROUNDS).map((letter) => ({
        letter,
        options: shuffle([letter, ...shuffle(letters.filter((other) => other !== letter)).slice(0, 3)]),
    }));

    function speakTarget() {
        const { letter } = rounds[round];
        token += 1;
        if (speech) speech.speak(`${letter}.`);
    }

    function renderRound() {
        const { letter, options } = rounds[round];
        $('[data-progress]').value = round + (solved ? 1 : 0);
        $('[data-score]').textContent = String(score);
        $('[data-message]').textContent = solved ? 'Đúng rồi!' : misses.length ? 'Chưa đúng rồi, bé thử lại nhé!' : 'Chữ nào đây nhỉ?';
        const target = $('[data-target]');
        target.hidden = Boolean(speech);
        target.textContent = speech ? '' : `Tìm chữ: ${letter}`;
        const focused = $('[data-options]').contains(document.activeElement)
            ? [...$('[data-options]').children].indexOf(document.activeElement) : -1;
        $('[data-options]').replaceChildren(...options.map((option, i) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `abc-option tone-${i % TONES}`;
            const upper = document.createElement('span');
            upper.textContent = option;
            const lower = document.createElement('span');
            lower.textContent = option.toLowerCase();
            button.append(upper, lower);
            button.setAttribute('aria-label', `Chữ ${option}`);
            if (solved && option === letter) button.classList.add('right');
            else if (solved || misses.includes(option)) button.classList.add('dim');
            if (option === lastMiss && !reducedMotion) button.classList.add('shake');
            button.disabled = solved || misses.includes(option);
            button.addEventListener('click', () => choose(option));
            return button;
        }));
        if (focused >= 0) {
            const buttons = [...$('[data-options]').children];
            (buttons.slice(focused).find((b) => !b.disabled) ?? buttons.find((b) => !b.disabled))?.focus();
        }
        $('[data-replay]').disabled = solved;
    }

    function startFind() {
        stopReading();
        rounds = makeRounds();
        round = 0;
        misses = [];
        solved = false;
        score = 0;
        firstTry = 0;
        show('find');
        renderRound();
        say('Nghe tiếng đọc rồi chạm đúng chữ cái.');
        speakTarget();
    }

    function choose(option) {
        if (mode !== 'find' || solved) return;
        const { letter } = rounds[round];
        if (option !== letter) {
            if (misses.includes(option)) return;
            misses = [...misses, option];
            lastMiss = option;
            renderRound();
            lastMiss = null;
            say(`Chưa đúng, không phải chữ ${option}. Bé thử lại nhé.`);
            speakTarget();
            return;
        }
        solved = true;
        const gained = POINTS[Math.min(misses.length, POINTS.length - 1)];
        score += gained;
        if (misses.length === 0) firstTry += 1;
        renderRound();
        const entry = ALPHABET.find((item) => item.letter === letter);
        say(`Đúng rồi! Chữ ${letter}. +${gained} điểm.`);
        token += 1;
        if (speech) speech.speak(`${letter} is for ${entry.word}!`);
        nextTimer = setTimeout(() => {
            if (round + 1 >= rounds.length) { endFind(); return; }
            round += 1;
            misses = [];
            solved = false;
            renderRound();
            speakTarget();
        }, 1600);
    }

    function endFind() {
        const previous = readBest();
        const newBest = score > 0 && (previous === null || score > previous);
        if (newBest) writeBest(score);
        // Báo kết quả cho tài khoản (nếu đã đăng nhập): ghi kỷ lục, chuỗi ngày, nhiệm vụ.
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'abc', score } }));
        const best = newBest ? score : previous;
        $('[data-over-emoji]').textContent = firstTry >= 8 ? '🌟' : '👏';
        $('[data-over-headline]').textContent = firstTry === rounds.length ? 'Tuyệt vời! Bé đúng hết!' : 'Giỏi lắm!';
        $('[data-over-score]').textContent = String(score);
        $('[data-over-first]').textContent = `${firstTry}/${rounds.length}`;
        $('[data-over-best]').textContent = best === null ? '–' : String(best);
        $('[data-new-best]').hidden = !newBest;
        show('over');
        showBest();
        say(`Hết lượt. ${score} điểm, đúng ngay lần đầu ${firstTry} trên ${rounds.length} chữ.`);
        $('[data-again]').focus();
    }

    function showBest() {
        const best = readBest();
        const line = $('[data-best]');
        line.hidden = best === null;
        line.textContent = best === null ? '' : `Kỷ lục Tìm chữ cái: ${best} điểm`;
    }

    $('[data-replay]').addEventListener('click', speakTarget);
    $('[data-again]').addEventListener('click', startFind);
    root.querySelectorAll('[data-open]').forEach((button) => button.addEventListener('click', () => {
        if (button.dataset.open === 'learn') openLearn();
        else startFind();
        root.scrollIntoView({ block: 'start' });
    }));

    document.addEventListener('keydown', (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
        const key = event.key;
        if (mode === 'learn') {
            if (key === 'ArrowLeft' || key === 'ArrowRight') {
                event.preventDefault();
                stopReading();
                selectLetter(index + (key === 'ArrowLeft' ? -1 : 1), true);
            } else if (/^[a-z]$/i.test(key)) {
                event.preventDefault();
                stopReading();
                selectLetter(letters.indexOf(key.toUpperCase()), true);
                letterButtons[index].focus();
            }
        } else if (mode === 'find' && /^[a-z]$/i.test(key) && rounds[round].options.includes(key.toUpperCase())) {
            event.preventDefault();
            choose(key.toUpperCase());
        }
    });

    selectLetter(0, false);
    showBest();
    show('intro');
    root.hidden = false;
})();
