/* ===== 종족 이해도 분석 시뮬레이터 (LV10) ===== */
const RC_RACES=['지성','야성','자연','변형','특수'];
const RC_GRADES=[
  {label:'영웅',p:0.05,color:'#ff7a1a'},
  {label:'유일',p:0.15,color:'#f2c230'},
  {label:'전승',p:0.30,color:'#3b8fe8'},
  {label:'희귀',p:0.30,color:'#2ecc57'},
  {label:'일반',p:0.20,color:'#9aa4b2'}
];
const RC_MIN_GRADE_LABELS=['영웅만','유일 이상','전승 이상','희귀 이상','일반 이상(전부)'];
const RC_COST=[45,50,55,75,120,215,310,405,500];
const RC_GOLD_PER=200;
const RC_SLOT_COUNT=9;
const RC_MAX_LOCK=8;

// 12/23 전후방 통합: 전방·후방 두 옵션의 확률을 합친 옵션이라 다른 옵션보다 두 배로 잘 나온다 (공식 확률 9.52% / 18.18%)
const RC_WEIGHT={'전후방 피해 증폭':2,'전후방 피해 내성':2};
function rcOp(name,unit,min,max){ return {name,unit,min,max,w:RC_WEIGHT[name]||1}; }
function rcListWeight(list){ return list.reduce((s,o)=>s+(o.w||1),0); }

/* 일반 종족: [이름,단위,영웅범위,유일범위] */
const RC_COMMON12=[
  ['추가 명중','f',[20,40],[17,34]],['치명타','f',[15,30],[10,20]],['보스 공격력','f',[10,20],[8,16]],
  ['추가 회피','f',[20,40],[15,30]],['치명타 저항','f',[15,30],[10,20]],['막기','f',[25,50],[20,40]],
  ['후방 치명타','f',[25,50],[16,32]],['전방 치명타','f',[25,50],[16,32]],
  ['후방 치명타 저항','f',[20,40],[15,30]],['전방 치명타 저항','f',[20,40],[15,30]],
  ['생명력','f',[100,200],[70,140]],['정신력','f',[50,100],[35,70]]
];
const RC_FRONT={
  A:t=>[['추가 방어력','f',[80,160],[60,120]],['치명타 방어력','f',[100,200],[80,160]],['후방 방어력','f',[100,200],[80,160]],['전방 방어력','f',[100,200],[80,160]],['PVE 방어력','f',[100,200],[80,160]]],
  B:t=>[['추가 공격력','f',[8,16],[6,12]],['최대 공격력','f',[10,20],[8,16]],['치명타 공격력','f',[10,20],[8,16]],['후방 공격력','f',[10,20],[8,16]],['전방 공격력','f',[10,20],[8,16]],['PVE 공격력','f',[10,20],[8,16]]],
  C:t=>[['피해 증폭','p',[1.2,2.4],[0.9,1.8]],['강타','p',[1.2,2.4],[0.9,1.8]],['완벽','p',[1.2,2.4],[0.9,1.8]],[t+' 피해 증폭','p',[2.4,4.8],[2,4]],['무기 피해 증폭','p',[1.2,2.4],[0.9,1.8]],['치명타 피해 증폭','p',[1.5,3],[1.2,2.4]],['전후방 피해 증폭','p',[1.5,3],[1.2,2.4]],['PVE 피해 증폭','p',[1.5,3],[1.2,2.4]]],
  D:t=>[['피해 내성','p',[1.2,2.4],[0.9,1.8]],['철벽','p',[1.2,2.4],[0.9,1.8]],['재생','p',[1.2,2.4],[0.9,1.8]],[t+' 피해 내성','p',[2.4,4.8],[2,4]],['무기 피해 내성','p',[1.2,2.4],[0.9,1.8]],['치명타 피해 내성','p',[1.3,2.6],[1,2]],['전후방 피해 내성','p',[1.3,2.6],[1,2]],['PVE 피해 내성','p',[1.5,3],[1.2,2.4]]]
};
const RC_LEG=[['PVE 공격력',6,12],['PVE 방어력',60,120],['후방 치명타',14,28],['전방 치명타',14,28],['후방 치명타 저항',10,20],['전방 치명타 저항',10,20],['생명력',50,100],['정신력',25,50]];
const RC_RARE=t=>[[t+' 공격력',5,10],[t+' 방어력',50,100],[t+' 명중',7,14],[t+' 회피',7,14],[t+' 치명타',5,10],[t+' 치명타 저항',5,10],[t+' 막기',10,20],['보스 공격력',5,10],['생명력',30,60],['정신력',15,30]];
const RC_COM=t=>[[t+' 방어력',40,80],[t+' 회피',5,10],[t+' 치명타 저항',2,4],[t+' 막기',7,14],['생명력',20,40],['정신력',10,20]];

