<?php
declare(strict_types=1);
// Phố Tiếng Anh: bản đồ 3D Việt Nam (34 tỉnh thành, quần đảo Hoàng Sa, Trường Sa), chạy xe máy và làm nhiệm vụ tiếng Anh.
// Toàn bộ hoạt động nằm ở assets/spage/games/town.js; dữ liệu ở town-data.js, mô hình 3D ở town-models.js.
?>
<section class="library-interaction town-game" id="choi-pho-tieng-anh" aria-label="Trò chơi Phố Tiếng Anh" data-town hidden>
    <div data-screen="intro">
        <div class="town-intro">
            <div class="town-intro-map" data-intro-map aria-hidden="true"></div>
            <div class="town-intro-text">
                <p class="town-intro-lead">🛵 Chạy xe máy đi khắp <b>34 tỉnh thành</b> Việt Nam, học tiếng Anh ở từng nơi.</p>
                <ul class="town-rules">
                    <li>Xuất phát từ <b>Hà Nội</b>. Mỗi tỉnh có nơi nổi tiếng dựng 3D kèm bảng tên Anh – Việt.</li>
                    <li>Đến nơi: lật <b>4 thẻ từ</b>, rồi trả lời <b>3 câu hỏi</b> của hướng dẫn viên: chọn nghĩa, nghe chọn từ, xếp chữ.</li>
                    <li>Xong nhiệm vụ được tới <b>3 sao</b> và mở đường sang các tỉnh bên cạnh. Câu sai sẽ được hỏi lại theo cách khác.</li>
                    <li>Máy tính: phím mũi tên để chọn hướng, <kbd>M</kbd> xem toàn bản đồ. Điện thoại: chạm nút tên tỉnh hoặc chạm ghim trên bản đồ.</li>
                </ul>
                <p class="town-intro-progress" data-intro-progress>Đang tải bản đồ…</p>
                <div class="town-intro-actions">
                    <button class="button" type="button" data-start>🛵 Lên xe xuất phát</button>
                    <button class="button secondary" type="button" data-reset hidden>↺ Đi lại từ đầu</button>
                </div>
            </div>
        </div>
    </div>

    <div data-screen="play" hidden>
        <div class="town-stage" data-stage tabindex="-1">
            <div class="town-view" data-view>
                <canvas class="town-canvas" data-canvas tabindex="0" aria-label="Bản đồ 3D Việt Nam. Dùng phím mũi tên để chạy xe tới tỉnh bên cạnh, phím M để xem toàn bản đồ."></canvas>
                <p class="town-loading" data-loading hidden><span class="town-loading-bike" aria-hidden="true">🛵</span> Đang dựng bản đồ 3D…</p>
                <p class="town-fallback" data-fallback hidden></p>
                <div class="town-hud">
                    <p class="town-chip town-place" data-place></p>
                    <div class="town-hud-right">
                        <p class="town-chip town-progress" data-progress></p>
                        <div class="town-tools">
                            <button class="town-tool" type="button" data-map aria-pressed="false" aria-label="Xem toàn bản đồ Việt Nam" title="Xem toàn bản đồ">🗺️</button>
                            <button class="town-tool" type="button" data-zoom-in aria-label="Phóng to" title="Phóng to">＋</button>
                            <button class="town-tool" type="button" data-zoom-out aria-label="Thu nhỏ" title="Thu nhỏ">－</button>
                            <button class="town-tool" type="button" data-fullscreen aria-label="Toàn màn hình" title="Toàn màn hình">⛶</button>
                        </div>
                    </div>
                </div>
                <button class="town-recenter" type="button" data-recenter hidden>📍 Về chỗ xe máy</button>
                <p class="town-toast" data-toast hidden></p>
            </div>
            <div class="town-travel" data-travel></div>
            <div class="town-panel" data-panel hidden>
                <div class="town-card" data-card role="dialog" aria-label="Nhiệm vụ tiếng Anh"></div>
            </div>
        </div>
        <div class="town-book">
            <p class="town-book-title">📒 Sổ hành trình · <span data-book-count></span></p>
            <ol class="town-book-list" data-book aria-label="34 tỉnh thành và 2 quần đảo"></ol>
        </div>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>
</section>
