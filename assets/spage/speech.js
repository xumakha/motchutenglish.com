// Đọc tiếng Anh bằng Web Speech API, tránh bị mất âm ở đầu và cuối.
// - Giữ thiết bị âm thanh thức (loa/tai nghe hay tự tắt) bằng sóng 15 Hz không nghe được: đánh thức trước khi đọc, giữ thêm 30 giây sau khi đọc xong.
// - Không gọi speak() ngay sau cancel(): Chrome hay nuốt mất phần đầu.
// - Giữ tham chiếu utterance để trình duyệt không thu hồi giữa chừng (bị cắt phần cuối).
// - Dùng một giọng nữ tiếng Anh cố định cho toàn website (xem FEMALE_VOICES).
// - Từ nào có file MP3 thu sẵn (assets/audio/words) thì phát file thay cho giọng trình duyệt.
(() => {
    const supported = 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
    let current = null;
    let audioContext = null;
    let pending = 0;

    // Chốt một giọng NỮ tiếng Anh cố định cho toàn website để mọi lần đọc nghe giống nhau.
    // Ưu tiên giọng tự nhiên (Edge: Aria/Jenny, Chrome: Google US English, Apple: Samantha), rồi Zira (Windows).
    const FEMALE_VOICES = ['aria', 'jenny', 'google us english', 'samantha', 'ava', 'allison', 'michelle', 'zira',
        'google uk english female', 'libby', 'sonia', 'hazel', 'susan', 'karen', 'moira', 'tessa', 'serena', 'victoria', 'female'];
    let chosenVoice = null;
    const pickVoice = () => {
        if (chosenVoice) return chosenVoice;
        const voices = supported ? window.speechSynthesis.getVoices() : [];
        const english = voices.filter((voice) => /^en[-_]/i.test(voice.lang));
        if (english.length === 0) return null;
        const rank = (voice) => {
            const name = voice.name.toLowerCase();
            const index = FEMALE_VOICES.findIndex((female) => name.includes(female));
            return (index < 0 ? 1000 : index * 2) + (/^en[-_]US$/i.test(voice.lang) ? 0 : 1);
        };
        chosenVoice = [...english].sort((a, b) => rank(a) - rank(b))[0];
        return chosenVoice;
    };
    // Danh sách giọng tải bất đồng bộ: chờ tối đa 1 giây trước lần đọc đầu tiên.
    const voicesReady = !supported ? Promise.resolve() : new Promise((resolve) => {
        if (pickVoice()) { resolve(); return; }
        const done = () => { pickVoice(); resolve(); };
        window.speechSynthesis.addEventListener?.('voiceschanged', done, { once: true });
        setTimeout(done, 1000);
    });

    const LEAD_MS = 400;   // luôn chờ đúng khoảng này rồi mới đọc (loa thức hẳn, giọng đọc sẵn sàng)
    // Giữ luồng âm thanh thêm sau khi đọc xong. Đủ dài để bấm từ tiếp theo khi loa vẫn còn thức
    // (tắt sớm thì loa/tai nghe ngủ lại và lần đọc sau bị mất phần đầu).
    const TAIL_MS = 30000;
    let silence = null;
    let warmSince = 0; // lúc luồng im lặng bắt đầu chạy (thiết bị âm thanh đang thức từ lúc đó)
    let tailTimer = null;

    // Chỉ tính là "đang thức" khi AudioContext thật sự chạy (lần đầu resume() mất một lúc).
    const markWarm = () => { if (silence && !warmSince && audioContext?.state === 'running') warmSince = performance.now(); };

    // Phát im lặng liên tục suốt lúc đọc để loa/tai nghe Bluetooth không ngủ (mất đầu, mất cuối).
    const holdAudio = () => {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return false;
        try {
            clearTimeout(tailTimer);
            audioContext ??= new AudioContextClass();
            // Trên điện thoại, pointerdown chưa được tính là thao tác người dùng: context có thể vẫn
            // "suspended" và chỉ chạy được ở lần gọi sau (lúc click), nên lần nào cũng thử resume.
            if (audioContext.state !== 'running') audioContext.resume().then(markWarm, () => {});
            if (silence) return true;
            // Không dùng im lặng tuyệt đối: nhiều card âm thanh laptop (Realtek…), loa HDMI và tai nghe tự tắt
            // bộ khuếch đại khi tín hiệu quá nhỏ, rồi mất 0,2–0,4 giây mới bật lại ⇒ mất âm đầu ("baby" → "by").
            // Giữ một sóng 15 Hz ở mức −54 dBFS: dưới ngưỡng nghe của tai người và loa không tái tạo được,
            // nhưng đủ để bộ khuếch đại luôn bật. 1 giây = 15 chu kỳ trọn vẹn nên lặp lại không có tiếng "tách".
            const rate = audioContext.sampleRate;
            const buffer = audioContext.createBuffer(1, rate, rate);
            const samples = buffer.getChannelData(0);
            for (let i = 0; i < samples.length; i += 1) samples[i] = Math.sin((2 * Math.PI * 15 * i) / rate) * 0.002;
            silence = audioContext.createBufferSource();
            silence.buffer = buffer;
            silence.loop = true;
            silence.connect(audioContext.destination);
            silence.start();
            if (audioContext.state === 'running') markWarm();
            return true;
        } catch {
            return false;
        }
    };
    const releaseAudio = (afterMs = TAIL_MS) => {
        clearTimeout(tailTimer);
        tailTimer = setTimeout(() => {
            try { silence?.stop(); } catch { /* đã dừng */ }
            silence = null;
            warmSince = 0;
        }, afterMs);
    };

    // Giọng thu sẵn: assets/audio/words/<slug>.mp3, danh sách trong index.json.
    // Có file thì phát file (giọng giống nhau mọi trình duyệt), không có thì dùng giọng trình duyệt.
    const slugOf = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    // index.json: {"v": phiên bản, "words": [...]} — phiên bản được gắn vào đường dẫn MP3 để khi
    // tạo lại file, trình duyệt tải bản mới thay vì dùng bản cũ trong cache.
    let recorded = null;
    let recordedVersion = '';
    const recordedReady = () => {
        recorded ??= fetch('/assets/audio/words/index.json', { cache: 'no-cache' })
            .then((response) => (response.ok ? response.json() : []))
            .then((data) => {
                const list = Array.isArray(data) ? data : (data?.words ?? []);
                recordedVersion = data?.v ? `?v=${encodeURIComponent(data.v)}` : '';
                return new Set(Array.isArray(list) ? list : []);
            })
            .catch(() => new Set());
        return recorded;
    };
    const fileUrl = (slug) => `/assets/audio/words/${slug}.mp3${recordedVersion}`;
    const canPlayFiles = typeof Audio === 'function';
    let player = null;
    // File MP3 được phát qua chính AudioContext đang giữ loa thức (không mở luồng phát mới,
    // vốn hay bị nuốt mất phần đầu). Nếu loa vừa mới được đánh thức thì chờ đủ WARM_MS.
    // Khi loa vừa được đánh thức (lần đầu mở trang, hoặc sau một lúc không đọc gì) thì chờ đủ
    // khoảng này rồi mới phát. Nếu loa đang thức sẵn thì phát ngay.
    const WARM_MS = 1000;
    const buffers = new Map();
    const loadBuffer = (src) => {
        if (!buffers.has(src)) {
            const request = fetch(src)
                .then((response) => { if (!response.ok) throw new Error(String(response.status)); return response.arrayBuffer(); })
                .then((data) => new Promise((resolve, reject) => audioContext.decodeAudioData(data, resolve, reject)));
            request.catch(() => buffers.delete(src));
            buffers.set(src, request);
        }
        return buffers.get(src);
    };
    const waitWarm = () => new Promise((resolve) => {
        const target = WARM_MS;
        const started = performance.now();
        const check = () => {
            const warmFor = warmSince ? performance.now() - warmSince : 0;
            if (warmFor >= target || performance.now() - started > 2500) {
                resolve();
            } else {
                setTimeout(check, Math.min(50, Math.max(10, target - warmFor)));
            }
        };
        if (!audioContext) setTimeout(resolve, LEAD_MS);
        else check();
    });
    function playBuffer(buffer, onend) {
        const source = audioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContext.destination);
        player = source;
        source.onended = () => {
            if (player !== source) return;
            player = null;
            releaseAudio();
            onend?.();
        };
        source.start(audioContext.currentTime + 0.03);
    }

    function stopPlayer() {
        if (!player) return;
        player.onended = player.onerror = null;
        try {
            if (typeof player.pause === 'function') player.pause();
            else player.stop();
        } catch { /* đã dừng */ }
        player = null;
    }

    function speakSynth(text, rate, onend, ticket) {
        if (!supported) { onend?.(); return; }
        const synth = window.speechSynthesis;
        const utterance = new SpeechSynthesisUtterance(/[.!?]$/.test(text) ? text : `${text}.`);
        utterance.lang = 'en-US';
        utterance.rate = rate;
        utterance.volume = 1;
        utterance.onend = utterance.onerror = () => {
            if (current === utterance) {
                current = null;
                releaseAudio();
            }
            onend?.();
        };
        current = utterance;
        if (ticket !== pending) { onend?.(); return; }
        const voice = pickVoice();
        if (voice) utterance.voice = voice;
        if (synth.paused) synth.resume();
        synth.speak(utterance);
        setTimeout(() => { if (current === utterance) releaseAudio(); }, 15000);
    }

    function speakFile(src, fallback, onend, ticket) {
        const audio = new Audio(src);
        player = audio;
        const finish = () => {
            if (player !== audio) return;
            player = null;
            releaseAudio();
            onend?.();
        };
        audio.onended = finish;
        audio.onerror = () => { if (player === audio) { player = null; fallback(); } };
        audio.play().catch(() => { if (player === audio && ticket === pending) { player = null; fallback(); } });
    }

    function speak(text, { rate = 0.9, onend } = {}) {
        text = String(text ?? '').trim();
        if (!(supported || canPlayFiles) || !text) return false;
        if (supported && (window.speechSynthesis.speaking || window.speechSynthesis.pending)) window.speechSynthesis.cancel();
        stopPlayer();
        holdAudio();
        const ticket = ++pending;
        const slug = slugOf(text);
        const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
        recordedReady().then((list) => {
            const hasFile = canPlayFiles && slug && list.has(slug);
            if (!hasFile) {
                // Luôn chờ cùng một khoảng trước khi đọc, dù loa đang thức hay vừa bị ngắt câu trước.
                return Promise.all([voicesReady, wait(LEAD_MS), waitWarm()]).then(() => ({ hasFile: false, buffer: null }));
            }
            const src = fileUrl(slug);
            const buffer = audioContext ? loadBuffer(src).catch(() => null) : Promise.resolve(null);
            return Promise.all([buffer, waitWarm()]).then(([decoded]) => ({ hasFile: true, buffer: decoded, src }));
        }).then(({ hasFile, buffer, src }) => {
            if (ticket !== pending) { onend?.(); return; } // bị câu mới thay thế trước khi kịp đọc
            const synth = () => speakSynth(text, rate, onend, ticket);
            if (buffer) playBuffer(buffer, onend);
            else if (hasFile) speakFile(src, synth, onend, ticket);
            else synth();
        });
        return true;
    }

    function stop() {
        pending += 1;
        current = null;
        stopPlayer();
        if (supported) window.speechSynthesis.cancel();
        releaseAudio();
    }

    // Chuẩn bị sẵn trước khi đọc: đánh thức thiết bị âm thanh và tải trước file của từ.
    // Gọi ở pointerdown (xảy ra trước click) để lần bấm đầu tiên không bị mất phần đầu.
    function prepare(text) {
        if (!holdAudio()) return;
        if (!current && !player) releaseAudio();
        const slug = slugOf(String(text ?? ''));
        recordedReady().then((list) => {
            if (slug && list.has(slug) && audioContext) loadBuffer(fileUrl(slug)).catch(() => {});
        });
    }
    // Rời tab thì nhả thiết bị âm thanh ngay để không tốn pin.
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && !current && !player) releaseAudio(0);
    });

    // Lần chạm/nhấn phím đầu tiên trên trang là đủ để đánh thức thiết bị âm thanh từ sớm.
    const wakeOnFirstGesture = () => {
        ['pointerdown', 'keydown', 'touchstart'].forEach((type) => document.removeEventListener(type, wakeOnFirstGesture, true));
        prepare('');
    };
    ['pointerdown', 'keydown', 'touchstart'].forEach((type) => document.addEventListener(type, wakeOnFirstGesture, { capture: true, passive: true }));

    window.mceSpeech = { supported: supported || canPlayFiles, speak, stop, prepare };
})();
