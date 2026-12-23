const tableSearch = document.querySelector('[data-table-search]');
if (tableSearch) {
    const input = tableSearch.querySelector('input');
    const output = tableSearch.querySelector('output');
    const rows = [...document.querySelectorAll('.library-content tbody tr')];
    const normalize = (text) => text.toLocaleLowerCase('vi').normalize('NFD')
        .replace(/\p{M}/gu, '').replaceAll('đ', 'd');

    if (rows.length > 0) {
        tableSearch.hidden = false;
        input.addEventListener('input', () => {
            const query = normalize(input.value.trim());
            let matches = 0;
            for (const row of rows) {
                row.hidden = !normalize(row.textContent).includes(query);
                if (!row.hidden) matches += 1;
            }
            output.value = query ? `${matches} kết quả` : '';
        });
    }
}

const typing = document.querySelector('[data-typing]');
if (typing) {
    const words = ['hello', 'study', 'friend', 'school', 'family', 'morning', 'garden', 'picture', 'language', 'practice'];
    const form = typing.querySelector('form');
    const input = form.querySelector('input');
    const submit = form.querySelector('[type="submit"]');
    const word = typing.querySelector('[data-word]');
    const status = typing.querySelector('[data-typing-status]');
    let current = 0;
    let startedAt = null;

    function resetRound() {
        current = 0;
        startedAt = null;
        input.disabled = false;
        submit.disabled = false;
        word.textContent = words[0];
        status.textContent = '';
    }

    input.addEventListener('input', () => {
        startedAt ??= performance.now();
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        if (current >= words.length) return;
        if (input.value.trim().toLowerCase() !== words[current]) {
            status.textContent = 'Chưa đúng. Kiểm tra chính tả và thử lại.';
            input.select();
            return;
        }

        current += 1;
        input.value = '';
        if (current === words.length) {
            const seconds = Math.max(1, (performance.now() - (startedAt ?? performance.now())) / 1000);
            word.textContent = '';
            status.textContent = `Hoàn thành 10 từ trong ${seconds.toFixed(1)} giây.`;
            input.disabled = true;
            submit.disabled = true;
            return;
        }

        word.textContent = words[current];
        status.textContent = `Đúng. ${current}/${words.length} từ.`;
        input.focus();
    });

    form.addEventListener('reset', resetRound);
    resetRound();
    typing.hidden = false;
}

const pronounce = document.querySelector('[data-pronounce]');
if (pronounce && window.mceSpeech?.supported) {
    pronounce.hidden = false;
    pronounce.addEventListener('click', () => window.mceSpeech.speak(pronounce.dataset.pronounce));
}

const translation = document.querySelector('[data-translation]');
if (translation) {
    const exercises = [
        ['Cuối tuần này tôi sẽ đi thăm ông bà.', ['I will visit my grandparents this weekend.', "I'm going to visit my grandparents this weekend."]],
        ['Bạn có thể giúp tôi một chút không?', ['Could you help me for a moment?', 'Can you help me for a moment?']],
        ['Tôi ăn một quả táo mỗi sáng.', ['I eat an apple every morning.']],
    ];
    const question = translation.querySelector('[data-translation-question]');
    const feedback = translation.querySelector('[data-translation-feedback]');
    const form = translation.querySelector('form');
    const input = form.querySelector('input');
    const normalize = (text) => text.trim().toLowerCase().replace(/[.!?]+$/, '').replace(/\s+/g, ' ').replaceAll('’', "'");
    let current = 0;

    function showQuestion() {
        question.textContent = exercises[current][0];
        input.value = '';
        feedback.textContent = '';
    }

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const answers = exercises[current][1];
        const matchesSample = answers.some((answer) => normalize(answer) === normalize(input.value));
        feedback.textContent = matchesSample
            ? 'Câu của bạn khớp với đáp án mẫu.'
            : `So sánh với một cách diễn đạt mẫu: ${answers[0]}`;
    });

    translation.querySelector('[data-translation-next]').addEventListener('click', () => {
        current = (current + 1) % exercises.length;
        showQuestion();
        input.focus();
    });

    showQuestion();
    translation.hidden = false;
}

