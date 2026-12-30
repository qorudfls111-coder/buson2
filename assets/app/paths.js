/* ===== 계산기 주소 =====
   계산기마다 주소가 따로 있다. 열쇠(key)는 메뉴의 data-page 값이고, 영혼 조율·주신의 기원·날개는 강화 화면(enh)의 하위 방식이다. */
const BO_PATHS={home:'/',dungeon:'/dungeon/',spec:'/spec/',upgrade:'/upgrade/',driver:'/driver/',sub:'/sub/',compare:'/compare/',party:'/party/',arcana:'/arcana/',race:'/pet/',enh:'/enhance/',soul:'/soul/',giwon:'/giwon/',wing:'/wing/',charcmp:'/character/'};
const BO_ENH_MODES=['soul','giwon','wing'];
let BO_KEY=document.body.dataset.page||'home', BO_READY=false, BO_PUSHED=-1e9, BO_TIMER=0;
function boKeyOf(path){ const p=path.replace(/index\.html$/,''); return Object.keys(BO_PATHS).find(k=>BO_PATHS[k]===p)||''; }
/* 주소와 설명을 key의 것으로 바꾼다. 화면은 boOpen이 먼저 바꿔 둔다.
   '강화 메뉴 → 날개'처럼 잇달아 바뀌면 방문 기록에는 마지막 것 하나만 남긴다. */
function boUrl(key){
  if(!BO_READY||key===BO_KEY||!BO_PATHS[key]) return;
  const now=performance.now();
  history[now-BO_PUSHED<80?'replaceState':'pushState']({bo:key},'',BO_PATHS[key]);
  BO_PUSHED=now; BO_KEY=key;
  clearTimeout(BO_TIMER); BO_TIMER=setTimeout(()=>boArticle(key),0);
}
