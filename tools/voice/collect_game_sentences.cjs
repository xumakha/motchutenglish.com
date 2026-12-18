// Liệt kê các câu/cụm từ mà trò chơi và bài kiểm tra trình độ đọc to nhưng chưa có MP3.
// Chạy: node tools/voice/collect_game_sentences.cjs C:/Users/thanh/Documents/motchutenglish-audio/lists/game-sentences.txt
// rồi: <voicestudio python> tools/voice/gen_words.py --ref ".../voice-ref/jessica.mp3" --ref-text "History is a canvas painted by countless hands before us." --words-file <danh sách>
const fs=require('fs'),vm=require('vm');const R='C:/Users/thanh/Documents/motchutenglish.com/';
const load=(f)=>{const ctx={window:{}};vm.runInNewContext(fs.readFileSync(R+f,'utf8'),ctx);return ctx.window;};
const out=new Map();const add=(t,src)=>{t=String(t||'').trim();if(!t||!/[a-z]/i.test(t))return;if(!out.has(t))out.set(t,src);};
// town
const T=load('assets/spage/games/town-data.js').MCE_TOWN_DATA;
const walk=(o,fn)=>{if(Array.isArray(o))o.forEach(x=>walk(x,fn));else if(o&&typeof o==='object'){fn(o);Object.values(o).forEach(x=>walk(x,fn));}};
walk(T,(o)=>{if(o.en&&typeof o.en==='string'){add(o.en,'town');}if(Array.isArray(o.fact))add(o.fact[0],'town');if(o.en&&o.landmarks)add(`Welcome to ${o.en}!`,'town');});
['Great job!','Well done!','Good try!'].forEach(t=>add(t,'town'));
// world
const W=load('assets/spage/games/world-data.js').MCE_WORLD_DATA;W.countries.forEach(c=>{add(c[1],'world');add(c[3],'world');});
const C=load('assets/spage/games/world-content.js').MCE_WORLD_CONTENT;
for(const v of Object.values(C)){for(const [k,arr] of Object.entries(v)){if(!Array.isArray(arr))continue;arr.forEach(it=>{if(!Array.isArray(it))return;add(it[0],'world');const s=k==='c'?it[4]:it[3];if(typeof s==='string')add(s,'world');});}}
// abc
const abc=fs.readFileSync(R+'assets/spage/games/abc.js','utf8');for(const m of abc.matchAll(/\['([A-Z])', '([^']+)'/g)){add(m[1]+'.','abc');add(m[2]+'.','abc');add(`${m[1]} is for ${m[2]}.`,'abc');add(`${m[1]} is for ${m[2]}!`,'abc');}
// math
const math=fs.readFileSync(R+'assets/spage/games/math.js','utf8');const fnSrc=math.slice(math.indexOf('function numberWords'));const body=fnSrc.slice(0,fnSrc.indexOf('\n    }\n')+6);
const pre=math.slice(0,math.indexOf('function numberWords'));const consts=[...pre.matchAll(/const (ONES|TENS|SMALL|TEENS)[^;]*;/g)].map(m=>m[0]).join('\n');
let nw;try{nw=vm.runInNewContext(consts+'\n'+body+'\nnumberWords');}catch(e){console.error('nw fail',e.message)}
if(nw)for(let i=0;i<=100;i++)add(nw(i),'math');
for(const m of math.matchAll(/\['[0-9a-f]+', '([a-z ]+)'\]/g))add(`How many ${m[1]}?`,'math');
// level test
const lt=fs.readFileSync(R+'assets/spage/library/page-kiem-tra-trinh-do-tieng-anh.js','utf8');const seg=lt.slice(lt.indexOf('/*BANK*/')+8,lt.indexOf('/*END*/'));
const D=vm.runInNewContext('const G="",HEARD="",MEANT="";('+seg+')');for(const d of Object.values(D))d.l.forEach(x=>add(x[0],'level-test'));
const slug=t=>t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const idx=new Set(JSON.parse(fs.readFileSync(R+'assets/audio/words/index.json','utf8')).words);
const have=new Set(fs.readdirSync('C:/Users/thanh/Documents/motchutenglish-audio/words').map(f=>f.replace(/\.mp3$/,'')));
const need=new Map();for(const [t,src] of out){const s=slug(t);if(!s||idx.has(s)||have.has(s)||need.has(s))continue;need.set(s,[t,src]);}
const by={};for(const [,[t,src]] of need)by[src]=(by[src]||0)+1;
console.log('total texts',out.size,'missing',need.size,JSON.stringify(by));
fs.writeFileSync(process.argv[2],[...need.values()].map(x=>x[0]).join('\n')+'\n');
console.log([...need.values()].filter(x=>x[1]!=='world').slice(0,25).map(x=>x[0]).join(' | '));