/* 특수 종족: [이름,단위,영웅,유일,전승,희귀,일반] */
const RC_SPECIAL={
  S1:[
    ['추가 공격력','f',[8,16],[6,12],[4,8],[3,6],[2,4]],['최대 공격력','f',[10,20],[8,16],[6,12],[5,10],[3,6]],
    ['관통','f',[80,160],[60,120],[40,80],[30,60],[20,40]],['봉혼석 추가 피해','f',[8,16],[6,12],[4,8],[3,6],[2,4]],
    ['치명타 공격력','f',[10,20],[8,16],[6,12],[5,10],[4,8]],['후방 공격력','f',[10,20],[8,16],[6,12],[5,10],[4,8]],
    ['전방 공격력','f',[10,20],[8,16],[6,12],[5,10],[4,8]],['PVE 공격력','f',[10,20],[8,16],[6,12],[5,10],[4,8]],
    ['생명력','f',[100,200],[70,140],[50,100],[30,60],[20,40]],['정신력','f',[50,100],[35,70],[25,50],[15,30],[10,20]]
  ],
  S3:[
    ['관통','f',[80,160],[60,120],[40,80],[30,60],[20,40]],
    ['피해 증폭','p',[1.2,2.4],[0.9,1.8],[0.6,1.2],[0.3,0.6],[0.2,0.4]],['강타','p',[1.2,2.4],[0.9,1.8],[0.6,1.2],[0.3,0.6],[0.2,0.4]],
    ['완벽','p',[1.2,2.4],[0.9,1.8],[0.6,1.2],[0.3,0.6],[0.2,0.4]],['무기 피해 증폭','p',[1.2,2.4],[0.9,1.8],[0.6,1.2],[0.3,0.6],[0.2,0.4]],
    ['치명타 피해 증폭','p',[1.5,3],[1.2,2.4],[0.9,1.8],[0.7,1.4],[0.5,1]],['전후방 피해 증폭','p',[1.5,3],[1.2,2.4],[0.9,1.8],[0.7,1.4],[0.5,1]],
    ['PVE 피해 증폭','p',[1.5,3],[1.2,2.4],[0.9,1.8],[0.7,1.4],[0.5,1]],
    ['생명력','f',[100,200],[70,140],[50,100],[30,60],[20,40]],['정신력','f',[50,100],[35,70],[25,50],[15,30],[10,20]]
  ],
  S6:[
    ['관통','f',[80,160],[60,120],[40,80],[30,60],[20,40]],
    ['피해 내성','p',[1.2,2.4],[0.9,1.8],[0.6,1.2],[0.3,0.6],[0.2,0.4]],['철벽','p',[1.2,2.4],[0.9,1.8],[0.6,1.2],[0.3,0.6],[0.2,0.4]],
    ['재생','p',[1.2,2.4],[0.9,1.8],[0.6,1.2],[0.3,0.6],[0.2,0.4]],['무기 피해 내성','p',[1.2,2.4],[0.9,1.8],[0.6,1.2],[0.3,0.6],[0.2,0.4]],
    ['치명타 피해 내성','p',[1.3,2.6],[1,2],[0.7,1.4],[0.4,0.8],[0.3,0.6]],['전후방 피해 내성','p',[1.3,2.6],[1,2],[0.7,1.4],[0.4,0.8],[0.3,0.6]],
    ['PVE 피해 내성','p',[1.5,3],[1.2,2.4],[0.9,1.8],[0.7,1.4],[0.5,1]],
    ['생명력','f',[100,200],[70,140],[50,100],[30,60],[20,40]],['정신력','f',[50,100],[35,70],[25,50],[15,30],[10,20]]
  ]
};

let RC_RACE='지성';
let RC_SLOTS=Array(RC_SLOT_COUNT).fill(null);
let RC_LOCK=Array(RC_SLOT_COUNT).fill(false);
// 슬롯별 목표: { 옵션명: {g:최소 등급 인덱스(0=영웅 … 4=일반), v:최소 수치(0=제한 없음)} } — 인게임 자동 분석 목표 설정과 동일
let RC_TARGET=Array.from({length:RC_SLOT_COUNT},()=>({}));
let RC_EDIT=0;
let RC_TOTAL={rolls:0,crystal:0};
let RC_POOL_CACHE={};

