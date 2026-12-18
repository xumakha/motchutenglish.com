// /bang-chu-cai-tieng-anh: nút "In bảng chữ cái" chỉ in phần bảng (xem @media print trong file .css cùng tên).
(() => {
    const button = document.querySelector('[data-print-chart]');
    if (!button || !document.getElementById('abc-chart-print')) return;
    const root = document.documentElement;
    window.addEventListener('afterprint', () => root.classList.remove('print-abc'));
    button.addEventListener('click', () => {
        root.classList.add('print-abc');
        // Lớp print-abc chỉ có tác dụng khi in, nên nếu trình duyệt không phát afterprint cũng không ảnh hưởng màn hình;
        // Ctrl+P sau đó vẫn in đúng bảng chữ cái, còn tải lại trang thì in cả bài.
        window.print();
    });
})();
