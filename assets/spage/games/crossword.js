// Ô chữ mini: mỗi lượt tự tạo một ô chữ gồm 7 từ tiếng Anh đan nhau, gợi ý là nghĩa tiếng Việt.
(() => {
    const root = document.querySelector('[data-crossword]');
    if (!root) return;

    const WORDS = 7;
    const MAX_SIZE = 12;      // ô chữ không rộng/cao quá 12 ô
    const WORD_POINTS = 100;
    const HINT_COST = 30;
    const MIN_POINTS = 10;
    const FAST_BONUS = 240;   // thưởng giải nhanh: 240 − số giây (không âm)
    const SENTINEL = '_';     // giữ một ký tự trong ô nhập ẩn để bắt được phím xóa trên điện thoại

    const pool = [];
    const seen = new Set();
    JSON.parse(root.dataset.words || '[]').forEach(([word, meaning]) => {
        if (/^[a-z]{3,9}$/.test(word) && meaning && !seen.has(word)) { seen.add(word); pool.push({ word, meaning: String(meaning).trim() }); }
    });
    if (pool.length < 40) return;

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        progress: $('[data-progress]'), time: $('[data-time]'), score: $('[data-score]'), tag: $('[data-current-tag]'),
        text: $('[data-current-text]'), board: $('[data-board]'), wrap: $('[data-board-wrap]'), input: $('[data-input]'),
        message: $('[data-message]'), live: $('[data-live]'), best: $('[data-best]'),
        across: $('[data-clues="across"]'), down: $('[data-clues="down"]'),
        check: $('[data-check]'), hint: $('[data-hint]'), reveal: $('[data-reveal]'),
    };
    const canSpeak = Boolean(window.mceSpeech?.supported);
    const DIR_NAME = { across: 'ngang', down: 'dọc' };

    let puzzle = null;   // { rows, cols, words, cells: Map }
    let cursor = null;   // khóa ô "r,c" đang chọn
    let dir = 'across';
    let state = 'intro'; // intro | playing | over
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
    const key = (r, c) => `${r},${c}`;
    const readBest = () => {
        try { const value = Number(localStorage.getItem('mce.crossword.best')); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
    };
    const writeBest = (value) => { try { localStorage.setItem('mce.crossword.best', String(value)); } catch { /* bộ nhớ bị chặn */ } };
    const show = (name) => Object.entries(screens).forEach(([name2, screen]) => { screen.hidden = name2 !== name; });
    const say = (message) => { el.live.textContent = message; };
    const tell = (message, tone = '') => { el.message.textContent = message; el.message.dataset.tone = tone; };
    const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

    // ---------- Tạo ô chữ ----------
    // Đặt từ đầu tiên nằm ngang, sau đó lần lượt thử từng từ trong kho: tìm mọi cách cho từ đó cắt qua
    // một chữ đã có (đúng luật ô chữ: không dính sát từ khác, không nối đuôi), chọn cách cắt nhiều chữ nhất
    // và giữ ô chữ gọn nhất. Đủ 7 từ thì xong, không đủ thì làm lại với thứ tự khác.
    function tryBuild(candidates) {
        const grid = new Map(); // "r,c" -> { letter, across: index|null, down: index|null }
        const placed = [];
        const box = { minR: 0, maxR: 0, minC: 0, maxC: 0 };
        const step = (d) => (d === 'across' ? [0, 1] : [1, 0]);

        const fits = (word, r, c, d) => {
            const [dr, dc] = step(d);
            const n = word.length;
            if (grid.has(key(r - dr, c - dc)) || grid.has(key(r + dr * n, c + dc * n))) return -1;
            let crossings = 0;
            for (let i = 0; i < n; i += 1) {
                const rr = r + dr * i;
                const cc = c + dc * i;
                const cell = grid.get(key(rr, cc));
                if (cell) {
                    if (cell.letter !== word[i] || cell[d] !== null) return -1;
                    crossings += 1;
                } else if (grid.has(key(rr + dc, cc + dr)) || grid.has(key(rr - dc, cc - dr))) return -1;
            }
            const minR = Math.min(box.minR, r);
            const minC = Math.min(box.minC, c);
            const maxR = Math.max(box.maxR, r + dr * (n - 1));
            const maxC = Math.max(box.maxC, c + dc * (n - 1));
            if (maxR - minR + 1 > MAX_SIZE || maxC - minC + 1 > MAX_SIZE) return -1;
            return crossings;
        };

        const put = (entry, r, c, d) => {
            const [dr, dc] = step(d);
            const index = placed.length;
            placed.push({ ...entry, r, c, dir: d });
            for (let i = 0; i < entry.word.length; i += 1) {
                const k = key(r + dr * i, c + dc * i);
                const cell = grid.get(k) ?? { letter: entry.word[i], across: null, down: null };
                cell[d] = index;
                grid.set(k, cell);
            }
            box.minR = Math.min(box.minR, r);
            box.minC = Math.min(box.minC, c);
            box.maxR = Math.max(box.maxR, r + dr * (entry.word.length - 1));
            box.maxC = Math.max(box.maxC, c + dc * (entry.word.length - 1));
        };

        const first = candidates.find((entry) => entry.word.length >= 5 && entry.word.length <= 8);
        if (!first) return null;
        put(first, 0, 0, 'across');
        const usedMeanings = new Set([first.meaning.toLowerCase()]);
        for (const entry of candidates) {
            if (placed.length >= WORDS) break;
            if (placed.some((item) => item.word === entry.word || item.word.includes(entry.word) || entry.word.includes(item.word))) continue;
            if (usedMeanings.has(entry.meaning.toLowerCase())) continue;
            let best = null;
            grid.forEach((cell, k) => {
                const [r, c] = k.split(',').map(Number);
                for (let i = 0; i < entry.word.length; i += 1) {
                    if (entry.word[i] !== cell.letter) continue;
                    for (const d of ['across', 'down']) {
                        if (cell[d] !== null) continue;
                        const [dr, dc] = step(d);
                        const sr = r - dr * i;
                        const sc = c - dc * i;
                        const crossings = fits(entry.word, sr, sc, d);
                        if (crossings < 1) continue;
                        const area = (Math.max(box.maxR, sr + dr * (entry.word.length - 1)) - Math.min(box.minR, sr) + 1)
                            * (Math.max(box.maxC, sc + dc * (entry.word.length - 1)) - Math.min(box.minC, sc) + 1);
                        // Cân bằng số từ ngang/dọc để ô chữ không bị dài một chiều.
                        const balance = placed.filter((item) => item.dir === d).length;
                        const value = crossings * 40 - area - balance * 6 + Math.random() * 12;
                        if (!best || value > best.value) best = { value, r: sr, c: sc, d };
                    }
                }
            });
            if (best) {
                put(entry, best.r, best.c, best.d);
                usedMeanings.add(entry.meaning.toLowerCase());
            }
        }
        if (placed.length < WORDS) return null;

        // Dời về gốc (0,0), đánh số theo thứ tự đọc: trái sang phải, trên xuống dưới.
        const rows = box.maxR - box.minR + 1;
        const cols = box.maxC - box.minC + 1;
        const words = placed.map((item) => ({ ...item, r: item.r - box.minR, c: item.c - box.minC }));
        const starts = [...new Set(words.map((w) => key(w.r, w.c)))]
            .map((k) => k.split(',').map(Number))
            .sort((a, b) => a[0] - b[0] || a[1] - b[1]);
        const numbers = new Map(starts.map(([r, c], i) => [key(r, c), i + 1]));
        words.forEach((w, index) => {
            w.id = index;
            w.num = numbers.get(key(w.r, w.c));
            const [dr, dc] = step(w.dir);
            w.cells = [...w.word].map((_, i) => key(w.r + dr * i, w.c + dc * i));
            w.hints = 0;
            w.solved = false;
            w.revealed = false;
            w.points = 0;
        });
        const cells = new Map();
        words.forEach((w) => w.cells.forEach((k, i) => {
            const cell = cells.get(k) ?? { key: k, r: Number(k.split(',')[0]), c: Number(k.split(',')[1]), answer: w.word[i], value: '', across: null, down: null, wrong: false, hinted: false };
            cell[w.dir] = w.id;
            cells.set(k, cell);
        }));
        // Thứ tự đi qua các từ: hàng ngang trước, rồi hàng dọc, theo số.
        const order = [...words].sort((a, b) => (a.dir === b.dir ? a.num - b.num : a.dir === 'across' ? -1 : 1)).map((w) => w.id);
        return { rows, cols, words, cells, order };
    }

    function generate() {
        for (let attempt = 0; attempt < 80; attempt += 1) {
            const result = tryBuild(shuffle(pool));
            if (result) return result;
        }
        return null;
    }

    // ---------- Trạng thái ----------
    const cellAt = (k) => puzzle.cells.get(k);
    const wordOf = (cell, d) => (cell && cell[d] !== null ? puzzle.words[cell[d]] : null);
    const currentWord = () => wordOf(cellAt(cursor), dir) ?? wordOf(cellAt(cursor), dir === 'across' ? 'down' : 'across');
    const locked = (cell) => cell.hinted || (cell.across !== null && puzzle.words[cell.across].solved)
        || (cell.down !== null && puzzle.words[cell.down].solved);
    const solvedCount = () => puzzle.words.filter((w) => w.solved).length;
    const total = () => puzzle.words.reduce((sum, w) => sum + w.points, 0);
    const wordPoints = (w) => Math.max(MIN_POINTS, WORD_POINTS - HINT_COST * w.hints);
    const clueName = (w) => `${w.num} ${DIR_NAME[w.dir]}`;

    function select(word, cellKey = null) {
        dir = word.dir;
        cursor = cellKey ?? word.cells.find((k) => !cellAt(k).value && !locked(cellAt(k)))
            ?? word.cells.find((k) => !locked(cellAt(k))) ?? word.cells[0];
        render();
        say(`${clueName(word)}, ${word.word.length} chữ: ${word.meaning}`);
    }

    function focusInput() {
        if (state !== 'playing') return;
        el.input.value = SENTINEL;
        el.input.focus({ preventScroll: true });
        try { el.input.setSelectionRange(1, 1); } catch { /* một số trình duyệt không hỗ trợ */ }
    }

    function moveToNextUnsolved(fromWord, backwards = false) {
        const order = puzzle.order;
        const start = order.indexOf(fromWord.id);
        for (let i = 1; i <= order.length; i += 1) {
            const index = (start + (backwards ? -i : i) + order.length * 2) % order.length;
            const w = puzzle.words[order[index]];
            if (!w.solved) return select(w);
        }
        return null;
    }

    // Từ nào vừa được điền đủ và đúng: tô xanh, đọc từ, cộng điểm.
    function checkSolved(cell) {
        const fresh = [];
        ['across', 'down'].forEach((d) => {
            const w = wordOf(cell, d);
            if (!w || w.solved) return;
            if (w.cells.every((k) => cellAt(k).value === cellAt(k).answer)) {
                w.solved = true;
                w.points = wordPoints(w);
                fresh.push(w);
            }
        });
        if (fresh.length === 0) return false;
        fresh.forEach((w) => w.cells.forEach((k) => { cellAt(k).wrong = false; }));
        const last = fresh[fresh.length - 1];
        if (canSpeak) window.mceSpeech.speak(last.word);
        tell(`🎉 ${last.word.toUpperCase()}: ${last.meaning} (+${last.points})`, 'good');
        say(`Đúng rồi: ${fresh.map((w) => w.word).join(', ')}. Cộng ${fresh.reduce((s, w) => s + w.points, 0)} điểm.`);
        el.board.querySelectorAll('.just').forEach((node) => node.classList.remove('just'));
        fresh.forEach((w) => w.cells.forEach((k) => el.board.querySelector(`[data-key="${k}"]`)?.classList.add('just')));
        if (solvedCount() === puzzle.words.length) {
            render();
            setTimeout(() => finish(false), 700);
            return true;
        }
        const current = currentWord();
        if (current?.solved) moveToNextUnsolved(current);
        return true;
    }

    function typeLetter(letter) {
        if (state !== 'playing' || !cursor) return;
        const word = currentWord();
        if (!word) return;
        let index = word.cells.indexOf(cursor);
        // Ô đã khóa (đúng rồi hoặc đã gợi ý): nhảy sang ô trống kế tiếp của từ.
        while (index < word.cells.length && locked(cellAt(word.cells[index]))) index += 1;
        if (index >= word.cells.length) return;
        const cell = cellAt(word.cells[index]);
        cell.value = letter;
        cell.wrong = false;
        cursor = cell.key;
        let next = index + 1;
        while (next < word.cells.length && locked(cellAt(word.cells[next]))) next += 1;
        if (next < word.cells.length) cursor = word.cells[next];
        tell('');
        if (!checkSolved(cell)) render();
    }

    function erase() {
        if (state !== 'playing' || !cursor) return;
        const word = currentWord();
        if (!word) return;
        const here = cellAt(cursor);
        if (here.value && !locked(here)) {
            here.value = '';
            here.wrong = false;
            return render();
        }
        let index = word.cells.indexOf(cursor) - 1;
        while (index >= 0 && locked(cellAt(word.cells[index]))) index -= 1;
        if (index < 0) return render();
        const cell = cellAt(word.cells[index]);
        cell.value = '';
        cell.wrong = false;
        cursor = cell.key;
        render();
    }

    function moveArrow(dr, dc) {
        const arrowDir = dr === 0 ? 'across' : 'down';
        const here = cellAt(cursor);
        // Mũi tên vuông góc với chiều đang chọn: chỉ đổi chiều nếu ô này có từ theo chiều đó.
        if (arrowDir !== dir && here[arrowDir] !== null) { dir = arrowDir; return render(); }
        let r = here.r + dr;
        let c = here.c + dc;
        while (r >= 0 && c >= 0 && r < puzzle.rows && c < puzzle.cols) {
            const cell = cellAt(key(r, c));
            if (cell) {
                cursor = cell.key;
                if (cell[dir] === null) dir = dir === 'across' ? 'down' : 'across';
                return render();
            }
            r += dr;
            c += dc;
        }
        return null;
    }

    function toggleDir() {
        const here = cellAt(cursor);
        const other = dir === 'across' ? 'down' : 'across';
        if (here?.[other] !== null) { dir = other; render(); const w = currentWord(); say(`${clueName(w)}: ${w.meaning}`); }
    }

    // ---------- Vẽ ----------
    function buildBoard() {
        el.board.style.setProperty('--cols', String(puzzle.cols));
        el.board.style.setProperty('--rows', String(puzzle.rows));
        const nodes = [];
        const numbers = new Map(puzzle.words.map((w) => [w.cells[0], w.num]));
        for (let r = 0; r < puzzle.rows; r += 1) {
            for (let c = 0; c < puzzle.cols; c += 1) {
                const cell = cellAt(key(r, c));
                const node = document.createElement('div');
                if (!cell) {
                    node.className = 'cw-void';
                    node.setAttribute('aria-hidden', 'true');
                    nodes.push(node);
                    continue;
                }
                node.className = 'cw-cell';
                node.setAttribute('role', 'gridcell');
                node.dataset.key = cell.key;
                node.dataset.r = String(r);
                node.dataset.c = String(c);
                if (cell.across !== null) node.dataset.across = String(cell.across);
                if (cell.down !== null) node.dataset.down = String(cell.down);
                if (numbers.has(cell.key)) {
                    const num = document.createElement('span');
                    num.className = 'cw-num';
                    num.textContent = String(numbers.get(cell.key));
                    node.append(num);
                }
                const letter = document.createElement('span');
                letter.className = 'cw-letter';
                node.append(letter);
                node.addEventListener('click', () => {
                    if (state !== 'playing') return;
                    if (cursor === cell.key) toggleDir();
                    else {
                        cursor = cell.key;
                        if (cell[dir] === null) dir = dir === 'across' ? 'down' : 'across';
                        render();
                        const w = currentWord();
                        say(`${clueName(w)}, ${w.word.length} chữ: ${w.meaning}`);
                    }
                    focusInput();
                });
                nodes.push(node);
            }
        }
        el.board.replaceChildren(...nodes);

        ['across', 'down'].forEach((d) => {
            const list = d === 'across' ? el.across : el.down;
            list.replaceChildren(...puzzle.words.filter((w) => w.dir === d).sort((a, b) => a.num - b.num).map((w) => {
                const li = document.createElement('li');
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'cw-clue';
                button.dataset.word = String(w.id);
                button.dataset.dir = w.dir;
                button.dataset.num = String(w.num);
                button.dataset.length = String(w.word.length);
                const num = document.createElement('b');
                num.textContent = String(w.num);
                const text = document.createElement('span');
                text.lang = 'vi';
                text.textContent = w.meaning;
                const len = document.createElement('small');
                len.textContent = `${w.word.length} chữ`;
                button.append(num, text, len);
                button.addEventListener('click', () => { if (state === 'playing') { select(w); focusInput(); } });
                li.append(button);
                return li;
            }));
        });
    }

    function render() {
        if (!puzzle) return;
        const word = currentWord();
        const active = new Set(word ? word.cells : []);
        el.board.querySelectorAll('.cw-cell').forEach((node) => {
            const cell = cellAt(node.dataset.key);
            const solved = (cell.across !== null && puzzle.words[cell.across].solved) || (cell.down !== null && puzzle.words[cell.down].solved);
            node.querySelector('.cw-letter').textContent = cell.value.toUpperCase();
            node.classList.toggle('active', active.has(cell.key) && state === 'playing');
            node.classList.toggle('cursor', cell.key === cursor && state === 'playing');
            node.classList.toggle('right', solved);
            node.classList.toggle('hinted', cell.hinted && !solved);
            node.classList.toggle('wrong', cell.wrong);
            node.classList.toggle('revealed', Boolean(cell.revealedLetter));
            node.setAttribute('aria-label', `Hàng ${cell.r + 1}, cột ${cell.c + 1}${cell.value ? `: ${cell.value.toUpperCase()}` : ', trống'}${solved ? ', đã đúng' : ''}`);
            node.setAttribute('aria-selected', String(cell.key === cursor));
        });
        root.querySelectorAll('.cw-clue').forEach((button) => {
            const w = puzzle.words[Number(button.dataset.word)];
            button.classList.toggle('active', w === word);
            button.classList.toggle('solved', w.solved);
            button.setAttribute('aria-pressed', String(w === word));
        });
        if (word) {
            el.tag.textContent = `${word.num} ${word.dir === 'across' ? 'Ngang' : 'Dọc'} · ${word.word.length} chữ`;
            el.text.textContent = word.meaning;
        }
        el.progress.textContent = `${solvedCount()}/${puzzle.words.length}`;
        el.score.textContent = String(total());
        // Đặt ô nhập ẩn đúng chỗ ô đang chọn: điện thoại cuộn tới đúng vị trí khi bàn phím bật lên.
        const node = cursor ? el.board.querySelector(`[data-key="${cursor}"]`) : null;
        if (node) {
            // Dùng offset* (không bị ảnh hưởng bởi zoom của trang) tính từ khung lưới (position: relative).
            el.input.style.left = `${node.offsetLeft}px`;
            el.input.style.top = `${node.offsetTop}px`;
            el.input.style.width = `${node.offsetWidth}px`;
            el.input.style.height = `${node.offsetHeight}px`;
        }
        const busy = state !== 'playing';
        el.check.disabled = busy;
        el.hint.disabled = busy || !word || word.solved;
        el.reveal.disabled = busy;
    }

    function tick() {
        elapsed = Math.floor((Date.now() - startedAt) / 1000);
        el.time.textContent = clock(elapsed);
    }

    // ---------- Nút ----------
    function check() {
        if (state !== 'playing') return;
        let wrong = 0;
        let empty = 0;
        puzzle.cells.forEach((cell) => {
            if (!cell.value) { empty += 1; return; }
            cell.wrong = cell.value !== cell.answer;
            if (cell.wrong) wrong += 1;
        });
        render();
        const message = wrong ? `Có ${wrong} chữ chưa đúng (ô đỏ). Sửa lại nhé!`
            : empty ? `Chưa có chữ nào sai. Còn ${empty} ô trống.` : 'Tất cả đều đúng!';
        tell(message, wrong ? 'bad' : 'good');
        say(message);
        focusInput();
    }

    function hint() {
        if (state !== 'playing') return;
        const word = currentWord();
        if (!word || word.solved) return;
        const options = word.cells.filter((k) => !locked(cellAt(k)) && cellAt(k).value !== cellAt(k).answer);
        if (options.length === 0) return;
        // Ưu tiên ô đang chọn nếu nó chưa đúng, không thì chọn ngẫu nhiên.
        const target = options.includes(cursor) ? cursor : options[Math.floor(Math.random() * options.length)];
        const cell = cellAt(target);
        cell.value = cell.answer;
        cell.hinted = true;
        cell.wrong = false;
        word.hints += 1;
        const message = `Gợi ý: chữ thứ ${word.cells.indexOf(target) + 1} của ${clueName(word)} là ${cell.answer.toUpperCase()} (−${HINT_COST}).`;
        tell(message, 'hint');
        say(message);
        let next = word.cells.find((k) => !locked(cellAt(k)) && !cellAt(k).value);
        if (next) cursor = next;
        if (!checkSolved(cell)) render();
        focusInput();
    }

    function startPuzzle() {
        puzzle = generate();
        if (!puzzle) { tell('Không tạo được ô chữ, bạn tải lại trang nhé.', 'bad'); return; }
        state = 'playing';
        show('play');
        buildBoard();
        tell('');
        startedAt = Date.now();
        elapsed = 0;
        clearInterval(timer);
        timer = setInterval(tick, 1000);
        tick();
        select(puzzle.words[puzzle.order[0]]);
        root.scrollIntoView({ block: 'start' });
        focusInput();
    }

    function finish(gaveUp) {
        if (state !== 'playing') return;
        tick();
        clearInterval(timer);
        state = 'over';
        if (gaveUp) {
            puzzle.cells.forEach((cell) => { if (cell.value !== cell.answer) cell.revealedLetter = true; cell.value = cell.answer; });
            puzzle.words.forEach((w) => { if (!w.solved) w.revealed = true; });
        }
        const solved = solvedCount();
        const bonus = gaveUp ? 0 : Math.max(0, FAST_BONUS - elapsed);
        const points = total() + bonus;
        const previous = readBest();
        const newBest = points > 0 && (previous === null || points > previous);
        if (newBest) writeBest(points);
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'crossword', score: points } }));

        const all = solved === puzzle.words.length;
        const hints = puzzle.words.reduce((s, w) => s + w.hints, 0);
        $('[data-over-emoji]').textContent = all && hints === 0 ? '🏆' : all ? '🎉' : solved >= 4 ? '👍' : '📚';
        $('[data-over-headline]').textContent = all && hints === 0 ? 'Bậc thầy ô chữ!' : all ? 'Giải xong ô chữ!' : solved >= 4 ? 'Gần xong rồi!' : 'Lần sau sẽ tốt hơn!';
        $('[data-over-detail]').textContent = all
            ? `Bạn giải đúng cả ${puzzle.words.length} từ${hints ? `, dùng ${hints} gợi ý` : ' mà không cần gợi ý'}. Thưởng giải nhanh: +${bonus}.`
            : `Bạn giải đúng ${solved}/${puzzle.words.length} từ trước khi xem đáp án.`;
        $('[data-over-score]').textContent = String(points);
        $('[data-over-time]').textContent = clock(elapsed);
        $('[data-over-best]').textContent = String(Math.max(points, previous ?? 0));
        $('[data-new-best]').hidden = !newBest;
        $('[data-over-list]').replaceChildren(...[...puzzle.order].map((id) => puzzle.words[id]).map((w) => {
            const li = document.createElement('li');
            if (canSpeak) {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'button secondary';
                button.textContent = '🔊';
                button.setAttribute('aria-label', `Nghe từ ${w.word}`);
                button.addEventListener('click', () => window.mceSpeech.speak(w.word));
                li.append(button);
            }
            const text = document.createElement('p');
            const tag = document.createElement('small');
            tag.textContent = `${w.num} ${DIR_NAME[w.dir]}`;
            const english = document.createElement('b');
            english.lang = 'en';
            english.textContent = w.word;
            text.append(tag, english, ` · ${w.meaning}`);
            const outcome = document.createElement('span');
            outcome.className = w.solved ? 'found' : 'missed';
            outcome.textContent = w.solved ? `+${w.points}` : 'xem đáp án';
            li.append(text, outcome);
            return li;
        }));
        render();
        const copy = el.board.cloneNode(true);
        copy.removeAttribute('data-board');
        copy.setAttribute('role', 'img');
        copy.setAttribute('aria-label', 'Ô chữ đã giải');
        copy.querySelectorAll('[role="gridcell"]').forEach((node) => { node.removeAttribute('role'); node.removeAttribute('aria-label'); node.removeAttribute('aria-selected'); });
        $('[data-over-board]').replaceChildren(copy);
        el.input.blur();
        show('over');
        root.scrollIntoView({ block: 'start' });
        $('[data-again]').focus({ preventScroll: true });
    }

    // ---------- Sự kiện ----------
    el.input.addEventListener('keydown', (event) => {
        if (state !== 'playing' || event.ctrlKey || event.metaKey || event.altKey) return;
        const k = event.key;
        if (/^[a-zA-Z]$/.test(k)) { event.preventDefault(); typeLetter(k.toLowerCase()); return; }
        const actions = {
            Backspace: erase,
            Delete: () => { const cell = cellAt(cursor); if (cell && !locked(cell)) { cell.value = ''; cell.wrong = false; render(); } },
            ArrowLeft: () => moveArrow(0, -1), ArrowRight: () => moveArrow(0, 1),
            ArrowUp: () => moveArrow(-1, 0), ArrowDown: () => moveArrow(1, 0),
            ' ': toggleDir,
            Enter: () => moveToNextUnsolved(currentWord()),
            Tab: () => moveToNextUnsolved(currentWord(), event.shiftKey),
            Escape: () => el.input.blur(),
        };
        if (actions[k]) { event.preventDefault(); actions[k](); }
    });
    // Bàn phím điện thoại thường không báo phím trong keydown: đọc chữ từ sự kiện input.
    el.input.addEventListener('input', (event) => {
        const value = el.input.value;
        if (event.inputType?.startsWith('delete') || value.length < SENTINEL.length) erase();
        else [...value.replace(SENTINEL, '').toLowerCase()].filter((ch) => /[a-z]/.test(ch)).forEach(typeLetter);
        el.input.value = SENTINEL;
        try { el.input.setSelectionRange(1, 1); } catch { /* bỏ qua */ }
    });
    el.input.addEventListener('focus', () => root.classList.add('typing'));
    el.input.addEventListener('blur', () => root.classList.remove('typing'));

    $('[data-start]').addEventListener('click', startPuzzle);
    $('[data-again]').addEventListener('click', startPuzzle);
    $('[data-new]').addEventListener('click', startPuzzle);
    $('[data-prev]').addEventListener('click', () => { if (state === 'playing') { moveToNextUnsolved(currentWord(), true); focusInput(); } });
    $('[data-next]').addEventListener('click', () => { if (state === 'playing') { moveToNextUnsolved(currentWord()); focusInput(); } });
    el.check.addEventListener('click', check);
    el.hint.addEventListener('click', hint);
    el.reveal.addEventListener('click', () => finish(true));
    window.addEventListener('resize', () => { if (state === 'playing') render(); });

    const best = readBest();
    el.best.hidden = best === null;
    el.best.textContent = best === null ? '' : `🏅 Kỷ lục của bạn: ${best} điểm`;
    root.hidden = false;
})();