function rcPool(slot){
  const key=RC_RACE+'|'+slot;
  if(RC_POOL_CACHE[key]) return RC_POOL_CACHE[key];
  let pool;
  if(RC_RACE==='특수'){
    const g=[1,2,4,5,7,8].includes(slot)?'S1':[3,9].includes(slot)?'S3':'S6';
    pool=[0,1,2,3,4].map(gi=>RC_SPECIAL[g].map(r=>rcOp(r[0],r[1],r[2+gi][0],r[2+gi][1])));
  }else{
    const t=RC_RACE+'족';
    const g=[1,4,7].includes(slot)?'A':[2,5,8].includes(slot)?'B':[3,9].includes(slot)?'C':'D';
    const hu=RC_FRONT[g](t).concat(RC_COMMON12);
    pool=[
      hu.map(r=>rcOp(r[0],r[1],r[2][0],r[2][1])),
      hu.map(r=>rcOp(r[0],r[1],r[3][0],r[3][1])),
      RC_LEG.map(r=>rcOp(r[0],'f',r[1],r[2])),
      RC_RARE(t).map(r=>rcOp(r[0],'f',r[1],r[2])),
      RC_COM(t).map(r=>rcOp(r[0],'f',r[1],r[2]))
    ];
  }
  RC_POOL_CACHE[key]=pool;
  return pool;
}

function rcOptionNames(slot){
  const seen=new Set(), out=[];
  rcPool(slot).forEach(list=>list.forEach(o=>{ if(!seen.has(o.name)){seen.add(o.name);out.push(o.name);} }));
  return out;
}

function rcRollSlot(slot){
  const pool=rcPool(slot);
  const r=Math.random();
  let gi=0, acc=0;
  for(;gi<RC_GRADES.length;gi++){ acc+=RC_GRADES[gi].p; if(r<acc) break; }
  if(gi>=RC_GRADES.length) gi=RC_GRADES.length-1;
  const list=pool[gi];
  let u=Math.random()*rcListWeight(list), o=list[list.length-1];
  for(const x of list){ u-=(x.w||1); if(u<0){ o=x; break; } }
  const step=o.unit==='p'?0.1:1;
  const n=Math.round((o.max-o.min)/step)+1;
  const val=o.min+Math.floor(Math.random()*n)*step;
  return {g:gi,name:o.name,unit:o.unit,val:Math.round(val*10)/10};
}

function rcHasTarget(t){ return Object.keys(t).length>0; }

// 옵션이 나올 수 있는 등급과 (전 등급 통틀어) 최소/최대 수치
function rcOptInfo(slot,name){
  const pool=rcPool(slot), grades=[]; let mn=Infinity, mx=-Infinity, unit='f';
  pool.forEach((list,g)=>{ const op=list.find(x=>x.name===name); if(op){ grades.push(g); mn=Math.min(mn,op.min); mx=Math.max(mx,op.max); unit=op.unit; } });
  return {grades,min:mn,max:mx,unit};
}
function rcFmtNum(v,unit){ return (Math.round(v*10)/10)+(unit==='p'?'%':''); }

// 슬롯 하나가 목표 조건(옵션별 최소 등급 중 하나라도)을 만족할 1회 확률
function rcProbAtLeast(op,v){
  const step=op.unit==='p'?0.1:1;
  const n=Math.round((op.max-op.min)/step)+1;
  if(!(v>op.min+1e-9)) return 1;
  const k=Math.ceil((v-op.min)/step-1e-9);
  return Math.max(0,n-k)/n;
}

function rcTargetProb(slot,t){
  if(!rcHasTarget(t)) return null;
  const pool=rcPool(slot);
  let p=0;
  Object.keys(t).forEach(name=>{
    const c=t[name];
    for(let g=0;g<=c.g;g++){
      const list=pool[g], op=list.find(x=>x.name===name);
      if(op) p+=RC_GRADES[g].p*(op.w||1)/rcListWeight(list)*rcProbAtLeast(op,c.v||0);
    }
  });
  return p;
}

function rcSatisfied(i){
  const t=RC_TARGET[i], r=RC_SLOTS[i];
  if(!r||!rcHasTarget(t)) return false;
  const c=t[r.name];
  return c!==undefined && r.g<=c.g && r.val>=(c.v||0)-1e-9;
}
function rcFmtVal(r){ return r.unit==='p' ? r.val.toFixed(1)+'%' : String(r.val); }
function rcNum(n){ return Math.round(n).toLocaleString('ko-KR'); }
function rcLockCount(){ return RC_LOCK.filter(Boolean).length; }

