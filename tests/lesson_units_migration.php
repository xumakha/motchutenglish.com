<?php
declare(strict_types=1);
// Creates and retains its own fixture database; never connects to the configured application DB.
if (PHP_SAPI !== 'cli') exit(1);
require dirname(__DIR__).'/application/core/bootstrap.php';
$c=app_config();
if (!in_array($c['db_host']??'', ['127.0.0.1','localhost'],true)) throw new RuntimeException('Local database host required');
$p=new PDO('mysql:host='.$c['db_host'].';port='.($c['db_port']??3306).';charset=utf8mb4',$c['db_user'],$c['db_password']??'',[PDO::ATTR_ERRMODE=>PDO::ERRMODE_EXCEPTION]);
$name='mce_membership_test_'.bin2hex(random_bytes(6));
$p->exec('CREATE DATABASE `'.$name.'` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci');
$p->exec('USE `'.$name.'`');
foreach (['schema.sql','product.sql'] as $file) foreach(explode(';',file_get_contents(dirname(__DIR__).'/database/'.$file)) as $sql) if(trim($sql)!=='')$p->exec($sql);
$p->exec("INSERT INTO mce_paths(id,slug,title,description,objectives,prerequisites) VALUES(1,'fixture','Fixture','','','')");
$p->exec("INSERT INTO mce_units(id,path_id,title,objectives,sort_order) VALUES(1,1,'One','',0),(2,1,'Two','',1)");
$p->exec("INSERT INTO mce_lessons(id,unit_id,slug,sort_order,required) VALUES(1,1,'first',7,0),(2,1,'second',7,1)");
$before=$p->query('SELECT * FROM mce_lessons ORDER BY id')->fetchAll(PDO::FETCH_ASSOC);
$run=require dirname(__DIR__).'/database/migrations/20261022_lesson_units.php';
function verify(bool $ok,string $message): void {if(!$ok)throw new RuntimeException($message);}
$run($p);
verify((int)$p->query('SELECT COUNT(*) FROM mce_lesson_units')->fetchColumn()===2,'Backfill count');
verify((int)$p->query('SELECT required FROM mce_lesson_units WHERE lesson_id=1')->fetchColumn()===0,'Optional flag retained');
verify((int)$p->query('SELECT sort_order FROM mce_lesson_units WHERE lesson_id=1')->fetchColumn()===7,'Order retained');
$p->exec('INSERT INTO mce_lesson_units VALUES(2,1,3,1)');
$p->exec('UPDATE mce_lesson_units SET sort_order=9 WHERE unit_id=1 AND lesson_id=1');
$run($p);
verify((int)$p->query('SELECT COUNT(*) FROM mce_lesson_units')->fetchColumn()===3,'Repeat and shared membership');
verify((int)$p->query('SELECT sort_order FROM mce_lesson_units WHERE unit_id=1 AND lesson_id=1')->fetchColumn()===9,'Retry preserves membership');
verify($before===$p->query('SELECT * FROM mce_lessons ORDER BY id')->fetchAll(PDO::FETCH_ASSOC),'Source unchanged');
foreach(['INSERT INTO mce_lesson_units VALUES(999,1,0,1)','INSERT INTO mce_lesson_units VALUES(1,999,0,1)','DELETE FROM mce_units WHERE id=2'] as $sql){
    try{$p->exec($sql);throw new RuntimeException('Expected FK rejection');}catch(PDOException $e){verify(in_array((int)($e->errorInfo[1]??0),[1451,1452],true),'Unexpected SQL error');}
}
$p->exec('SET FOREIGN_KEY_CHECKS=0');
$p->exec("INSERT INTO mce_lessons(id,unit_id,slug) VALUES(3,999,'orphan')");
$p->exec('SET FOREIGN_KEY_CHECKS=1');
try{$run($p);throw new LogicException('Expected orphan rejection');}catch(RuntimeException $e){verify($e->getMessage()==='Repair lesson unit references before membership migration','Unexpected migration error');}
verify((int)$p->query('SELECT COUNT(*) FROM mce_lesson_units')->fetchColumn()===3,'Orphan failure leaves memberships unchanged');
echo "PASS: backfill, repeat, shared membership, source preservation, FK and orphan rejection. Fixture retained: $name\n";
