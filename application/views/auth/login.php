<?php
declare(strict_types=1);

$currentPath = '/login';
$title = $result['title'].' | Một Chút English';
$description = '';
$authErrors = $result['authErrors'];
require APP_PATH.'/views/spage/header.php';
?>
<main class="page-width catalog-login" id="main-content" tabindex="-1">
    <?php require __DIR__.'/index.php'; ?>
</main>
<?php require APP_PATH.'/views/spage/footer.php'; ?>
