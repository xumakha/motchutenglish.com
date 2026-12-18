// Chỉ tải khi đã đăng nhập. Nối thư viện mới với tài khoản:
// - Nút ☆ lưu từ vào Sổ từ vựng + lịch ôn trên mọi thẻ từ.
// - Đếm phút học (tín hiệu ~30 giây/lần khi đang tương tác, tab đang mở).
// - Gửi kết quả game (kỷ lục, chuỗi ngày, nhiệm vụ).
// - Nút loa [data-speak] trên Sổ từ / Ôn tập.
{
    const csrf = document.querySelector('meta[name="csrf-token"]')?.content || '';
    const api = async (route, body) => {
        const response = await fetch('/api/v1/' + route, body === undefined
            ? { credentials: 'same-origin', headers: { Accept: 'application/json' } }
            : { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-CSRF-Token': csrf }, body: JSON.stringify(body) });
        const json = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(json?.error?.message || 'Không lưu được, vui lòng thử lại.');
        return json.data;
    };

    // Thông báo nhỏ ở góc màn hình.
    let toastTimer;
    const toast = (text) => {
        let box = document.querySelector('.account-toast');
        if (!box) {
            box = document.createElement('div');
            box.className = 'account-toast';
            box.setAttribute('role', 'status');
            box.setAttribute('aria-live', 'polite');
            document.body.append(box);
        }
        box.textContent = text;
        box.classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => box.classList.remove('is-visible'), 2600);
    };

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

    // ---- Lưu từ ----
    const wordLinks = [...document.querySelectorAll('.library-content a[href^="/tu-dien/"][lang="en"]')]
        .filter((link) => link.closest('h3, h1, h2'));
    const dictionaryWord = location.pathname.match(/^\/tu-dien\/([a-z0-9-]+)$/)?.[1];
    if (dictionaryWord) {
        const heading = document.querySelector('.library-content h1, main h1');
        if (heading) { heading.dataset.saveSlug = dictionaryWord; wordLinks.push(heading); }
    }
    const buttons = new Map();
    const setSaved = (button, saved) => {
        button.classList.toggle('is-saved', saved);
        button.setAttribute('aria-pressed', String(saved));
        button.textContent = saved ? '★' : '☆';
        button.title = saved ? 'Đã lưu vào Sổ từ vựng (bấm để bỏ lưu)' : 'Lưu vào Sổ từ vựng và lịch ôn';
    };
    for (const link of wordLinks) {
        const slug = link.dataset.saveSlug || link.getAttribute('href').slice('/tu-dien/'.length).split(/[?#]/)[0];
        if (!/^[a-z0-9-]+$/.test(slug)) continue;
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'save-word';
        button.dataset.slug = slug;
        button.setAttribute('aria-label', `Lưu từ ${link.textContent.trim()} vào Sổ từ vựng`);
        setSaved(button, false);
        button.addEventListener('click', async () => {
            const saved = button.classList.contains('is-saved');
            button.disabled = true;
            try {
                const data = await api(saved ? 'library/remove-word' : 'library/save-word', { slug, from: location.pathname });
                for (const same of buttons.get(slug) || []) setSaved(same, data.saved);
                toast(data.saved ? `★ Đã lưu vào Sổ từ vựng (${data.count} từ) và thêm vào lịch ôn.` : 'Đã bỏ khỏi Sổ từ vựng.');
            } catch (error) {
                toast(error.message);
            } finally {
                button.disabled = false;
            }
        });
        // Không chèn nút vào trong heading: đặt cạnh heading (cùng hàng .heading-row với nút loa nếu có).
        const heading = link.matches('h1, h2, h3, h4, h5, h6') ? link : link.closest('h1, h2, h3, h4, h5, h6');
        if (heading) headingActions(heading).append(button); else link.after(button);
        if (!buttons.has(slug)) buttons.set(slug, []);
        buttons.get(slug).push(button);
    }
    if (buttons.size) {
        api('library/saved').then((data) => {
            for (const slug of data.slugs || []) for (const button of buttons.get(slug) || []) setSaved(button, true);
        }).catch(() => {});
    }

    // ---- Phút học ----
    let lastInteraction = Date.now();
    for (const type of ['pointerdown', 'keydown', 'scroll', 'touchstart']) {
        addEventListener(type, () => { lastInteraction = Date.now(); }, { passive: true, capture: true });
    }
    let activeSince = 0;
    setInterval(() => {
        // Trình học bài (/hoc/luot/...) đã tự đếm thời gian, không đếm trùng.
        const active = !document.getElementById('study-player') && document.visibilityState === 'visible' && Date.now() - lastInteraction < 90000;
        if (!active) { activeSince = 0; return; }
        activeSince += 5;
        if (activeSince >= 30) {
            activeSince = 0;
            api('activity/pulse', {}).catch(() => {});
        }
    }, 5000);

    // ---- Kết quả game ----
    addEventListener('mce:game-result', (event) => {
        const detail = event.detail || {};
        api('activity/game', { game: detail.game, score: Math.max(0, Math.round(Number(detail.score) || 0)), variant: detail.variant || '' })
            .then((data) => toast(data.isBest ? `🏆 Kỷ lục mới của bạn: ${data.best}! Đã ghi vào tài khoản.` : `✓ Đã ghi lượt chơi vào tài khoản. Chuỗi ${data.streak} ngày.`))
            .catch(() => {});
    });

    // ---- Nút loa trên Sổ từ / Ôn tập ----
    document.addEventListener('click', (event) => {
        const button = event.target.closest('[data-speak]');
        if (!button || !window.mceSpeech) return;
        event.preventDefault();
        window.mceSpeech.speak(button.dataset.speak);
    });
    document.addEventListener('pointerdown', (event) => {
        const button = event.target.closest?.('[data-speak]');
        if (button) window.mceSpeech?.prepare?.(button.dataset.speak);
    }, { passive: true });
}
