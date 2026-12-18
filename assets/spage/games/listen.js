// Nghe nhanh đoán từ: máy đọc một từ tiếng Anh, chọn đúng từ vừa nghe trong 4 đáp án.
(() => {
    const root = document.querySelector('[data-listen]');
    if (!root) return;

    const ROUNDS = 10;
    const OPTIONS = 4;
    const MAX_POINTS = 100;
    const MIN_POINTS = 30;
    const FAST_SECONDS = 2;
    const SLOW_SECONDS = 10;
    const REPLAY_PENALTY = 10;
    const BEST_KEY = 'mce.listen.best';
    const pool = JSON.parse(root.dataset.words || '[]').map(([word, meaning]) => ({ word, meaning }));
    if (pool.length < ROUNDS + OPTIONS) return;

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        round: $('[data-round]'), score: $('[data-score]'), progress: $('[data-progress]'),
        replay: $('[data-replay]'), points: $('[data-points]'), pointsBar: $('[data-points-bar]'), options: $('[data-options]'),
        feedback: $('[data-feedback]'), feedbackTitle: $('[data-feedback-title]'), feedbackWord: $('[data-feedback-word]'),
        feedbackMeaning: $('[data-feedback-meaning]'), feedbackPicked: $('[data-feedback-picked]'), next: $('[data-next]'),
        live: $('[data-live]'), best: $('[data-best]'),
    };
    const speech = window.mceSpeech;
    const canSpeak = Boolean(speech?.supported);

    let state = 'intro';  // intro | listening | answered | over
    let rounds = [];      // [{ word, meaning, options: [{word, meaning}], picked, points }]
    let index = 0;
    let score = 0;
    let replays = 0;
    let clockStart = 0;   // lúc bắt đầu tính giờ (khi máy đọc xong lần đầu), 0 = chưa bắt đầu
    let clockFallback = null;
    let ticker = null;
    let nextTimer = null;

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
    const current = () => rounds[index];

    function show(name) {
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
    }

    function showBest() {
        const best = readBest();
        el.best.hidden = best === null;
        el.best.textContent = best === null ? '' : `Kỷ lục của bạn: ${best} điểm`;
    }

    // Phương án nhiễu: ưu tiên từ cùng chữ cái đầu, độ dài gần bằng, cùng âm cuối.
    function distractors(target, count) {
        const similarity = (word) => {
            let points = Math.random() * 1.5;
            if (word[0] === target[0]) points += 3;
            if (word.slice(0, 2) === target.slice(0, 2)) points += 2;
            const gap = Math.abs(word.length - target.length);
            points += gap === 0 ? 2 : gap === 1 ? 1.5 : gap === 2 ? 0.5 : 0;
            if (word.slice(-2) === target.slice(-2)) points += 1.5;
            else if (word.at(-1) === target.at(-1)) points += 0.5;
            return points;
        };
        return pool
            .filter((item) => item.word !== target)
            .map((item) => ({ item, points: similarity(item.word) }))
            .sort((a, b) => b.points - a.points)
            .slice(0, count)
            .map(({ item }) => item);
    }

    function elapsed() {
        return clockStart ? (performance.now() - clockStart) / 1000 : 0;
    }

    // Điểm tối đa của câu hiện tại tại thời điểm này.
    function pointsNow() {
        const seconds = elapsed();
        const base = seconds <= FAST_SECONDS ? MAX_POINTS
            : seconds >= SLOW_SECONDS ? MIN_POINTS
                : MAX_POINTS - ((seconds - FAST_SECONDS) / (SLOW_SECONDS - FAST_SECONDS)) * (MAX_POINTS - MIN_POINTS);
        return Math.max(10, Math.round(base) - replays * REPLAY_PENALTY);
    }

    function renderPoints() {
        const points = pointsNow();
        el.points.textContent = String(points);
        el.pointsBar.style.width = `${points}%`;
        el.pointsBar.parentElement.classList.toggle('low', points < 50);
    }

    function startClock() {
        clearTimeout(clockFallback);
        if (!clockStart && state === 'listening') clockStart = performance.now();
    }

    function play() {
        const word = current().word;
        el.replay.classList.remove('speaking');
        void el.replay.offsetWidth;
        el.replay.classList.add('speaking');
        const started = speech.speak(word, { rate: 0.85, onend: () => { el.replay.classList.remove('speaking'); startClock(); } });
        // Không nhận được sự kiện đọc xong (hoặc không đọc được) thì vẫn bắt đầu tính giờ.
        clearTimeout(clockFallback);
        clockFallback = setTimeout(() => { el.replay.classList.remove('speaking'); startClock(); }, started ? 2200 : 0);
    }

    function renderOptions() {
        const round = current();
        el.options.replaceChildren(...round.options.map((option, i) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'listen-option';
            button.dataset.word = option.word;
            const key = document.createElement('span');
            key.className = 'listen-key';
            key.textContent = String(i + 1);
            key.setAttribute('aria-hidden', 'true');
            const word = document.createElement('span');
            word.className = 'listen-word';
            word.lang = 'en';
            word.textContent = option.word;
            button.append(key, word);
            if (state === 'answered') {
                button.disabled = true;
                if (option.word === round.word) button.classList.add('right');
                else if (option.word === round.picked) button.classList.add('wrong');
                else button.classList.add('dim');
            }
            button.addEventListener('click', () => answer(option.word));
            return button;
        }));
    }

    function startRound(position) {
        clearTimeout(nextTimer);
        index = position;
        replays = 0;
        clockStart = 0;
        state = 'listening';
        el.round.textContent = `Câu ${index + 1}/${ROUNDS}`;
        el.score.textContent = String(score);
        el.progress.style.width = `${(index / ROUNDS) * 100}%`;
        el.feedback.hidden = true;
        el.replay.disabled = false;
        renderOptions();
        renderPoints();
        say(`Câu ${index + 1}. Hãy nghe và chọn từ đúng.`);
        play();
    }

    function startGame() {
        if (!canSpeak) return;
        clearTimeout(nextTimer);
        score = 0;
        rounds = shuffle(pool).slice(0, ROUNDS).map((item) => ({
            ...item,
            picked: null,
            points: 0,
            options: shuffle([item, ...distractors(item.word, OPTIONS - 1)]),
        }));
        show('play');
        clearInterval(ticker);
        ticker = setInterval(() => { if (state === 'listening') renderPoints(); }, 100);
        // Lần đọc đầu tiên nằm ngay trong lượt bấm nút Bắt đầu (trình duyệt yêu cầu thao tác người dùng).
        startRound(0);
        root.scrollIntoView({ block: 'start' });
        el.replay.focus({ preventScroll: true });
    }

    function replay() {
        if (state === 'over' || state === 'intro') return;
        if (state === 'listening') {
            replays += 1;
            renderPoints();
        }
        play();
    }

    function answer(word) {
        if (state !== 'listening') return;
        const round = current();
        const right = word === round.word;
        round.picked = word;
        round.points = right ? pointsNow() : 0;
        score += round.points;
        clearTimeout(clockFallback);
        state = 'answered';
        el.score.textContent = String(score);
        el.points.textContent = String(round.points);
        el.pointsBar.style.width = `${round.points}%`;
        el.pointsBar.parentElement.classList.toggle('low', round.points < 50);
        el.progress.style.width = `${((index + 1) / ROUNDS) * 100}%`;
        el.replay.disabled = false;
        renderOptions();
        el.feedbackTitle.textContent = right ? `✅ Chính xác! +${round.points} điểm` : '❌ Chưa đúng, từ máy đọc là';
        el.feedbackTitle.className = `listen-feedback-title ${right ? 'good' : 'bad'}`;
        el.feedbackWord.textContent = round.word;
        el.feedbackMeaning.textContent = `– ${round.meaning}`;
        const picked = round.options.find((option) => option.word === word);
        el.feedbackPicked.hidden = right;
        el.feedbackPicked.textContent = right ? '' : `Bạn chọn “${picked.word}” – ${picked.meaning}`;
        el.next.textContent = index + 1 < ROUNDS ? 'Câu tiếp ▶' : 'Xem kết quả ▶';
        el.feedback.hidden = false;
        say(right ? `Chính xác! ${round.word}: ${round.meaning}. Cộng ${round.points} điểm.`
            : `Chưa đúng. Từ máy đọc là ${round.word}: ${round.meaning}.`);
        if (!right) speech.speak(round.word, { rate: 0.85 });
        el.next.focus({ preventScroll: true });
        if (right) nextTimer = setTimeout(next, 1800);
    }

    function next() {
        if (state !== 'answered') return;
        clearTimeout(nextTimer);
        if (index + 1 < ROUNDS) startRound(index + 1);
        else endGame();
    }

    function endGame() {
        clearInterval(ticker);
        clearTimeout(nextTimer);
        clearTimeout(clockFallback);
        state = 'over';
        const correct = rounds.filter((round) => round.picked === round.word).length;
        const previous = readBest();
        const newBest = score > 0 && (previous === null || score > previous);
        if (newBest) writeBest(score);
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'listen', score } }));
        const best = newBest ? score : (previous ?? 0);
        $('[data-over-emoji]').textContent = correct >= 9 ? '🏆' : correct >= 6 ? '🎉' : '💪';
        $('[data-over-headline]').textContent = correct >= 9 ? 'Đôi tai vàng!' : correct >= 6 ? 'Nghe tốt lắm!' : 'Luyện thêm chút nữa nhé!';
        $('[data-over-score]').textContent = `${score}/${ROUNDS * MAX_POINTS}`;
        $('[data-over-correct]').textContent = `${correct}/${ROUNDS}`;
        $('[data-over-best]').textContent = `${best} điểm`;
        $('[data-new-best]').hidden = !newBest;
        $('[data-review]').replaceChildren(...rounds.map((round) => {
            const right = round.picked === round.word;
            const li = document.createElement('li');
            li.className = right ? 'right' : 'wrong';
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'listen-say';
            button.textContent = '🔊';
            button.setAttribute('aria-label', `Nghe ${round.word}`);
            button.addEventListener('pointerdown', () => speech.prepare?.(round.word));
            button.addEventListener('click', () => speech.speak(round.word));
            const mark = document.createElement('span');
            mark.className = 'listen-mark';
            mark.textContent = right ? '✓' : '✗';
            mark.setAttribute('aria-label', right ? 'Đúng' : 'Sai');
            const text = document.createElement('span');
            text.className = 'listen-review-text';
            const word = document.createElement('b');
            word.lang = 'en';
            word.textContent = round.word;
            text.append(word, ` – ${round.meaning}`);
            if (!right && round.picked) {
                const picked = document.createElement('small');
                picked.textContent = ` (bạn chọn ${round.picked})`;
                text.append(picked);
            }
            const points = document.createElement('span');
            points.className = 'listen-review-points';
            points.textContent = `+${round.points}`;
            li.append(mark, button, text, points);
            return li;
        }));
        say(`Hoàn thành! Bạn nghe đúng ${correct} trên ${ROUNDS} từ, được ${score} điểm.`);
        show('over');
        showBest();
        root.scrollIntoView({ block: 'start' });
        screens.over.querySelector('[data-start]').focus({ preventScroll: true });
    }

    if (!canSpeak) {
        $('[data-unsupported]').hidden = false;
        screens.intro.querySelector('[data-start]').hidden = true;
        $('.listen-note').hidden = true;
    }

    root.querySelectorAll('[data-start]').forEach((button) => {
        button.addEventListener('pointerdown', () => speech?.prepare?.(''));
        button.addEventListener('click', startGame);
    });
    el.replay.addEventListener('pointerdown', () => speech.prepare?.(current()?.word));
    el.replay.addEventListener('click', replay);
    el.next.addEventListener('click', next);

    document.addEventListener('keydown', (event) => {
        if (state !== 'listening' && state !== 'answered') return;
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
        const key = event.key.toLowerCase();
        if (state === 'listening' && /^[1-4]$/.test(key)) {
            event.preventDefault();
            answer(current().options[Number(key) - 1].word);
        } else if (key === 'r' || (key === ' ' && state === 'listening' && !(event.target instanceof HTMLButtonElement))) {
            event.preventDefault();
            replay();
        } else if (key === 'enter' && state === 'answered' && !(event.target instanceof HTMLButtonElement)) {
            event.preventDefault();
            next();
        }
    });

    showBest();
    root.hidden = false;
})();
