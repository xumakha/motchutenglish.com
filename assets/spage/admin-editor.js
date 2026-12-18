// Thanh công cụ soạn bài cho textarea[data-editor] trong trang quản trị.
// Chèn cú pháp (## mục, **đậm**...) vào nội dung, chèn ảnh từ thư viện media, xem trước trực tiếp.
{
    const csrf = () => document.querySelector('meta[name="csrf-token"]')?.content || '';
    const api = async (route, options = {}) => {
        const headers = { 'X-CSRF-Token': csrf(), ...(options.json ? { 'Content-Type': 'application/json' } : {}) };
        const response = await fetch('/api/v1/' + route, {
            method: options.method || 'GET', headers, credentials: 'same-origin',
            body: options.json ? JSON.stringify(options.json) : options.form,
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(data.error || data.message || 'Có lỗi xảy ra, vui lòng thử lại.');
        return data.data;
    };
    const el = (tag, props = {}, children = []) => {
        const node = Object.assign(document.createElement(tag), props);
        for (const child of [].concat(children)) node.append(child);
        return node;
    };

    const setup = (area) => {
        const wrap = el('div', { className: 'ed' });
        area.before(wrap);
        const bar = el('div', { className: 'ed-bar', role: 'toolbar', ariaLabel: 'Công cụ soạn thảo' });
        const body = el('div', { className: 'ed-body' });
        const preview = el('div', { className: 'ed-preview admin-preview', hidden: true });
        const status = el('div', { className: 'ed-status' });
        body.append(area, preview);
        wrap.append(bar, body, status);
        area.classList.add('ed-area');

        // ------------------------------------------------ Chèn / bọc văn bản
        const insert = (text, selectFrom = null, selectTo = null) => {
            area.focus();
            const start = area.selectionStart;
            if (!document.execCommand('insertText', false, text)) {
                area.setRangeText(text, area.selectionStart, area.selectionEnd, 'end');
                area.dispatchEvent(new Event('input', { bubbles: true }));
            }
            if (selectFrom !== null) area.setSelectionRange(start + selectFrom, start + (selectTo ?? selectFrom));
        };
        const selected = () => area.value.slice(area.selectionStart, area.selectionEnd);
        const wrapWith = (before, after, placeholder) => {
            const text = selected() || placeholder;
            insert(before + text + after, before.length, before.length + text.length);
        };
        const selectLines = () => {
            const value = area.value;
            const start = value.lastIndexOf('\n', area.selectionStart - 1) + 1;
            let end = value.indexOf('\n', area.selectionEnd);
            if (end === -1) end = value.length;
            area.setSelectionRange(start, end);
            return value.slice(start, end);
        };
        const prefixLines = (make, pattern) => {
            const lines = selectLines().split('\n');
            const all = lines.every((line) => pattern.test(line));
            insert(lines.map((line, i) => all ? line.replace(pattern, '') : make(i) + line.replace(pattern, '')).join('\n'));
        };
        const block = (text, cursorFrom = null, cursorTo = null) => {
            const before = area.value.slice(0, area.selectionStart);
            const lead = before === '' || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
            insert(lead + text + '\n\n', cursorFrom === null ? null : lead.length + cursorFrom, cursorTo === null ? null : lead.length + cursorTo);
        };
        const heading = (level) => {
            const pattern = /^#{2,4}\s+/;
            const line = selectLines();
            const current = (line.match(/^(#{2,4})\s+/) || [])[1]?.length;
            insert(current === level ? line.replace(pattern, '') : '#'.repeat(level) + ' ' + (line.replace(pattern, '') || 'Tiêu đề mục'));
        };

        // ------------------------------------------------ Hộp thoại nhỏ
        const dialog = el('dialog', { className: 'ed-dialog' });
        document.body.append(dialog);
        const ask = (title, fields, submitLabel = 'Chèn') => new Promise((resolve) => {
            dialog.replaceChildren();
            const form = el('form', { method: 'dialog', className: 'ed-form' });
            form.append(el('h2', { textContent: title }));
            const inputs = {};
            for (const f of fields) {
                const input = f.type === 'select'
                    ? el('select', {}, f.options.map(([v, t]) => el('option', { value: v, textContent: t })))
                    : el(f.multiline ? 'textarea' : 'input', { type: f.type || 'text', value: f.value || '', placeholder: f.placeholder || '', rows: 4 });
                if (f.type === 'number') { input.min = f.min ?? 1; input.max = f.max ?? 12; }
                inputs[f.name] = input;
                form.append(el('label', {}, [f.label, input]));
            }
            const cancel = el('button', { type: 'button', className: 'admin-btn', textContent: 'Huỷ' });
            const ok = el('button', { type: 'submit', className: 'admin-btn primary', textContent: submitLabel });
            form.append(el('div', { className: 'ed-dialog-actions' }, [cancel, ok]));
            dialog.append(form);
            cancel.addEventListener('click', () => { dialog.close(); resolve(null); });
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                dialog.close();
                resolve(Object.fromEntries(Object.entries(inputs).map(([k, v]) => [k, v.value.trim()])));
            });
            dialog.showModal();
            Object.values(inputs)[0]?.focus();
        });

        // ------------------------------------------------ Ảnh (tải lên + thư viện)
        const imagePicker = () => new Promise((resolve) => {
            dialog.replaceChildren();
            const close = (value) => { dialog.close(); resolve(value); };
            const file = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
            const alt = el('input', { placeholder: 'Mô tả ảnh, ví dụ: Bé đang soạn cặp sách' });
            const message = el('p', { className: 'admin-muted' });
            const upload = el('button', { type: 'button', className: 'admin-btn primary', textContent: 'Tải lên và chèn' });
            const grid = el('div', { className: 'ed-media' }, [el('p', { className: 'admin-muted', textContent: 'Đang tải thư viện ảnh…' })]);
            const cancel = el('button', { type: 'button', className: 'admin-btn', textContent: 'Đóng' });
            dialog.append(el('div', { className: 'ed-form ed-image' }, [
                el('h2', { textContent: 'Chèn ảnh' }),
                el('section', {}, [el('h3', { textContent: 'Tải ảnh mới' }), el('label', {}, ['Chọn ảnh (JPG, PNG, WebP, tối đa 10 MB)', file]), el('label', {}, ['Mô tả ảnh', alt]), upload, message]),
                el('section', {}, [el('h3', { textContent: 'Hoặc chọn ảnh đã tải' }), grid]),
                el('div', { className: 'ed-dialog-actions' }, [cancel]),
            ]));
            cancel.addEventListener('click', () => close(null));
            upload.addEventListener('click', async () => {
                if (!file.files[0]) { message.textContent = 'Hãy chọn một ảnh trước.'; return; }
                const form = new FormData();
                form.append('file', file.files[0]);
                form.append('alt', alt.value.trim());
                upload.disabled = true;
                message.textContent = 'Đang tải lên…';
                try {
                    const result = await api('admin/media-upload', { method: 'POST', form });
                    close({ id: result.id, alt: alt.value.trim() || result.alt });
                } catch (error) {
                    message.textContent = error.message;
                    upload.disabled = false;
                }
            });
            dialog.showModal();
            api('admin/media-images').then((images) => {
                grid.replaceChildren();
                if (!images.length) grid.append(el('p', { className: 'admin-muted', textContent: 'Chưa có ảnh nào.' }));
                for (const image of images) {
                    const button = el('button', { type: 'button', title: image.alt || image.name }, [
                        el('img', { src: '/media/' + image.id, alt: '', loading: 'lazy' }),
                        el('span', { textContent: image.alt || image.name }),
                    ]);
                    button.addEventListener('click', () => close({ id: image.id, alt: image.alt }));
                    grid.append(button);
                }
            }).catch((error) => { grid.replaceChildren(el('p', { className: 'admin-muted', textContent: error.message })); });
        });

        // ------------------------------------------------ Các nút
        const actions = {
            h2: () => heading(2),
            h3: () => heading(3),
            bold: () => wrapWith('**', '**', 'chữ đậm'),
            italic: () => wrapWith('*', '*', 'chữ nghiêng'),
            mark: () => wrapWith('==', '==', 'chữ tô sáng'),
            code: () => wrapWith('`', '`', 'mã'),
            ul: () => prefixLines(() => '- ', /^\s*[-*+]\s+/),
            ol: () => prefixLines((i) => (i + 1) + '. ', /^\s*\d+[.)]\s+/),
            quote: () => prefixLines(() => '> ', /^>\s?/),
            link: async () => {
                const text = selected();
                const v = await ask('Chèn liên kết', [
                    { name: 'text', label: 'Chữ hiển thị', value: text, placeholder: 'ví dụ: xem thêm về thì hiện tại' },
                    { name: 'url', label: 'Đường dẫn', placeholder: '/tu-dien/hello hoặc https://...' },
                ]);
                if (v?.url) insert(`[${v.text || v.url}](${v.url})`);
            },
            image: async () => {
                const picked = await imagePicker();
                if (picked) block(`![${(picked.alt || 'Ảnh minh họa').replace(/[\[\]]/g, '')}](/media/${picked.id})`);
            },
            table: async () => {
                const v = await ask('Chèn bảng', [
                    { name: 'cols', label: 'Số cột', type: 'number', value: '3', max: 8 },
                    { name: 'rows', label: 'Số dòng (không tính dòng tiêu đề)', type: 'number', value: '3', max: 30 },
                ]);
                if (!v) return;
                const cols = Math.min(8, Math.max(1, +v.cols || 3)), rows = Math.min(30, Math.max(1, +v.rows || 3));
                const head = '| ' + Array.from({ length: cols }, (_, i) => 'Cột ' + (i + 1)).join(' | ') + ' |';
                const sep = '|' + ' --- |'.repeat(cols);
                const line = '| ' + Array(cols).fill('…').join(' | ') + ' |';
                block([head, sep, ...Array(rows).fill(line)].join('\n'));
            },
            word: async () => {
                const v = await ask('Thẻ từ vựng (có nút nghe phát âm)', [
                    { name: 'word', label: 'Từ tiếng Anh', value: selected(), placeholder: 'pencil' },
                    { name: 'ipa', label: 'Phiên âm (không bắt buộc)', placeholder: '/ˈpensəl/' },
                    { name: 'meaning', label: 'Nghĩa tiếng Việt', placeholder: 'bút chì' },
                    { name: 'example', label: 'Câu ví dụ (không bắt buộc)', placeholder: 'I write with a pencil.' },
                ]);
                if (!v?.word) return;
                const slug = v.word.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
                const lines = [`### <a href="/tu-dien/${slug}" lang="en">${v.word}</a>`, ''];
                lines.push([v.ipa, v.meaning && '**' + v.meaning + '**'].filter(Boolean).join(' · ') || '…');
                if (v.example) lines.push('', '*' + v.example + '*');
                block(lines.join('\n'));
            },
            answer: async () => {
                const v = await ask('Đáp án ẩn (bấm để mở)', [
                    { name: 'title', label: 'Tiêu đề', value: 'Xem đáp án' },
                    { name: 'content', label: 'Nội dung đáp án', multiline: true, value: selected(), placeholder: '1. enough · 2. too · 3. enough' },
                ]);
                if (v) block(`<details><summary>${v.title || 'Xem đáp án'}</summary>\n<p>${(v.content || '…').replace(/\n/g, '<br>')}</p>\n</details>`);
            },
            callout: () => block('> **Mẹo nhớ:** viết mẹo ngắn gọn ở đây.', 2, 40),
            undo: () => { area.focus(); document.execCommand('undo'); },
            redo: () => { area.focus(); document.execCommand('redo'); },
            preview: () => togglePreview(),
            full: () => {
                wrap.classList.toggle('is-full');
                document.body.classList.toggle('ed-locked', wrap.classList.contains('is-full'));
                area.focus();
            },
        };
        const groups = [
            [['h2', 'H2', 'Mục lớn (vào mục lục)'], ['h3', 'H3', 'Mục nhỏ']],
            [['bold', '<b>B</b>', 'Đậm (Ctrl+B)'], ['italic', '<i>I</i>', 'Nghiêng (Ctrl+I)'], ['mark', '<mark>A</mark>', 'Tô sáng'], ['code', '&lt;/&gt;', 'Mã / công thức']],
            [['ul', '• Danh sách', 'Danh sách chấm'], ['ol', '1. Danh sách', 'Danh sách số'], ['quote', '❝', 'Trích dẫn'], ['callout', '💡 Mẹo', 'Khung mẹo nhớ']],
            [['link', '🔗 Liên kết', 'Chèn liên kết (Ctrl+K)'], ['image', '🖼️ Ảnh', 'Chèn ảnh từ máy hoặc thư viện'], ['table', '▦ Bảng', 'Chèn bảng'], ['word', '🔤 Thẻ từ', 'Thẻ từ vựng có nút nghe'], ['answer', '▸ Đáp án ẩn', 'Khối đáp án bấm để mở']],
            [['undo', '↶', 'Hoàn tác (Ctrl+Z)'], ['redo', '↷', 'Làm lại (Ctrl+Y)']],
            [['preview', '👁 Xem trước', 'Xem trước bài'], ['full', '⛶', 'Toàn màn hình']],
        ];
        for (const group of groups) {
            const g = el('div', { className: 'ed-group' });
            for (const [name, label, title] of group) {
                const button = el('button', { type: 'button', className: 'ed-btn ed-b-' + name, title, innerHTML: label });
                button.setAttribute('aria-label', title);
                button.addEventListener('mousedown', (e) => e.preventDefault());
                button.addEventListener('click', () => actions[name]());
                g.append(button);
            }
            bar.append(g);
        }

        // ------------------------------------------------ Xem trước trực tiếp
        let previewTimer = 0, previewSeq = 0;
        const renderPreview = async () => {
            const seq = ++previewSeq;
            try {
                const result = await api('admin/post-preview', { method: 'POST', json: { body: area.value } });
                if (seq === previewSeq) preview.innerHTML = result.html || '<p class="admin-muted">Chưa có nội dung.</p>';
            } catch (error) {
                if (seq === previewSeq) preview.textContent = error.message;
            }
        };
        const togglePreview = () => {
            const show = preview.hidden;
            preview.hidden = !show;
            wrap.classList.toggle('has-preview', show);
            bar.querySelector('.ed-b-preview')?.setAttribute('aria-pressed', String(show));
            if (show) renderPreview();
        };

        // ------------------------------------------------ Phím tắt, đếm chữ, cảnh báo chưa lưu
        area.addEventListener('keydown', (e) => {
            if (!(e.ctrlKey || e.metaKey)) {
                if (e.key === 'Escape' && wrap.classList.contains('is-full')) actions.full();
                return;
            }
            const key = e.key.toLowerCase();
            const map = { b: 'bold', i: 'italic', k: 'link' };
            if (map[key]) { e.preventDefault(); actions[map[key]](); }
        });
        const initial = area.value;
        let dirty = false;
        const count = () => {
            const words = area.value.replace(/<[^>]+>/g, ' ').replace(/[#*>|`=\[\]()_-]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
            status.textContent = `${words.toLocaleString('vi-VN')} chữ · khoảng ${Math.max(1, Math.ceil(words / 200))} phút đọc` + (dirty ? ' · chưa lưu' : '');
        };
        area.addEventListener('input', () => {
            dirty = area.value !== initial;
            count();
            if (!preview.hidden) { clearTimeout(previewTimer); previewTimer = setTimeout(renderPreview, 500); }
        });
        area.form?.addEventListener('submit', () => { dirty = false; });
        document.querySelectorAll('button[form="' + area.form?.id + '"]').forEach((b) => b.addEventListener('click', () => { dirty = false; }));
        window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
        count();
    };

    document.addEventListener('DOMContentLoaded', () => document.querySelectorAll('textarea[data-editor]').forEach(setup));
}
