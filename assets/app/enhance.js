/* 숫자 입력칸에서 마우스 휠로 값이 바뀌지 않게 */
document.addEventListener('wheel',e=>{ const t=e.target; if(t&&t.tagName==='INPUT'&&t.type==='number'&&document.activeElement===t) t.blur(); },{passive:true});
/* ===== 강화 시뮬레이터 ===== */
let EN_DATA=null, EN_LOADING=null;
const EN={mode:'enh',group:'무기',cat:'',grade:'영웅',lv:'',from:0,to:0};
let EN_SIM={lv:0,fails:0,tries:0,kina:0,mats:{},log:[]};
function enLoad(){
  if(EN_DATA) return Promise.resolve(EN_DATA);
  if(!EN_LOADING) EN_LOADING=fetch('/data/enhance.json?v=20261223').then(r=>r.json()).then(d=>EN_DATA=d).catch(()=>{EN_LOADING=null;return null});
  return EN_LOADING;
}
function enOpts(el,arr,sel){ el.innerHTML=arr.map(v=>`<option value="${v}" ${String(v)===String(sel)?'selected':''}>${v}</option>`).join(''); }
// 단계 행: [확률, 실패 보정, 키나, 재료1 수량, 재료1 번호, (재료2 수량, 재료2 번호)...], 재료 이름은 EN_DATA.mn
function enMats(r){ const out=[]; for(let i=3;i+1<r.length;i+=2) out.push([EN_DATA.mn[r[i+1]]||'재료',r[i]]); return out; }
function enAddMats(acc,r,mul){ enMats(r).forEach(([n,q])=>{ acc[n]=(acc[n]||0)+q*mul; }); }
function enMatsText(acc,sep){ const ks=Object.keys(acc); return ks.length?ks.map(k=>`${k} ${rcNum(acc[k])}개`).join(sep||' · '):'-'; }
// 돌파석·상급 돌파석을 입력한 시세로 환산한 비용 (재료가 없으면 null)
function enBrkCost(acc){
  let cost=0, priced=0; const names=[], missing=[];
  Object.keys(acc).forEach(k=>{
    const id=k.startsWith('상급 돌파석')?'en_price2':k.startsWith('돌파석')?'en_price':''; if(!id) return;
    const p=parseNum($('#'+id).value); names.push(k);
    if(p>0){ cost+=acc[k]*p; priced++; } else missing.push(k);
  });
  return names.length?{cost,priced,missing,label:names.length>1?'돌파석':names[0]}:null;
}
function enShowPrices(){
  const t=EN.mode==='brk'?enTable():null;
  const has=s=>!!t&&t.slice(EN.from,EN.to).some(r=>enMats(r).some(([n])=>n.startsWith(s)));
  $('#en_price').parentElement.style.display=has('돌파석')?'':'none';
  $('#en_price2').parentElement.style.display=has('상급 돌파석')?'':'none';
}
function enCatsOf(group){ const all=EN_DATA.groups[group]; return EN.mode==='brk'?all.filter(c=>EN_DATA.b.m[c]):all.filter(c=>EN_DATA.m[c]&&Object.keys(EN_DATA.m[c]).length); }
function enGradesOf(cat){ return EN.mode==='brk'?EN_DATA.grades.filter(g=>EN_DATA.b.m[cat]&&EN_DATA.b.m[cat][g]!==undefined):EN_DATA.grades.filter(g=>EN_DATA.m[cat][g]&&Object.keys(EN_DATA.m[cat][g]).length); }
function enSetMode(m){
  boUrl(m==='soul'||m==='giwon'||m==='wing'?m:'enh'); // 영혼 조율·주신의 기원·날개는 주소가 따로 있다
  ['enh','brk','ms','soul','giwon','wing'].forEach(k=>$('#en_mode_'+k).classList.toggle('active',m===k));
  $('#en_main').style.display=m==='enh'||m==='brk'?'':'none'; $('#ms_main').style.display=m==='ms'?'':'none'; $('#so_main').style.display=m==='soul'?'':'none'; $('#gw_main').style.display=m==='giwon'?'':'none'; $('#wg_main').style.display=m==='wing'?'':'none';
  if(m==='soul'){ soInit(); return; }
  if(m==='giwon'){ giwonInit(); return; }
  if(m==='wing'){ wingInit(); return; }
  if(m==='ms'){ enLoad().then(d=>{ if(d) msInit(); }); return; }
  EN.mode=m; EN.from=0; EN.to=0;
  if(EN_DATA) enSetGroup(EN.group);
}
function enTable(){ if(EN.mode==='brk'){ const b=EN_DATA.b, i=b.m[EN.cat]&&b.m[EN.cat][EN.grade]; return i===undefined?null:b.t[i]; } const m=EN_DATA.m[EN.cat]&&EN_DATA.m[EN.cat][EN.grade]; const i=m&&m[EN.lv]; return i===undefined?null:EN_DATA.t[i]; }
async function enInit(){
  const d=await enLoad(); if(!d||!d.mn){ $('#en_result').innerHTML='<div class="note">데이터를 불러오지 못했습니다. 새로고침(Ctrl+F5) 후 다시 시도해주세요.</div>'; return; }
  if(!$('#en_group').options.length){ enOpts($('#en_group'),Object.keys(d.groups),EN.group); enSetGroup(EN.group); }
}
function enSetGroup(v){ EN.group=v; const cats=enCatsOf(v); if(!cats.includes(EN.cat)) EN.cat=cats[0]; enOpts($('#en_cat'),cats,EN.cat); enSetCat(EN.cat); }
function enSetCat(v){ EN.cat=v; const gs=enGradesOf(v); if(!gs.includes(EN.grade)) EN.grade=gs[0]; enOpts($('#en_grade'),gs,EN.grade); enSetGrade(EN.grade); }
function enSetGrade(v){ EN.grade=v;
  const lvWrap=$('#en_lv').parentElement;
  if(EN.mode==='brk'){ lvWrap.style.display='none'; EN.lv=''; enSetLv(''); return; }
  const keys=Object.keys(EN_DATA.m[EN.cat][v]);
  if(keys.length===1&&keys[0]==='공통'){ lvWrap.style.display='none'; EN.lv='공통'; enSetLv('공통'); return; }
  lvWrap.style.display='';
  const lvs=keys.map(Number).sort((a,b)=>a-b).map(String); if(!lvs.includes(String(EN.lv))) EN.lv=lvs[0];
  $('#en_lv').innerHTML=lvs.map(x=>`<option value="${x}" ${x===String(EN.lv)?'selected':''}>Lv.${x}</option>`).join(''); enSetLv(EN.lv); }
