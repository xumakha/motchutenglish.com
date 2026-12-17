{
const menu = document.querySelector('#library-menu');
const menuButton = document.querySelector('[aria-controls="library-menu"]');

menuButton?.addEventListener('click', () => menu?.showModal());
menu.addEventListener('click', (event) => {
    const bounds = menu.getBoundingClientRect();
    if (event.target === menu && (event.clientX < bounds.left || event.clientX > bounds.right)) {
        menu.close();
    }
});

window.matchMedia('(min-width: 1280px)').addEventListener('change', (event) => {
    if (event.matches && menu.open) menu.close();
});
}
