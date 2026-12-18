// Giải mã ô chữ: giải từng hàng ngang theo nghĩa tiếng Việt, các chữ ở cột tím ghép thành từ khóa bí ẩn.
(() => {
    const root = document.querySelector('[data-keyword]');
    if (!root) return;

    const MAX_COLS = 11;       // bề rộng tối đa của ô chữ (số ô)
    const ROW_POINTS = 50;
    const ROW_HINT_COST = 15;
    const KEY_BASE = 100;      // đoán đúng từ khóa
    const KEY_PER_ROW = 60;    // thưởng thêm cho mỗi hàng chưa giải
    const KEY_ALL_SOLVED = 50; // giải hết các hàng thì từ khóa tự lộ ra
    const WRONG_GUESS = 20;
    const BUY_CLUE = 30;
    const FREE_CLUE_AFTER = 2;
    const SENTINEL = '_';

    const pool = [];
    const seen = new Set();
    JSON.parse(root.dataset.words || '[]').forEach(([word, meaning]) => {
        if (/^[a-z]{3,9}$/.test(word) && meaning && !seen.has(word)) { seen.add(word); pool.push({ word, meaning: String(meaning).trim() }); }
    });
    if (pool.length < 60) return;

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        progress: $('[data-progress]'), time: $('[data-time]'), score: $('[data-score]'), tag: $('[data-current-tag]'),
        text: $('[data-current-text]'), board: $('[data-board]'), input: $('[data-input]'), message: $('[data-message]'),
        live: $('[data-live]'), best: $('[data-best]'), clues: $('[data-clues]'), hint: $('[data-hint]'), reveal: $('[data-reveal]'),
        keyLength: $('[data-key-length]'), keyClue: $('[data-key-clue]'), keyBuy: $('[data-key-buy]'),
        guess: $('[data-guess]'), guessInput: $('[data-guess-input]'),
    };
    const canSpeak = Boolean(window.mceSpeech?.supported);

    let puzzle = null;   // { keyword, meaning, keyCol, cols, rows: [...] }
    let current = 0;     // hàng đang chọn
    let cursor = 0;      // vị trí chữ trong hàng
    let state = 'intro'; // intro | playing | over
    let score = 0;       // điểm cộng/trừ ngoài điểm từng hàng (đoán từ khóa, mua gợi ý)
    let clueBought = false;
    let keyBonus = 0;
    let keySolvedBy = ''; // guess | rows | reveal
    let startedAt = 0;
    let elapsed = 0;
    let timer = 0;

    const shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };
    const readBest = () => {
        try { const value = Number(localStorage.getItem('mce.keyword.best')); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
    };
    const writeBest = (value) => { try { localStorage.setItem('mce.keyword.best', String(value)); } catch { /* bộ nhớ bị chặn */ } };
    const show = (name) => Object.entries(screens).forEach(([other, screen]) => { screen.hidden = other !== name; });
    const say = (message) => { el.live.textContent = message; };
    const tell = (message, tone = '') => { el.message.textContent = message; el.message.dataset.tone = tone; };
    const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

    // ---------- Tạo ô chữ ----------
    // Chọn từ khóa 5–7 chữ, rồi với mỗi chữ cái của nó chọn một từ khác có chứa chữ đó. Các hàng được
    // dịch ngang sao cho chữ trùng với từ khóa thẳng một cột. Giới hạn vị trí chữ trong từ để ô chữ
    // không rộng quá MAX_COLS ô; không đủ từ phù hợp thì chọn từ khóa khác.
    function tryBuild() {
        const keys = pool.filter((entry) => entry.word.length >= 5 && entry.word.length <= 7);
        const key = keys[Math.floor(Math.random() * keys.length)];
        if (!key) return null;
        const left = Math.floor(MAX_COLS / 2);   // tối đa số ô bên trái cột khóa
        const right = MAX_COLS - left - 1;      // tối đa số ô bên phải cột khóa
        const used = new Set([key.word]);
        const meanings = new Set([key.meaning.toLowerCase()]);
        const rows = [];
        const candidates = shuffle(pool);
        for (const letter of key.word) {
            let pick = null;
            for (const entry of candidates) {
                if (used.has(entry.word) || meanings.has(entry.meaning.toLowerCase())) continue;
                if (entry.word.includes(key.word) || key.word.includes(entry.word)) continue;
                const spots = [...entry.word].map((ch, i) => (ch === letter && i <= left && entry.word.length - 1 - i <= right ? i : -1)).filter((i) => i >= 0);
                if (spots.length === 0) continue;
                pick = { ...entry, pos: spots[Math.floor(Math.random() * spots.length)] };
                break;
            }
            if (!pick) return null;
            used.add(pick.word);
            meanings.add(pick.meaning.toLowerCase());
            rows.push(pick);
        }
        const keyCol = Math.max(...rows.map((row) => row.pos));
        const cols = keyCol + Math.max(...rows.map((row) => row.word.length - row.pos));
        if (cols > MAX_COLS) return null;
        return {
            keyword: key.word,
            meaning: key.meaning,
            keyCol,
            cols,
            rows: rows.map((row) => ({
                word: row.word, meaning: row.meaning, pos: row.pos, offset: keyCol - row.pos,
                letters: Array(row.word.length).fill(''), hinted: new Set(), hints: 0, solved: false, revealed: false, points: 0,
            })),
        };
    }

    function generate() {
        for (let attempt = 0; attempt < 300; attempt += 1) {
            const result = tryBuild();
            if (result) return result;
        }
        return null;
    }

    // ---------- Trạng thái ----------
    const row = () => puzzle.rows[current];
    const solvedCount = () => puzzle.rows.filter((r) => r.solved).length;
    const total = () => Math.max(0, puzzle.rows.reduce((sum, r) => sum + r.points, 0) + score + keyBonus);
    const rowPoints = () => ROW_POINTS; // gợi ý đã trừ điểm ngay lúc dùng
    const clueVisible = () => clueBought || solvedCount() >= FREE_CLUE_AFTER || state === 'over';
    const open = (r) => [...r.word].map((_, i) => i).filter((i) => !r.hinted.has(i));

    function selectRow(index, position = null) {
        current = (index + puzzle.rows.length) % puzzle.rows.length;
        const r = row();
        cursor = position ?? Math.max(0, r.letters.findIndex((ch, i) => !ch && !r.hinted.has(i)));
        if (cursor < 0) cursor = 0;
        render();
        say(`Hàng ${current + 1}, ${r.word.length} chữ${r.solved ? ', đã giải' : ''}: ${r.meaning}. Chữ thứ ${r.pos + 1} nằm ở cột từ khóa.`);
    }

    function nextUnsolved(step = 1) {
        for (let i = 1; i <= puzzle.rows.length; i += 1) {
            const index = (current + step * i + puzzle.rows.length * 2) % puzzle.rows.length;
            if (!puzzle.rows[index].solved) return selectRow(index);
        }
        return null;
    }

    function focusInput() {
        if (state !== 'playing') return;
        el.input.value = SENTINEL;
        el.input.focus({ preventScroll: true });
        try { el.input.setSelectionRange(1, 1); } catch { /* bỏ qua */ }
    }

    function solveRow(r) {
        r.solved = true;
        r.points = rowPoints();
        r.wrong = false;
        const index = puzzle.rows.indexOf(r);
        if (canSpeak) window.mceSpeech.speak(r.word);
        const freeClue = !clueBought && solvedCount() === FREE_CLUE_AFTER;
        const allDone = solvedCount() === puzzle.rows.length;
        if (!allDone) nextUnsolved();
        tell(`🎉 ${r.word.toUpperCase()}: ${r.meaning} (+${r.points}). Mở được chữ ${r.word[r.pos].toUpperCase()} của từ khóa!`, 'good');
        say(`Đúng rồi: ${r.word}. Cộng ${r.points} điểm. Chữ thứ ${index + 1} của từ khóa là ${r.word[r.pos].toUpperCase()}.${freeClue ? ` Nghĩa của từ khóa: ${puzzle.meaning}.` : ''}`);
        el.board.querySelector(`[data-row="${index}"]`)?.classList.add('just');
        if (allDone) {
            keyBonus = KEY_ALL_SOLVED;
            keySolvedBy = 'rows';
            render();
            setTimeout(() => finish(), 900);
        }
    }

    function typeLetter(letter) {
        if (state !== 'playing') return;
        const r = row();
        if (r.solved) return;
        let i = cursor;
        while (i < r.word.length && r.hinted.has(i)) i += 1;
        if (i >= r.word.length) return;
        r.letters[i] = letter;
        r.wrong = false;
        let next = i + 1;
        while (next < r.word.length && r.hinted.has(next)) next += 1;
        cursor = Math.min(next, r.word.length - 1);
        if (r.letters.every(Boolean)) return submitRow();
        tell('');
        render();
    }

    function submitRow() {
        const r = row();
        if (r.solved || !r.letters.every(Boolean)) return;
        if (r.letters.join('') === r.word) { solveRow(r); render(); return; }
        r.wrong = true;
        tell(`Chưa đúng rồi, hàng ${current + 1} không phải "${r.letters.join('').toUpperCase()}". Sửa lại nhé!`, 'bad');
        say('Chưa đúng, thử lại.');
        render();
        const node = el.board.querySelector(`[data-row="${current}"]`);
        node?.classList.remove('shake');
        void node?.offsetWidth;
        node?.classList.add('shake');
    }

    function erase() {
        if (state !== 'playing') return;
        const r = row();
        if (r.solved) return;
        r.wrong = false;
        if (r.letters[cursor] && !r.hinted.has(cursor)) { r.letters[cursor] = ''; return render(); }
        let i = cursor - 1;
        while (i >= 0 && r.hinted.has(i)) i -= 1;
        if (i < 0) return render();
        r.letters[i] = '';
        cursor = i;
        return render();
    }

    function hint() {
        if (state !== 'playing') return;
        const r = row();
        if (r.solved) return;
        const options = open(r).filter((i) => r.letters[i] !== r.word[i]);
        if (options.length === 0) return;
        const i = options.includes(cursor) ? cursor : options[Math.floor(Math.random() * options.length)];
        r.hinted.add(i);
        r.letters[i] = r.word[i];
        r.hints += 1;
        score -= ROW_HINT_COST;
        r.wrong = false;
        const message = `Gợi ý: chữ thứ ${i + 1} của hàng ${current + 1} là ${r.word[i].toUpperCase()} (−${ROW_HINT_COST}).`;
        tell(message, 'hint');
        say(message);
        if (r.letters.every(Boolean)) { submitRow(); focusInput(); return; }
        if (i === cursor) {
            let next = cursor + 1;
            while (next < r.word.length && r.hinted.has(next)) next += 1;
            if (next < r.word.length) cursor = next;
        }
        render();
        focusInput();
    }

    function buyClue() {
        if (state !== 'playing' || clueVisible()) return;
        clueBought = true;
        score -= BUY_CLUE;
        render();
        say(`Nghĩa của từ khóa: ${puzzle.meaning}. Trừ ${BUY_CLUE} điểm.`);
    }

    function guessKeyword(event) {
        event.preventDefault();
        if (state !== 'playing') return;
        const value = el.guessInput.value.trim().toLowerCase();
        if (!/^[a-z]+$/.test(value)) { tell('Gõ từ khóa bằng chữ cái tiếng Anh nhé.', 'bad'); return; }
        if (value.length !== puzzle.keyword.length) { tell(`Từ khóa có ${puzzle.keyword.length} chữ cái.`, 'bad'); return; }
        if (value !== puzzle.keyword) {
            score -= WRONG_GUESS;
            el.guessInput.select();
            const message = `"${value.toUpperCase()}" chưa phải từ khóa (−${WRONG_GUESS}).`;
            tell(message, 'bad');
            say(message);
            el.guess.classList.remove('shake');
            void el.guess.offsetWidth;
            el.guess.classList.add('shake');
            render();
            return;
        }
        const unsolved = puzzle.rows.filter((r) => !r.solved).length;
        keyBonus = KEY_BASE + KEY_PER_ROW * unsolved;
        keySolvedBy = 'guess';
        finish();
    }

    // ---------- Vẽ ----------
    function buildBoard() {
        el.board.style.setProperty('--cols', String(puzzle.cols));
        el.board.replaceChildren(...puzzle.rows.map((r, index) => {
            const line = document.createElement('div');
            line.className = 'kw-row';
            line.dataset.row = String(index);
            line.dataset.length = String(r.word.length);
            line.setAttribute('role', 'row');
            const label = document.createElement('span');
            label.className = 'kw-label';
            label.textContent = String(index + 1);
            label.setAttribute('aria-hidden', 'true');
            line.append(label);
            for (let i = 0; i < r.word.length; i += 1) {
                const cell = document.createElement('span');
                cell.className = i === r.pos ? 'kw-cell key' : 'kw-cell';
                cell.style.gridColumn = String(r.offset + i + 2);
                cell.dataset.i = String(i);
                cell.setAttribute('role', 'gridcell');
                cell.addEventListener('click', () => {
                    if (state !== 'playing') return;
                    selectRow(index, i);
                    focusInput();
                });
                line.append(cell);
            }
            line.addEventListener('animationend', () => line.classList.remove('shake', 'just'));
            return line;
        }));
        el.clues.replaceChildren(...puzzle.rows.map((r, index) => {
            const li = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'kw-clue';
            button.dataset.row = String(index);
            const num = document.createElement('b');
            num.textContent = String(index + 1);
            const text = document.createElement('span');
            text.lang = 'vi';
            text.textContent = r.meaning;
            const len = document.createElement('small');
            len.textContent = `${r.word.length} chữ`;
            button.append(num, text, len);
            button.addEventListener('click', () => { if (state === 'playing') { selectRow(index); focusInput(); } });
            li.append(button);
            return li;
        }));
        el.keyLength.textContent = `· ${puzzle.keyword.length} chữ cái`;
        el.guessInput.maxLength = puzzle.keyword.length;
    }

    function render() {
        if (!puzzle) return;
        const playing = state === 'playing';
        puzzle.rows.forEach((r, index) => {
            const line = el.board.querySelector(`[data-row="${index}"]`);
            const active = playing && index === current;
            line.classList.toggle('active', active);
            line.classList.toggle('solved', r.solved);
            line.classList.toggle('revealed', r.revealed);
            line.classList.toggle('wrong', Boolean(r.wrong));
            line.querySelectorAll('.kw-cell').forEach((cell) => {
                const i = Number(cell.dataset.i);
                cell.textContent = (r.letters[i] || '').toUpperCase();
                cell.classList.toggle('cursor', active && i === cursor && !r.solved);
                cell.classList.toggle('hinted', r.hinted.has(i) && !r.solved);
                cell.setAttribute('aria-label', `Hàng ${index + 1}, chữ ${i + 1}${i === r.pos ? ' (cột từ khóa)' : ''}: ${r.letters[i] ? r.letters[i].toUpperCase() : 'trống'}`);
            });
        });
        el.clues.querySelectorAll('.kw-clue').forEach((button) => {
            const index = Number(button.dataset.row);
            button.classList.toggle('active', playing && index === current);
            button.classList.toggle('solved', puzzle.rows[index].solved);
            button.setAttribute('aria-pressed', String(playing && index === current));
        });
        const r = row();
        el.tag.textContent = `Hàng ${current + 1} · ${r.word.length} chữ${r.solved ? ' · ✓' : ''}`;
        el.text.textContent = r.meaning;
        el.progress.textContent = `${solvedCount()}/${puzzle.rows.length}`;
        el.score.textContent = String(total());
        const visible = clueVisible();
        el.keyClue.textContent = visible ? puzzle.meaning : `Giải thêm ${Math.max(0, FREE_CLUE_AFTER - solvedCount())} hàng để xem nghĩa của từ khóa.`;
        el.keyClue.classList.toggle('locked', !visible);
        el.keyBuy.hidden = visible;
        el.hint.disabled = !playing || r.solved;
        el.reveal.disabled = !playing;
        const cell = el.board.querySelector(`[data-row="${current}"] [data-i="${cursor}"]`);
        if (cell) {
            // Dùng offset* (không bị ảnh hưởng bởi zoom của trang) tính từ khung lưới (position: relative).
            el.input.style.left = `${cell.offsetLeft}px`;
            el.input.style.top = `${cell.offsetTop}px`;
            el.input.style.width = `${cell.offsetWidth}px`;
            el.input.style.height = `${cell.offsetHeight}px`;
        }
    }

    function tick() {
        elapsed = Math.floor((Date.now() - startedAt) / 1000);
        el.time.textContent = clock(elapsed);
    }

    function startPuzzle() {
        puzzle = generate();
        if (!puzzle) { tell('Không tạo được ô chữ, bạn tải lại trang nhé.', 'bad'); return; }
        state = 'playing';
        score = 0;
        keyBonus = 0;
        keySolvedBy = '';
        clueBought = false;
        el.guessInput.value = '';
        show('play');
        buildBoard();
        tell('');
        startedAt = Date.now();
        elapsed = 0;
        clearInterval(timer);
        timer = setInterval(tick, 1000);
        tick();
        selectRow(0);
        root.scrollIntoView({ block: 'start' });
        focusInput();
    }

    function finish(gaveUp = false) {
        if (state !== 'playing') return;
        tick();
        clearInterval(timer);
        state = 'over';
        if (gaveUp) keySolvedBy = 'reveal';
        puzzle.rows.forEach((r) => {
            if (!r.solved) { r.revealed = true; r.letters = [...r.word]; }
        });
        render();
        const points = total();
        const previous = readBest();
        const newBest = points > 0 && (previous === null || points > previous);
        if (newBest) writeBest(points);
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'keyword', score: points } }));

        const solved = solvedCount();
        const unsolved = puzzle.rows.length - solved;
        const early = keySolvedBy === 'guess' && unsolved > 0;
        $('[data-over-emoji]').textContent = keySolvedBy === 'reveal' ? '📚' : early && unsolved >= puzzle.rows.length / 2 ? '🏆' : '🎉';
        $('[data-over-headline]').textContent = keySolvedBy === 'reveal' ? 'Đáp án đây rồi!'
            : early ? 'Phá mã thần tốc!' : 'Giải mã thành công!';
        $('[data-over-detail]').textContent = keySolvedBy === 'reveal'
            ? `Bạn giải được ${solved}/${puzzle.rows.length} hàng trước khi xem đáp án.`
            : early ? `Đoán ra từ khóa khi còn ${unsolved} hàng chưa giải: thưởng +${keyBonus}.`
                : `Bạn giải hết ${puzzle.rows.length} hàng, từ khóa lộ ra: thưởng +${keyBonus}.`;
        $('[data-over-keyword]').textContent = puzzle.keyword;
        $('[data-over-meaning]').textContent = puzzle.meaning;
        const speakKey = $('[data-over-speak]');
        speakKey.hidden = !canSpeak;
        $('[data-over-score]').textContent = String(points);
        $('[data-over-time]').textContent = clock(elapsed);
        $('[data-over-best]').textContent = String(Math.max(points, previous ?? 0));
        $('[data-new-best]').hidden = !newBest;
        $('[data-over-list]').replaceChildren(...puzzle.rows.map((r) => {
            const li = document.createElement('li');
            if (canSpeak) {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'button secondary';
                button.textContent = '🔊';
                button.setAttribute('aria-label', `Nghe từ ${r.word}`);
                button.addEventListener('click', () => window.mceSpeech.speak(r.word));
                li.append(button);
            }
            const text = document.createElement('p');
            const english = document.createElement('b');
            english.lang = 'en';
            [...r.word].forEach((ch, i) => {
                if (i === r.pos) { const mark = document.createElement('mark'); mark.textContent = ch; english.append(mark); }
                else english.append(ch);
            });
            text.append(english, ` · ${r.meaning}`);
            const outcome = document.createElement('span');
            outcome.className = r.solved ? 'found' : 'missed';
            outcome.textContent = r.solved ? `+${r.points}` : 'chưa giải';
            li.append(text, outcome);
            return li;
        }));
        el.input.blur();
        show('over');
        if (canSpeak && keySolvedBy !== 'reveal') setTimeout(() => window.mceSpeech.speak(puzzle.keyword), 300);
        root.scrollIntoView({ block: 'start' });
        $('[data-again]').focus({ preventScroll: true });
    }

    // ---------- Sự kiện ----------
    el.input.addEventListener('keydown', (event) => {
        if (state !== 'playing' || event.ctrlKey || event.metaKey || event.altKey) return;
        const k = event.key;
        if (/^[a-zA-Z]$/.test(k)) { event.preventDefault(); typeLetter(k.toLowerCase()); return; }
        const r = row();
        const actions = {
            Backspace: erase,
            Delete: () => { if (!r.solved && !r.hinted.has(cursor)) { r.letters[cursor] = ''; r.wrong = false; render(); } },
            ArrowLeft: () => { cursor = Math.max(0, cursor - 1); render(); },
            ArrowRight: () => { cursor = Math.min(r.word.length - 1, cursor + 1); render(); },
            ArrowUp: () => selectRow(current - 1),
            ArrowDown: () => selectRow(current + 1),
            Enter: () => (r.letters.every(Boolean) && !r.solved ? submitRow() : nextUnsolved()),
            Tab: () => nextUnsolved(event.shiftKey ? -1 : 1),
            Escape: () => el.input.blur(),
        };
        if (actions[k]) { event.preventDefault(); actions[k](); }
    });
    el.input.addEventListener('input', (event) => {
        const value = el.input.value;
        if (event.inputType?.startsWith('delete') || value.length < SENTINEL.length) erase();
        else [...value.replace(SENTINEL, '').toLowerCase()].filter((ch) => /[a-z]/.test(ch)).forEach(typeLetter);
        if (state === 'playing') {
            el.input.value = SENTINEL;
            try { el.input.setSelectionRange(1, 1); } catch { /* bỏ qua */ }
        }
    });
    el.input.addEventListener('focus', () => root.classList.add('typing'));
    el.input.addEventListener('blur', () => root.classList.remove('typing'));

    $('[data-start]').addEventListener('click', startPuzzle);
    $('[data-again]').addEventListener('click', startPuzzle);
    $('[data-new]').addEventListener('click', startPuzzle);
    $('[data-prev]').addEventListener('click', () => { if (state === 'playing') { selectRow(current - 1); focusInput(); } });
    $('[data-next]').addEventListener('click', () => { if (state === 'playing') { selectRow(current + 1); focusInput(); } });
    $('[data-over-speak]').addEventListener('click', () => window.mceSpeech?.speak(puzzle.keyword));
    el.hint.addEventListener('click', hint);
    el.reveal.addEventListener('click', () => finish(true));
    el.keyBuy.addEventListener('click', buyClue);
    el.guess.addEventListener('submit', guessKeyword);
    window.addEventListener('resize', () => { if (state === 'playing') render(); });

    const best = readBest();
    el.best.hidden = best === null;
    el.best.textContent = best === null ? '' : `🏅 Kỷ lục của bạn: ${best} điểm`;
    root.hidden = false;
})();
