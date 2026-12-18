// Hộp thoại theo theme của web, thay cho window.confirm / window.alert của trình duyệt.
// Dùng: if (await window.mceConfirm('Xoá…?', { ok: 'Xoá', danger: true })) { … }
//       await window.mceAlert('Đã lưu.');
(() => {
    'use strict';
    if (window.mceConfirm) return;

    const open = (message, { title = '', ok = 'Đồng ý', cancel = 'Huỷ', danger = false, alert = false } = {}) => new Promise((resolve) => {
        const dialog = document.createElement('dialog');
        dialog.className = 'mce-dialog' + (danger ? ' is-danger' : '');
        dialog.setAttribute('aria-labelledby', 'mce-dialog-text');
        const box = document.createElement('form');
        box.method = 'dialog';
        box.className = 'mce-dialog-box';
        if (title) {
            const t = document.createElement('p');
            t.className = 'mce-dialog-title';
            t.textContent = title;
            box.append(t);
        }
        const text = document.createElement('p');
        text.id = 'mce-dialog-text';
        text.className = 'mce-dialog-text';
        text.textContent = message;
        const actions = document.createElement('div');
        actions.className = 'mce-dialog-actions';
        const okBtn = document.createElement('button');
        okBtn.type = 'submit';
        okBtn.value = 'ok';
        okBtn.className = 'mce-dialog-ok';
        okBtn.textContent = ok;
        if (!alert) {
            const cancelBtn = document.createElement('button');
            cancelBtn.type = 'submit';
            cancelBtn.value = 'cancel';
            cancelBtn.className = 'mce-dialog-cancel';
            cancelBtn.textContent = cancel;
            actions.append(cancelBtn);
        }
        actions.append(okBtn);
        box.append(text, actions);
        dialog.append(box);

        const previous = document.activeElement;
        let done = false;
        const finish = (value) => {
            if (done) return;
            done = true;
            dialog.remove();
            if (previous && typeof previous.focus === 'function') previous.focus({ preventScroll: true });
            resolve(value);
        };
        dialog.addEventListener('close', () => finish(dialog.returnValue === 'ok' || (alert && dialog.returnValue !== 'cancel')));
        // Bấm ra ngoài hộp thoại = huỷ.
        dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close('cancel'); });
        document.body.append(dialog);
        if (typeof dialog.showModal === 'function') {
            dialog.showModal();
            (alert ? okBtn : actions.firstElementChild).focus();
        } else {
            // Trình duyệt rất cũ không có <dialog>: dùng hộp thoại mặc định.
            dialog.remove();
            done = true;
            resolve(alert ? (window.alert(message), true) : window.confirm(message));
        }
    });

    window.mceConfirm = (message, options) => open(message, options);
    window.mceAlert = (message, options = {}) => open(message, { ok: 'Đã hiểu', ...options, alert: true });
})();