// Nút (loa, ☆) không được nằm trong thẻ heading: đặt vào .heading-actions cạnh heading, trong cùng một hàng.
const headingActions = (heading) => {
    if (heading.parentElement?.classList.contains('heading-row')) return heading.parentElement.querySelector(':scope > .heading-actions');
    const row = document.createElement('div');
    row.className = 'heading-row';
    const actions = document.createElement('span');
    actions.className = 'heading-actions';
    heading.replaceWith(row);
    row.append(heading, actions);
    return actions;
};

// Nút loa cạnh mỗi từ vựng (trang /tu-vung/*, danh sách từ điển /tu-dien): bấm để nghe phát âm.
if (window.mceSpeech?.supported) {
    const svgNs = 'http://www.w3.org/2000/svg';
    const speakerIcon = () => {
        const svg = document.createElementNS(svgNs, 'svg');
        svg.setAttribute('viewBox', '0 0 24 24');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('focusable', 'false');
        for (const d of ['M11 5 6 9H3v6h3l5 4V5Z', 'M15.5 8.5a5 5 0 0 1 0 7', 'M18.5 5.5a9 9 0 0 1 0 13']) {
            const path = document.createElementNS(svgNs, 'path');
            path.setAttribute('d', d);
            svg.append(path);
        }
        return svg;
    };
    const speakerButton = (word) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'speak-word';
        button.setAttribute('aria-label', `Nghe phát âm ${word}`);
        button.title = 'Nghe phát âm';
        button.append(speakerIcon());
        return button;
    };
    // Dùng trình xử lý data-say chung cho 1.000 nút, đặt loa bên ngoài liên kết tra từ.
    document.querySelectorAll('#tat-ca-tu ol > li > a[href^="/tu-dien/"]').forEach((link) => {
        const word = link.querySelector('[lang="en"]')?.textContent.trim();
        if (!word) return;
        const button = speakerButton(word);
        button.dataset.say = word;
        link.after(button);
    });
    document.querySelectorAll('.library-content h3 > a[lang="en"], .library-content h3 > span[lang="en"], .library-content .dictionary-entries > li > a[lang="en"]').forEach((link) => {
        const word = link.textContent.trim();
        if (!word) return;
        const button = speakerButton(word);
        button.addEventListener('pointerdown', () => window.mceSpeech.prepare?.(word), { passive: true });
        button.addEventListener('click', () => {
            window.mceSpeech.speak(word, {
                onend: () => button.classList.remove('is-speaking'),
            });
            document.querySelectorAll('.speak-word.is-speaking').forEach((other) => other.classList.remove('is-speaking'));
            button.classList.add('is-speaking');
        });
        const item = link.parentElement;
        if (item.tagName === 'LI') {
            const text = document.createElement('span');
            text.className = 'dictionary-text';
            text.append(...item.childNodes);
            item.append(button, text);
        } else if (item.matches('h1, h2, h3, h4, h5, h6')) headingActions(item).append(button);
        else link.after(button);
    });
}

// Nút loa đặt sẵn trong nội dung trang: <button type="button" data-say="hello">🔊</button>
document.addEventListener('click', (event) => {
    const button = event.target.closest?.('.library-content [data-say]');
    if (!button || !window.mceSpeech?.supported) return;
    event.preventDefault();
    window.mceSpeech.speak(button.dataset.say, { rate: Number(button.dataset.rate) || 0.9, onend: () => button.classList.remove('is-speaking') });
    document.querySelectorAll('[data-say].is-speaking').forEach((other) => other.classList.remove('is-speaking'));
    button.classList.add('is-speaking');
});
document.addEventListener('pointerdown', (event) => {
    const button = event.target.closest?.('.library-content [data-say]');
    if (button) window.mceSpeech?.prepare?.(button.dataset.say);
}, { passive: true });
