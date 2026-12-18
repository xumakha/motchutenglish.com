<?php
declare(strict_types=1);
function render_page(array $result, string $page): void
{
    if (!empty($result['standalone'])) {
        require APP_PATH.'/views/'.$result['view'].'.php';
        return;
    }
    $data = Course_model::catalog();
    $courses = $data['courses'];
    $listening = $data['listening'];
    $parts = explode('/', $page);
    extract($result, EXTR_SKIP);
    $layout = $parts[0] === 'admin' ? 'admin' : 'layouts';
    require APP_PATH.'/views/'.$layout.'/header.php';
    require APP_PATH.'/views/'.$result['view'].'.php';
    require APP_PATH.'/views/'.$layout.'/footer.php';
}
