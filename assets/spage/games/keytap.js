(() => {
    const game = document.querySelector('.keytap');
    if (!game) return;
    const pool = JSON.parse(game.dataset.words);
    const find = name => game.querySelector('[data-' + name + ']');
    const letters = find('word');
    const keys = new Map([...game.querySelectorAll('[data-key]')].map(el => [el.dataset.key, el]));
    const progress = game.querySelector('progress');
    const size = progress.max;
    if (pool.length < size) return;

    let words, index, offset, hits, attempts, started, timer, flash;
    let hintKey, lastKey;

    function elapsed() {
        return started === null ? 0 : (performance.now() - started) / 1000;
    }

    function tick() {
        const seconds = Math.floor(elapsed());
        find('time').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    }

    function highlight() {
        hintKey?.classList.remove('kt-target');
        const letter = words[index][0][offset].toUpperCase();
        hintKey = keys.get(letter);
        hintKey.classList.add('kt-target');
        letters.children[offset].classList.add('kt-current');
        find('hint').textContent = 'Gõ tiếp ' + letter;
    }

    function showWord() {
        const [word, meaning] = words[index];
        offset = 0;
        letters.replaceChildren(...Array.from(word, char => {
            const tile = document.createElement('span');
            tile.textContent = char;
            return tile;
        }));
        find('meaning').textContent = meaning;
        find('prompt').textContent = index ? 'Từ ' + (index + 1) + ' / ' + size : 'Gõ chữ màu vàng để bắt đầu';
        find('next').textContent = index + 1 < size ? 'Tiếp theo · ' + words[index + 1][0] : 'Từ cuối cùng!';
        find('status').textContent = 'Từ ' + (index + 1) + ' · ' + word + ' · ' + meaning;
        highlight();
    }

    function clearFlash() {
        clearTimeout(flash);
        lastKey?.classList.remove('kt-hit', 'kt-miss');
        game.classList.remove('kt-error');
    }

    function start() {
        clearInterval(timer);
        clearFlash();
        game.classList.remove('kt-done');
        // Lấy mẫu không lặp và xếp từ ngắn trước.
        const bag = pool.slice();
        words = Array.from({length: size}, () => bag.splice(Math.floor(Math.random() * bag.length), 1)[0]);
        words.sort((a, b) => a[0].length - b[0].length);
        index = offset = hits = attempts = 0;
        started = null;
        progress.value = 0;
        find('count').textContent = '0/' + size + ' từ';
        find('accuracy').textContent = '100%';
        find('last').textContent = '–';
        tick();
        showWord();
    }

    function finish() {
        clearInterval(timer);
        tick();
        hintKey.classList.remove('kt-target');
        game.classList.add('kt-done');
        const speed = Math.round(hits / 5 * 60 / Math.max(1, elapsed()));
        find('prompt').textContent = 'Hoàn thành ' + size + ' từ!';
        letters.textContent = speed + ' WPM';
        find('meaning').textContent = 'Chính xác ' + find('accuracy').textContent + ' · ' + elapsed().toFixed(1) + ' giây';
        find('next').textContent = 'WPM tính theo 5 ký tự đúng mỗi từ.';
        find('hint').textContent = 'Nhấn Chơi lại để luyện tiếp';
        find('status').textContent = 'Hoàn thành! ' + letters.textContent + '. ' + find('meaning').textContent;
    }

    function press(key) {
        if (index === size) return;
        if (started === null) {
            started = performance.now();
            timer = setInterval(tick, 250);
            find('prompt').textContent = 'Từ 1 / ' + size;
        }
        clearFlash();
        const correct = key === words[index][0][offset].toUpperCase();
        lastKey = keys.get(key);
        lastKey?.classList.add(correct ? 'kt-hit' : 'kt-miss');
        game.classList.toggle('kt-error', !correct);
        flash = setTimeout(clearFlash, 240);
        find('last').textContent = key;
        attempts++;
        if (correct) hits++;
        find('accuracy').textContent = Math.round(100 * hits / attempts) + '%';
        if (!correct) {
            find('hint').textContent = 'Thử lại phím ' + hintKey.dataset.key;
            find('status').textContent = find('hint').textContent;
            return;
        }
        letters.children[offset].className = 'kt-correct';
        offset++;
        if (offset < words[index][0].length) {
            highlight();
            return;
        }
        progress.value = ++index;
        find('count').textContent = index + '/' + size + ' từ';
        if (index === size) finish();
        else showWord();
    }

    game.addEventListener('click', event => {
        const button = event.target.closest('[data-key]');
        if (button) press(button.dataset.key);
    });
    find('reset').addEventListener('click', start);
    document.addEventListener('keydown', event => {
        if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey || event.metaKey || event.altKey ||
            event.target.closest('input, textarea, select, [contenteditable], [role="textbox"]') ||
            document.querySelector('dialog[open]') || index === size) return;
        const rect = game.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) return;
        const key = event.key.toUpperCase();
        if (!keys.has(key)) return;
        event.preventDefault();
        press(key);
    });
    start();
    game.hidden = false;
})();