function enSetLv(v){
  EN.lv=String(v); const t=enTable();
  if(!t){ $('#en_result').innerHTML='<div class="note">이 장비는 공식 확률표에 강화 정보가 없습니다.</div>'; $('#en_sim_stats').innerHTML=''; $('#en_log').innerHTML=''; return; }
  const n=t.length;
  EN.from=Math.min(EN.from,n-1);
  enOpts($('#en_from'),Array.from({length:n},(_,i)=>i),EN.from);
  if(!(EN.to>EN.from&&EN.to<=n)) EN.to=n;
  enOpts($('#en_to'),Array.from({length:n},(_,i)=>i+1),EN.to);
  $('#en_from').querySelectorAll('option').forEach(o=>o.textContent='+'+o.value); $('#en_to').querySelectorAll('option').forEach(o=>o.textContent='+'+o.value);
  enSimReset(); enCalc();
}
function enSetRange(){
  EN.from=Number($('#en_from').value); const t=enTable(); if(!t) return; const n=t.length;
  let to=Number($('#en_to').value); if(to<=EN.from) to=Math.min(n,EN.from+1); EN.to=to; $('#en_to').value=to;
  enSimReset(); enCalc();
}
// 한 단계의 기대 시도 횟수 (실패마다 보정 확률 누적, 확률 100%가 되면 확정)
function enStage(row){
  const base=row[0]/100, pity=row[1]/100; let surv=1, E=0, n=0, cap=null;
  for(;n<10000;n++){ const p=Math.min(1,base+n*pity); E+=surv; surv*=1-p; if(p>=1||surv<1e-12) break; }
  // 확정(천장): 실패가 쌓여 확률이 100%가 되는 시도 번째
  if(base>=1) cap=1; else if(pity>0) cap=Math.ceil((1-base)/pity-1e-9)+1;
  return {tries:E,cap};
}
function enRoll(row,fails){ return Math.random()<Math.min(1,row[0]/100+fails*row[1]/100); }
function enCalc(){
  const t=enTable(); if(!t) return;
  enShowPrices();
  const from=EN.from,to=EN.to; let tries=0,kina=0; const mats={}, rows=[];
  for(let s=from+1;s<=to;s++){
    const r=t[s-1], st=enStage(r);
    tries+=st.tries; kina+=st.tries*r[2]; enAddMats(mats,r,st.tries);
    const one={}; enAddMats(one,r,st.tries);
    const per={}; enAddMats(per,r,1);
    rows.push(`<tr><td>+${s}</td><td>${r[0]}%</td><td>${r[1]?'+'+r[1]+'%':'-'}</td><td>${st.cap?st.cap+'회':'-'}</td><td class="en-per">${rcNum(r[2])}</td><td class="en-per" style="white-space:normal">${enMatsText(per,'<br>')}</td><td>${st.tries.toFixed(2)}회</td><td>${rcNum(st.tries*r[2])}</td><td style="white-space:normal">${enMatsText(one,'<br>')}</td></tr>`);
  }
  // 몬테카를로: 운이 나쁠 때 시도 횟수·키나
  const N=20000, T=new Float64Array(N), K=new Float64Array(N);
  for(let k=0;k<N;k++){ let tt=0,kk=0;
    for(let s=from+1;s<=to;s++){ const r=t[s-1]; let f=0; for(;;){ tt++; kk+=r[2]; if(enRoll(r,f)) break; f++; } }
    T[k]=tt;K[k]=kk; }
  T.sort();K.sort(); const q=(a,f)=>a[Math.min(N-1,Math.floor(N*f))];
  const bc=EN.mode==='brk'?enBrkCost(mats):null;
  $('#en_result').innerHTML=`<div class="rc-stats">
      <div class="rc-stat"><span>평균 시도 횟수</span><b>${rcNum(tries)}회</b></div>
      <div class="rc-stat"><span>평균 키나</span><b>${rcNum(kina)}</b></div>
      <div class="rc-stat"><span>평균 재료</span><b style="font-size:13.5px">${enMatsText(mats,'<br>')}</b></div>
      <div class="rc-stat"><span>${bc?(bc.priced?bc.label+' 환산 총 비용'+(bc.missing.length?' ('+bc.missing.join(', ')+' 시세 제외)':''):bc.label+' 시세 입력 시 총 비용'):'운이 나쁠 때(상위 10%) 키나'}</span><b>${bc?(bc.priced?rcNum(kina+bc.cost):'-'):rcNum(q(K,.9))}</b></div>
    </div>
    <div class="rc-expect-sub" style="margin:0 0 12px">시도 횟수 — 운이 보통일 때(중앙값) ${rcNum(q(T,.5))}회 · 나쁠 때(상위 10%) ${rcNum(q(T,.9))}회 · 매우 나쁠 때(상위 5%) ${rcNum(q(T,.95))}회 · 최악 근처(상위 1%) ${rcNum(q(T,.99))}회 / 키나 상위 5% ${rcNum(q(K,.95))} (시뮬레이션 2만 회)</div>
    <div class="an-calc-wrap m-cards m-two m-stack"><table class="rc-table" style="min-width:860px"><thead><tr><th>목표 단계</th><th>기본 확률</th><th>실패 시 보정</th><th>확정(천장)</th><th class="en-per">1회 키나</th><th class="en-per">1회 재료</th><th>평균 시도</th><th>평균 키나</th><th>평균 재료</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
  mLabels($('#en_result'));
  enSimRender();
}
/* 직접 강화 */
function enSimReset(){ EN_SIM={lv:EN.from,fails:0,tries:0,kina:0,mats:{},log:[]}; enSimRender(); }
function enTry(n){
  const t=enTable(); if(!t) return;
  for(let i=0;i<n;i++){
    if(EN_SIM.lv>=EN.to) break;
    const r=t[EN_SIM.lv], p=Math.min(1,r[0]/100+EN_SIM.fails*r[1]/100), ok=Math.random()<p;
    EN_SIM.tries++; EN_SIM.kina+=r[2]; enAddMats(EN_SIM.mats,r,1);
    EN_SIM.log.unshift(ok?`<div><span class="en-ok">성공</span> +${EN_SIM.lv} → +${EN_SIM.lv+1} (확률 ${(p*100).toFixed(1)}%)</div>`:`<div><span class="en-fail">실패</span> +${EN_SIM.lv+1} 도전 (확률 ${(p*100).toFixed(1)}%, 다음 보정 +${((EN_SIM.fails+1)*r[1]).toFixed(0)}%)</div>`);
    if(ok){ EN_SIM.lv++; EN_SIM.fails=0; } else EN_SIM.fails++;
  }
  EN_SIM.log=EN_SIM.log.slice(0,60); enSimRender();
}
function enTryToTarget(){ let g=0; while(EN_SIM.lv<EN.to && g++<100000) enTry(1); }
function enSimRender(){
  const box=$('#en_sim_stats'); if(!box) return; const t=enTable(); if(!t) return;
  const done=EN_SIM.lv>=EN.to;
  const next=done?null:t[EN_SIM.lv], p=next?Math.min(1,next[0]/100+EN_SIM.fails*next[1]/100):null;
  const bc=EN.mode==='brk'?enBrkCost(EN_SIM.mats):null;
  box.innerHTML=`<div class="rc-stats">
    <div class="rc-stat"><span>현재 강화${done?' (목표 달성!)':''}</span><b>+${EN_SIM.lv}</b></div>
    <div class="rc-stat"><span>다음 성공 확률 (실패 ${EN_SIM.fails}회 보정)</span><b>${p===null?'-':(p*100).toFixed(1)+'%'}</b>${next?`<div class="en-next-cost">1회 비용: 키나 ${rcNum(next[2])} · ${(()=>{const m={};enAddMats(m,next,1);return enMatsText(m,' · ');})()}</div>`:''}</div>
    <div class="rc-stat"><span>누적 시도 / 키나${bc&&bc.priced?' (돌파석 환산 포함)':''}</span><b>${rcNum(EN_SIM.tries)}회 / ${rcNum(EN_SIM.kina+(bc?bc.cost:0))}</b></div>
    <div class="rc-stat"><span>누적 재료</span><b style="font-size:13.5px">${enMatsText(EN_SIM.mats,'<br>')}</b></div>
  </div>`;
  $('#en_log').innerHTML=EN_SIM.log.join('');
}/* ----- 마석·영석 ----- */
const MS={stone:5,target:{}};
let MS_SIM={n:0,hits:0,log:[]};
const MS_TIER_COLORS=['#cfd8ea','#4da1ff','#ffb020'];
function msStone(){ return EN_DATA.ms[MS.stone]; }
function msInit(){
  if(!EN_DATA.ms){ $('#ms_table').innerHTML='<div class="note" style="padding:12px">마석 데이터를 불러오지 못했습니다. 새로고침(Ctrl+F5) 후 다시 시도해주세요.</div>'; return; }
  const sel=$('#ms_stone');
  if(!sel.options.length) sel.innerHTML=EN_DATA.ms.map((s,i)=>`<option value="${i}" ${i===MS.stone?'selected':''}>${s.n} / ${s.a}</option>`).join('');
  msRender();
}
function msSetStone(i){ MS.stone=Number(i); MS.target={}; msSimReset(); msRender(); }
function msClear(){ MS.target={}; msRender(); }
function msSetTarget(name,ti){ if(ti<0) delete MS.target[name]; else MS.target[name]=ti; msRender(); }
function msStatProb(name,min){ let p=0; msStone().t.forEach((t,ti)=>{ if(ti>=min){ const x=t.s.find(y=>y[0]===name); if(x) p+=x[2]/100; } }); return p; }
function msProb(){ let p=0; for(const n in MS.target) p+=msStatProb(n,MS.target[n]); return p; }
function msHit(r){ const m=MS.target[r.name]; return m!==undefined && r.ti>=m; }
function msRoll(){
  const st=msStone(); const u=Math.random()*100; let acc=0;
  for(let ti=0;ti<st.t.length;ti++) for(const x of st.t[ti].s){ acc+=x[2]; if(u<acc) return {ti,name:x[0],v:x[1]}; }
  const lt=st.t.length-1, lx=st.t[lt].s[st.t[lt].s.length-1]; return {ti:lt,name:lx[0],v:lx[1]};
}
function msRender(){
  const st=msStone(); if(!st) return;
  const nT=st.t.length;
  let html=`<div class="ms-row ms-headrow"><span>옵션</span><span class="ms-chips"><span style="text-align:center">선택 안함</span>${[0,1,2].map(ti=>`<span style="text-align:center;color:${MS_TIER_COLORS[ti]}">${st.t[ti]?st.t[ti].n+' ('+st.t[ti].p+'%)':''}</span>`).join('')}</span><span style="text-align:right">목표 확률</span></div>`;
  st.t[0].s.forEach(x=>{
    const name=x[0], sel=MS.target[name], on=sel!==undefined;
    const nm=name.replace(/'/g,"\\'");
    html+=`<div class="ms-row ${on?'on':''}"><span class="ms-name">${escapeHtml(name)}</span><span class="ms-chips">
      <button type="button" class="ms-chip none ${on?'':'act'}" onclick="msSetTarget('${nm}',-1)">-</button>
      ${[0,1,2].map(ti=>{
        const t=st.t[ti]; if(!t) return '<button type="button" class="ms-chip na" disabled></button>';
        const y=t.s.find(z=>z[0]===name); if(!y) return '<button type="button" class="ms-chip na" disabled></button>';
        const cls=on&&sel===ti?'act':(on&&ti>sel?'inc':'');
        return `<button type="button" class="ms-chip ${cls}" style="--cc:${MS_TIER_COLORS[ti]}" onclick="msSetTarget('${nm}',${ti})"><b>${y[1]}</b><small>${y[2]}%</small></button>`;
      }).join('')}
    </span><span class="ms-p">${on?(msStatProb(name,sel)*100).toFixed(3)+'%':''}</span></div>`;
  });
  $('#ms_table').innerHTML=html;
  msCalc();
}
function msCalc(){
  const box=$('#ms_result'); if(!box||!EN_DATA) return;
  const p=msProb(), need=Math.max(1,Math.min(100,Math.round(Number($('#ms_need').value)||1))), price=parseNum($('#ms_price').value);
  if(!(p>0)){ box.innerHTML='<div class="rc-expect-box"><div class="rc-expect-sub" style="margin:0">위 표에서 원하는 옵션의 최소 등급을 고르면 필요한 마석 개수 기대값을 계산해 드립니다.</div></div>'; msSimRender(); return; }
  const mean=need/p;
  const N=20000, A=new Float64Array(N), lq=Math.log(1-p);
  for(let k=0;k<N;k++){ let s=0; for(let j=0;j<need;j++) s+=p>=1?1:Math.max(1,Math.ceil(Math.log(1-Math.random())/lq)); A[k]=s; }
  A.sort(); const q=f=>A[Math.min(N-1,Math.floor(N*f))];
  // n개 사용 시 필요 개수 이상 나올 확률 (이항분포)
  const atLeast=n=>{ if(n<need) return 0; let pmf=Math.pow(1-p,n), cdf=pmf; for(let k=1;k<need;k++){ pmf*=(n-k+1)/k*p/(1-p); cdf+=pmf; } return Math.max(0,1-cdf); };
  const ns=[10,50,100,300].map(n=>`${n}개: ${(atLeast(n)*100).toFixed(1)}%`).join(' · ');
  box.innerHTML=`<div class="rc-stats">
      <div class="rc-stat"><span>1개당 목표 확률</span><b>${(p*100).toFixed(3)}%</b></div>
      <div class="rc-stat"><span>목표 ${need}개까지 평균 사용량</span><b>${rcNum(mean)}개</b></div>
      <div class="rc-stat"><span>운이 나쁠 때 (상위 10% / 5%)</span><b>${rcNum(q(.9))}개 / ${rcNum(q(.95))}개</b></div>
      <div class="rc-stat"><span>${price?'평균 비용':'가격 입력 시 평균 비용'}</span><b>${price?rcNum(mean*price):'-'}</b></div>
    </div>
    <div class="rc-expect-sub" style="margin:0">마석을 N개 썼을 때 목표 ${need}개 이상 나올 확률 — ${ns} (중앙값 ${rcNum(q(.5))}개${price?`, 상위 10% 비용 ${rcNum(q(.9)*price)}`:''})</div>`;
  msSimRender();
}
function msSimReset(){ MS_SIM={n:0,hits:0,log:[]}; msSimRender(); }
function msTry(n){
  for(let i=0;i<n;i++){
    const r=msRoll(), hit=msHit(r); MS_SIM.n++; if(hit) MS_SIM.hits++;
    const st=msStone();
    MS_SIM.log.unshift(`<div>${MS_SIM.n}. <span style="color:${MS_TIER_COLORS[r.ti]};font-weight:800">[${st.t[r.ti].n}] ${escapeHtml(r.name)} ${r.v}</span>${hit?' <span class="en-ok">목표!</span>':''}</div>`);
  }
  MS_SIM.log=MS_SIM.log.slice(0,80); msSimRender();
}
function msTryToTarget(){
  if(!(msProb()>0)){ alert('목표 옵션을 먼저 골라주세요.'); return; }
  const need=Math.max(1,Math.round(Number($('#ms_need').value)||1)); let g=0;
  while(MS_SIM.hits<need && g++<200000) msTry(1);
}
function msSimRender(){
  const box=$('#ms_sim_stats'); if(!box) return;
  const price=parseNum($('#ms_price').value), need=Math.max(1,Math.round(Number($('#ms_need').value)||1));
  box.innerHTML=`<div class="rc-stats">
    <div class="rc-stat"><span>사용한 마석</span><b>${rcNum(MS_SIM.n)}개</b></div>
    <div class="rc-stat"><span>목표 옵션 획득</span><b>${MS_SIM.hits} / ${need}개${MS_SIM.hits>=need?' ✅':''}</b></div>
    <div class="rc-stat"><span>실제 확률</span><b>${MS_SIM.n?(MS_SIM.hits/MS_SIM.n*100).toFixed(2)+'%':'-'}</b></div>
    <div class="rc-stat"><span>누적 비용</span><b>${price?rcNum(MS_SIM.n*price):'-'}</b></div>
  </div>`;
  $('#ms_log').innerHTML=MS_SIM.log.join('');
}

