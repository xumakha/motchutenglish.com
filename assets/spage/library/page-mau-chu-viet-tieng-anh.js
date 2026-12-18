// /mau-chu-viet-tieng-anh: "Tạo trang luyện chép" — gõ chữ/câu, chọn số lần, dòng kẻ, cỡ chữ → trang A4 để in.
// Mỗi dòng viết là một SVG rộng 1000 đơn vị (bằng bề ngang vùng in A4), chữ mẫu dùng phông Be Vietnam Pro của trang.
(() => {
    const tool = document.querySelector('[data-handwriting]');
    if (!tool) return;
    const $ = (id) => document.getElementById(id);
    const form = tool.querySelector('form');
    const sheet = $('hw-sheet');
    const info = $('hw-info');
    const NS = 'http://www.w3.org/2000/svg';
    const FONT = "'Be Vietnam Pro', sans-serif";
    const W = 1000;              // bề ngang dòng (đơn vị SVG)
    const LEFT = 34;             // lề trái (sau đường lề đỏ)
    const MAX_ROWS = 80;
    const SIZES = { s: 46, m: 66, l: 96 }; // cỡ chữ (font-size) theo đơn vị SVG
    // Tỉ lệ đo của Be Vietnam Pro 400 (theo em); đo lại bằng canvas khi phông đã tải.
    const metrics = { asc: 0.77, xh: 0.53, desc: 0.23 };

    let canvas = null;
    const measure = (text, size) => {
        canvas ??= document.createElement('canvas').getContext('2d');
        canvas.font = `400 ${size}px ${FONT}`;
        return canvas.measureText(text).width + text.length * size * 0.03; // + letter-spacing
    };
    const remeasure = () => {
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.font = `400 100px ${FONT}`;
        const m = (t) => ctx.measureText(t);
        const asc = m('bdfhklH').actualBoundingBoxAscent / 100;
        const xh = m('xzvw').actualBoundingBoxAscent / 100;
        const desc = m('gjpqy').actualBoundingBoxDescent / 100;
        if (asc > 0.5 && asc < 1 && xh > 0.3 && xh < asc && desc > 0.1 && desc < 0.5) Object.assign(metrics, { asc, xh, desc });
    };

    // Ngắt câu thành các dòng vừa bề ngang; từ quá dài thì cắt theo ký tự.
    const wrap = (text, size) => {
        const max = W - LEFT - 20;
        const lines = [];
        for (const para of text.split(/\n+/)) {
            let line = '';
            for (const word of para.split(/\s+/).filter(Boolean)) {
                const next = line ? `${line} ${word}` : word;
                if (measure(next, size) <= max) { line = next; continue; }
                if (line) lines.push(line);
                line = '';
                let piece = '';
                for (const ch of word) {
                    if (measure(piece + ch, size) > max && piece) { lines.push(piece); piece = ''; }
                    piece += ch;
                }
                line = piece;
            }
            if (line) lines.push(line);
        }
        return lines;
    };

    const el = (name, attrs = {}, text) => {
        const node = document.createElementNS(NS, name);
        for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
        if (text !== undefined) node.textContent = text;
        return node;
    };

    const row = (text, size, lineStyle, guide) => {
        const pad = size * 0.2;
        const base = pad + metrics.asc * size;
        const height = base + metrics.desc * size + pad;
        const svg = el('svg', { viewBox: `0 0 ${W} ${height.toFixed(1)}`, class: 'hw-row', 'aria-hidden': 'true' });
        const y = (v) => v.toFixed(1);
        const line = (cls, yy) => svg.append(el('line', { class: cls, x1: 0, x2: W, y1: y(yy), y2: y(yy) }));
        if (lineStyle >= 3) line('g-top', base - metrics.asc * size);
        if (lineStyle >= 3) line('g-mid', base - metrics.xh * size);
        line('g-base', base);
        if (lineStyle === 4) line('g-low', base + metrics.desc * size);
        svg.append(el('line', { class: 'g-margin', x1: LEFT - 12, x2: LEFT - 12, y1: 0, y2: y(height) }));
        if (text && guide !== 'none') {
            svg.append(el('text', {
                x: LEFT, y: y(base), 'font-size': size, 'font-family': FONT, 'letter-spacing': (size * 0.03).toFixed(2),
                class: guide === 'dots' ? 'hw-trace hw-dots' : 'hw-trace', lang: 'en',
                ...(guide === 'dots' ? { 'stroke-width': (size * 0.022).toFixed(2), 'stroke-dasharray': `${(size * 0.012).toFixed(2)} ${(size * 0.05).toFixed(2)}` } : {}),
            }, text));
        }
        return svg;
    };

    const header = () => {
        const box = document.createElement('div');
        box.className = 'hw-head';
        for (const label of ['Họ và tên:', 'Lớp:', 'Ngày:']) {
            const span = document.createElement('span');
            span.textContent = label;
            box.append(span);
        }
        return box;
    };

    const render = () => {
        const text = $('hw-text').value.replace(/[^\S\n]+/g, ' ').trim() || 'Aa Bb Cc';
        const reps = Math.max(1, Math.min(30, parseInt($('hw-reps').value, 10) || 1));
        const lineStyle = Number($('hw-lines').value) || 4;
        const size = SIZES[$('hw-size').value] ?? SIZES.m;
        const guide = $('hw-guide').value;
        const blank = $('hw-blank').checked;
        const lines = wrap(text, size);

        const rows = [];
        for (let r = 0; r < reps && rows.length < MAX_ROWS; r += 1) {
            for (const t of lines) {
                const show = guide === 'first' ? r === 0 : guide !== 'none';
                rows.push(show ? t : '');
                if (blank && show) rows.push('');
            }
        }
        rows.length = Math.min(rows.length, MAX_ROWS);

        const frag = document.createDocumentFragment();
        if ($('hw-name').checked) frag.append(header());
        for (const t of rows) frag.append(row(t, size, lineStyle, guide));
        const foot = document.createElement('p');
        foot.className = 'hw-foot';
        foot.textContent = 'Trang luyện chép tiếng Anh · motchutenglish.com/mau-chu-viet-tieng-anh';
        frag.append(foot);
        sheet.replaceChildren(frag);
        info.value = `${rows.length} dòng${rows.length >= MAX_ROWS ? ' (tối đa)' : ''}`;
    };

    let timer = 0;
    const schedule = () => { clearTimeout(timer); timer = setTimeout(render, 120); };
    form.addEventListener('input', schedule);
    form.addEventListener('change', schedule);
    form.addEventListener('submit', (event) => event.preventDefault());

    const root = document.documentElement;
    tool.querySelector('[data-hw-print]').addEventListener('click', () => {
        render();
        root.classList.add('print-hw');
        window.print();
    });
    window.addEventListener('afterprint', () => root.classList.remove('print-hw'));

    tool.hidden = false;
    document.querySelector('[data-hw-fallback]')?.remove();
    render();
    (document.fonts?.load(`400 100px ${FONT}`, 'Hxgb') ?? Promise.resolve())
        .then(() => { remeasure(); render(); }, () => {});
})();