function rcRollOnce(){
  const locked=rcLockCount();
  if(locked>=RC_SLOT_COUNT) return false;
  RC_TOTAL.rolls++;
  RC_TOTAL.crystal+=RC_COST[locked];
  for(let i=0;i<RC_SLOT_COUNT;i++){
    if(!RC_LOCK[i]) RC_SLOTS[i]=rcRollSlot(i+1);
  }
  return true;
}

function rcRollClick(){ rcRollOnce(); rcUpdateResults(); }
function rcRollMany(n){ for(let k=0;k<n;k++) if(!rcRollOnce()) break; rcUpdateResults(); }

function rcToggleLock(i){
  if(!RC_SLOTS[i]) return;
  if(!RC_LOCK[i] && rcLockCount()>=RC_MAX_LOCK){ alert('잠금은 최대 8개까지 가능합니다.'); return; }
  RC_LOCK[i]=!RC_LOCK[i];
  rcUpdateResults();
}

function rcAutoRun(all){
  const idx=[]; RC_TARGET.forEach((t,i)=>{ if(rcHasTarget(t)) idx.push(i); });
  if(!idx.length){ alert('목표 옵션을 하나 이상 지정해주세요.'); return; }
  if(idx.some(i=>!(rcTargetProb(i+1,RC_TARGET[i])>0))){ alert('달성 확률이 0인 목표가 있습니다. 조건을 바꿔주세요.'); return; }
  idx.forEach(i=>{ if(RC_LOCK[i] && !rcSatisfied(i)) RC_LOCK[i]=false; });
  const {slots,ps,base}=rcPending();
  if(!slots.length){ alert('모든 목표 슬롯이 이미 잠겨 있습니다.'); return; }
  // 가장 싸게 잠그는 계획대로: 뜬 목표 중 계획이 잠그라는 것만 잠그고 멈춤 (all=true면 끝까지)
  const plan=rcPlan(ps,base), full=(1<<slots.length)-1;
  let S=0, guard=0;
  while(S!==full && guard<200000){
    if(!rcRollOnce()) break;
    guard++;
    let H=0; slots.forEach((s,j)=>{ if(!(S&(1<<j)) && rcSatisfied(s)) H|=1<<j; });
    const L=H?plan.choice[S][H]:0;
    if(L){
      slots.forEach((s,j)=>{ if(L&(1<<j)) RC_LOCK[s]=true; });
      S|=L;
      if(!all) break;
    }
  }
  if(guard>=200000) alert('분석 횟수가 20만 회를 넘어 중단했습니다.');
  rcUpdateResults();
}
function rcReset(){
  RC_SLOTS=Array(RC_SLOT_COUNT).fill(null);
  RC_LOCK=Array(RC_SLOT_COUNT).fill(false);
  RC_TOTAL={rolls:0,crystal:0};
  rcUpdateResults();
}

function rcSetRace(name){
  RC_RACE=name;
  RC_SLOTS=Array(RC_SLOT_COUNT).fill(null);
  RC_LOCK=Array(RC_SLOT_COUNT).fill(false);
  RC_TARGET=Array.from({length:RC_SLOT_COUNT},()=>({})); RC_EDIT=0; 
  RC_TOTAL={rolls:0,crystal:0};
  rcRenderRaceTabs();
  rcRenderTable();
  rcUpdateResults();
}

function rcRenderRaceTabs(){
  const box=$('#rc_race_tabs'); if(!box) return;
  box.innerHTML=RC_RACES.map(r=>`<button type="button" class="subtab ${r===RC_RACE?'active':''}" onclick="rcSetRace('${r}')">${r}${r==='특수'?'':'족'}</button>`).join('');
}

function rcRenderTable(){
  const box=$('#rc_table'); if(!box) return;
  let html='<div class="rc-head"><span>슬롯</span><span>현재 옵션</span><span>목표</span><span></span><span>잠금</span></div>';
  for(let i=0;i<RC_SLOT_COUNT;i++){
    html+=`<div class="rc-row" id="rc_row_${i}">
      <div class="rc-no">${i+1}</div>
      <div class="rc-res" id="rc_res_${i}"></div>
      <div class="rc-tgt" id="rc_tgt_${i}"></div>
      <button type="button" class="rc-edit-btn" id="rc_editbtn_${i}" onclick="rcSelectEdit(${i})">목표 설정</button>
      <button type="button" class="rc-lock" id="rc_lock_${i}" onclick="rcToggleLock(${i})">🔓</button>
    </div>`;
  }
  box.innerHTML=html;
  rcRenderEditor();
}

