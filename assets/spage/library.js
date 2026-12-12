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
if (pronounce && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function') {
    pronounce.hidden = false;
    pronounce.addEventListener('click', () => {
        const speech = new SpeechSynthesisUtterance(pronounce.dataset.pronounce);
        speech.lang = 'en-US';
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(speech);
    });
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
