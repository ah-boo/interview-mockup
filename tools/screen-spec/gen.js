const fs=require('fs');
// 페이지 안에서 쓰는 도우미: 글자로 요소 찾기, 사각형 돌려주기
const H=`const R=e=>{if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(Math.round)};
const T=(sel,txt,root)=>[...(root||document).querySelectorAll(sel)].find(e=>e.offsetParent!==null&&(txt instanceof RegExp?txt.test(e.innerText||e.placeholder||''):(e.innerText||'').trim()===txt));
const L=(txt,root)=>{const l=T('label',txt,root)||[...(root||document).querySelectorAll('label')].find(e=>(e.innerText||'').startsWith(txt));return l?l.parentElement:null};`;
const list=`(()=>{${H}const tr=document.querySelector('main tbody tr');const td=[...tr.children];const m=document.querySelector('main');
return {t:R(document.querySelector('main h1').parentElement),add:R(T('button','에이전트 등록')),search:R(document.querySelector('main input')),tabs:R(T('button','전체').parentElement),cnt:R([...m.querySelectorAll('*')].find(e=>e.children.length===0&&/^[0-9]+개$/.test((e.textContent||"").trim()))),
c1:R(td[0]),c2:R(td[1]),c3:R(td[2]),c4:R(td[3]),c5:R(td[4]),c6:R(td[5]),c7:R(td[6]),foot:R([...m.querySelectorAll('*')].find(e=>e.children.length===0&&/^에이전트를 누르면/.test((e.textContent||"").trim())))}})()`;
const reg=`(()=>{${H}const m=document.querySelector('main');const card=T('h2','등록하면').closest('section,div.card,[class*=rounded]');
return {back:R(T('button','에이전트 관리')),t:R(m.querySelector('h1').parentElement),btn:R(T('button','등록').parentElement),f1:R(L('에이전트 이름')),f2:R(L('설명')),f3:R(L('처음 설정')),f4:R(L('추천 페르소나')),side:R(card),box:R([...card.querySelectorAll('div')].find(e=>/^질문 준비/.test((e.textContent||"").trim())&&e.className.includes('bg-')))}})()`;
const open=`(()=>{const t=[...document.querySelectorAll('main li, main [class*=cursor-pointer]')].find(e=>/대상 조건/.test(e.innerText));t.click();return 1})()`;
// 팝업 안 스크롤을 풀어 끝까지 보이게
const unclip=`(()=>{const d=T0();[d,...d.querySelectorAll('*')].forEach(e=>{const s=getComputedStyle(e);if(s.overflowY==='auto'||s.overflowY==='scroll'){e.style.overflow='visible';e.style.maxHeight='none'}if(s.maxHeight!=='none')e.style.maxHeight='none'});let p=d.parentElement;while(p&&p!==document.body){const s=getComputedStyle(p);if(s.position==='fixed'){p.style.overflowY='auto';p.style.alignItems='flex-start'}p=p.parentElement}return 1;function T0(){return (h=>{let p=h,b=h;while(p.parentElement&&p.parentElement.getBoundingClientRect().width<=1100){p=p.parentElement;b=p}return b})([...document.querySelectorAll('h2')].find(e=>/^질문 유형 수정/.test(e.innerText)))}})()`;
const qt=`(()=>{${H}const d=(h=>{let p=h,b=h;while(p.parentElement&&p.parentElement.getBoundingClientRect().width<=1100){p=p.parentElement;b=p}return b})(T('h2',/^질문 유형 수정/));
return {modal:R(d),t:R(T('h2',/^질문 유형 수정/,d)),f1:R(L('질문 유형 이름',d)),f2:R(L('설명',d)),f3:R(L('질문 생성 기준',d)),join:R(T('button','모두 만족',d).parentElement),cond:R(T('div',/^대상 조건 1/,d)&&[...d.querySelectorAll('div')].filter(e=>/^대상 조건 1/.test((e.textContent||"").trim())).pop().parentElement),addc:R(T('button',/대상 조건 추가/,d)),f5:R(L('질문 예시',d)),f6:R(L('대체 질문',d)),f7:R(L('금지 질문',d)),use:R([...d.querySelectorAll('*')].filter(e=>e.children.length===0&&/이 질문 유형 사용/.test(e.innerText)).pop()),side:R(T('h2','질문을 만드는 조건',d).parentElement.parentElement),del:R(T('button','지우기',d)),save:R(T('button','저장',d).parentElement)}})()`;
fs.writeFileSync('plan.json',JSON.stringify({file:"C:/dev/interview/interview-mockup-2026-w53.html",width:1440,steps:[
{hash:"#/login",wait:600},{login:"김서연",name:"l",js:"1"},
{hash:"#/agent",wait:1200,name:"R-list",js:list,shot:"s-list"},
{hash:"#/agent/types/new",wait:1200,name:"R-reg",js:reg,shot:"s-reg"},
{hash:"#/agent/types/AG-01",wait:1500,name:"o",js:open},
{name:"u",wait:600,js:unclip},
{name:"R-qt",wait:400,js:qt,shot:"s-qt"}]}));
