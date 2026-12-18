// Tuyết rơi cho theme Giáng sinh. Người xem tắt/bật bằng nút ❄ (lưu trong trình duyệt).
{
    const KEY = 'mce-xmas-snow';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let on = localStorage.getItem(KEY) !== 'off' && !reduce;
    let canvas = null, ctx = null, flakes = [], frame = 0, width = 0, height = 0, ratio = 1;

    const resize = () => {
        ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth; height = window.innerHeight;
        canvas.width = width * ratio; canvas.height = height * ratio;
        canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        const count = width < 700 ? 34 : 70;
        while (flakes.length < count) flakes.push(make(true));
        flakes.length = count;
    };
    const make = (anywhere) => ({
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -10,
        r: 1.2 + Math.random() * 2.6,
        speed: .35 + Math.random() * .9,
        drift: Math.random() * Math.PI * 2,
        sway: .3 + Math.random() * .7,
        alpha: .55 + Math.random() * .4,
    });
    const tick = () => {
        ctx.clearRect(0, 0, width, height);
        for (const f of flakes) {
            f.y += f.speed;
            f.drift += .012;
            f.x += Math.sin(f.drift) * f.sway * .5;
            if (f.y > height + 6 || f.x < -10 || f.x > width + 10) Object.assign(f, make(false));
            ctx.beginPath();
            ctx.fillStyle = `rgba(255,255,255,${f.alpha})`;
            ctx.shadowColor = 'rgba(120,150,210,.55)';
            ctx.shadowBlur = 3;
            ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
            ctx.fill();
        }
        frame = requestAnimationFrame(tick);
    };
    const start = () => {
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.className = 'xmas-snow-canvas';
            canvas.setAttribute('aria-hidden', 'true');
            document.body.append(canvas);
            ctx = canvas.getContext('2d');
            window.addEventListener('resize', resize, { passive: true });
        }
        canvas.hidden = false;
        resize();
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(tick);
    };
    const stop = () => {
        cancelAnimationFrame(frame);
        if (canvas) canvas.hidden = true;
    };

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'xmas-snow-toggle';
    button.textContent = '❄';
    const label = () => {
        button.setAttribute('aria-pressed', String(on));
        button.title = on ? 'Tắt tuyết rơi' : 'Bật tuyết rơi';
        button.setAttribute('aria-label', button.title);
    };
    button.addEventListener('click', () => {
        on = !on;
        localStorage.setItem(KEY, on ? 'on' : 'off');
        label();
        on ? start() : stop();
    });
    document.addEventListener('visibilitychange', () => {
        if (!on) return;
        document.hidden ? cancelAnimationFrame(frame) : (frame = requestAnimationFrame(tick));
    });
    document.addEventListener('DOMContentLoaded', () => {
        document.body.append(button);
        label();
        if (on && !document.querySelector('#study-player')) start();
    });
}
