<?php if(!empty($paging)):
$query=$root==='so-tu-vung'?['q'=>is_string($_GET['q']??null)?mb_substr($_GET['q'],0,100):'','filter'=>$wordFilter??'all']:['manage'=>1];
$pageUrl=fn($n)=>'/'.$root.'?'.http_build_query($query+['page'=>$n]);
?>
<p class="pager-total"><?=h($paging['total'])?> mục</p>
<?=pagination_html((int)$paging['page'],(int)$paging['pages'],$pageUrl)?>
<?php endif ?>
