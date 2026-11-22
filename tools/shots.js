// 헤드리스 Edge로 목업 화면을 조작하고 PNG로 저장한다.
// 사용: node tools/shots.js <계획.json> <출력 폴더>
//
// 계획 파일 형식
//   { "file": "목업 HTML 경로(생략하면 저장소의 목업)", "width": 1440,
//     "steps": [ { "login": "김서연", "hash": "#/question-types", "wait": 1000,
//                  "js": "브라우저에서 실행할 식(결과는 로그에 찍힘)", "shot": "저장할 파일 이름" } ] }
//   - login : 로그인 화면에서 이 이름이 들어간 계정으로 들어간다 (저장된 상태는 모두 지운다)
//   - hash  : 이동할 화면
//   - js    : 화면을 조작하거나 값을 읽는 식. 예외가 나면 전체가 실패한다
//   - shot  : 화면 전체(안쪽 스크롤 포함)를 PNG로 저장
//   - base  : 이미 떠 있는 서버를 쓸 때만 지정. 없으면 이 스크립트가 직접 파일을 서비스한다
const fs=require('fs'),path=require('path'),os=require('os'),http=require('http'),{spawn}=require('child_process');
if(process.argv.length<4){console.error('사용: node tools/shots.js <계획.json> <출력 폴더>');process.exit(1)}
const plan=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));const out=process.argv[3];
fs.mkdirSync(out,{recursive:true});
const EDGE=['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>fs.existsSync(p));
if(!EDGE)throw new Error('브라우저 없음');
const FILE=path.resolve(plan.file||path.join(__dirname,'..','interview-mockup-2026-w53.html'));
const PORT=9333,prof=path.join(os.tmpdir(),'interview-mockup-edge-prof');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// 지난 실행에서 남은 캡처용 브라우저가 있으면 새 실행이 거기에 붙어 끝나지 않는다. 이 도구의 전용 프로필을 쓰는 브라우저만 골라 닫는다.
const killLeftover=()=>{try{require("child_process").spawnSync("powershell",["-NoProfile","-Command","Get-CimInstance Win32_Process -Filter \"Name='msedge.exe' or Name='chrome.exe'\" | Where-Object { $_.CommandLine -like '*interview-mockup-edge-prof*' } | ForEach-Object { try { Stop-Process -Id $_.ProcessId -Force -ErrorAction Stop } catch {} }"],{stdio:"ignore"})}catch(e){}};
killLeftover();
(async()=>{
  let server=null,base=plan.base;
  if(!base){
    if(!fs.existsSync(FILE))throw new Error('목업 파일 없음: '+FILE);
    server=http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.setHeader('cache-control','no-store');fs.createReadStream(FILE).pipe(r)});
    await new Promise(r=>server.listen(0,'127.0.0.1',r));
    base='http://127.0.0.1:'+server.address().port+'/';
  }
  const proc=spawn(EDGE,['--headless=new','--remote-debugging-port='+PORT,'--user-data-dir='+prof,'--no-first-run','--disable-gpu','--hide-scrollbars','--window-size='+(plan.width||1440)+',900','about:blank'],{stdio:'ignore'});
  let ws,failed=false;const log=[];
  try{
    let target;
    for(let i=0;i<40&&!target;i++){await sleep(300);try{const l=await (await fetch('http://127.0.0.1:'+PORT+'/json/list')).json();target=l.find(t=>t.type==='page')}catch(e){}}
    if(!target)throw new Error('디버그 포트 연결 실패');
    ws=new WebSocket(target.webSocketDebuggerUrl);
    await new Promise((r,j)=>{ws.onopen=r;ws.onerror=j});
    let seq=0;const wait=new Map(),errors=[];
    ws.onmessage=ev=>{const m=JSON.parse(ev.data);
      if(m.id&&wait.has(m.id)){const p=wait.get(m.id);wait.delete(m.id);m.error?p.j(new Error(JSON.stringify(m.error))):p.r(m.result)}
      else if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails.exception&&m.params.exceptionDetails.exception.description||m.params.exceptionDetails.text)
      else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errors.push('console.error: '+m.params.args.map(a=>a.value||a.description).join(' '))};
    const send=(method,params)=>new Promise((r,j)=>{const id=++seq;wait.set(id,{r,j});ws.send(JSON.stringify({id,method,params:params||{}}))});
    const ev=async js=>{const r=await send('Runtime.evaluate',{expression:js,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw new Error('JS 오류: '+(r.exceptionDetails.exception&&r.exceptionDetails.exception.description||r.exceptionDetails.text)+' <= '+js);return r.result.value};
    await send('Page.enable');await send('Runtime.enable');
    const W=plan.width||1440;
    await send('Emulation.setDeviceMetricsOverride',{width:W,height:900,deviceScaleFactor:1,mobile:false});
    for(const step of plan.steps){
      if(step.login){
        await send('Page.navigate',{url:base});await sleep(1500);
        await ev('sessionStorage.clear();localStorage.clear();location.hash="";location.reload()');await sleep(1800);
        await ev('(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.textContent.includes('+JSON.stringify(step.login)+'));if(!b)throw new Error("계정 버튼 없음");b.click()})()');await sleep(300);
        await ev('(()=>{const b=[...document.querySelectorAll("button")].find(x=>x.textContent.trim()==="로그인");if(!b)throw new Error("로그인 버튼 없음");b.click()})()');await sleep(1200);
      }
      if(step.hash){await ev('location.hash='+JSON.stringify(step.hash));await sleep(step.wait||900)}
      if(step.js){const v=await ev(step.js);if(v!==undefined)log.push((step.shot||step.name||'js')+' => '+JSON.stringify(v));await sleep(step.wait||700)}
      if(step.shot){
        const extra=await ev('Math.max(0,...[...document.querySelectorAll("*")].map(e=>{const o=getComputedStyle(e).overflowY;return (o==="auto"||o==="scroll")?e.scrollHeight-e.clientHeight:0}))');
        const H=Math.min(900+extra,5000);
        await send('Emulation.setDeviceMetricsOverride',{width:W,height:H,deviceScaleFactor:1,mobile:false});await sleep(400);
        const r=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:{x:0,y:0,width:W,height:H,scale:1}});
        fs.writeFileSync(path.join(out,step.shot+'.png'),Buffer.from(r.data,'base64'));
        await send('Emulation.setDeviceMetricsOverride',{width:W,height:900,deviceScaleFactor:1,mobile:false});
        log.push('저장 '+step.shot+'.png '+W+'x'+H+' @ '+await ev('location.hash'));
      }
    }
    console.log(log.join('\n'));console.log('오류 '+errors.length+(errors.length?'\n'+errors.join('\n'):''));
    if(errors.length)failed=true;
  }catch(e){console.log(log.join('\n'));console.log('여기까지 진행한 뒤 실패');throw e
  }finally{try{ws&&ws.close()}catch(e){}proc.kill();if(server)server.close();killLeftover();await sleep(300)}
  process.exit(failed?2:0);
})().catch(e=>{console.error('실패',e.message);process.exit(1)});
