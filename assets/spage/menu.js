{
const menu = document.querySelector('#library-menu');
const menuButton = document.querySelector('[aria-controls="library-menu"]');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Đóng có hiệu ứng trượt ra (ngược với lúc mở), rồi mới đóng dialog thật.
const closeMenu = () => {
    if (!menu?.open || menu.classList.contains('is-closing')) return;
    if (reduceMotion.matches) { menu.close(); return; }
    menu.classList.add('is-closing');
    const finish = () => { menu.classList.remove('is-closing'); menu.close(); };
    menu.addEventListener('animationend', finish, { once: true });
    setTimeout(() => { if (menu.classList.contains('is-closing')) finish(); }, 400); // phòng khi animationend không chạy
};

menuButton?.addEventListener('click', () => menu?.showModal());
menu?.addEventListener('click', (event) => {
    const bounds = menu.getBoundingClientRect();
    if (event.target === menu && (event.clientX < bounds.left || event.clientX > bounds.right)) {
        closeMenu();
    }
});
// Nút × (form method=dialog) và phím Esc cũng đi qua hiệu ứng đóng.
menu?.querySelector('form[method="dialog"]')?.addEventListener('submit', (event) => {
    event.preventDefault();
    closeMenu();
});
menu?.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeMenu();
});

window.matchMedia('(min-width: 1280px)').addEventListener('change', (event) => {
    if (event.matches && menu?.open) menu.close();
});
}
