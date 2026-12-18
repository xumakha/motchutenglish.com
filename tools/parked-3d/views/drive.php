<?php
declare(strict_types=1);
// Lái Xe Tiếng Anh: thị trấn 3D, nghe chỉ đường bằng tiếng Anh rồi lái taxi đưa khách tới đúng nơi.
// Toàn bộ nội dung (cụm từ, màn chơi, thị trấn) nằm trong assets/spage/games/drive.js; three.js chỉ tải khi bấm chơi.
?>
<section class="library-interaction drive-game" id="choi-lai-xe" aria-labelledby="drive-heading" data-drive hidden>
    <h2 id="drive-heading">Chơi Lái Xe Tiếng Anh</h2>

    <div class="drive-screen" data-screen="intro">
        <div class="drive-intro">
            <div class="drive-intro-main">
                <p class="drive-intro-lead">Bạn là tài xế taxi <span aria-hidden="true">🚕</span> trong một thị trấn 3D. Khách lên xe và chỉ đường <b>bằng tiếng Anh</b>, bạn lái theo.</p>
                <p class="drive-progress" data-progress></p>
                <button class="drive-btn big" type="button" data-continue>▶ Chơi ngay</button>
                <p class="drive-nogl" data-nogl hidden>Máy hoặc trình duyệt này chưa chạy được đồ hoạ 3D (WebGL). Bạn vẫn học được thẻ cụm từ và làm câu đố của từng màn.</p>
            </div>
            <ol class="drive-levels" data-levels aria-label="Chọn màn chơi"></ol>
        </div>
        <ul class="drive-rules">
            <li><span aria-hidden="true">⬅️⬆️➡️</span> Xe tự chạy. Trước mỗi ngã tư, chọn <b lang="en">Turn left</b>, <b lang="en">Go straight on</b> hay <b lang="en">Turn right</b> (phím mũi tên).</li>
            <li><span aria-hidden="true">✋</span> Đèn đỏ hay biển STOP thì bấm <b lang="en">Stop</b> (phím cách) trước vạch dừng.</li>
            <li><span aria-hidden="true">🔄</span> Ở vòng xuyến, đếm lối ra rồi bấm <b>Ra ở lối này</b> đúng lúc.</li>
            <li><span aria-hidden="true">🏠</span> Tới nơi, chạm đúng toà nhà khách cần đến (hoặc phím số 1–6).</li>
        </ul>
    </div>

    <div class="drive-screen" data-screen="cards" hidden>
        <p class="drive-kicker" data-cards-kicker></p>
        <p class="drive-cards-title" data-cards-title></p>
        <div class="drive-card" data-card>
            <p class="drive-card-icon" data-card-icon aria-hidden="true"></p>
            <p class="drive-card-en">
                <span lang="en" data-card-en></span>
                <button class="drive-speak" type="button" data-card-speak aria-label="Nghe phát âm">🔊</button>
            </p>
            <p class="drive-card-vi" lang="vi" data-card-vi></p>
            <p class="drive-card-tip" data-card-tip></p>
        </div>
        <div class="drive-quiz" data-quiz hidden>
            <p class="drive-quiz-label" data-quiz-label></p>
            <p class="drive-quiz-q"><span lang="en" data-quiz-q></span>
                <button class="drive-speak" type="button" data-quiz-speak aria-label="Nghe câu tiếng Anh">🔊</button></p>
            <ol class="drive-quiz-options" data-quiz-options></ol>
            <p class="drive-quiz-feedback" data-quiz-feedback aria-live="polite"></p>
        </div>
        <p class="drive-card-count" data-card-count></p>
        <div class="drive-card-actions">
            <button class="drive-btn ghost" type="button" data-card-prev>← Thẻ trước</button>
            <button class="drive-btn" type="button" data-card-next>Thẻ tiếp →</button>
        </div>
        <button class="drive-link" type="button" data-card-skip>Bỏ qua, vào lái luôn</button>
    </div>

    <div class="drive-screen" data-screen="play" hidden>
        <div class="drive-layout">
            <div class="drive-stage" data-stage>
                <div class="drive-view" data-view>
                    <canvas class="drive-canvas" data-canvas aria-label="Thị trấn 3D, xe taxi của bạn đang chạy"></canvas>
                    <div class="drive-tags" data-tags></div>
                    <div class="drive-hud">
                        <p class="drive-chip" data-hud-level></p>
                        <p class="drive-chip" data-hud-mistakes></p>
                        <button class="drive-tool" type="button" data-fullscreen aria-label="Toàn màn hình" title="Toàn màn hình">⛶</button>
                    </div>
                    <p class="drive-signal" data-signal hidden></p>
                    <p class="drive-toast" data-toast hidden></p>
                    <div class="drive-overlay soft" data-loading hidden><p class="drive-loading"><span aria-hidden="true">🏗️</span> Đang dựng thị trấn…</p></div>
                </div>
                <div class="drive-bar">
                    <div class="drive-now" data-now>
                        <p class="drive-now-label" data-now-label>Khách nói</p>
                        <p class="drive-now-en"><span lang="en" data-now-en></span>
                            <button class="drive-speak small" type="button" data-now-speak aria-label="Nghe câu chỉ đường">🔊</button></p>
                        <p class="drive-now-vi" lang="vi" data-now-vi hidden></p>
                    </div>
                    <div class="drive-controls" data-controls>
                        <div class="drive-pad" data-pad="turn">
                            <button class="drive-key" type="button" data-move="L" aria-label="Turn left, rẽ trái"><span aria-hidden="true">⬅</span><small lang="en">Turn left</small></button>
                            <button class="drive-key" type="button" data-move="S" aria-label="Go straight on, đi thẳng"><span aria-hidden="true">⬆</span><small lang="en">Straight on</small></button>
                            <button class="drive-key" type="button" data-move="R" aria-label="Turn right, rẽ phải"><span aria-hidden="true">➡</span><small lang="en">Turn right</small></button>
                            <button class="drive-key stop" type="button" data-stop aria-label="Stop, dừng xe"><span aria-hidden="true">✋</span><small lang="en">Stop</small></button>
                        </div>
                        <div class="drive-pad" data-pad="ring" hidden>
                            <button class="drive-key wide" type="button" data-ring="go" aria-label="Đi tiếp trong vòng xuyến"><span aria-hidden="true">⟲</span><small>Đi tiếp vòng</small></button>
                            <button class="drive-key wide exit" type="button" data-ring="exit" aria-label="Ra ở lối ra sắp tới"><span aria-hidden="true">↱</span><small>Ra ở lối này</small></button>
                        </div>
                        <div class="drive-pad" data-pad="pick" hidden>
                            <p class="drive-pick-hint">Khách xuống ở đâu? Chạm <b>số</b> trên toà nhà đúng (phím 1–6).</p>
                        </div>
                        <div class="drive-pad" data-pad="go" hidden>
                            <button class="drive-key wide go" type="button" data-go><span aria-hidden="true">▶</span><small>Xuất phát!</small></button>
                        </div>
                    </div>
                </div>
                <div class="drive-overlay" data-overlay hidden>
                    <div class="drive-dialog" role="alertdialog" aria-labelledby="drive-dialog-title" aria-describedby="drive-dialog-body">
                        <p class="drive-dialog-title" id="drive-dialog-title"><span data-dialog-emoji aria-hidden="true"></span> <span data-dialog-title></span></p>
                        <div class="drive-dialog-body" id="drive-dialog-body" data-dialog-body></div>
                        <button class="drive-btn" type="button" data-dialog-ok>↺ Thử lại</button>
                    </div>
                </div>
            </div>
            <aside class="drive-panel" aria-label="Lời chỉ đường của khách">
                <div class="drive-passenger">
                    <p class="drive-avatar" data-avatar aria-hidden="true"></p>
                    <div class="drive-passenger-text">
                        <p class="drive-pname" data-pname></p>
                        <p class="drive-request"><span lang="en" data-request></span>
                            <button class="drive-speak small" type="button" data-speak-all aria-label="Nghe lại toàn bộ lời chỉ đường">🔊</button></p>
                        <p class="drive-request-vi" lang="vi" data-request-vi hidden></p>
                    </div>
                </div>
                <ol class="drive-steps" data-steps aria-label="Các bước chỉ đường"></ol>
                <p class="drive-place" data-place hidden></p>
                <div class="drive-panel-actions">
                    <button class="drive-btn ghost small" type="button" data-toggle-vi aria-pressed="false">💬 Hiện tiếng Việt</button>
                    <button class="drive-btn ghost small" type="button" data-quit>☰ Chọn màn</button>
                </div>
                <p class="drive-keys-hint">Phím: ← ↑ → chọn hướng · Space: Stop · 1–6: chọn toà nhà</p>
            </aside>
        </div>
        <p class="sr-only" aria-live="polite" data-live></p>
    </div>

    <div class="drive-screen" data-screen="result" hidden>
        <p class="drive-result-stars" data-result-stars></p>
        <p class="drive-result-title" data-result-title></p>
        <p class="drive-result-detail" data-result-detail></p>
        <div class="drive-result-review" data-result-learned hidden>
            <p class="drive-result-sub">Cụm từ trong nhiệm vụ này:</p>
            <ul class="drive-phrase-list" data-result-phrases></ul>
        </div>
        <div class="drive-result-review warn" data-result-review hidden>
            <p class="drive-result-sub">Cần luyện thêm (sẽ được hỏi lại ở nhiệm vụ sau):</p>
            <ul class="drive-phrase-list" data-result-missed></ul>
        </div>
        <div class="drive-card-actions">
            <button class="drive-btn ghost" type="button" data-result-levels>☰ Chọn màn</button>
            <button class="drive-btn ghost" type="button" data-result-retry>↺ Chơi lại</button>
            <button class="drive-btn" type="button" data-result-next>Nhiệm vụ tiếp →</button>
        </div>
    </div>
</section>
