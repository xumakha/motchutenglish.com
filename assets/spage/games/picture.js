// Nghe và chạm hình: máy đọc một từ tiếng Anh, bé chạm vào đúng hình. Không cần biết đọc.
(() => {
    const root = document.querySelector('[data-picture]');
    if (!root) return;

    // [tên file hình trong /assets/spage/library, từ tiếng Anh, nghĩa tiếng Việt, nhóm]
    // Nhóm "color" chỉ trộn với màu khác (tránh hỏi "red" mà có quả táo đỏ bên cạnh).
    const PICTURES = [
        ['1f431', 'cat', 'con mèo', 'animal'], ['1f436', 'dog', 'con chó', 'animal'], ['1f42e', 'cow', 'con bò', 'animal'],
        ['1f414', 'chicken', 'con gà', 'animal'], ['1f986', 'duck', 'con vịt', 'animal'], ['1f438', 'frog', 'con ếch', 'animal'],
        ['1f41f', 'fish', 'con cá', 'animal'], ['1f426', 'bird', 'con chim', 'animal'], ['1f430', 'rabbit', 'con thỏ', 'animal'],
        ['1f42d', 'mouse', 'con chuột', 'animal'], ['1f435', 'monkey', 'con khỉ', 'animal'], ['1f981', 'lion', 'con sư tử', 'animal'],
        ['1f42f', 'tiger', 'con hổ', 'animal'], ['1f418', 'elephant', 'con voi', 'animal'], ['1f992', 'giraffe', 'con hươu cao cổ', 'animal'],
        ['1f43b', 'bear', 'con gấu', 'animal'], ['1f43c', 'panda', 'gấu trúc', 'animal'], ['1f428', 'koala', 'gấu túi', 'animal'],
        ['1f422', 'turtle', 'con rùa', 'animal'], ['1f40d', 'snake', 'con rắn', 'animal'], ['1f419', 'octopus', 'con bạch tuộc', 'animal'],
        ['1f980', 'crab', 'con cua', 'animal'], ['1f988', 'shark', 'cá mập', 'animal'], ['1f40b', 'whale', 'cá voi', 'animal'],
        ['1f42c', 'dolphin', 'cá heo', 'animal'], ['1f989', 'owl', 'con cú', 'animal'], ['1f98b', 'butterfly', 'con bướm', 'animal'],
        ['1f41e', 'ladybug', 'con bọ rùa', 'animal'], ['1f41c', 'ant', 'con kiến', 'animal'], ['1f411', 'sheep', 'con cừu', 'animal'],
        ['1f42b', 'camel', 'con lạc đà', 'animal'], ['1f99b', 'hippo', 'con hà mã', 'animal'], ['1f99c', 'parrot', 'con vẹt', 'animal'],
        ['1f984', 'unicorn', 'kỳ lân', 'animal'], ['1f996', 'dinosaur', 'khủng long', 'animal'], ['1f40a', 'crocodile', 'cá sấu', 'animal'],
        ['1f9a2', 'swan', 'thiên nga', 'animal'],
        ['1f34e', 'apple', 'quả táo', 'food'], ['1f34c', 'banana', 'quả chuối', 'food'], ['1f34a', 'orange', 'quả cam', 'food'],
        ['1f347', 'grapes', 'chùm nho', 'food'], ['1f349', 'watermelon', 'dưa hấu', 'food'], ['1f353', 'strawberry', 'dâu tây', 'food'],
        ['1f34d', 'pineapple', 'quả dứa', 'food'], ['1f352', 'cherry', 'quả anh đào', 'food'], ['1f350', 'pear', 'quả lê', 'food'],
        ['1f351', 'peach', 'quả đào', 'food'], ['1f96d', 'mango', 'quả xoài', 'food'], ['1f955', 'carrot', 'cà rốt', 'food'],
        ['1f966', 'broccoli', 'súp lơ xanh', 'food'], ['1f95a', 'egg', 'quả trứng', 'food'], ['1f95b', 'milk', 'sữa', 'food'],
        ['1f35e', 'bread', 'bánh mì', 'food'], ['1f355', 'pizza', 'bánh pizza', 'food'], ['1f382', 'cake', 'bánh kem', 'food'],
        ['1f36a', 'cookie', 'bánh quy', 'food'], ['1f36c', 'candy', 'kẹo', 'food'], ['1f35a', 'rice', 'cơm', 'food'],
        ['1f697', 'car', 'ô tô', 'vehicle'], ['1f68c', 'bus', 'xe buýt', 'vehicle'], ['1f69a', 'truck', 'xe tải', 'vehicle'],
        ['1f6b2', 'bicycle', 'xe đạp', 'vehicle'], ['2708', 'airplane', 'máy bay', 'vehicle'], ['1f6a2', 'ship', 'tàu thủy', 'vehicle'],
        ['1f680', 'rocket', 'tên lửa', 'vehicle'], ['1f686', 'train', 'tàu hỏa', 'vehicle'], ['1f69c', 'tractor', 'máy kéo', 'vehicle'],
        ['1f691', 'ambulance', 'xe cứu thương', 'vehicle'], ['1f695', 'taxi', 'xe taxi', 'vehicle'],
        ['2600', 'sun', 'mặt trời', 'nature'], ['1f319', 'moon', 'mặt trăng', 'nature'], ['1f31f', 'star', 'ngôi sao', 'nature'],
        ['2601', 'cloud', 'đám mây', 'nature'], ['1f308', 'rainbow', 'cầu vồng', 'nature'], ['2744', 'snowflake', 'bông tuyết', 'nature'],
        ['1f332', 'tree', 'cái cây', 'nature'], ['1f337', 'flower', 'bông hoa', 'nature'], ['1f525', 'fire', 'ngọn lửa', 'nature'],
        ['1f388', 'balloon', 'bóng bay', 'thing'], ['26bd', 'ball', 'quả bóng', 'thing'], ['1fa81', 'kite', 'con diều', 'thing'],
        ['1f451', 'crown', 'vương miện', 'thing'], ['1f3a9', 'hat', 'cái mũ', 'thing'], ['1f455', 'shirt', 'áo phông', 'thing'],
        ['1f45f', 'shoe', 'chiếc giày', 'thing'], ['1f9e6', 'socks', 'đôi tất', 'thing'], ['1f4d6', 'book', 'quyển sách', 'thing'],
        ['270f', 'pencil', 'bút chì', 'thing'], ['2702', 'scissors', 'cái kéo', 'thing'], ['1f511', 'key', 'chìa khóa', 'thing'],
        ['23f0', 'clock', 'đồng hồ', 'thing'], ['1f4f1', 'phone', 'điện thoại', 'thing'], ['1f4fa', 'television', 'ti vi', 'thing'],
        ['1f3e0', 'house', 'ngôi nhà', 'thing'], ['1f6cf', 'bed', 'cái giường', 'thing'], ['1fa91', 'chair', 'cái ghế', 'thing'],
        ['1f6aa', 'door', 'cánh cửa', 'thing'], ['1f9fa', 'basket', 'cái giỏ', 'thing'], ['1f4e6', 'box', 'cái hộp', 'thing'],
        ['1f56f', 'candle', 'cây nến', 'thing'], ['1f3f0', 'castle', 'lâu đài', 'thing'], ['1f528', 'hammer', 'cái búa', 'thing'],
        ['1fa9c', 'ladder', 'cái thang', 'thing'], ['1f9f9', 'broom', 'cái chổi', 'thing'], ['1f944', 'spoon', 'cái thìa', 'thing'],
        ['2764', 'heart', 'trái tim', 'thing'],
        ['1f440', 'eyes', 'đôi mắt', 'body'], ['1f442', 'ear', 'cái tai', 'body'], ['1f444', 'mouth', 'cái miệng', 'body'],
        ['1f590', 'hand', 'bàn tay', 'body'], ['1f9b7', 'tooth', 'cái răng', 'body'],
        ['1f534', 'red', 'màu đỏ', 'color'], ['1f535', 'blue', 'màu xanh dương', 'color'], ['1f7e2', 'green', 'màu xanh lá', 'color'],
        ['1f7e1', 'yellow', 'màu vàng', 'color'], ['1f7e3', 'purple', 'màu tím', 'color'], ['1f7e4', 'brown', 'màu nâu', 'color'],
        ['26ab', 'black', 'màu đen', 'color'], ['26aa', 'white', 'màu trắng', 'color'],
    ].map(([file, word, meaning, group]) => ({ file, word, meaning, group }));

    const ROUNDS = 10;
    const BEST_KEY = 'mce.picture.best';
    const POINTS = [10, 5, 3, 2]; // điểm theo số lần chạm (lần đầu đúng được nhiều nhất)
    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const base = root.dataset.base || '/assets/spage/library/';

    const $ = (selector) => root.querySelector(selector);
    const screens = { intro: $('[data-screen="intro"]'), play: $('[data-screen="play"]'), over: $('[data-screen="over"]') };
    const el = {
        best: $('[data-best]'), progress: $('[data-progress]'), replay: $('[data-replay]'), grid: $('[data-grid]'),
        reveal: $('[data-reveal]'), live: $('[data-live]'), stage: $('[data-stage]'), noVoice: $('[data-no-voice]'),
    };
    const canSpeak = Boolean(window.mceSpeech?.supported);

    let state = 'intro'; // intro | asking | celebrating | over
    let deck = [];
    let round = 0;
    let target = null;
    let options = [];
    let tries = 0;
    let score = 0;
    let firstTry = 0;
    let missed = [];
    let nextTimer = null;
    let audio = null;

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
    const speak = (text) => { if (canSpeak) window.mceSpeech.speak(text, { rate: 0.8 }); };

    // Âm thanh vui nhẹ nhàng bằng WebAudio (không tải file nào).
    function tone(notes, type = 'sine', volume = 0.12) {
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            if (!AudioContextClass) return;
            audio ??= new AudioContextClass();
            if (audio.state !== 'running') audio.resume().catch(() => {});
            let at = audio.currentTime + 0.02;
            notes.forEach(([frequency, length]) => {
                const osc = audio.createOscillator();
                const gain = audio.createGain();
                osc.type = type;
                osc.frequency.value = frequency;
                gain.gain.setValueAtTime(0.0001, at);
                gain.gain.exponentialRampToValueAtTime(volume, at + 0.02);
                gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
                osc.connect(gain).connect(audio.destination);
                osc.start(at);
                osc.stop(at + length + 0.02);
                at += length * 0.8;
            });
        } catch { /* không có âm thanh cũng chơi được */ }
    }
    const happySound = () => tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.28]], 'triangle', 0.14);
    const oopsSound = () => tone([[330, 0.14], [262, 0.22]], 'sine', 0.08);

    function show(name) {
        Object.entries(screens).forEach(([key, screen]) => { screen.hidden = key !== name; });
    }

    function showBest() {
        const best = readBest();
        el.best.hidden = best === null;
        el.best.textContent = best === null ? '' : `Kỷ lục: ${best} điểm`;
    }

    function renderProgress() {
        el.progress.replaceChildren(...Array.from({ length: ROUNDS }, (_, i) => {
            const dot = document.createElement('span');
            dot.className = 'picture-dot';
            if (i < round) dot.classList.add(dot.dataset.result = deck[i].result || 'done');
            if (i === round && state !== 'over') dot.classList.add('now');
            dot.textContent = i < round ? (deck[i].result === 'star' ? '★' : '✓') : '';
            return dot;
        }));
        el.progress.setAttribute('aria-label', `Câu ${Math.min(round + 1, ROUNDS)} trên ${ROUNDS}`);
    }

    function pickOptions(entry) {
        const count = round < 3 ? 3 : 4;
        const sameKind = (item) => (entry.group === 'color') === (item.group === 'color');
        // Ưu tiên hình khác nhóm cho dễ phân biệt; màu thì trộn với màu.
        const pool = shuffle(PICTURES.filter((item) => item.word !== entry.word && sameKind(item)));
        const picked = [];
        const groups = new Set([entry.group]);
        for (const item of pool) {
            if (picked.length === count - 1) break;
            if (entry.group !== 'color' && groups.has(item.group) && pool.length > 20 && picked.length < 2) continue;
            groups.add(item.group);
            picked.push(item);
        }
        for (const item of pool) {
            if (picked.length === count - 1) break;
            if (!picked.includes(item)) picked.push(item);
        }
        return shuffle([entry, ...picked]);
    }

    function card(option, index) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'picture-card';
        button.dataset.index = String(index);
        button.setAttribute('aria-label', `Hình ${index + 1}`);
        const img = document.createElement('img');
        img.src = `${base}${option.file}.svg`;
        img.alt = '';
        img.draggable = false;
        const label = document.createElement('span');
        label.className = 'picture-card-word';
        label.lang = 'en';
        button.append(img, label);
        button.addEventListener('click', () => choose(index, button));
        return button;
    }

    function ask() {
        target = deck[round];
        options = pickOptions(target);
        tries = 0;
        state = 'asking';
        el.reveal.hidden = true;
        el.reveal.replaceChildren();
        el.stage.classList.remove('done');
        el.grid.dataset.count = String(options.length);
        el.grid.replaceChildren(...options.map(card));
        renderProgress();
        say(`Câu ${round + 1}. Nghe và chạm vào hình đúng.`);
        playWord();
    }

    function playWord() {
        if (!target) return;
        speak(target.word);
        el.replay.classList.remove('talk');
        void el.replay.offsetWidth;
        el.replay.classList.add('talk');
    }

    function sparkle(button) {
        if (reduceMotion) return;
        const burst = document.createElement('span');
        burst.className = 'picture-burst';
        burst.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < 8; i += 1) {
            const star = document.createElement('i');
            star.style.setProperty('--a', `${i * 45}deg`);
            star.textContent = i % 2 ? '★' : '✦';
            burst.append(star);
        }
        button.append(burst);
        setTimeout(() => burst.remove(), 900);
    }

    function choose(index, button) {
        if (state !== 'asking' || button.disabled) return;
        const option = options[index];
        tries += 1;
        if (option !== target) {
            oopsSound();
            button.classList.remove('nope');
            void button.offsetWidth;
            button.classList.add('nope');
            button.disabled = true;
            button.setAttribute('aria-label', `Hình ${index + 1}: chưa đúng`);
            say('Chưa đúng rồi, nghe lại và chọn hình khác nhé.');
            setTimeout(playWord, 500);
            return;
        }
        state = 'celebrating';
        const gained = POINTS[Math.min(tries, POINTS.length) - 1];
        score += gained;
        target.result = tries === 1 ? 'star' : 'done';
        if (tries === 1) firstTry += 1;
        else if (!missed.includes(target)) missed.push(target);
        happySound();
        button.classList.add('yay');
        button.disabled = true;
        button.querySelector('.picture-card-word').textContent = target.word;
        el.grid.querySelectorAll('.picture-card').forEach((other) => { if (other !== button) { other.disabled = true; other.classList.add('dim'); } });
        sparkle(button);
        const word = document.createElement('b');
        word.lang = 'en';
        word.textContent = target.word;
        const meaning = document.createElement('span');
        meaning.textContent = target.meaning;
        el.reveal.replaceChildren(tries === 1 ? '🌟 ' : '👍 ', word, ' – ', meaning);
        el.reveal.hidden = false;
        el.stage.classList.add('done');
        say(`Đúng rồi! ${target.word}, ${target.meaning}.`);
        setTimeout(() => speak(target.word), 350);
        round += 1;
        renderProgress();
        nextTimer = setTimeout(() => (round >= ROUNDS ? endGame() : ask()), 1900);
    }

    function startGame() {
        clearTimeout(nextTimer);
        deck = shuffle(PICTURES).slice(0, ROUNDS).map((entry) => ({ ...entry, result: null }));
        round = 0;
        score = 0;
        firstTry = 0;
        missed = [];
        show('play');
        el.noVoice.hidden = canSpeak;
        root.scrollIntoView({ block: 'start', behavior: reduceMotion ? 'auto' : 'smooth' });
        ask();
        el.replay.focus({ preventScroll: true });
    }

    function endGame() {
        clearTimeout(nextTimer);
        state = 'over';
        target = null;
        const previous = readBest();
        const newBest = score > 0 && (previous === null || score > previous);
        if (newBest) writeBest(score);
        window.dispatchEvent(new CustomEvent('mce:game-result', { detail: { game: 'picture', score } }));
        const stars = firstTry >= 9 ? 3 : firstTry >= 6 ? 2 : 1;
        const starsEl = $('[data-over-stars]');
        starsEl.replaceChildren(...[0, 1, 2].map((i) => {
            const star = document.createElement('span');
            star.textContent = '★';
            star.className = i < stars ? 'on' : '';
            star.style.setProperty('--d', `${i * 0.18}s`);
            return star;
        }));
        starsEl.setAttribute('aria-label', `${stars} trên 3 sao`);
        $('[data-over-headline]').textContent = stars === 3 ? 'Giỏi quá!' : stars === 2 ? 'Bé làm tốt lắm!' : 'Cố lên, chơi lại nhé!';
        $('[data-over-score]').textContent = String(score);
        $('[data-over-first]').textContent = `${firstTry}/${ROUNDS}`;
        $('[data-over-best]').textContent = `${newBest ? score : (previous ?? 0)}`;
        $('[data-new-best]').hidden = !newBest;
        const list = $('[data-missed]');
        list.replaceChildren(...missed.map((entry) => {
            const item = document.createElement('li');
            const img = document.createElement('img');
            img.src = `${base}${entry.file}.svg`;
            img.alt = '';
            const word = document.createElement('b');
            word.lang = 'en';
            word.textContent = entry.word;
            const meaning = document.createElement('span');
            meaning.textContent = entry.meaning;
            item.append(img, word, meaning);
            if (canSpeak) {
                const button = document.createElement('button');
                button.type = 'button';
                button.className = 'picture-speak';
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
        if (stars >= 2) tone([[784, 0.12], [988, 0.12], [1175, 0.12], [1568, 0.4]], 'triangle', 0.12);
        say(`Xong rồi! ${score} điểm, đúng ngay lần đầu ${firstTry} trên ${ROUNDS} hình.`);
        screens.over.querySelector('[data-start]').focus({ preventScroll: true });
    }

    root.querySelectorAll('[data-start]').forEach((button) => button.addEventListener('click', startGame));
    el.replay.addEventListener('click', playWord);

    document.addEventListener('keydown', (event) => {
        if (state !== 'asking' || event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
        if (event.target instanceof HTMLElement && event.target.closest('input, textarea, select, [contenteditable]')) return;
        if (event.key === ' ' && event.target === document.body) { event.preventDefault(); playWord(); return; }
        const index = ['1', '2', '3', '4'].indexOf(event.key);
        if (index < 0 || index >= options.length) return;
        event.preventDefault();
        const button = el.grid.querySelector(`[data-index="${index}"]`);
        if (button) choose(index, button);
    });

    showBest();
    root.hidden = false;
})();