function rcSelectEdit(i){ RC_EDIT=i; rcRenderEditor(); rcUpdateResults(); const e=$('#rc_editor'); if(e) e.scrollIntoView({behavior:'smooth',block:'nearest'}); }

function rcSetOpt(slot0,name,g){
  const t=RC_TARGET[slot0];
  if(g<0) delete t[name]; else t[name]={g,v:t[name]?t[name].v:0};
  rcRenderEditor(); rcUpdateResults();
}

function rcSetVal(slot0,name,val){
  const c=RC_TARGET[slot0][name]; if(!c) return;
  const info=rcOptInfo(slot0+1,name);
  let v=Number(val)||0;
  if(v>0) v=Math.min(info.max,Math.max(info.min,Math.round(v*10)/10)); 
  c.v=v;
  rcRenderEditor(); rcUpdateResults();
}

function rcGroupKey(slot){
  if(RC_RACE==='특수') return [1,2,4,5,7,8].includes(slot)?'S1':[3,9].includes(slot)?'S3':'S6';
  return [1,4,7].includes(slot)?'A':[2,5,8].includes(slot)?'B':[3,9].includes(slot)?'C':'D';
}

function rcCopyTarget(){
  const k=rcGroupKey(RC_EDIT+1), src=RC_TARGET[RC_EDIT]; let n=0;
  for(let i=0;i<RC_SLOT_COUNT;i++){
    if(i!==RC_EDIT && rcGroupKey(i+1)===k){ RC_TARGET[i]=JSON.parse(JSON.stringify(src)); n++; }
  }
  rcRenderEditor(); rcUpdateResults();
}

function rcClearTarget(){ RC_TARGET[RC_EDIT]={}; rcRenderEditor(); rcUpdateResults(); }

