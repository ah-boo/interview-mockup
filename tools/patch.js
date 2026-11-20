// 목업 HTML을 "정확히 일치하는 문자열 바꾸기"로 고치는 도우미.
// 목업은 빌드된 한 줄짜리 코드라서, 바꿀 곳이 정확히 몇 군데인지 확인하면서 고쳐야 안전하다.
//
// 사용 (패치 스크립트 안에서):
//   const p=require('C:/dev/interview/tools/patch.js')();   // 다른 파일을 고치려면 경로를 넘긴다
//   p.rep('바꿀 문자열','새 문자열');      // 정확히 1곳이 아니면 예외
//   p.rep('여러 곳','새 문자열',3);         // 정확히 3곳이 아니면 예외
//   p.cnt('문자열');                         // 몇 곳에 있는지
//   p.save();                               // 문법 검사를 통과해야만 파일에 쓴다
//
// 패치 스크립트는 반드시 파일로 만들어 실행한다. 셸에 직접 넣으면 역슬래시가 깨진다.
// 역슬래시가 필요하면 p.BS 를 쓴다.
const fs=require('fs'),path=require('path'),os=require('os'),{spawnSync}=require('child_process');
module.exports=function(file){
  file=path.resolve(file||path.join(__dirname,'..','interview-mockup-2026-w53.html'));
  let s=fs.readFileSync(file,'utf8');
  const cnt=a=>s.split(a).length-1;
  const api={
    BS:String.fromCharCode(92),
    file,
    cnt,
    text:()=>s,
    rep(a,b,n=1){const c=cnt(a);if(c!==n)throw new Error('일치 개수 '+c+' (기대 '+n+'): '+a.slice(0,200));s=s.split(a).join(b);return api},
    // 앱 코드(<script type="module"> 안쪽)만 꺼낸다
    app(){const x=s.indexOf('<script type="module">')+22,y=s.indexOf('</script>',x);return s.slice(x,y)},
    save(){
      const tmp=path.join(os.tmpdir(),'interview-mockup-check-'+process.pid+'.mjs');
      fs.writeFileSync(tmp,api.app());
      const r=spawnSync(process.execPath,['--check',tmp],{encoding:'utf8'});
      fs.unlinkSync(tmp);
      if(r.status!==0)throw new Error('문법 오류라서 저장하지 않았습니다\n'+String(r.stderr).split('\n').slice(0,12).join('\n'));
      fs.writeFileSync(file,s);
      console.log('저장 완료 (문법 검사 통과): '+file);
    }
  };
  return api;
};
