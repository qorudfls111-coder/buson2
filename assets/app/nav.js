/* ===== 화면 전환 =====
   메뉴나 본문 링크를 누르면 새로 고치지 않고 계산기 화면·설명·주소를 함께 바꾼다(불러온 캐릭터와 입력값을 지키려고).
   검색에서 들어오거나 새로 고치면 그 주소의 페이지가 그대로 열린다. 주소표는 paths.js에 있다. */
const BO_SECTIONS=['home','dungeon','spec','upgrade','driver','sub','compare','party','arcana','race','enh','charcmp'];
const BO_TEXT={};
function boTake(doc){
  const g=id=>doc.getElementById(id)?.innerHTML||'';
  return {intro:g('bo-intro'),article:g('bo-article'),title:doc.title};
}
async function boArticle(key){
  const intro=$('#bo-intro'), box=$('#bo-article');
  box.style.visibility='hidden';
  try{
    if(!BO_TEXT[key]){
      const r=await fetch(BO_PATHS[key]); if(!r.ok) throw new Error(r.status);
      BO_TEXT[key]=boTake(new DOMParser().parseFromString(await r.text(),'text/html'));
    }
    if(key!==BO_KEY) return;
    const t=BO_TEXT[key];
    intro.innerHTML=t.intro; box.innerHTML=t.article; document.title=t.title;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href','https://buson2.com'+BO_PATHS[key]);
    boToHash();
  }catch(e){ if(key!==BO_KEY) return; intro.innerHTML=''; box.innerHTML=''; }
  box.style.visibility='';
}
function boToHash(){
  if(location.hash.length<2) return;
  document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
}
function boOpen(key){
  if(!BO_PATHS[key]) return;
  const mode=BO_ENH_MODES.includes(key)?key:'', page=mode?'enh':key;
  // 캐릭터 화면에서는 검색(home 구역)과 비교를 함께 보여준다
  BO_SECTIONS.forEach(p=>$('#page-'+p).classList.toggle('hidden',!(p===page||(page==='charcmp'&&p==='home'))));
  document.querySelectorAll('.tab').forEach(x=>{ const on=x.dataset.page===page; x.classList.toggle('active',on); if(on) x.setAttribute('aria-current','page'); else x.removeAttribute('aria-current'); });
  if(page==='compare') buildCompare();
  if(page==='dungeon') renderDungeonDB();
  if(page==='party') renderPartyRoster();
  if(page==='arcana') anInit();
  if(page==='race') rcInit();
  if(page==='upgrade') upOpen();
  if(page==='enh'){
    enInit();
    if(mode) enSetMode(mode);
    else if(BO_ENH_MODES.some(m=>$('#en_mode_'+m).classList.contains('active'))) enSetMode('enh');
  }
  boUrl(key);
}
document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[href]');
  if(!a||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target==='_blank'||a.origin!==location.origin||a.search) return;
  const key=boKeyOf(a.pathname);
  if(!key||(a.hash&&key===BO_KEY)) return; // 같은 화면 안의 #목차 이동은 브라우저에 맡긴다
  e.preventDefault();
  const same=key===BO_KEY;
  boOpen(key);
  if(a.hash&&!same) history.replaceState({bo:key},'',BO_PATHS[key]+a.hash);
  if(e.isTrusted&&!a.hash) window.scrollTo(0,0);
});
window.addEventListener('popstate',()=>{
  const key=boKeyOf(location.pathname);
  if(!key||key===BO_KEY) return;
  BO_KEY=key; boOpen(key); boArticle(key);
});
/* 예전 주소(/#spec, /?tab=spec, /?s=…#driver)는 홈 머리말의 짧은 스크립트가 새 주소로 보낸다 */
BO_TEXT[BO_KEY]=boTake(document);
boOpen(BO_KEY);
BO_READY=true;
if(location.hash) setTimeout(boToHash,300);
