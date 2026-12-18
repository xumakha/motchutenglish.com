// Ô "gõ số để nghe cách đọc" trên /cach-doc-so-tieng-anh: đọc số đếm (Anh / Mỹ),
// số thứ tự, năm và số thập phân, mỗi dòng có nút loa (data-say, library.js phát âm).
(() => {
    const box = document.querySelector('.library-content #doc-so');
    const list = box?.querySelector('ul');
    const slot = box?.querySelector('.wrap');
    if (!box || !list || !slot) return;

    const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
        'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    const SCALES = ['', 'thousand', 'million', 'billion', 'trillion'];

    const below100 = (n) => n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
    const below1000 = (n, br) => {
        const h = Math.floor(n / 100), r = n % 100;
        let s = h ? ONES[h] + ' hundred' : '';
        if (r) s += (h ? (br ? ' and ' : ' ') : '') + below100(r);
        return s;
    };
    const cardinal = (n, br) => {
        if (n === 0) return 'zero';
        const groups = [];
        for (let rest = n; rest > 0; rest = Math.floor(rest / 1000)) groups.push(rest % 1000);
        const parts = [];
        for (let i = groups.length - 1; i >= 0; i--) {
            const g = groups[i];
            if (!g) continue;
            let words = below1000(g, br);
            if (i === 0 && br && g < 100 && n >= 1000) words = 'and ' + words;
            parts.push(words + (SCALES[i] ? ' ' + SCALES[i] : ''));
        }
        return parts.join(' ');
    };
    const IRREGULAR = { one: 'first', two: 'second', three: 'third', five: 'fifth', eight: 'eighth', nine: 'ninth', twelve: 'twelfth' };
    const ordinal = (words) => words.replace(/([a-z]+)$/, (last) =>
        IRREGULAR[last] || (last.endsWith('y') ? last.slice(0, -1) + 'ieth' : last + 'th'));
    const suffix = (n) => [11, 12, 13].includes(n % 100) ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' })[n % 10] || 'th';
    const year = (n) => {
        if (n < 1000 || n > 2999) return '';
        if (n >= 2000 && n <= 2009) return n === 2000 ? 'two thousand' : 'two thousand and ' + ONES[n % 10];
        const hi = Math.floor(n / 100), lo = n % 100;
        if (lo === 0) return below100(hi) + ' hundred';
        return below100(hi) + ' ' + (lo < 10 ? 'oh ' + ONES[lo] : below100(lo));
    };

    // "1.250.000", "1,250,000", "3,5", "3.5" → { int, frac } (frac: chuỗi chữ số sau dấu thập phân).
    const parse = (raw) => {
        const text = raw.trim().replace(/\s+/g, '');
        if (!/^\d[\d.,]*$/.test(text)) return null;
        const dots = (text.match(/\./g) || []).length, commas = (text.match(/,/g) || []).length;
        let intPart = text, frac = '';
        const splitAt = (sep) => { const i = text.lastIndexOf(sep); intPart = text.slice(0, i); frac = text.slice(i + 1); };
        if (dots && commas) splitAt(text.lastIndexOf('.') > text.lastIndexOf(',') ? '.' : ',');
        else if (dots === 1 || commas === 1) {
            const sep = dots ? '.' : ',';
            const after = text.slice(text.indexOf(sep) + 1);
            if (after.length !== 3) splitAt(sep);
        }
        intPart = intPart.replace(/[.,]/g, '');
        if (!/^\d+$/.test(intPart) || !/^\d*$/.test(frac) || intPart.length > 15) return null;
        return { int: Number(intPart), frac };
    };

    const row = (label, words) => {
        const li = document.createElement('li');
        li.className = 'align-center rounded';
        const wrap = document.createElement('span');
        const tag = document.createElement('span');
        tag.className = 'small bold subtle';
        tag.textContent = label;
        const say = document.createElement('span');
        say.className = 'bold';
        say.lang = 'en';
        say.textContent = words;
        wrap.append(tag, say);
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'speak-word';
        button.dataset.say = words;
        button.setAttribute('aria-label', 'Nghe phát âm ' + words);
        button.textContent = '🔊';
        li.append(wrap, ' ', button);
        return li;
    };

    const render = () => {
        const value = parse(input.value);
        list.replaceChildren();
        if (!value) {
            if (input.value.trim()) {
                const li = document.createElement('li');
                li.className = 'subtle';
                li.textContent = 'Chỉ gõ chữ số, có thể kèm dấu chấm hoặc dấu phẩy (tối đa 15 chữ số).';
                list.append(li);
            }
            return;
        }
        const digits = value.frac ? ' point ' + [...value.frac].map((d) => ONES[Number(d)]).join(' ') : '';
        const br = cardinal(value.int, true) + digits;
        const am = cardinal(value.int, false) + digits;
        if (br === am) list.append(row('Anh - Anh, Anh - Mỹ', br));
        else list.append(row('Anh - Anh', br), row('Anh - Mỹ', am));
        if (!value.frac) {
            list.append(row('Số thứ tự (' + value.int + suffix(value.int) + ')', ordinal(cardinal(value.int, false))));
            const y = /^\d{4}$/.test(input.value.trim()) ? year(value.int) : '';
            if (y) list.append(row('Nếu là năm', y));
        }
    };

    const label = document.createElement('label');
    label.htmlFor = 'number-reader-input';
    label.className = 'bold';
    label.textContent = 'Gõ một số:';
    const input = document.createElement('input');
    input.id = 'number-reader-input';
    input.type = 'text';
    input.inputMode = 'decimal';
    input.autocomplete = 'off';
    input.value = '1.250.000';
    slot.replaceChildren(label, input);
    input.addEventListener('input', render);
    render();
})();
