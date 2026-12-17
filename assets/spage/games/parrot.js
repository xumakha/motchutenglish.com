// Cứu chú vẹt: đoán từng chữ cái của từ tiếng Anh trước khi 6 quả bóng nổ hết.
(() => {
    const root = document.querySelector('[data-parrot]');
    if (!root) return;

    const ROUNDS = 5;
    const BALLOONS = 6;
    const BEST_KEY = 'mce.parrot.best';
    const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
    const pool = JSON.parse(root.dataset.words || '[]').map(([word, meaning]) => ({ word, meaning }));
    if (pool.length < ROUNDS) return;

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        round: $('[data-round]'), livesText: $('[data-lives-text]'), score: $('[data-score]'),
        flyer: $('[data-flyer]'), balloons: $('[data-balloons]'), bird: $('[data-bird]'),
        meaning: $('[data-meaning]'), word: $('[data-word]'), keyboard: $('[data-keyboard]'),
        result: $('[data-result]'), resultTitle: $('[data-result-title]'), resultWord: $('[data-result-word]'),
        speak: $('[data-speak]'), next: $('[data-next]'), live: $('[data-live]'), best: $('[data-best]'),
    };
    const canSpeak = Boolean(window.mceSpeech?.supported);

    let words = [];
    let index = 0;
    let guessed = [];
    let results = [];   // [{ word, meaning, wrong, saved, points }]
    let state = 'intro'; // intro | guessing | done | over

    const shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };
    const current = () => words[index];
    const wrongCount = () => guessed.filter((letter) => !current().word.includes(letter)).length;
    const left = () => BALLOONS - wrongCount();
    const totalScore = () => results.reduce((sum, item) => sum + item.points, 0);
    const say = (message) => { el.live.textContent = message; };
    const readBest = () => {
        try { const value = Number(localStorage.getItem(BEST_KEY)); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
    };
    const writeBest = (value) => { try { localStorage.setItem(BEST_KEY, String(value)); } catch { /* bộ nhớ bị chặn */ } };
    const speak = (text) => { if (canSpeak) window.mceSpeech.speak(text); };

    function show(name) {
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
    }

    function showBest() {
        const best = readBest();
        el.best.hidden = best === null;
        el.best.textContent = best === null ? '' : `Kỷ lục của bạn: ${best} điểm`;
    }

    function buildKeyboard() {
        el.keyboard.replaceChildren(...ROWS.map((row) => {
            const line = document.createElement('div');
            line.className = 'parrot-row';
            line.append(...[...row].map((letter) => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'parrot-key';
                button.dataset.letter = letter;
                button.textContent = letter.toUpperCase();
                button.addEventListener('click', () => guess(letter));
                return button;
            }));
            return line;
        }));
    }

    function render() {
        const word = current().word;
        const done = state === 'done';
        const balloons = left();
        el.round.textContent = `Từ ${index + 1}/${words.length}`;
        el.livesText.textContent = `🎈 Còn ${balloons}/${BALLOONS} quả bóng`;
        el.score.textContent = String(totalScore());

        el.balloons.replaceChildren(...Array.from({ length: BALLOONS }, (_, i) => {
            const balloon = document.createElement('span');
            balloon.className = `parrot-balloon tone-${i}${i >= balloons ? ' popped' : ''}`;
            return balloon;
        }));
        const saved = done && results[results.length - 1]?.saved;
        const fell = done && !saved;
        el.flyer.style.setProperty('--drop', String(BALLOONS - balloons));
        el.flyer.classList.toggle('saved', Boolean(saved));
        el.flyer.classList.toggle('fell', fell);

        el.word.setAttribute('aria-label', `Từ có ${word.length} chữ cái`);
        el.word.replaceChildren(...[...word].map((letter) => {
            const cell = document.createElement('span');
            const shown = guessed.includes(letter);
            cell.className = `parrot-cell${shown ? ' shown' : done ? ' missed' : ''}`;
            cell.textContent = shown || done ? letter.toUpperCase() : '';
            return cell;
        }));

        el.keyboard.querySelectorAll('[data-letter]').forEach((button) => {
            const letter = button.dataset.letter;
            const used = guessed.includes(letter);
            const hit = used && word.includes(letter);
            button.disabled = used || state !== 'guessing';
            button.classList.toggle('hit', hit);
            button.classList.toggle('miss', used && !hit);
            button.setAttribute('aria-label', `Chữ ${letter.toUpperCase()}${hit ? ', có trong từ' : used ? ', không có trong từ' : ''}`);
        });
        el.keyboard.hidden = done;
        el.result.hidden = !done;
    }

    function startWord(position) {
        index = position;
        guessed = [];
        state = 'guessing';
        el.meaning.textContent = current().meaning;
        render();
        say(`Từ ${index + 1}. Nghĩa: ${current().meaning}. ${current().word.length} chữ cái. Còn ${BALLOONS} quả bóng.`);
    }

    function startGame() {
        words = shuffle(pool).slice(0, ROUNDS);
        results = [];
        show('play');
        startWord(0);
        root.scrollIntoView({ block: 'start' });
        el.keyboard.querySelector('button:not(:disabled)')?.focus();
    }

    function guess(letter) {
        if (state !== 'guessing' || guessed.includes(letter)) return;
        const focusedKey = document.activeElement?.closest?.('[data-letter]');
        guessed = [...guessed, letter];
        const word = current().word;
        const wrong = wrongCount();
        if (!word.includes(letter)) {
            if (wrong >= BALLOONS) {
                finishWord(false, wrong);
                return;
            }
            render();
            say(`Không có chữ ${letter.toUpperCase()}. Nổ một quả bóng, còn ${left()} quả.`);
        } else if ([...word].every((item) => guessed.includes(item))) {
            finishWord(true, wrong);
            return;
        } else {
            render();
            const count = [...word].filter((item) => item === letter).length;
            say(`Có chữ ${letter.toUpperCase()}${count > 1 ? `, xuất hiện ${count} lần` : ''}.`);
        }
        if (focusedKey) {
            const keys = [...el.keyboard.querySelectorAll('[data-letter]')];
            const from = keys.indexOf(focusedKey);
            (keys.slice(from).find((key) => !key.disabled) ?? keys.find((key) => !key.disabled))?.focus();
        }
    }

    function finishWord(saved, wrong) {
        const item = current();
        const points = saved ? (BALLOONS - wrong) * 10 + (wrong === 0 ? 20 : 0) : 0;
        results.push({ ...item, wrong, saved, points });
        state = 'done';
        el.resultTitle.textContent = saved
            ? `Cứu được rồi! +${points} điểm${wrong === 0 ? ' (không sai chữ nào)' : ''}`
            : 'Hết bóng rồi! Chú vẹt bị ướt lông.';
        el.resultTitle.classList.toggle('lost', !saved);
        el.resultWord.textContent = item.word;
        el.speak.hidden = !canSpeak;
        el.next.textContent = index + 1 < words.length ? 'Từ tiếp theo →' : 'Xem kết quả →';
        render();
        say(`${el.resultTitle.textContent} Từ đúng là ${item.word}.`);
        speak(item.word);
        el.next.focus();
    }

    function next() {
        if (state !== 'done') return;
        if (index + 1 < words.length) {
            startWord(index + 1);
            el.keyboard.querySelector('button:not(:disabled)')?.focus();
        } else {
            endGame();
        }
    }

    function endGame() {
        state = 'over';
        const score = totalScore();
        const savedCount = results.filter((item) => item.saved).length;
        const previous = readBest();
        const newBest = score > 0 && (previous === null || score > previous);
        if (newBest) writeBest(score);
        // Báo kết quả cho tài khoản (nếu đã đăng nhập): ghi kỷ lục, chuỗi ngày, nhiệm vụ.
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'parrot', score } }));
        const best = newBest ? score : previous;
        $('[data-over-emoji]').textContent = savedCount === ROUNDS ? '🏆' : savedCount >= 3 ? '🦜' : '💦';
        $('[data-over-headline]').textContent = savedCount === ROUNDS
            ? 'Người hùng của chú vẹt!'
            : savedCount >= 3 ? 'Làm tốt lắm!' : 'Chú vẹt hơi ướt lông rồi!';
        $('[data-over-detail]').textContent = `Bạn cứu được chú vẹt ${savedCount}/${ROUNDS} lần.`;
        $('[data-over-score]').textContent = String(score);
        $('[data-over-saved]').textContent = `${savedCount}/${ROUNDS}`;
        $('[data-over-best]').textContent = best === null ? '–' : `${best} điểm`;
        $('[data-new-best]').hidden = !newBest;
        $('[data-summary]').replaceChildren(...results.map((item) => {
            const row = document.createElement('li');
            const text = document.createElement('p');
            const english = document.createElement('span');
            english.lang = 'en';
            english.className = 'parrot-summary-word';
            english.textContent = item.word;
            text.append(english, ` · ${item.meaning}`);
            const badge = document.createElement('span');
            badge.className = `parrot-summary-badge${item.saved ? '' : ' lost'}`;
            badge.textContent = item.saved ? `🎈 ${BALLOONS - item.wrong} · +${item.points}` : 'rơi xuống biển';
            if (canSpeak) {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'button secondary parrot-summary-speak';
                button.textContent = '🔊';
                button.setAttribute('aria-label', `Nghe từ ${item.word}`);
                button.addEventListener('click', () => speak(item.word));
                row.append(button);
            }
            row.append(text, badge);
            return row;
        }));
        show('over');
        showBest();
        screens.over.querySelector('[data-start]').focus();
    }

    root.querySelectorAll('[data-start]').forEach((button) => button.addEventListener('click', startGame));
    el.next.addEventListener('click', next);
    el.speak.addEventListener('click', () => speak(current().word));

    document.addEventListener('keydown', (event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        if (state !== 'guessing' && state !== 'done') return;
        if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
        if (event.key === 'Enter' && state === 'done') {
            if (event.target instanceof HTMLElement && event.target.closest('button, a')) return; // nút tự xử lý Enter
            event.preventDefault();
            next();
            return;
        }
        if (state === 'guessing' && /^[a-zA-Z]$/.test(event.key)) {
            event.preventDefault();
            guess(event.key.toLowerCase());
        }
    });

    buildKeyboard();
    showBest();
    root.hidden = false;
})();
