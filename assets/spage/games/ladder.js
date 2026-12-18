// Leo thang 15 câu: trả lời 15 câu từ vựng khó dần, có mốc an toàn và 3 quyền trợ giúp.
(() => {
    const root = document.querySelector('[data-ladder]');
    if (!root) return;

    const RUNGS = 15;
    const STEP = 100;
    const SAFE = [5, 10];
    const BEST_KEY = 'mce.ladder.best';
    const LETTERS = ['A', 'B', 'C', 'D'];
    let tiers;
    try { tiers = JSON.parse(root.dataset.words || '{}'); } catch { return; }
    const pools = [1, 2, 3].map((tier) => (tiers[tier] || []).map(([word, meaning]) => ({ word, meaning })));
    if (pools.some((pool) => pool.length < 8)) return;

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        round: $('[data-round]'), score: $('[data-score]'), safe: $('[data-safe]'),
        promptLabel: $('[data-prompt-label]'), prompt: $('[data-prompt]'), speakPrompt: $('[data-speak-prompt]'),
        crowd: $('[data-crowd]'), crowdBars: $('[data-crowd-bars]'), options: $('[data-options]'),
        feedback: $('[data-feedback]'), feedbackTitle: $('[data-feedback-title]'), feedbackWord: $('[data-feedback-word]'),
        feedbackMeaning: $('[data-feedback-meaning]'), speakAnswer: $('[data-speak-answer]'),
        stop: $('[data-stop]'), stopPoints: $('[data-stop-points]'), rungs: $('[data-rungs]'),
        live: $('[data-live]'), best: $('[data-best]'),
    };
    const helpButtons = [...root.querySelectorAll('[data-help]')];
    const canSpeak = Boolean(window.mceSpeech?.supported);

    let state = 'intro'; // intro | asking | locked | over
    let rung = 1;
    let banked = 0;      // điểm của bậc cao nhất đã vượt
    let question = null; // { entry, direction, options: [entry], removed: Set<index> }
    let used = new Set();
    let helpsUsed = new Set();
    let timer = null;
    let lastMiss = null;

    const shuffle = (items) => {
        const copy = [...items];
        for (let i = copy.length - 1; i > 0; i -= 1) {
            const j = Math.floor(Math.random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };
    const norm = (text) => text.trim().toLowerCase();
    const tierOf = (step) => (step <= 5 ? 0 : step <= 10 ? 1 : 2);
    const safeScore = () => [...SAFE].reverse().find((mark) => banked >= mark * STEP) * STEP || 0;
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

    // Lấy một từ chưa dùng ở tầng độ khó của bậc, kèm 3 phương án nhiễu khác nghĩa.
    function makeQuestion(step) {
        const pool = pools[tierOf(step)];
        const entry = shuffle(pool).find((item) => !used.has(item.word))
            ?? shuffle(pools.flat()).find((item) => !used.has(item.word));
        used.add(entry.word);
        const taken = new Set([norm(entry.meaning)]);
        const words = new Set([entry.word]);
        const distractors = [];
        for (const candidate of [...shuffle(pool), ...shuffle(pools.flat())]) {
            if (distractors.length === 3) break;
            if (taken.has(norm(candidate.meaning)) || words.has(candidate.word)) continue;
            taken.add(norm(candidate.meaning));
            words.add(candidate.word);
            distractors.push(candidate);
        }
        return {
            entry,
            direction: Math.random() < 0.5 ? 'en' : 'vi',
            options: shuffle([entry, ...distractors]),
            removed: new Set(),
        };
    }

    function renderRungs() {
        el.rungs.replaceChildren(...Array.from({ length: RUNGS }, (_, i) => {
            const step = RUNGS - i;
            const item = document.createElement('li');
            item.className = 'ladder-rung';
            if (SAFE.includes(step)) item.classList.add('safe');
            if (step * STEP <= banked) item.classList.add('done');
            if (step === rung && state !== 'over') item.classList.add('current');
            const label = SAFE.includes(step) ? ', mốc an toàn' : '';
            item.setAttribute('aria-label', `Bậc ${step}: ${step * STEP} điểm${label}`);
            if (step === rung) item.setAttribute('aria-current', 'step');
            const number = document.createElement('span');
            number.className = 'ladder-rung-step';
            number.textContent = String(step);
            const points = document.createElement('span');
            points.className = 'ladder-rung-points';
            points.textContent = String(step * STEP);
            item.append(number, points);
            if (SAFE.includes(step)) {
                const flag = document.createElement('span');
                flag.className = 'ladder-rung-flag';
                flag.setAttribute('aria-hidden', 'true');
                flag.textContent = '🛡️';
                item.append(flag);
            }
            return item;
        }));
    }

    function renderOptions(reveal = null) {
        const { entry, direction, options, removed } = question;
        el.options.replaceChildren(...options.map((option, i) => {
            const item = document.createElement('li');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'ladder-option';
            const letter = document.createElement('span');
            letter.className = 'ladder-option-key';
            letter.textContent = LETTERS[i];
            letter.setAttribute('aria-hidden', 'true');
            const text = document.createElement('span');
            text.className = 'ladder-option-text';
            text.textContent = direction === 'en' ? option.meaning : option.word;
            text.lang = direction === 'en' ? 'vi' : 'en';
            button.append(letter, text);
            button.setAttribute('aria-label', `${LETTERS[i]}: ${text.textContent}`);
            if (removed.has(i)) {
                button.classList.add('removed');
                button.disabled = true;
                button.setAttribute('aria-label', `${LETTERS[i]}: đã bị loại`);
                text.textContent = '';
            }
            if (reveal) {
                button.disabled = true;
                if (option === entry && reveal.show) button.classList.add('right');
                if (i === reveal.picked) button.classList.add(option === entry ? 'right' : reveal.show ? 'wrong' : 'picked');
            } else if (state !== 'asking') {
                button.disabled = true;
            }
            button.addEventListener('click', () => choose(i));
            item.append(button);
            return item;
        }));
    }

    function renderStatus() {
        el.round.textContent = `Câu ${rung}/${RUNGS}`;
        el.score.textContent = String(banked);
        el.safe.textContent = safeScore() ? `Mốc an toàn: ${safeScore()}` : 'Chưa có mốc an toàn';
        el.stopPoints.textContent = String(banked);
        el.stop.disabled = state !== 'asking';
        helpButtons.forEach((button) => {
            const usedUp = helpsUsed.has(button.dataset.help);
            button.classList.toggle('used', usedUp);
            button.disabled = usedUp || state !== 'asking';
        });
    }

    function renderQuestion() {
        const { entry, direction } = question;
        el.promptLabel.textContent = direction === 'en' ? 'Từ này nghĩa là gì?' : 'Từ tiếng Anh nào có nghĩa là';
        el.prompt.textContent = direction === 'en' ? entry.word : entry.meaning;
        el.prompt.lang = direction === 'en' ? 'en' : 'vi';
        el.prompt.classList.toggle('en', direction === 'en');
        el.speakPrompt.hidden = !(canSpeak && direction === 'en');
        el.crowd.hidden = true;
        el.feedback.hidden = true;
        renderOptions();
        renderStatus();
        renderRungs();
        const choices = question.options.map((option, i) => `${LETTERS[i]}: ${direction === 'en' ? option.meaning : option.word}`).join('. ');
        say(`Câu ${rung}, ${rung * STEP} điểm. ${el.promptLabel.textContent} ${el.prompt.textContent}. ${choices}.`);
    }

    function ask(step) {
        rung = step;
        state = 'asking';
        question = makeQuestion(step);
        renderQuestion();
    }

    function startGame() {
        clearTimeout(timer);
        used = new Set();
        helpsUsed = new Set();
        banked = 0;
        lastMiss = null;
        show('play');
        ask(1);
        root.scrollIntoView({ block: 'start' });
        el.options.querySelector('button:not(:disabled)')?.focus();
    }

    function choose(index) {
        if (state !== 'asking' || question.removed.has(index)) return;
        state = 'locked';
        renderStatus();
        renderOptions({ picked: index, show: false });
        // Chờ một nhịp cho hồi hộp rồi mới lật đáp án.
        timer = setTimeout(() => reveal(index), 650);
    }

    function reveal(index) {
        const { entry, options } = question;
        const correct = options[index] === entry;
        renderOptions({ picked: index, show: true });
        el.feedback.hidden = false;
        el.feedback.classList.toggle('wrong', !correct);
        el.feedbackWord.textContent = entry.word;
        el.feedbackMeaning.textContent = entry.meaning;
        el.speakAnswer.hidden = !canSpeak;
        speak(entry.word);
        if (correct) {
            banked = rung * STEP;
            const isSafe = SAFE.includes(rung);
            el.feedbackTitle.textContent = rung === RUNGS ? '🏆 Chính xác! Bạn đã lên tới đỉnh!'
                : isSafe ? `✅ Chính xác! Đã chạm mốc an toàn ${banked} điểm` : `✅ Chính xác! +${STEP} điểm`;
            renderStatus();
            renderRungs();
            say(`${el.feedbackTitle.textContent}. ${entry.word}: ${entry.meaning}.`);
            timer = setTimeout(() => (rung === RUNGS ? endGame('win') : ask(rung + 1)), 1700);
            return;
        }
        lastMiss = entry;
        el.feedbackTitle.textContent = '❌ Chưa đúng! Đáp án đúng là';
        say(`Chưa đúng. Đáp án đúng là ${entry.word}: ${entry.meaning}.`);
        timer = setTimeout(() => endGame('wrong'), 2300);
    }

    function useHalf() {
        const { entry, options } = question;
        const wrong = shuffle(options.map((option, i) => i).filter((i) => options[i] !== entry));
        question.removed = new Set(wrong.slice(0, 2));
        renderOptions();
        if (!el.crowd.hidden) showCrowd(false);
        say('Đã loại 2 đáp án sai.');
        el.options.querySelector('button:not(:disabled)')?.focus();
    }

    // Mọi người bình chọn: thường nghiêng về đáp án đúng, nhưng càng lên cao càng dễ sai.
    function crowdVotes() {
        const { entry, options, removed } = question;
        const open = options.map((option, i) => i).filter((i) => !removed.has(i));
        const rightIndex = options.indexOf(entry);
        const tier = tierOf(rung);
        const misled = Math.random() < [0.05, 0.15, 0.3][tier];
        const wrongOpen = open.filter((i) => i !== rightIndex);
        const leader = misled && wrongOpen.length ? wrongOpen[Math.floor(Math.random() * wrongOpen.length)] : rightIndex;
        const leadShare = [0.62, 0.48, 0.38][tier] + Math.random() * 0.14;
        const weights = new Map(open.map((i) => [i, i === leader ? 0 : 0.25 + Math.random()]));
        const rest = [...weights.values()].reduce((sum, value) => sum + value, 0) || 1;
        const shares = new Map(open.map((i) => [i, i === leader ? leadShare : ((1 - leadShare) * weights.get(i)) / rest]));
        const percents = new Map(open.map((i) => [i, Math.round(shares.get(i) * 100)]));
        const drift = 100 - [...percents.values()].reduce((sum, value) => sum + value, 0);
        percents.set(leader, percents.get(leader) + drift);
        return options.map((option, i) => (removed.has(i) ? null : percents.get(i)));
    }

    function showCrowd(announce = true) {
        const votes = question.votes && question.votes.every((vote, i) => (vote === null) === question.removed.has(i))
            ? question.votes : crowdVotes();
        question.votes = votes;
        el.crowd.hidden = false;
        el.crowdBars.replaceChildren(...votes.map((vote, i) => {
            const item = document.createElement('li');
            item.className = 'ladder-crowd-bar';
            if (vote === null) item.classList.add('removed');
            const track = document.createElement('span');
            track.className = 'ladder-crowd-track';
            const fill = document.createElement('span');
            fill.className = 'ladder-crowd-fill';
            fill.style.height = `${vote ?? 0}%`;
            track.append(fill);
            const value = document.createElement('span');
            value.className = 'ladder-crowd-value';
            value.textContent = vote === null ? '–' : `${vote}%`;
            const key = document.createElement('span');
            key.className = 'ladder-crowd-key';
            key.textContent = LETTERS[i];
            item.append(value, track, key);
            item.setAttribute('aria-label', `${LETTERS[i]}: ${vote === null ? 'đã loại' : `${vote}%`}`);
            return item;
        }));
        if (announce) say(`Mọi người bình chọn: ${votes.map((vote, i) => (vote === null ? '' : `${LETTERS[i]} ${vote}%`)).filter(Boolean).join(', ')}.`);
    }

    function useSwap() {
        question = makeQuestion(rung);
        renderQuestion();
        say(`Đã đổi câu hỏi. ${el.live.textContent}`);
        el.options.querySelector('button:not(:disabled)')?.focus();
    }

    function useHelp(kind) {
        if (state !== 'asking' || helpsUsed.has(kind)) return;
        helpsUsed.add(kind);
        if (kind === 'half') useHalf();
        if (kind === 'crowd') showCrowd();
        if (kind === 'swap') useSwap();
        renderStatus();
    }

    function stop() {
        if (state !== 'asking') return;
        endGame('stop');
    }

    function endGame(reason) {
        clearTimeout(timer);
        const score = reason === 'wrong' ? safeScore() : banked;
        const correct = banked / STEP;
        state = 'over';
        const previous = readBest();
        const newBest = score > 0 && (previous === null || score > previous);
        if (newBest) writeBest(score);
        // Báo kết quả cho tài khoản (nếu đã đăng nhập): ghi kỷ lục, chuỗi ngày, nhiệm vụ.
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'ladder', score } }));
        const best = newBest ? score : (previous ?? 0);
        const texts = {
            win: ['🏆', 'Bạn đã leo hết 15 bậc!', 'Xuất sắc! Trả lời đúng cả 15 câu, giữ trọn 1500 điểm.'],
            stop: ['✋', 'Dừng đúng lúc!', `Bạn dừng ở bậc ${correct} và giữ nguyên ${score} điểm.`],
            wrong: [score > 0 ? '🛡️' : '💪', score > 0 ? 'Mốc an toàn đã cứu bạn!' : 'Cố gắng lần sau nhé!',
                score > 0 ? `Bạn vượt ${correct} bậc, trả lời sai nên về mốc an toàn ${score} điểm.`
                    : `Bạn vượt ${correct} bậc nhưng chưa chạm mốc an toàn nào.`],
        }[reason];
        $('[data-over-emoji]').textContent = texts[0];
        $('[data-over-headline]').textContent = texts[1];
        $('[data-over-detail]').textContent = texts[2];
        $('[data-over-score]').textContent = String(score);
        $('[data-over-correct]').textContent = `${correct}/${RUNGS}`;
        $('[data-over-best]').textContent = `${best} điểm`;
        $('[data-new-best]').hidden = !newBest;
        const review = $('[data-review]');
        review.hidden = !lastMiss;
        review.textContent = lastMiss ? `Từ nên ôn lại: ${lastMiss.word} = ${lastMiss.meaning}` : '';
        show('over');
        showBest();
        say(`${texts[1]} ${texts[2]}`);
        screens.over.querySelector('[data-start]').focus();
    }

    root.querySelectorAll('[data-start]').forEach((button) => button.addEventListener('click', startGame));
    helpButtons.forEach((button) => button.addEventListener('click', () => useHelp(button.dataset.help)));
    el.stop.addEventListener('click', stop);
    el.speakPrompt.addEventListener('click', () => speak(question.entry.word));
    el.speakAnswer.addEventListener('click', () => speak(question.entry.word));

    document.addEventListener('keydown', (event) => {
        if (state !== 'asking' || event.ctrlKey || event.metaKey || event.altKey) return;
        if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
        const key = event.key.toLowerCase();
        const index = ['1', '2', '3', '4'].includes(key) ? Number(key) - 1 : ['a', 'b', 'c', 'd'].indexOf(key);
        if (index < 0 || question.removed.has(index)) return;
        event.preventDefault();
        choose(index);
    });

    showBest();
    root.hidden = false;
})();
