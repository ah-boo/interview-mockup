// 목업에 들어 있는 CSS 클래스인지 확인한다. 목업은 미리 빌드된 CSS만 쓰므로 없는 클래스는 적용되지 않는다.
// 사용: node tools/csscheck.js "grid gap-2 sm:grid-cols-3 max-w-xs"
const fs=require('fs'),path=require('path');
const file=process.argv[3]||path.join(__dirname,'..','interview-mockup-2026-w53.html');
if(!process.argv[2]){console.error('사용: node tools/csscheck.js "<클래스들>" [목업 HTML]');process.exit(1)}
const full=fs.readFileSync(file,'utf8');
const css=full.slice(full.indexOf('<style'));
const BS=String.fromCharCode(92);
const esc=c=>c.replace(/[^a-zA-Z0-9_-]/g,m=>BS+m);
const miss=[],ok=[];
for(const c of process.argv[2].split(/\s+/).filter(Boolean)){const k='.'+esc(c);(['{',':',' ',',','>'].some(x=>css.includes(k+x))?ok:miss).push(c)}
console.log('없음: '+(miss.join(' ')||'(없음)'));
console.log('있음: '+ok.length+'개');
if(miss.length)process.exit(2);
