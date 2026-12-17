// Ghép cặp: lật thẻ, ghép từ tiếng Anh với nghĩa tiếng Việt.
(() => {
    const root = document.querySelector('[data-match]');
    if (!root) return;

    // Thời gian xem hai thẻ sai trước khi úp lại (ms), theo độ khó như bản gốc.
    const LOOK = { easy: 1400, normal: 1100, hard: 900, expert: 750 };
    const ORDER = ['easy', 'normal', 'hard', 'expert'];
    const raw = JSON.parse(root.dataset.words || '[]').map(([word, meaning]) => ({ word, meaning }));

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const levelButtons = [...root.querySelectorAll('[data-level]')];
    const el = {
        found: $('[data-found]'), total: $('[data-total]'), moves: $('[data-moves]'), clock: $('[data-clock]'),
        streak: $('[data-streak]'), progress: $('[data-progress]'), fill: $('[data-progress-fill]'),
        board: $('[data-board]'), live: $('[data-live]'), best: $('[data-best]'), levelUp: $('[data-level-up]'),
    };
    const canSpeak = Boolean(window.mceSpeech?.supported);

    let level = 'normal';
    let pairs = 8;
    let cards = [];      // [{ id, pair, side: 'en'|'vi', text, button }]
    let words = [];
    let open = [];       // id thẻ đang lật (tối đa 2)
    let found = new Set();
    let missed = new Set();
    let moves = 0;
    let streak = 0;
    let state = 'intro'; // intro | playing | over
    let startedAt = 0;
    let clockTimer = null;
    let closeTimer = null;
    let streakTimer = null;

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
    const bestKey = (key) => `mce.match.${key}`;
    const readBest = (key) => {
        try { const value = Number(localStorage.getItem(bestKey(key))); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
    };
    const writeBest = (key, value) => { try { localStorage.setItem(bestKey(key), String(value)); } catch { /* bộ nhớ bị chặn */ } };
    const say = (message) => { el.live.textContent = message; };
    const speak = (text) => { if (canSpeak) window.mceSpeech.speak(text); };
    const levelName = (key) => levelButtons.find((button) => button.dataset.level === key).dataset.name;
    const levelPairs = (key) => Number(levelButtons.find((button) => button.dataset.level === key).dataset.pairs);

    // Chọn từ: tiếng Anh và nghĩa đều không trùng, để một cặp đúng không bao giờ bị chấm sai.
    function pickWords(count) {
        const seenWord = new Set();
        const seenMeaning = new Set();
        const pick = [];
        for (const entry of shuffle(raw)) {
            const word = entry.word.toLowerCase();
            const meaning = entry.meaning.trim().toLowerCase();
            if (entry.word.length > 14 || entry.meaning.length > 26 || seenWord.has(word) || seenMeaning.has(meaning)) continue;
            seenWord.add(word);
            seenMeaning.add(meaning);
            pick.push(entry);
            if (pick.length === count) break;
        }
        return pick;
    }

    function show(name) {
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
    }

    function selectLevel(key, focus = false) {
        level = key;
        levelButtons.forEach((button) => {
            const active = button.dataset.level === key;
            button.setAttribute('aria-checked', String(active));
            button.tabIndex = active ? 0 : -1;
            if (active && focus) button.focus();
        });
        const best = readBest(key);
        el.best.hidden = best === null;
        el.best.textContent = best === null ? '' : `Kỷ lục độ khó ${levelName(key)}: ${best} lượt`;
    }

    function cardLabel(card) {
        if (found.has(card.pair)) return `${card.text} (${card.side === 'en' ? 'tiếng Anh' : 'nghĩa tiếng Việt'}), đã ghép`;
        if (open.includes(card.id)) return `${card.text} (${card.side === 'en' ? 'tiếng Anh' : 'nghĩa tiếng Việt'})`;
        return 'Thẻ đang úp';
    }

    function paint(wrong = []) {
        cards.forEach((card) => {
            const isFound = found.has(card.pair);
            const isOpen = isFound || open.includes(card.id);
            card.button.classList.toggle('open', isOpen);
            card.button.classList.toggle('found', isFound);
            card.button.classList.toggle('wrong', wrong.includes(card.id));
            card.button.setAttribute('aria-disabled', String(isFound));
            card.button.setAttribute('aria-label', cardLabel(card));
        });
        el.found.textContent = String(found.size);
        el.moves.textContent = String(moves);
        el.progress.setAttribute('aria-valuenow', String(found.size));
        el.fill.style.width = `${(found.size / pairs) * 100}%`;
    }

    function showStreak() {
        clearTimeout(streakTimer);
        el.streak.hidden = streak < 2;
        el.streak.textContent = streak >= 2 ? `🔥 x${streak}` : '';
        if (streak >= 2) {
            el.streak.classList.remove('pop');
            void el.streak.offsetWidth;
            el.streak.classList.add('pop');
        }
    }

    function startGame(key = level) {
        clearTimeout(closeTimer);
        clearInterval(clockTimer);
        selectLevel(key);
        pairs = levelPairs(key);
        words = pickWords(pairs);
        if (words.length < pairs) {
            say('Chưa đủ từ để chơi độ khó này. Hãy tải lại trang.');
            return;
        }
        cards = shuffle(words.flatMap((entry, pair) => [
            { id: pair * 2, pair, side: 'en', text: entry.word },
            { id: pair * 2 + 1, pair, side: 'vi', text: entry.meaning },
        ]));
        open = [];
        found = new Set();
        missed = new Set();
        moves = 0;
        streak = 0;
        state = 'playing';
        root.dataset.level = key;
        el.total.textContent = String(pairs);
        el.progress.setAttribute('aria-valuemax', String(pairs));
        showStreak();

        el.board.replaceChildren(...cards.map((card) => {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `match-card ${card.side}`;
            button.dataset.id = String(card.id);
            const inner = document.createElement('span');
            inner.className = 'match-card-inner';
            const back = document.createElement('span');
            back.className = 'match-card-back';
            back.setAttribute('aria-hidden', 'true');
            back.textContent = '?';
            const face = document.createElement('span');
            face.className = 'match-card-face';
            face.lang = card.side === 'en' ? 'en' : 'vi';
            face.textContent = card.text;
            inner.append(back, face);
            button.append(inner);
            button.addEventListener('click', () => flip(card));
            card.button = button;
            item.append(button);
            return item;
        }));
        el.board.dataset.pairs = String(pairs);

        startedAt = Date.now();
        el.clock.textContent = '0:00';
        clockTimer = setInterval(() => { el.clock.textContent = formatTime(elapsed()); }, 1000);
        show('play');
        paint();
        root.scrollIntoView({ block: 'start' });
        cards[0].button.focus({ preventScroll: true });
        say(`Bắt đầu: ${pairs} cặp, ${pairs * 2} thẻ.`);
    }

    function flip(card) {
        if (state !== 'playing') return;
        if (open.includes(card.id)) {
            if (card.side === 'en') speak(card.text);
            return;
        }
        if (open.length === 2 || found.has(card.pair)) return;
        open = [...open, card.id];
        if (card.side === 'en') speak(card.text);
        if (open.length < 2) {
            paint();
            say(`Đã lật: ${card.text}.`);
            return;
        }
        moves += 1;
        const [first, second] = open.map((id) => cards.find((item) => item.id === id));
        if (first.pair === second.pair) {
            found.add(first.pair);
            streak += 1;
            open = [];
            paint();
            showStreak();
            const english = first.side === 'en' ? first : second;
            say(`Đúng! ${english.text}: ${words[first.pair].meaning}.`);
            if (found.size === pairs) {
                state = 'won';
                clearInterval(clockTimer);
                closeTimer = setTimeout(endGame, 900);
            }
            return;
        }
        if (first.side !== second.side) missed.add(first.pair);
        streak = 0;
        showStreak();
        const wrong = [...open];
        paint(wrong);
        say(`Chưa khớp: ${first.text} và ${second.text}.`);
        closeTimer = setTimeout(() => {
            open = [];
            paint();
        }, LOOK[level]);
    }

    function endGame() {
        state = 'over';
        const previous = readBest(level);
        const newBest = previous === null || moves < previous;
        if (newBest) writeBest(level, moves);
        // Báo kết quả cho tài khoản (nếu đã đăng nhập): ghi kỷ lục, chuỗi ngày, nhiệm vụ.
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'match', score: moves, variant: String(level), lowerIsBetter: true } }));
        const best = newBest ? moves : previous;
        const stars = moves <= pairs + 4 ? 3 : moves <= pairs * 2 ? 2 : 1;
        $('[data-over-stars]').textContent = '⭐'.repeat(stars);
        $('[data-over-headline]').textContent = stars === 3 ? 'Trí nhớ siêu phàm!' : stars === 2 ? 'Làm tốt lắm!' : 'Hoàn thành rồi!';
        $('[data-over-detail]').textContent = `Bạn đã ghép đủ ${pairs} cặp từ, độ khó ${levelName(level)}.`;
        $('[data-over-moves]').textContent = String(moves);
        $('[data-over-time]').textContent = formatTime(elapsed());
        $('[data-over-best]').textContent = `${best} lượt`;
        $('[data-new-best]').hidden = !newBest;
        const missedLine = $('[data-missed]');
        const missedWords = [...missed].map((pair) => `${words[pair].word} (${words[pair].meaning})`);
        missedLine.hidden = missedWords.length === 0;
        missedLine.textContent = missedWords.length ? `Từ nên ôn lại: ${missedWords.join(', ')}` : '';
        const next = ORDER[ORDER.indexOf(level) + 1];
        el.levelUp.hidden = !next;
        if (next) {
            el.levelUp.dataset.next = next;
            el.levelUp.textContent = `Lên cấp: ${levelName(next)} (${levelPairs(next)} cặp)`;
        }
        show('over');
        screens.over.querySelector('[data-start]').focus();
    }

    levelButtons.forEach((button, index) => {
        button.addEventListener('click', () => selectLevel(button.dataset.level));
        button.addEventListener('keydown', (event) => {
            const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
            if (!step) return;
            event.preventDefault();
            const target = levelButtons[(index + step + levelButtons.length) % levelButtons.length];
            selectLevel(target.dataset.level, true);
        });
    });
    root.querySelectorAll('[data-start]').forEach((button) => button.addEventListener('click', () => startGame(level)));
    el.levelUp.addEventListener('click', () => startGame(el.levelUp.dataset.next));
    $('[data-change-level]').addEventListener('click', () => {
        show('intro');
        selectLevel(level, true);
    });

    // Phím mũi tên di chuyển giữa các thẻ theo lưới.
    el.board.addEventListener('keydown', (event) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        const vertical = { ArrowDown: 1, ArrowUp: -1 }[event.key];
        if (!step && !vertical) return;
        const buttons = cards.map((card) => card.button);
        const index = buttons.indexOf(document.activeElement);
        if (index < 0) return;
        const firstTop = buttons[0].parentElement.offsetTop;
        const columns = Math.max(1, buttons.filter((button) => button.parentElement.offsetTop === firstTop).length);
        const target = buttons[index + (step ?? vertical * columns)];
        if (target) {
            event.preventDefault();
            target.focus();
        }
    });

    selectLevel('normal');
    if (pickWords(12).length < 12) return;
    root.hidden = false;
})();
