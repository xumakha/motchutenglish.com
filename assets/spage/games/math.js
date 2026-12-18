// Đua tính nhẩm: phép tính bằng chữ tiếng Anh ↔ kết quả bằng số (và ngược lại) trong 60 giây.
(() => {
    // Đọc số 0–1000 bằng tiếng Anh: 21 → "twenty-one", 105 → "one hundred and five".
    // numberWords:start
    const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
        'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    function numberWords(n) {
        if (!Number.isInteger(n) || n < 0 || n > 1000) throw new RangeError(`numberWords: ${n}`);
        if (n === 1000) return 'one thousand';
        if (n < 20) return ONES[n];
        if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
        const rest = n % 100;
        return `${ONES[Math.floor(n / 100)]} hundred${rest ? ` and ${numberWords(rest)}` : ''}`;
    }
    // numberWords:end

    const root = document.querySelector('[data-math]');
    if (!root) return;

    const DURATION = 60000;
    const BASE = 10;
    const WRONG_DELAY = 1100;
    const RIGHT_DELAY = 350;
    const BEST_KEY = 'mce.math.best';
    const MODES = ['kid', 'basic', 'advanced'];
    const base = root.dataset.base || '/assets/spage/library/';
    // Hình cho bé đếm: [file, số nhiều tiếng Anh]
    const THINGS = [['1f34e', 'apples'], ['1f431', 'cats'], ['1f986', 'ducks'], ['1f697', 'cars'], ['1f388', 'balloons'],
        ['1f41f', 'fish'], ['1f31f', 'stars'], ['1f34c', 'bananas'], ['1f353', 'strawberries'], ['26bd', 'balls'],
        ['1f337', 'flowers'], ['1f438', 'frogs'], ['1f98b', 'butterflies'], ['1f36a', 'cookies']];
    const OPS = {
        '+': { word: 'plus', sign: '+', calc: (a, b) => a + b },
        '-': { word: 'minus', sign: '−', calc: (a, b) => a - b },
        '*': { word: 'times', sign: '×', calc: (a, b) => a * b },
        '/': { word: 'divided by', sign: '÷', calc: (a, b) => a / b },
    };

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        timerFill: $('[data-timer-fill]'), time: $('[data-time]'), timer: $('.math-timer'),
        score: $('[data-score]'), multi: $('[data-multi]'), streak: $('[data-streak]'), voice: $('[data-voice]'),
        voiceLabel: $('[data-voice-label]'), card: $('[data-card]'), label: $('[data-label]'), pics: $('[data-pics]'),
        question: $('[data-question]'), replay: $('[data-replay]'), float: $('[data-float]'), options: $('[data-options]'),
        live: $('[data-live]'),
    };
    const modeButtons = [...root.querySelectorAll('[data-mode]')];
    const canSpeak = Boolean(window.mceSpeech?.supported);

    let mode = 'basic';
    let voiceOn = true;
    let state = 'intro'; // intro | asking | feedback | over
    let question = null;
    let count = 0;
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
    let lastKey = '';

    const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
    const shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };
    const multiplierFor = (run) => (run >= 10 ? 4 : run >= 6 ? 3 : run >= 3 ? 2 : 1);
    const readNumber = (key) => {
        try { const value = Number(localStorage.getItem(key)); return Number.isFinite(value) && value > 0 ? value : null; } catch { return null; }
    };
    const writeNumber = (key, value) => { try { localStorage.setItem(key, String(value)); } catch { /* bộ nhớ bị chặn */ } };
    const say = (message) => { el.live.textContent = message; };
    const speak = (text) => { if (canSpeak) window.mceSpeech.speak(text, { rate: 0.95 }); };

    function show(name) {
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
    }

    function setMode(next) {
        mode = MODES.includes(next) ? next : 'basic';
        modeButtons.forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
        try { localStorage.setItem('mce.math.mode', mode); } catch { /* bỏ qua */ }
    }

    function showBests() {
        modeButtons.forEach((button) => {
            const best = readNumber(`${BEST_KEY}.${button.dataset.mode}`);
            button.querySelector('[data-mode-best]').textContent = best ? `🏆 ${best}` : '';
        });
    }

    // Đáp án nhiễu: số gần đúng, nhầm hàng chục, nhầm "thirteen/thirty", nhầm bảng cửu chương.
    function distractors(answer, max, extra = []) {
        // Nhóm đầu là bẫy hay gặp nhất (lệch 1–2, nhầm bảng nhân), nhóm sau dùng khi còn thiếu.
        const close = extra.length ? [...extra, answer + 1, answer - 1] : [answer + 1, answer - 1, answer + 2, answer - 2];
        const more = [answer + 10, answer - 10, answer + 3, answer - 3];
        if (answer >= 13 && answer <= 19) close.push((answer - 10) * 10);
        if (answer >= 30 && answer <= 90 && answer % 10 === 0) close.push(answer / 10 + 10);
        if (answer >= 12 && answer < 100 && answer % 11) more.push((answer % 10) * 10 + Math.floor(answer / 10));
        const low = mode === 'kid' ? 1 : 0;
        const picked = [];
        for (const value of [...shuffle(close), ...shuffle(more)]) {
            if (picked.length === 3) break;
            if (value >= low && value <= max && value !== answer && !picked.includes(value)) picked.push(value);
        }
        while (picked.length < 3) {
            const value = rand(low, max);
            if (value !== answer && !picked.includes(value)) picked.push(value);
        }
        return picked;
    }

    function makeOperation() {
        let op;
        let a;
        let b;
        let extra = [];
        if (mode === 'basic') {
            op = Math.random() < 0.5 ? '+' : '-';
            if (op === '+') { a = rand(1, 15); b = rand(1, 20 - a); } else { a = rand(3, 20); b = rand(1, a - 1); }
        } else if (Math.random() < 0.7) {
            op = Math.random() < 0.55 ? '*' : '/';
            const x = rand(2, 10);
            const y = rand(2, 10);
            if (op === '*') { a = x; b = y; extra = [(x + 1) * y, (x - 1) * y, x * (y + 1), x * (y - 1)]; } else { a = x * y; b = x; extra = [y + 1, y - 1]; }
        } else {
            op = Math.random() < 0.5 ? '+' : '-';
            if (op === '+') { a = rand(11, 80); b = rand(5, 100 - a); } else { a = rand(20, 100); b = rand(5, a - 5); }
        }
        const answer = OPS[op].calc(a, b);
        return { a, b, op, answer, extra, max: mode === 'basic' ? 20 : 100 };
    }

    function makeQuestion() {
        count += 1;
        if (mode === 'kid') {
            const answer = rand(1, 10);
            const listen = canSpeak && count % 2 === 0;
            const [file, plural] = THINGS[rand(0, THINGS.length - 1)];
            const options = shuffle([answer, ...distractors(answer, 10)]);
            if (listen) {
                return { kind: 'listen', answer, options, words: false, speech: numberWords(answer), label: 'Nghe và chạm vào số', text: '', review: numberWords(answer) };
            }
            return { kind: 'count', answer, options, words: false, file, speech: `How many ${plural}?`, label: `How many ${plural}?`, text: '', review: `${answer} ${plural}` };
        }
        let operation;
        do { operation = makeOperation(); } while (`${operation.a}${operation.op}${operation.b}` === lastKey);
        lastKey = `${operation.a}${operation.op}${operation.b}`;
        const { a, b, op, answer, extra, max } = operation;
        const spoken = `${numberWords(a)} ${OPS[op].word} ${numberWords(b)}`;
        const digits = `${a} ${OPS[op].sign} ${b}`;
        const options = shuffle([answer, ...distractors(answer, max, extra)]);
        const inWords = count % 2 === 1; // xen kẽ: câu chữ → đáp án số, câu số → đáp án chữ
        return {
            kind: inWords ? 'words' : 'digits', answer, options, words: !inWords,
            speech: spoken, label: inWords ? 'Chọn kết quả bằng số' : 'Chọn kết quả bằng chữ tiếng Anh',
            text: inWords ? spoken : `${digits} = ?`, review: `${digits} = ${answer}`, reviewSpeech: `${spoken} equals ${numberWords(answer)}`,
        };
    }

    function renderHud() {
        const multi = multiplierFor(streak);
        el.score.textContent = String(score);
        el.multi.textContent = `x${multi}`;
        el.multi.dataset.level = String(multi);
        el.streak.textContent = String(streak);
    }

    function optionText(value) {
        return question.words ? numberWords(value) : String(value);
    }

    function renderOptions(reveal = null) {
        el.options.classList.toggle('words', question.words);
        el.options.classList.toggle('kid', mode === 'kid');
        el.options.replaceChildren(...question.options.map((value, i) => {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'math-option';
            button.dataset.index = String(i);
            const key = document.createElement('span');
            key.className = 'math-option-key';
            key.setAttribute('aria-hidden', 'true');
            key.textContent = String(i + 1);
            const text = document.createElement('span');
            text.className = 'math-option-text';
            text.textContent = optionText(value);
            if (question.words) text.lang = 'en';
            button.append(key, text);
            if (mode === 'kid') {
                const small = document.createElement('span');
                small.className = 'math-option-word';
                small.lang = 'en';
                small.textContent = numberWords(value);
                small.hidden = reveal === null;
                button.append(small);
            }
            button.setAttribute('aria-label', `${i + 1}: ${optionText(value)}`);
            if (reveal !== null) {
                button.disabled = true;
                if (value === question.answer) button.classList.add('right');
                else if (i === reveal) button.classList.add('wrong');
                else button.classList.add('dim');
            }
            button.addEventListener('click', () => choose(i));
            item.append(button);
            return item;
        }));
    }

    function renderQuestion() {
        el.card.classList.remove('good', 'bad');
        el.card.dataset.kind = question.kind;
        el.label.textContent = question.label;
        el.label.lang = question.kind === 'count' ? 'en' : 'vi';
        el.question.textContent = question.text;
        el.question.hidden = !question.text;
        el.question.lang = question.kind === 'words' ? 'en' : '';
        el.pics.hidden = question.kind !== 'count';
        if (question.kind === 'count') {
            el.pics.replaceChildren(...Array.from({ length: question.answer }, () => {
                const img = document.createElement('img');
                img.src = `${base}${question.file}.svg`;
                img.alt = '';
                return img;
            }));
            el.pics.setAttribute('role', 'img');
            el.pics.setAttribute('aria-label', `${question.answer} hình`);
        } else {
            el.pics.replaceChildren();
        }
        el.replay.classList.toggle('big', question.kind === 'listen');
        el.replay.hidden = !canSpeak;
    }

    function ask() {
        question = makeQuestion();
        state = 'asking';
        renderQuestion();
        renderOptions();
        if (voiceOn || question.kind === 'listen') speak(question.speech);
        say(`${question.kind === 'listen' ? 'Nghe và chọn số' : question.text || question.label}. ${question.options.map((value, i) => `${i + 1}: ${optionText(value)}`).join('. ')}.`);
    }

    function popFloat(text, good) {
        el.float.textContent = text;
        el.float.classList.toggle('bad', !good);
        el.float.classList.remove('show');
        void el.float.offsetWidth;
        el.float.classList.add('show');
    }

    function choose(index) {
        if (state !== 'asking') return;
        const right = question.options[index] === question.answer;
        answered += 1;
        state = 'feedback';
        renderOptions(index);
        el.card.classList.add(right ? 'good' : 'bad');
        if (mode === 'kid' && voiceOn) speak(numberWords(question.answer));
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
            nextTimer = setTimeout(ask, mode === 'kid' ? RIGHT_DELAY + 500 : RIGHT_DELAY);
            return;
        }
        streak = 0;
        missed.push(question);
        popFloat('x1', false);
        renderHud();
        say(`Sai. Đáp án đúng là ${optionText(question.answer)}.`);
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
        count = 0;
        score = 0;
        streak = 0;
        bestStreak = 0;
        correct = 0;
        answered = 0;
        missed = [];
        lastSecond = -1;
        lastKey = '';
        root.dataset.mode = mode;
        el.multi.classList.remove('pop');
        renderHud();
        show('play');
        ask();
        endsAt = performance.now() + DURATION;
        frame = requestAnimationFrame(tick);
        root.scrollIntoView({ block: 'start' });
        el.options.querySelector('button')?.focus({ preventScroll: true });
    }

    function endGame() {
        clearTimeout(nextTimer);
        cancelAnimationFrame(frame);
        state = 'over';
        const modeKey = `${BEST_KEY}.${mode}`;
        const previous = readNumber(modeKey);
        const newBest = score > 0 && (previous === null || score > previous);
        if (newBest) writeNumber(modeKey, score);
        if (score > (readNumber(BEST_KEY) ?? 0)) writeNumber(BEST_KEY, score);
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'math', score } }));
        const best = newBest ? score : (previous ?? 0);
        const accuracy = answered ? correct / answered : 0;
        const great = correct >= (mode === 'kid' ? 12 : 18) && accuracy >= 0.85;
        const good = correct >= (mode === 'kid' ? 6 : 9);
        $('[data-over-emoji]').textContent = great ? '🏆' : good ? '🎉' : '💪';
        $('[data-over-headline]').textContent = great ? 'Tính nhẩm siêu nhanh!' : good ? 'Làm tốt lắm!' : 'Hết giờ! Thử lại nhé!';
        $('[data-over-score]').textContent = String(score);
        $('[data-over-correct]').textContent = `${correct}/${answered}`;
        $('[data-over-streak]').textContent = String(bestStreak);
        $('[data-over-best]').textContent = `${best} điểm`;
        $('[data-new-best]').hidden = !newBest;
        const list = $('[data-missed]');
        list.replaceChildren(...missed.slice(0, 12).map((entry) => {
            const item = document.createElement('li');
            const left = document.createElement('b');
            left.textContent = entry.review;
            const right = document.createElement('span');
            right.lang = 'en';
            right.textContent = mode === 'kid' ? numberWords(entry.answer) : entry.reviewSpeech;
            item.append(left, right);
            if (canSpeak) {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'math-speak';
                button.textContent = '🔊';
                button.setAttribute('aria-label', `Nghe: ${right.textContent}`);
                button.addEventListener('click', () => speak(right.textContent));
                item.append(button);
            }
            return item;
        }));
        $('[data-missed-box]').hidden = missed.length === 0;
        show('over');
        showBests();
        say(`Hết giờ! ${score} điểm, đúng ${correct} trên ${answered} câu.`);
        screens.over.querySelector('[data-start]').focus({ preventScroll: true });
    }

    modeButtons.forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
    root.querySelectorAll('[data-start]').forEach((button) => button.addEventListener('click', startGame));
    $('[data-change]').addEventListener('click', () => {
        state = 'intro';
        show('intro');
        root.scrollIntoView({ block: 'start' });
        modeButtons.find((button) => button.dataset.mode === mode)?.focus({ preventScroll: true });
    });
    el.replay.addEventListener('click', () => { if (question) speak(question.speech); });
    el.voice.addEventListener('click', () => {
        voiceOn = !voiceOn;
        el.voice.setAttribute('aria-pressed', String(voiceOn));
        el.voice.firstChild.textContent = voiceOn ? '🔊 ' : '🔇 ';
        el.voiceLabel.textContent = voiceOn ? 'Đọc' : 'Tắt';
        if (!voiceOn) window.mceSpeech?.stop?.();
    });
    el.voice.hidden = !canSpeak;

    document.addEventListener('keydown', (event) => {
        if (state !== 'asking' || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
        if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
        const index = ['1', '2', '3', '4'].indexOf(event.key);
        if (index < 0 || index >= question.options.length) return;
        event.preventDefault();
        choose(index);
    });

    let saved = 'basic';
    try { saved = localStorage.getItem('mce.math.mode') || 'basic'; } catch { /* bỏ qua */ }
    setMode(saved);
    showBests();
    root.hidden = false;
})();
