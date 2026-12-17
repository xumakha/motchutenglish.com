// Xếp chữ: xếp các chữ cái bị xáo trộn thành từ tiếng Anh theo nghĩa tiếng Việt.
(() => {
    const root = document.querySelector('[data-scramble]');
    if (!root) return;

    const ROUNDS = 10;
    const FULL_POINTS = 10;
    const HINT_PENALTY = 4;
    const BEST_KEY = 'mce.scramble.best';
    const pool = JSON.parse(root.dataset.words || '[]').map(([word, meaning]) => ({ word, meaning }));
    if (pool.length < ROUNDS) return;

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        round: $('[data-round]'), score: $('[data-score]'), clock: $('[data-clock]'),
        meaning: $('[data-meaning]'), count: $('[data-count]'), answer: $('[data-answer]'), tiles: $('[data-tiles]'),
        actions: $('[data-actions]'), hint: $('[data-hint]'), skip: $('[data-skip]'),
        result: $('[data-result]'), resultTitle: $('[data-result-title]'), resultWord: $('[data-result-word]'),
        speak: $('[data-speak]'), live: $('[data-live]'), best: $('[data-best]'),
    };
    const canSpeak = Boolean(window.mceSpeech?.supported);

    let words = [];
    let index = 0;
    let tiles = [];       // [{ id, letter }] theo thứ tự xáo trộn
    let placed = [];      // id các ô đã xếp, theo vị trí
    let locked = 0;       // số chữ đầu bị khoá sau khi dùng gợi ý
    let hints = 0;
    let state = 'intro';  // intro | playing | wrong | solved | over
    let score = 0;
    let solved = 0;
    let missed = [];
    let startedAt = 0;
    let clockTimer = null;
    let nextTimer = null;

    const shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };
    const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    const elapsed = () => Math.floor((Date.now() - startedAt) / 1000);
    const readBest = () => {
        try { const value = Number(localStorage.getItem(BEST_KEY)); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
    };
    const writeBest = (value) => { try { localStorage.setItem(BEST_KEY, String(value)); } catch { /* bộ nhớ bị chặn */ } };
    const letterOf = (id) => tiles.find((tile) => tile.id === id).letter;
    const current = () => words[index];
    const say = (message) => { el.live.textContent = message; };

    function show(name) {
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
    }

    function showBest() {
        const best = readBest();
        el.best.hidden = best === null;
        el.best.textContent = best === null ? '' : `Kỷ lục của bạn: ${best} điểm`;
    }

    function speak(text) {
        if (canSpeak) window.mceSpeech.speak(text);
    }

    function render() {
        const word = current().word;
        const done = state === 'solved';
        const focused = [el.answer, el.tiles].find((box) => box.contains(document.activeElement));
        const focusIndex = focused ? [...focused.children].indexOf(document.activeElement) : -1;
        el.round.textContent = `Từ ${index + 1}/${words.length}`;
        el.score.textContent = String(score);

        el.answer.replaceChildren(...[...word].map((_, position) => {
            const id = placed[position];
            const slot = document.createElement('button');
            slot.type = 'button';
            slot.className = 'scramble-tile slot';
            if (id === undefined) {
                slot.disabled = true;
                slot.classList.add('empty');
                slot.setAttribute('aria-label', `Ô trống ${position + 1}`);
                return slot;
            }
            slot.textContent = letterOf(id).toUpperCase();
            if (position < locked) slot.classList.add('fixed');
            if (state === 'wrong') slot.classList.add('wrong');
            if (done) slot.classList.add('right');
            slot.disabled = done || position < locked || state !== 'playing';
            slot.setAttribute('aria-label', position < locked
                ? `Chữ ${letterOf(id).toUpperCase()}, đã khoá bởi gợi ý`
                : `Chữ ${letterOf(id).toUpperCase()}, bấm để lấy lại`);
            slot.addEventListener('click', () => takeBack(id));
            return slot;
        }));

        el.tiles.replaceChildren(...tiles.map((tile) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'scramble-tile';
            const used = placed.includes(tile.id);
            button.textContent = used ? '' : tile.letter.toUpperCase();
            button.disabled = used || state !== 'playing';
            if (used) button.classList.add('used');
            button.setAttribute('aria-label', used ? 'Đã dùng' : `Chữ ${tile.letter.toUpperCase()}`);
            button.addEventListener('click', () => place(tile.id));
            return button;
        }));

        if (focused) {
            const buttons = [...focused.children];
            const target = buttons.slice(focusIndex).find((button) => !button.disabled)
                ?? buttons.slice(0, focusIndex).reverse().find((button) => !button.disabled)
                ?? [...el.tiles.children, ...el.answer.children].find((button) => !button.disabled);
            target?.focus();
        }
        el.hint.disabled = state !== 'playing' || hints > 0 || hintPosition() < 0;
        el.actions.hidden = done;
        el.result.hidden = !done;
    }

    function startWord(position) {
        index = position;
        const word = current().word;
        const letters = [...word].map((letter, id) => ({ id, letter }));
        tiles = letters;
        for (let attempt = 0; attempt < 8; attempt += 1) {
            const candidate = shuffle(letters);
            if (candidate.map((tile) => tile.letter).join('') !== word) { tiles = candidate; break; }
            tiles = [...letters].reverse();
        }
        placed = [];
        locked = 0;
        hints = 0;
        state = 'playing';
        el.meaning.textContent = current().meaning;
        el.count.textContent = `${word.length} chữ cái`;
        render();
        say(`Từ ${index + 1}. Nghĩa: ${current().meaning}. ${word.length} chữ cái.`);
    }

    function startGame() {
        clearTimeout(nextTimer);
        clearInterval(clockTimer);
        words = shuffle(pool).slice(0, ROUNDS);
        score = 0;
        solved = 0;
        missed = [];
        startedAt = Date.now();
        el.clock.textContent = '0:00';
        clockTimer = setInterval(() => { el.clock.textContent = formatTime(elapsed()); }, 1000);
        show('play');
        startWord(0);
        root.scrollIntoView({ block: 'start' });
        el.tiles.querySelector('button:not(:disabled)')?.focus();
    }

    function place(id) {
        if (state !== 'playing' || placed.includes(id)) return;
        placed = [...placed, id];
        if (placed.length === tiles.length) check();
        else render();
    }

    function takeBack(id) {
        if (state !== 'playing') return;
        const position = placed.indexOf(id);
        if (position < locked) return;
        placed = placed.filter((item) => item !== id);
        render();
    }

    function check() {
        const word = current().word;
        if (placed.map(letterOf).join('') === word) {
            const gained = Math.max(1, FULL_POINTS - HINT_PENALTY * hints);
            score += gained;
            solved += 1;
            finishWord(`Chính xác! +${gained} điểm`);
            return;
        }
        state = 'wrong';
        if (!missed.includes(word)) missed.push(word);
        render();
        say('Chưa đúng, hãy xếp lại.');
        nextTimer = setTimeout(() => {
            placed = placed.slice(0, locked);
            state = 'playing';
            render();
        }, 650);
    }

    // Vị trí đầu tiên còn trống hoặc đặt sai; không gợi ý chữ cuối cùng.
    function hintPosition() {
        const word = current().word;
        const position = [...word].findIndex((letter, i) => placed[i] === undefined || letterOf(placed[i]) !== letter);
        return position >= 0 && position < word.length - 1 ? position : -1;
    }

    function useHint() {
        const position = hintPosition();
        if (state !== 'playing' || hints > 0 || position < 0) return;
        const word = current().word;
        const correct = new Set(placed.filter((id, i) => letterOf(id) === word[i]));
        const tile = tiles.find((item) => item.letter === word[position] && !correct.has(item.id));
        const next = [...placed];
        const from = next.indexOf(tile.id);
        if (position < next.length) {
            if (from >= 0) next[from] = next[position];
            next[position] = tile.id;
        } else {
            if (from >= 0) next.splice(from, 1);
            next.push(tile.id);
        }
        placed = next;
        hints += 1;
        locked = position + 1;
        if (!missed.includes(word)) missed.push(word);
        say(`Gợi ý: chữ thứ ${position + 1} là ${word[position].toUpperCase()}.`);
        if (placed.length === tiles.length) check();
        else render();
    }

    function giveUp() {
        if (state !== 'playing') return;
        const word = current().word;
        if (!missed.includes(word)) missed.push(word);
        tiles = [...word].map((letter, id) => ({ id, letter }));
        placed = tiles.map((tile) => tile.id);
        finishWord('Đáp án là', true);
    }

    function finishWord(title, gaveUp = false) {
        state = 'solved';
        el.resultTitle.textContent = title;
        el.resultTitle.classList.toggle('gave-up', gaveUp);
        el.resultWord.textContent = current().word;
        el.speak.hidden = !canSpeak;
        render();
        say(`${title} ${current().word}.`);
        speak(current().word);
        nextTimer = setTimeout(() => {
            if (index + 1 < words.length) startWord(index + 1);
            else endGame();
        }, 1500);
    }

    function endGame() {
        clearInterval(clockTimer);
        state = 'over';
        const previous = readBest();
        const newBest = previous === null || score > previous;
        if (newBest) writeBest(score);
        // Báo kết quả cho tài khoản (nếu đã đăng nhập): ghi kỷ lục, chuỗi ngày, nhiệm vụ.
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'scramble', score } }));
        const best = newBest ? score : previous;
        $('[data-over-emoji]').textContent = solved >= 9 ? '🏆' : solved >= 6 ? '🎉' : '💪';
        $('[data-over-headline]').textContent = solved >= 9 ? 'Cao thủ xếp chữ!' : solved >= 6 ? 'Làm tốt lắm!' : 'Cố gắng thêm nhé!';
        $('[data-over-detail]').textContent = `Bạn xếp đúng ${solved}/${words.length} từ.`;
        $('[data-over-score]').textContent = `${score}/${FULL_POINTS * words.length}`;
        $('[data-over-time]').textContent = formatTime(elapsed());
        $('[data-over-best]').textContent = `${best} điểm`;
        $('[data-new-best]').hidden = !newBest || score === 0;
        const missedLine = $('[data-missed]');
        missedLine.hidden = missed.length === 0;
        missedLine.textContent = missed.length ? `Từ nên ôn lại: ${missed.join(', ')}` : '';
        show('over');
        showBest();
        screens.over.querySelector('[data-start]').focus();
    }

    root.querySelectorAll('[data-start]').forEach((button) => button.addEventListener('click', startGame));
    el.hint.addEventListener('click', useHint);
    el.skip.addEventListener('click', giveUp);
    el.speak.addEventListener('click', () => speak(current().word));

    document.addEventListener('keydown', (event) => {
        if (state !== 'playing' || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
        const key = event.key.toLowerCase();
        if (key === 'backspace') {
            const last = placed[placed.length - 1];
            if (last !== undefined && placed.length > locked) { event.preventDefault(); takeBack(last); }
            return;
        }
        if (!/^[a-z]$/.test(key)) return;
        const tile = tiles.find((item) => item.letter === key && !placed.includes(item.id));
        if (tile) { event.preventDefault(); place(tile.id); }
    });

    showBest();
    root.hidden = false;
})();
