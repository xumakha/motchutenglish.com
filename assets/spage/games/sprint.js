// Đua 60 giây: chọn nghĩa đúng của càng nhiều từ càng tốt trong 60 giây, đúng liên tiếp được nhân điểm.
(() => {
    const root = document.querySelector('[data-sprint]');
    if (!root) return;

    const DURATION = 60000;
    const BASE = 10;
    const WRONG_DELAY = 700;
    const RIGHT_DELAY = 220;
    const BEST_KEY = 'mce.sprint.best';
    let pool;
    try { pool = JSON.parse(root.dataset.words || '[]').map(([word, meaning]) => ({ word, meaning })); } catch { return; }
    if (pool.length < 8) return;

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        timerFill: $('[data-timer-fill]'), time: $('[data-time]'), timer: $('.sprint-timer'),
        score: $('[data-score]'), multi: $('[data-multi]'), streak: $('[data-streak]'),
        card: $('[data-card]'), word: $('[data-word]'), float: $('[data-float]'), options: $('[data-options]'),
        live: $('[data-live]'), best: $('[data-best]'),
    };
    const canSpeak = Boolean(window.mceSpeech?.supported);

    let state = 'intro'; // intro | asking | feedback | over
    let deck = [];
    let cursor = 0;
    let question = null;
    let score = 0;
    let streak = 0;
    let bestStreak = 0;
    let correct = 0;
    let answered = 0;
    let missed = [];
    let endsAt = 0;
    let frame = 0;
    let nextTimer = null;
    let lastSecond = -1;

    const shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };
    const norm = (text) => text.trim().toLowerCase();
    const multiplierFor = (run) => (run >= 10 ? 4 : run >= 6 ? 3 : run >= 3 ? 2 : 1);
    const readBest = () => {
        try { const value = Number(localStorage.getItem(BEST_KEY)); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
    };
    const writeBest = (value) => { try { localStorage.setItem(BEST_KEY, String(value)); } catch { /* bộ nhớ bị chặn */ } };
    const say = (message) => { el.live.textContent = message; };
    const speak = (text) => { if (canSpeak) window.mceSpeech.speak(text); };

    function show(name) {
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
    }

    function showBest() {
        const best = readBest();
        el.best.hidden = best === null;
        el.best.textContent = best === null ? '' : `Kỷ lục của bạn: ${best} điểm`;
    }

    function nextEntry() {
        if (cursor >= deck.length) {
            // Hết lượt thì xáo lại, tránh lặp ngay từ vừa hỏi.
            const last = deck[deck.length - 1];
            deck = shuffle(pool);
            if (deck[0] === last) deck.push(deck.shift());
            cursor = 0;
        }
        const entry = deck[cursor];
        cursor += 1;
        return entry;
    }

    function makeQuestion() {
        const entry = nextEntry();
        const taken = new Set([norm(entry.meaning)]);
        const distractors = [];
        for (const candidate of shuffle(pool)) {
            if (distractors.length === 3) break;
            if (candidate.word === entry.word || taken.has(norm(candidate.meaning))) continue;
            taken.add(norm(candidate.meaning));
            distractors.push(candidate);
        }
        return { entry, options: shuffle([entry, ...distractors]) };
    }

    function renderHud() {
        const multi = multiplierFor(streak);
        el.score.textContent = String(score);
        el.multi.textContent = `x${multi}`;
        el.multi.dataset.level = String(multi);
        el.streak.textContent = String(streak);
    }

    function renderOptions(reveal = null) {
        el.options.replaceChildren(...question.options.map((option, i) => {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'sprint-option';
            const key = document.createElement('span');
            key.className = 'sprint-option-key';
            key.setAttribute('aria-hidden', 'true');
            key.textContent = String(i + 1);
            const text = document.createElement('span');
            text.className = 'sprint-option-text';
            text.lang = 'vi';
            text.textContent = option.meaning;
            button.append(key, text);
            button.setAttribute('aria-label', `${i + 1}: ${option.meaning}`);
            if (reveal) {
                button.disabled = true;
                if (option === question.entry) button.classList.add('right');
                else if (i === reveal) button.classList.add('wrong');
                else button.classList.add('dim');
            }
            button.addEventListener('click', () => choose(i));
            item.append(button);
            return item;
        }));
    }

    function ask() {
        question = makeQuestion();
        state = 'asking';
        el.word.textContent = question.entry.word;
        el.card.classList.remove('good', 'bad');
        renderOptions();
        say(`${question.entry.word}. ${question.options.map((option, i) => `${i + 1}: ${option.meaning}`).join('. ')}.`);
    }

    function popFloat(text, good) {
        el.float.textContent = text;
        el.float.classList.toggle('bad', !good);
        el.float.classList.remove('show');
        void el.float.offsetWidth; // chạy lại hiệu ứng
        el.float.classList.add('show');
    }

    function choose(index) {
        if (state !== 'asking') return;
        const right = question.options[index] === question.entry;
        answered += 1;
        state = 'feedback';
        renderOptions(index);
        el.card.classList.add(right ? 'good' : 'bad');
        if (right) {
            streak += 1;
            bestStreak = Math.max(bestStreak, streak);
            correct += 1;
            const multi = multiplierFor(streak);
            const gained = BASE * multi;
            score += gained;
            popFloat(`+${gained}`, true);
            renderHud();
            if (multi > multiplierFor(streak - 1)) {
                el.multi.classList.remove('pop');
                void el.multi.offsetWidth;
                el.multi.classList.add('pop');
                say(`Đúng! Lên hệ số x${multi}.`);
            } else {
                say(`Đúng! +${gained}.`);
            }
            nextTimer = setTimeout(ask, RIGHT_DELAY);
            return;
        }
        streak = 0;
        if (!missed.some((entry) => entry.word === question.entry.word)) missed.push(question.entry);
        popFloat('x1', false);
        renderHud();
        say(`Sai. ${question.entry.word} nghĩa là ${question.entry.meaning}.`);
        nextTimer = setTimeout(ask, WRONG_DELAY);
    }

    function tick() {
        const left = Math.max(0, endsAt - performance.now());
        el.timerFill.style.transform = `scaleX(${left / DURATION})`;
        const seconds = Math.ceil(left / 1000);
        if (seconds !== lastSecond) {
            lastSecond = seconds;
            el.time.textContent = String(seconds);
            el.timer.classList.toggle('hurry', seconds <= 10);
            if (seconds === 10) say('Còn 10 giây!');
        }
        if (left <= 0) { endGame(); return; }
        frame = requestAnimationFrame(tick);
    }

    function startGame() {
        clearTimeout(nextTimer);
        cancelAnimationFrame(frame);
        deck = shuffle(pool);
        cursor = 0;
        score = 0;
        streak = 0;
        bestStreak = 0;
        correct = 0;
        answered = 0;
        missed = [];
        lastSecond = -1;
        el.multi.classList.remove('pop');
        renderHud();
        show('play');
        ask();
        endsAt = performance.now() + DURATION;
        frame = requestAnimationFrame(tick);
        root.scrollIntoView({ block: 'start' });
        el.options.querySelector('button')?.focus();
    }

    function endGame() {
        clearTimeout(nextTimer);
        cancelAnimationFrame(frame);
        state = 'over';
        const previous = readBest();
        const newBest = score > 0 && (previous === null || score > previous);
        if (newBest) writeBest(score);
        // Báo kết quả cho tài khoản (nếu đã đăng nhập): ghi kỷ lục, chuỗi ngày, nhiệm vụ.
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'sprint', score } }));
        const best = newBest ? score : (previous ?? 0);
        const accuracy = answered ? correct / answered : 0;
        $('[data-over-emoji]').textContent = correct >= 20 && accuracy >= 0.85 ? '🏆' : correct >= 10 ? '🎉' : '💪';
        $('[data-over-headline]').textContent = correct >= 20 && accuracy >= 0.85 ? 'Tốc độ đáng nể!'
            : correct >= 10 ? 'Làm tốt lắm!' : 'Hết giờ! Thử lại nhé!';
        $('[data-over-score]').textContent = String(score);
        $('[data-over-correct]').textContent = `${correct}/${answered}`;
        $('[data-over-streak]').textContent = String(bestStreak);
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
                button.className = 'sprint-speak';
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
        say(`Hết giờ! ${score} điểm, đúng ${correct} trên ${answered} câu.`);
        screens.over.querySelector('[data-start]').focus({ preventScroll: true });
    }

    root.querySelectorAll('[data-start]').forEach((button) => button.addEventListener('click', startGame));

    document.addEventListener('keydown', (event) => {
        if (state !== 'asking' || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
        if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
        const index = ['1', '2', '3', '4'].indexOf(event.key);
        if (index < 0 || index >= question.options.length) return;
        event.preventDefault();
        choose(index);
    });

    showBest();
    root.hidden = false;
})();