function rcRenderEditor(){
  const box=$('#rc_editor'); if(!box) return;
  const slot=RC_EDIT+1, t=RC_TARGET[RC_EDIT];
  const order=[4,3,2,1,0];
  let html=`<div class="rc-ed-head"><b>${slot}슬롯 목표 설정</b>
    <span class="rc-ed-sub">옵션마다 최소 등급을 고르고, 원하면 최소 수치도 적으세요(예: 영웅 + 2.0% 이상). 선택한 옵션 중 하나가 조건에 맞게 뜨면 목표 달성입니다.</span>
    <span class="rc-ed-btns"><button type="button" onclick="rcCopyTarget()">같은 구성 슬롯에 복사</button><button type="button" onclick="rcClearTarget()">전체 해제</button></span></div>
    <div class="rc-ed-grid rc-ed-cols"><span>옵션</span>
      <span class="rc-ed-chips"><span>선택 안함</span>${order.map(g=>`<span style="color:${RC_GRADES[g].color}">${RC_GRADES[g].label}</span>`).join('')}</span>
      <span>범위</span><span>최소 수치</span></div>`;
  html+='<div class="rc-ed-scroll">';
  rcOptionNames(slot).forEach(name=>{
    const info=rcOptInfo(slot,name), cfg=t[name], sel=cfg?cfg.g:undefined, on=cfg!==undefined;
    const nm=name.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
    html+=`<div class="rc-ed-grid rc-ed-row ${on?'on':''}">
      <span class="rc-ed-name" style="${on?'color:'+RC_GRADES[sel].color:''}">${escapeHtml(name)}</span>
      <span class="rc-ed-chips">
        <button type="button" class="rc-chip ${on?'':'act'}" onclick="rcSetOpt(${RC_EDIT},'${nm.replace(/"/g,'&quot;')}',-1)">${on?'':'●'}</button>
        ${order.map(g=>{
          if(!info.grades.includes(g)) return '<button type="button" class="rc-chip na" disabled>-</button>';
          const cur=on&&sel===g, incl=on&&g<sel;
          return `<button type="button" class="rc-chip ${cur?'act':''} ${incl?'inc':''}" style="--cc:${RC_GRADES[g].color}" onclick="rcSetOpt(${RC_EDIT},'${nm.replace(/"/g,'&quot;')}',${g})">${cur?'●':(incl?'○':'')}</button>`;
        }).join('')}
      </span>
      <span class="rc-ed-num">${rcFmtNum(info.min,info.unit)}~${rcFmtNum(info.max,info.unit)}</span>
      <span class="rc-ed-num"><input type="number" class="rc-val-in" ${on?'':'disabled'} min="${info.min}" max="${info.max}" step="${info.unit==='p'?0.1:1}" placeholder="제한 없음" value="${on&&cfg.v?cfg.v:''}" onchange="rcSetVal(${RC_EDIT},'${nm.replace(/"/g,'&quot;')}',this.value)"></span>
    </div>`;
  });
  html+='</div>';
  box.innerHTML=html;
}
function rcUpdateResults(){
  for(let i=0;i<RC_SLOT_COUNT;i++){
    const r=RC_SLOTS[i], t=RC_TARGET[i];
    const cell=$('#rc_res_'+i), lock=$('#rc_lock_'+i), row=$('#rc_row_'+i);
    if(!cell) return;
    const met=rcSatisfied(i);
    cell.innerHTML=r
      ? `<span class="rc-badge">${RC_GRADES[r.g].label}</span><span class="rc-name">${escapeHtml(r.name)}</span><span class="rc-val">${rcFmtVal(r)}${met?' ✅':''}</span>`
      : '<span class="rc-empty">분석 전</span>';
    row.style.setProperty('--gc',r?RC_GRADES[r.g].color:'#3a465c');
    row.classList.toggle('rc-locked',!!RC_LOCK[i]);
    lock.textContent=RC_LOCK[i]?'🔒':'🔓';
    lock.classList.toggle('on',RC_LOCK[i]);
    row.classList.toggle('rc-met',met);
    row.classList.toggle('rc-editing',i===RC_EDIT);
    $('#rc_editbtn_'+i).textContent = i===RC_EDIT?'설정 중':'목표 설정';
    const names=Object.keys(t), p=rcTargetProb(i+1,t);
    let sum='<span class="rc-empty">목표 없음</span>';
    if(names.length){
      const shown=names.slice(0,3).map(n=>`<span style="color:${RC_GRADES[t[n].g].color}">${escapeHtml(n)}${t[n].v?' ≥'+t[n].v:''}</span>`).join(', ');
      sum=`<div class="rc-tgt-list">${shown}${names.length>3?` 외 ${names.length-3}개`:''}</div>
        <div class="rc-p">${p>0?`${(p*100).toFixed(2)}% (평균 ${rcNum(1/p)}회)`:'불가능'}</div>`;
    }
    $('#rc_tgt_'+i).innerHTML=sum;
  }
  const locked=rcLockCount();
  const nextCost=locked>=RC_SLOT_COUNT?null:RC_COST[locked];
  $('#rc_stats').innerHTML=`<div class="rc-stats">
    <div class="rc-stat"><span>분석 횟수</span><b>${rcNum(RC_TOTAL.rolls)}회</b></div>
    <div class="rc-stat"><span>누적 영혼 결정</span><b>${rcNum(RC_TOTAL.crystal)}개</b></div>
    <div class="rc-stat"><span>누적 골드</span><b>${rcNum(RC_TOTAL.crystal*RC_GOLD_PER)}</b></div>
    <div class="rc-stat"><span>다음 분석 비용 (잠금 ${locked}개)</span><b>${nextCost===null?'-':rcNum(nextCost)+'개 / '+rcNum(nextCost*RC_GOLD_PER)}</b></div>
  </div>`;
  rcRenderExpect();
}

// 펫작 잠금 계획: 잠긴 목표 조합마다 "여기서 끝까지 드는 평균 영혼 결정"을 완성 상태부터 거꾸로 계산한다.
// 잠그지 않은 슬롯은 매 분석마다 함께 다시 뽑히므로 여러 목표 중 어느 것이든 먼저 뜰 수 있고,
// 매번 뜬 목표 중 무엇을 잠글지(또는 넘길지) 가장 싼 선택을 고른다. 잠금이 늘수록 1회 비용이 오른다.
function rcBits(x){ let n=0; while(x){ x&=x-1; n++; } return n; }
let RC_PLAN_CACHE=null;
function rcPlan(ps,base){
  const key=ps.map(p=>p.toPrecision(12)).join(',')+'|'+base;
  if(RC_PLAN_CACHE&&RC_PLAN_CACHE.key===key) return RC_PLAN_CACHE;
  const k=ps.length, N=1<<k, full=N-1;
  const cost=S=>RC_COST[Math.min(base+rcBits(S),RC_COST.length-1)];
  // 잠기지 않은 목표(U) 중 이번 분석에서 뜬 조합(H)의 확률
  const probOf=(U,H)=>{ let p=1; for(let i=0;i<k;i++){ const b=1<<i; if(U&b) p*=(H&b)?ps[i]:1-ps[i]; } return p; };
  const order=Array.from({length:N},(_,S)=>S).sort((a,b)=>rcBits(b)-rcBits(a));
  const V=new Float64Array(N), choice=new Array(N);
  for(const S of order){
    if(S===full){ V[S]=0; continue; }
    const U=full&~S, m=new Float64Array(N), arg=new Int32Array(N), outs=[];
    // m[H]: 뜬 목표 H 중 일부를 잠갔을 때 가장 싼 남은 기대 비용 (H를 작은 것부터 채움)
    for(let H=1;H<N;H++){
      if(H&~U) continue;
      let best=V[S|H], bl=H;
      for(let i=0;i<k;i++){ const b=1<<i; if((H&b)&&(H^b)&&m[H^b]<best){ best=m[H^b]; bl=arg[H^b]; } }
      m[H]=best; arg[H]=bl;
      outs.push([probOf(U,H),best,H]);
    }
    // V = 1회 비용 + Σ P(H)·min(V, m[H]) 를 만족하는 값 (m이 작은 순서로 훑어서 구함)
    outs.sort((a,b)=>a[1]-b[1]);
    const c=cost(S); let sp=0, spm=0, v=Infinity;
    for(let j=0;j<outs.length;j++){ sp+=outs[j][0]; spm+=outs[j][0]*outs[j][1]; v=(c+spm)/sp; if(j+1===outs.length||v<=outs[j+1][1]) break; }
    V[S]=v;
    const ch=new Int32Array(N); outs.forEach(([p,mm,H])=>{ ch[H]=mm<v-1e-9?arg[H]:0; }); choice[S]=ch;
  }
  // 잠금 규칙별 평균 영혼 결정·분석 횟수와 상태 이동표
  function evaluate(pick){
    const W=new Float64Array(N), R=new Float64Array(N), tr=new Array(N);
    for(const S of order){
      if(S===full) continue;
      const U=full&~S; let pm=0, sw=0, sr=0; const list=[];
      for(let H=U;H;H=(H-1)&U){ const L=pick(S,H); if(!L) continue; const p=probOf(U,H), nx=S|L; pm+=p; sw+=p*W[nx]; sr+=p*R[nx]; list.push([p,nx]); }
      W[S]=pm>0?(cost(S)+sw)/pm:Infinity; R[S]=pm>0?(1+sr)/pm:Infinity; tr[S]={pm,list};
    }
    return {W,R,tr};
  }
  const opt=evaluate((S,H)=>choice[S][H]);
  const greedy=evaluate((S,H)=>H);
  const hard=evaluate((S,H)=>{ let mn=Infinity; for(let i=0;i<k;i++) if(!(S&(1<<i))) mn=Math.min(mn,ps[i]); let G=0; for(let i=0;i<k;i++) if(!(S&(1<<i))&&ps[i]<=mn*(1+1e-9)) G|=1<<i; return H&G; });
  // 운에 따른 분포: 가장 싼 규칙으로 2만 번 (다음 잠금까지 걸리는 횟수는 기하분포로 한 번에 뽑음)
  const trials=20000, cry=new Float64Array(trials), rolls=new Float64Array(trials);
  for(let t=0;t<trials;t++){
    let S=0, c=0, n=0;
    while(S!==full){
      const {pm,list}=opt.tr[S], g=pm>=1?1:Math.max(1,Math.ceil(Math.log(1-Math.random())/Math.log(1-pm)));
      c+=g*cost(S); n+=g;
      let u=Math.random()*pm, nx=list[list.length-1][1];
      for(const [p,x] of list){ if(u<p){ nx=x; break; } u-=p; }
      S=nx;
    }
    cry[t]=c; rolls[t]=n;
  }
  cry.sort(); rolls.sort();
  const q=(a,f)=>a[Math.min(a.length-1,Math.floor(a.length*f))];
  RC_PLAN_CACHE={key,k,choice,opt:{c:opt.W[0],r:opt.R[0]},greedy:{c:greedy.W[0],r:greedy.R[0]},hard:{c:hard.W[0],r:hard.R[0]},
    median:q(cry,.5),p90:q(cry,.9),p95:q(cry,.95),rollMedian:q(rolls,.5),rollP90:q(rolls,.9)};
  return RC_PLAN_CACHE;
}
// 남은 목표 슬롯(잠겨서 이미 달성한 슬롯 제외)과, 그 밖에 잠겨 있는 슬롯 수
function rcPending(){
  const slots=[], ps=[];
  RC_TARGET.forEach((t,i)=>{ if(RC_LOCK[i] && rcSatisfied(i)) return; const p=rcTargetProb(i+1,t); if(p!==null){ ps.push(p); slots.push(i); } });
  const base=RC_LOCK.filter((l,i)=>l && !slots.includes(i)).length;
  return {slots,ps,base};
}
function rcRenderExpect(){
  const box=$('#rc_expect'); if(!box) return;
  const head=t=>`<div class="rc-expect-box"><div class="rc-expect-title">🎯 목표 달성 기대 비용</div><div class="rc-expect-sub">${t}</div></div>`;
  const {slots,ps,base}=rcPending();
  if(!ps.length){
    box.innerHTML=head(RC_TARGET.some(rcHasTarget)?'남은 목표가 없습니다. 모두 잠금 완료!':'아래 목표 설정에서 슬롯별 옵션과 최소 등급을 고르면 가장 싸게 잠그는 방식으로 필요한 영혼 결정·골드 기대값을 계산합니다.');
    return;
  }
  if(ps.some(p=>!(p>0))){ box.innerHTML=head('달성 확률이 0인 조건이 있습니다. 최소 등급이나 최소 수치를 조정해주세요.'); return; }
  const plan=rcPlan(ps,base);
  const row=(nm,x,top)=>`<tr${top?' class="rc-plan-top"':''}><td class="l">${nm}</td><td>${rcNum(x.r)}회</td><td>${rcNum(x.c)}개</td><td>${rcNum(x.c*RC_GOLD_PER)}</td></tr>`;
  const now=slots.map((s,i)=>({s:s+1,p:ps[i],lock:plan.choice[0][1<<i]!==0}));
  const skipNow=now.filter(x=>!x.lock).map(x=>x.s+'번');
  const slotRows=now.map(x=>`<tr><td>${x.s}번</td><td>${(x.p*100).toFixed(3)}%</td><td>평균 ${rcNum(1/x.p)}회</td><td>${x.lock?'<b style="color:#8df0bd">뜨면 바로 잠금</b>':'<b style="color:#ffcf7a">지금은 넘김</b>'}</td></tr>`).join('');
  box.innerHTML=`<div class="rc-expect-box">
    <div class="rc-expect-title">🎯 목표 달성 기대 비용 (${ps.length}개 목표, 가장 싸게 잠그는 방식)</div>
    <div class="rc-expect-grid">
      <div class="rc-expect-cell"><span>평균 분석 횟수</span><b>${rcNum(plan.opt.r)}회</b></div>
      <div class="rc-expect-cell"><span>평균 영혼 결정</span><b>${rcNum(plan.opt.c)}개</b></div>
      <div class="rc-expect-cell"><span>평균 골드</span><b>${rcNum(plan.opt.c*RC_GOLD_PER)}</b></div>
    </div>
    <div class="rc-expect-sub">운이 보통일 때(중앙값) 결정 ${rcNum(plan.median)}개 · 운이 나쁠 때(상위 10%) ${rcNum(plan.p90)}개 · 매우 나쁠 때(상위 5%) ${rcNum(plan.p95)}개</div>
    <div class="rc-plan-wrap m-fit"><table class="rc-plan-table">
      <thead><tr><th class="l">잠그는 방식</th><th>평균 분석</th><th>평균 영혼 결정</th><th>평균 골드</th></tr></thead>
      <tbody>${row('가장 싸게 (추천)',plan.opt,true)}${row('뜨는 대로 바로 잠금',plan.greedy)}${row('어려운 목표부터 차례로',plan.hard)}</tbody>
    </table></div>
    <div class="rc-plan-wrap m-fit"><table class="rc-plan-table">
      <thead><tr><th>목표 슬롯</th><th>1회 확률</th><th>이 슬롯만 노릴 때</th><th>지금 상태에서 뜨면</th></tr></thead>
      <tbody>${slotRows}</tbody>
    </table></div>
    <div class="rc-expect-sub">
      잠그지 않은 슬롯은 매 분석마다 함께 다시 뽑히므로 여러 목표 중 어느 것이든 먼저 뜰 수 있고, 잠금이 늘수록 1회 비용이 올라갑니다.
      "가장 싸게"는 잠금 상태마다 남은 기대 비용을 계산해 뜬 목표를 잠글지 넘길지 고른 값이며, 🎯 다음 목표까지 분석 · ⏩ 전부 끝까지 버튼도 이 방식대로 잠급니다.${skipNow.length?` 지금은 ${skipNow.join('·')} 슬롯에 목표가 떠도 넘기는 편이 쌉니다.`:''}
      <a href="/guide/pet-lock-order/" style="color:#91a7ff">잠금 순서 가이드 →</a>
    </div>
  </div>`;
}
function rcInit(){
  rcRenderRaceTabs();
  rcRenderTable();
  rcUpdateResults();
}

