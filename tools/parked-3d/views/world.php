<?php
declare(strict_types=1);
// Vòng quanh thế giới: quả địa cầu 3D, chọn nước, máy bay bay tới, học tên nước, cờ, thủ đô… bằng tiếng Anh.
// Dữ liệu (195 nước, bản đồ, bài học) nằm trong assets/spage/games/world-data.js, world-content.js; cờ trong world-flags.webp.
// Tất cả được tải khi bấm bắt đầu, cùng với three.js.
?>
<section class="library-interaction world-game" id="choi-vong-quanh-the-gioi" aria-labelledby="world-heading" data-world hidden>
    <h2 id="world-heading">Chơi Vòng quanh thế giới</h2>

    <div class="world-intro" data-screen="intro">
        <div class="world-intro-art" aria-hidden="true">
            <span class="world-intro-orbit"><span class="world-intro-plane">✈️</span></span>
            <span class="world-intro-globe">🌏</span>
        </div>
        <div class="world-intro-text">
            <p class="world-intro-lead">Bay vòng quanh <b>195 quốc gia</b> trên quả địa cầu 3D và học tiếng Anh ở mỗi điểm dừng.</p>
            <ol class="world-steps">
                <li><span aria-hidden="true">🌍</span> Xoay địa cầu, chọn một nước</li>
                <li><span aria-hidden="true">✈️</span> Máy bay đưa bạn tới đó</li>
                <li><span aria-hidden="true">🛂</span> Học xong, nhận dấu hộ chiếu</li>
            </ol>
            <p class="world-progress-line" data-intro-progress></p>
            <button class="button world-start" type="button" data-start>✈️ Bắt đầu hành trình</button>
        </div>
    </div>

    <div class="world-play" data-screen="play" hidden>
        <div class="world-top">
            <p class="world-top-progress"><span><span aria-hidden="true">🛂</span> <b data-stamp-count>0</b>/195 nước</span> <span class="world-top-stars"><span aria-hidden="true">⭐</span> <b data-star-count>0</b> sao</span></p>
            <div class="world-top-tools">
                <button class="world-tool" type="button" data-open-passport><span aria-hidden="true">🛂</span> Hộ chiếu</button>
                <button class="world-tool world-tool-icon" type="button" data-fullscreen aria-label="Toàn màn hình" title="Toàn màn hình">⛶</button>
            </div>
        </div>
        <div class="world-layout">
            <div class="world-stage" data-stage>
                <canvas class="world-canvas" data-canvas tabindex="0" aria-label="Quả địa cầu 3D. Kéo để xoay, chụm hai ngón hoặc lăn chuột để phóng to, chạm vào một nước để chọn. Bàn phím: phím mũi tên để xoay, phím cộng trừ để phóng to."></canvas>
                <div class="world-labels" data-labels aria-hidden="true"></div>
                <p class="world-hint" data-hint hidden></p>
                <div class="world-zoom" role="group" aria-label="Điều khiển quả địa cầu">
                    <button type="button" data-zoom="in" aria-label="Phóng to" title="Phóng to">+</button>
                    <button type="button" data-zoom="out" aria-label="Thu nhỏ" title="Thu nhỏ">−</button>
                    <button type="button" data-zoom="home" aria-label="Quay về chỗ máy bay" title="Quay về chỗ máy bay">✈</button>
                </div>
                <p class="world-loading" data-loading><span class="world-loading-globe" aria-hidden="true">🌏</span> Đang mở quả địa cầu…</p>
                <p class="world-fallback" data-fallback hidden>Trình duyệt này chưa hiển thị được hình 3D nên quả địa cầu tạm ẩn. Bạn vẫn học đầy đủ bằng danh sách các nước (bài “chạm trên quả địa cầu” được thay bằng câu hỏi khác).</p>
            </div>
            <div class="world-panel" data-panel></div>
        </div>
        <div class="world-passport" data-passport role="dialog" aria-modal="true" aria-labelledby="world-passport-title" hidden>
            <div class="world-passport-book">
                <div class="world-passport-head">
                    <p class="world-passport-title" id="world-passport-title"><span aria-hidden="true">🛂</span> Hộ chiếu của bạn</p>
                    <button class="world-tool world-tool-icon" type="button" data-close-passport aria-label="Đóng hộ chiếu">✕</button>
                </div>
                <p class="world-passport-sum" data-passport-sum></p>
                <ol class="world-stamps" data-stamps></ol>
            </div>
        </div>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>
</section>
