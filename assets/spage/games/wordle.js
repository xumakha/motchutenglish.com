// Đoán từ bí ẩn: đoán từ tiếng Anh 4–6 chữ cái trong tối đa 6 lượt, ô đổi màu theo từng chữ.
(() => {
    const root = document.querySelector('[data-wordle]');
    if (!root) return;

    const ROUNDS = 5;
    const MAX_TRIES = 6;
    const MAX_HINTS = 2;
    const MODES = {
        guided: { name: 'Có gợi ý', factor: 1, meaningAfter: 0 },
        blind: { name: 'Thử thách', factor: 2, meaningAfter: 3 },
    };
    const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
    const RANK = { absent: 0, near: 1, right: 2 };
    const SPOKEN = { right: 'đúng vị trí', near: 'có trong từ nhưng sai vị trí', absent: 'không có trong từ' };
    const pool = JSON.parse(root.dataset.words || '[]')
        .map(([word, meaning]) => ({ word, meaning }))
        .filter(({ word }) => /^[a-z]{4,6}$/.test(word));
    if (pool.length < ROUNDS) return;

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        round: $('[data-round]'), score: $('[data-score]'), clueLabel: $('[data-clue-label]'), meaning: $('[data-meaning]'),
        board: $('[data-board]'), message: $('[data-message]'), controls: $('[data-controls]'), keyboard: $('[data-keyboard]'),
        hint: $('[data-hint]'), result: $('[data-result]'), resultTitle: $('[data-result-title]'), resultWord: $('[data-result-word]'),
        speak: $('[data-speak]'), next: $('[data-next]'), live: $('[data-live]'), best: $('[data-best]'),
    };
    const canSpeak = Boolean(window.mceSpeech?.supported);

    let mode = 'guided';
    let words = [];
    let index = 0;
    let guesses = [];
    let input = '';
    let hinted = [];      // vị trí chữ đã mở bằng gợi ý
    let results = [];     // { word, meaning, tries|null, points }
    let state = 'intro';  // intro | guessing | done | over
    let shakeRow = false;
    let flipRow = -1;      // chỉ lượt vừa đoán mới chạy hiệu ứng lật ô

    const shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };
    const bestKey = () => `mce.wordle.best.${mode}`;
    const readBest = () => {
        try { const value = Number(localStorage.getItem(bestKey())); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
    };
    const writeBest = (value) => { try { localStorage.setItem(bestKey(), String(value)); } catch { /* bộ nhớ bị chặn */ } };
    const secret = () => words[index].word;
    const total = () => results.reduce((sum, item) => sum + item.points, 0);
    const show = (name) => Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
    const say = (message) => { el.live.textContent = message; };
    const tell = (message, bad = true) => {
        el.message.textContent = message;
        el.message.classList.toggle('bad', bad);
    };

    // Chấm điểm chuẩn Wordle: đúng chỗ trước, sau đó chữ "có trong từ" chỉ tính đúng số lần còn lại.
    function score(guess, answer) {
        const marks = Array.from({ length: guess.length }, () => 'absent');
        const left = new Map();
        for (let i = 0; i < answer.length; i += 1) {
            if (guess[i] === answer[i]) marks[i] = 'right';
            else left.set(answer[i], (left.get(answer[i]) ?? 0) + 1);
        }
        for (let i = 0; i < guess.length; i += 1) {
            if (marks[i] === 'right') continue;
            const count = left.get(guess[i]) ?? 0;
            if (count > 0) { marks[i] = 'near'; left.set(guess[i], count - 1); }
        }
        return marks;
    }

    // Điền sẵn các chữ đã mở bằng gợi ý khi con trỏ đi tới vị trí đó.
    function fillHinted(text) {
        let value = text;
        while (value.length < secret().length && hinted.includes(value.length)) value += secret()[value.length];
        return value;
    }

    function showBest() {
        const best = readBest();
        el.best.hidden = best === null;
        el.best.textContent = best === null ? '' : `Kỷ lục (${MODES[mode].name}): ${best} điểm`;
    }

    function keyStates() {
        const states = new Map();
        guesses.forEach((guess) => score(guess, secret()).forEach((mark, i) => {
            const previous = states.get(guess[i]);
            if (!previous || RANK[mark] > RANK[previous]) states.set(guess[i], mark);
        }));
        return states;
    }

    function renderBoard() {
        const word = secret();
        const done = state === 'done';
        el.board.style.setProperty('--letters', String(word.length));
        el.board.replaceChildren(...Array.from({ length: MAX_TRIES }, (_, row) => {
            const guess = guesses[row];
            const active = !done && row === guesses.length;
            const letters = guess ?? (active ? input : '');
            const marks = guess ? score(guess, word) : null;
            const line = document.createElement('div');
            line.className = 'wordle-row';
            if (active && shakeRow) line.classList.add('shake');
            line.setAttribute('role', 'img');
            line.setAttribute('aria-label', guess
                ? `Lượt ${row + 1}: ${guess.toUpperCase()}. ${[...guess].map((c, i) => `${c.toUpperCase()} ${SPOKEN[marks[i]]}`).join(', ')}`
                : active ? `Lượt ${row + 1}, đang gõ: ${input.toUpperCase() || 'trống'}` : `Lượt ${row + 1}: trống`);
            for (let i = 0; i < word.length; i += 1) {
                const tile = document.createElement('span');
                tile.className = 'wordle-tile';
                const isHint = active && hinted.includes(i);
                tile.textContent = (letters[i] ?? (isHint ? word[i] : '')).toUpperCase();
                if (marks) {
                    tile.classList.add(marks[i]);
                    if (row === flipRow) { tile.classList.add('flip'); tile.style.animationDelay = `${110 * i}ms`; }
                }
                else if (isHint) tile.classList.add('hinted');
                else if (letters[i]) tile.classList.add('filled');
                else if (!active) tile.classList.add('future');
                line.append(tile);
            }
            return line;
        }));
    }

    function renderKeyboard() {
        const states = keyStates();
        const focusedKey = el.keyboard.contains(document.activeElement) ? document.activeElement.dataset.key : null;
        el.keyboard.replaceChildren(...ROWS.map((letters, rowIndex) => {
            const row = document.createElement('div');
            row.className = 'wordle-key-row';
            const make = (key, label, aria, extra = '') => {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = `wordle-key ${extra}`.trim();
                button.dataset.key = key;
                button.textContent = label;
                button.setAttribute('aria-label', aria);
                button.addEventListener('click', () => press(key));
                return button;
            };
            if (rowIndex === 2) row.append(make('enter', 'Đoán', 'Đoán từ', 'wide enter'));
            [...letters].forEach((letter) => {
                const mark = states.get(letter);
                row.append(make(letter, letter.toUpperCase(), `Chữ ${letter.toUpperCase()}${mark ? ', ' + SPOKEN[mark] : ''}`, mark ?? ''));
            });
            if (rowIndex === 2) row.append(make('backspace', '⌫', 'Xóa chữ cuối', 'wide'));
            return row;
        }));
        if (focusedKey) el.keyboard.querySelector(`[data-key="${focusedKey}"]`)?.focus();
    }

    function render() {
        const flipping = flipRow;
        queueMicrotask(() => { if (flipRow === flipping) flipRow = -1; });
        const done = state === 'done';
        const word = words[index];
        const info = MODES[mode];
        const meaningShown = done || guesses.length >= info.meaningAfter;
        el.round.textContent = `Từ ${index + 1}/${words.length}`;
        el.score.textContent = String(total());
        el.clueLabel.textContent = meaningShown ? 'Nghĩa của từ' : 'Từ bí ẩn';
        el.meaning.textContent = meaningShown
            ? word.meaning
            : `${word.word.length} chữ cái · nghĩa sẽ hiện sau ${info.meaningAfter - guesses.length} lượt nữa`;
        renderBoard();
        el.controls.hidden = done;
        el.result.hidden = !done;
        if (!done) {
            renderKeyboard();
            el.hint.textContent = `💡 Mở một chữ cái (−10 điểm) · còn ${Math.max(0, MAX_HINTS - hinted.length)}`;
            el.hint.disabled = hinted.length >= MAX_HINTS;
        }
    }

    function startWord(position) {
        index = position;
        guesses = [];
        hinted = [];
        input = '';
        state = 'guessing';
        tell('', false);
        render();
        const info = MODES[mode];
        say(`Từ ${index + 1}: ${secret().length} chữ cái.${info.meaningAfter === 0 ? ` Nghĩa: ${words[index].meaning}.` : ''}`);
    }

    function startGame() {
        mode = root.querySelector('input[name="wordle-mode"]:checked')?.value === 'blind' ? 'blind' : 'guided';
        words = shuffle(pool).slice(0, ROUNDS);
        results = [];
        show('play');
        startWord(0);
        root.scrollIntoView({ block: 'start' });
        el.keyboard.querySelector('button')?.focus();
    }

    function typeLetter(letter) {
        if (state !== 'guessing' || input.length >= secret().length) return;
        input = fillHinted(input + letter);
        shakeRow = false;
        render();
    }

    function erase() {
        if (state !== 'guessing' || input.length === 0) return;
        let value = input.slice(0, -1);
        while (value.length > 0 && hinted.includes(value.length - 1)) value = value.slice(0, -1);
        input = fillHinted(value);
        shakeRow = false;
        render();
    }

    function reject(message) {
        tell(message);
        shakeRow = true;
        render();
        say(message);
    }

    function submit() {
        if (state !== 'guessing') return;
        const word = secret();
        if (input.length < word.length) return reject(`Từ này có ${word.length} chữ cái.`);
        if (guesses.includes(input)) return reject('Bạn đã đoán từ này rồi.');
        const guess = input;
        guesses = [...guesses, guess];
        flipRow = guesses.length - 1;
        const marks = score(guess, word);
        input = fillHinted('');
        shakeRow = false;
        tell('', false);
        const solved = guess === word;
        const summary = `Lượt ${guesses.length}: ${guess.toUpperCase()}. ${[...guess].map((c, i) => `${c.toUpperCase()} ${SPOKEN[marks[i]]}`).join(', ')}.`;
        if (!solved && guesses.length < MAX_TRIES) {
            render();
            const info = MODES[mode];
            say(summary + (guesses.length === info.meaningAfter && info.meaningAfter > 0 ? ` Nghĩa của từ: ${words[index].meaning}.` : ''));
            return;
        }
        const points = solved ? Math.max(10, (MAX_TRIES - guesses.length + 1) * 10 - 10 * hinted.length) * MODES[mode].factor : 0;
        results = [...results, { ...words[index], tries: solved ? guesses.length : null, points }];
        state = 'done';
        el.resultTitle.textContent = solved ? `Chính xác sau ${guesses.length} lượt! +${points} điểm` : 'Hết lượt rồi. Từ bí ẩn là';
        el.resultTitle.classList.toggle('missed', !solved);
        el.resultWord.textContent = word;
        el.speak.hidden = !canSpeak;
        el.next.textContent = index + 1 < words.length ? 'Từ tiếp theo →' : 'Xem kết quả →';
        render();
        say(`${summary} ${el.resultTitle.textContent} ${word}.`);
        if (canSpeak) window.mceSpeech.speak(word);
        el.next.focus();
    }

    function useHint() {
        if (state !== 'guessing' || hinted.length >= MAX_HINTS) return;
        const word = secret();
        const known = new Set(hinted);
        guesses.forEach((guess) => [...guess].forEach((c, i) => { if (c === word[i]) known.add(i); }));
        const unknown = [...word].map((_, i) => i).filter((i) => !known.has(i));
        if (unknown.length <= 1) return tell('Chỉ còn một chữ thôi, bạn tự đoán nhé!');
        const wrong = unknown.filter((i) => input[i] !== word[i]);
        if (wrong.length === 0) return tell('Các chữ bạn gõ đều đúng rồi, bấm Đoán thử nhé!');
        const position = wrong[Math.floor(Math.random() * wrong.length)];
        hinted = [...hinted, position];
        input = position < input.length ? input.slice(0, position) + word[position] + input.slice(position + 1) : fillHinted(input);
        const message = `Chữ thứ ${position + 1} là ${word[position].toUpperCase()}.`;
        tell(message, false);
        render();
        say(message);
    }

    function next() {
        if (state !== 'done') return;
        if (index + 1 < words.length) {
            startWord(index + 1);
            el.keyboard.querySelector('button')?.focus();
        } else endGame();
    }

    function endGame() {
        state = 'over';
        const found = results.filter((item) => item.tries !== null);
        const points = total();
        const previous = readBest();
        const newBest = points > 0 && (previous === null || points > previous);
        if (newBest) writeBest(points);
        // Báo kết quả cho tài khoản (nếu đã đăng nhập): ghi kỷ lục, chuỗi ngày, nhiệm vụ.
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'wordle', score: points } }));
        $('[data-over-emoji]').textContent = found.length === ROUNDS ? '🏆' : found.length >= 3 ? '🎉' : '🔎';
        $('[data-over-headline]').textContent = found.length === ROUNDS ? 'Thám tử từ vựng!' : found.length >= 3 ? 'Làm tốt lắm!' : 'Lần sau sẽ khá hơn!';
        $('[data-over-detail]').textContent = `Bạn tìm ra ${found.length}/${ROUNDS} từ (${MODES[mode].name}).`;
        $('[data-over-score]').textContent = String(points);
        $('[data-over-found]').textContent = `${found.length}/${ROUNDS}`;
        $('[data-over-avg]').textContent = found.length ? (found.reduce((s, item) => s + item.tries, 0) / found.length).toFixed(1) : '–';
        $('[data-new-best]').hidden = !newBest;
        $('[data-over-list]').replaceChildren(...results.map((item) => {
            const li = document.createElement('li');
            if (canSpeak) {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'button secondary';
                button.textContent = '🔊';
                button.setAttribute('aria-label', `Nghe từ ${item.word}`);
                button.addEventListener('click', () => window.mceSpeech.speak(item.word));
                li.append(button);
            }
            const text = document.createElement('p');
            const english = document.createElement('b');
            english.lang = 'en';
            english.textContent = item.word;
            text.append(english, ` · ${item.meaning}`);
            const outcome = document.createElement('span');
            outcome.className = item.tries === null ? 'missed' : 'found';
            outcome.textContent = item.tries === null ? 'chưa ra' : `${item.tries} lượt · +${item.points}`;
            li.append(text, outcome);
            return li;
        }));
        show('over');
        showBest();
        $('[data-again]').focus();
    }

    function press(key) {
        if (key === 'enter') return submit();
        if (key === 'backspace') return erase();
        typeLetter(key);
    }

    $('[data-start]').addEventListener('click', startGame);
    $('[data-again]').addEventListener('click', startGame);
    el.hint.addEventListener('click', useHint);
    el.next.addEventListener('click', next);
    el.speak.addEventListener('click', () => window.mceSpeech?.speak(secret()));
    root.querySelectorAll('input[name="wordle-mode"]').forEach((radio) => radio.addEventListener('change', () => {
        mode = radio.value === 'blind' ? 'blind' : 'guided';
        showBest();
    }));

    document.addEventListener('keydown', (event) => {
        if ((state !== 'guessing' && state !== 'done') || event.ctrlKey || event.metaKey || event.altKey) return;
        const target = event.target instanceof HTMLElement ? event.target : null;
        if (target?.closest('input, textarea, select, [contenteditable]')) return;
        // Enter/Space trên một nút đang được focus: để nút tự xử lý (tránh bấm hai lần).
        // Riêng phím chữ trên bàn phím ảo: Enter vẫn là "Đoán" để người gõ bằng bàn phím thật không bị nhập nhầm chữ.
        const onGameKey = Boolean(target?.closest('.wordle-key'));
        if (target?.closest('button, a') && (event.key === ' ' || (event.key === 'Enter' && !onGameKey))) return;
        if (event.key === 'Enter') { event.preventDefault(); return state === 'done' ? next() : submit(); }
        if (state !== 'guessing') return;
        if (event.key === 'Backspace') { event.preventDefault(); return erase(); }
        if (/^[a-zA-Z]$/.test(event.key)) { event.preventDefault(); typeLetter(event.key.toLowerCase()); }
    });

    showBest();
    root.hidden = false;
})();
