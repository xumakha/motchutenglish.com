// Hoa mai rơi cho theme Tết. Người xem tắt/bật bằng nút 🌼 (lưu trong trình duyệt).
{
    const KEY = 'mce-tet-petals';
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let on = localStorage.getItem(KEY) !== 'off' && !reduce;
    let canvas = null, ctx = null, flakes = [], frame = 0, width = 0, height = 0, ratio = 1;

    const resize = () => {
        ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth; height = window.innerHeight;
        canvas.width = width * ratio; canvas.height = height * ratio;
        canvas.style.width = width + 'px'; canvas.style.height = height + 'px';
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        const count = width < 700 ? 14 : 26;
        while (flakes.length < count) flakes.push(make(true));
        flakes.length = count;
    };
    const make = (anywhere) => ({
        x: Math.random() * width,
        y: anywhere ? Math.random() * height : -10,
        r: 2.2 + Math.random() * 2.4,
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
            f.spin = (f.spin || 0) + f.sway * .02;
            ctx.save();
            ctx.globalAlpha = f.alpha;
            ctx.translate(f.x, f.y);
            ctx.rotate(f.spin);
            const size = f.r * 2.4;
            ctx.fillStyle = '#ffd23f';
            ctx.strokeStyle = 'rgba(176,110,0,.7)';
            ctx.lineWidth = 1;
            for (let i = 0; i < 5; i += 1) {
                ctx.rotate(Math.PI * 2 / 5);
                ctx.beginPath();
                ctx.ellipse(0, -size * .55, size * .32, size * .55, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.fillStyle = '#f08a24';
            ctx.arc(0, 0, size * .22, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
        frame = requestAnimationFrame(tick);
    };
    const start = () => {
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.className = 'tet-petal-canvas';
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
    button.className = 'tet-petal-toggle';
    button.textContent = '🌼';
    const label = () => {
        button.setAttribute('aria-pressed', String(on));
        button.title = on ? 'Tắt hoa mai rơi' : 'Bật hoa mai rơi';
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
