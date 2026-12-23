<?php
if ($page === 'account' && current_user()): $user = current_user();
    heading('Chào '.$user['name'].'!', 'Chào mừng bạn đến với Một chút English.', 'TÀI KHOẢN CỦA BẠN'); ?>
    <section class="panel narrow"><h2>Thông tin tài khoản</h2><p>Tên: <?=h($user['name'])?></p><p>Email: <?=h($user['email'])?></p><p class="muted">Bài học mới được đồng bộ cùng tài khoản. Các bài học thử cũ vẫn lưu trên trình duyệt.</p><?php linkTo('hoc', 'Đến trang học →'); ?></section>
<?php else:
    $register = $page === 'register';
    heading($register ? 'Tạo tài khoản của bạn.' : 'Chào mừng bạn trở lại.', 'Học nhẹ nhàng, tiến bộ mỗi ngày.', $register ? 'ĐĂNG KÝ' : 'ĐĂNG NHẬP'); ?>
    <section class="panel narrow auth-panel">
    <?php if ($authErrors): ?><div class="feedback retry" role="alert" id="form-error" tabindex="-1"><?php foreach ($authErrors as $error): ?><p><?=h($error)?></p><?php endforeach ?></div><?php $failedForm=['_formAction'=>$page,'name'=>post_value('name'),'email'=>post_value('email')];$fieldErrors=$GLOBALS['auth_field_errors']??[];require APP_PATH.'/views/product/form-error-state.php';endif ?>
    <?php if ($page !== 'logout'): ?>
    <form method="post" action="<?=h(url($page))?>" class="auth-form">
        <input type="hidden" name="csrf" value="<?=h($_SESSION['csrf'])?>">
        <?php if (($authNext = auth_next_path()) !== '/tai-khoan/hom-nay'): ?><input type="hidden" name="next" value="<?=h($authNext)?>"><?php endif ?>
        <?php if ($register): ?><label for="name">Tên của bạn</label><input id="name" name="name" autocomplete="name" maxlength="100" required value="<?=h(post_value('name'))?>"><?php endif ?>
        <label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" maxlength="254" required value="<?=h(post_value('email'))?>">
        <div class="auth-label-row"><label for="password">Mật khẩu</label><?php if (!$register): ?><a class="auth-forgot" href="/quen-mat-khau">Quên mật khẩu?</a><?php endif ?></div><input id="password" name="password" type="password" autocomplete="<?=$register?'new-password':'current-password'?>" <?=$register?'minlength="8"':''?> required aria-describedby="password-hint">
        <span id="password-hint" class="muted small"><?=$register?'Ít nhất 8 ký tự, tối đa 72 byte (khoảng 72 ký tự tiếng Anh).':'Nhập mật khẩu tài khoản của bạn.'?></span>
        <?php if ($register): ?><label for="password_confirm">Nhập lại mật khẩu</label><input id="password_confirm" name="password_confirm" type="password" autocomplete="new-password" minlength="8" required><?php endif ?>
        <?php if ($register): ?>
        <label for="level">Trình độ tiếng Anh hiện tại</label>
        <select id="level" name="level" required aria-describedby="level-hint">
            <option value="">Chọn trình độ của bạn</option>
            <option value="test" <?=post_value('level') === 'test' ? 'selected' : ''?>>Chưa rõ – Làm bài kiểm tra đầu vào</option>
            <?php foreach (Home::LEVELS as $code => $label): ?>
            <option value="<?=h($code)?>" <?=post_value('level') === $code ? 'selected' : ''?>><?=h($code.' – '.$label)?></option>
            <?php endforeach ?>
        </select>
        <span id="level-hint" class="muted small">Nếu chọn “Chưa rõ”, bạn sẽ làm bài kiểm tra 5–12 phút sau khi tạo tài khoản. Kết quả được lưu vào hồ sơ.</span>
        <?php endif ?>
        <button class="button auth-submit" type="submit"><?=$register?'Tạo tài khoản':'Đăng nhập'?></button>
    </form>
    <div class="auth-divider" aria-hidden="true"><span>hoặc</span></div>
    <p class="auth-switch"><?=$register?'Đã có tài khoản?':'Chưa có tài khoản?'?> <a href="<?=h(url($register?'login':'register').(auth_next_path() !== '/tai-khoan/hom-nay' ? '?next='.rawurlencode(auth_next_path()) : ''))?>"><?=$register?'Đăng nhập':'Tạo tài khoản miễn phí'?></a></p>
    <?php endif ?>
    </section>
<?php endif ?>

