/* ===== 성역 파티 배치 ===== */

const PARTY_JOBS=['수호성','검성','치유성','호법성','궁성','마도성','정령성','권성','살성'];
const PARTY_TANK_JOBS=['수호성','검성'];
const PARTY_HEAL_JOB='치유성';
const PARTY_ASSASSIN_JOB='살성';
const PARTY_GUARDIAN_JOB='호법성';

function ptIsTank(job){ return PARTY_TANK_JOBS.includes(job); }
function ptIsHeal(job){ return job===PARTY_HEAL_JOB; }
function ptIsAssassin(job){ return job===PARTY_ASSASSIN_JOB; }
function ptIsGuardian(job){ return job===PARTY_GUARDIAN_JOB; }

/* 성역별로 입력값을 따로 저장 — 나중에 다른 성역 본부가 추가되면 여기에 항목만 추가하면 된다 */
const PARTY_SANCTUARIES=[
  {key:'muspel', label:'무스펠'},
  {key:'bitan', label:'비탄의 설원'}
];
let PT_CURRENT_SANCTUARY=PARTY_SANCTUARIES[0].key;

function ptStorageKey(sanctuary){
  return 'buson2-party-roster-'+sanctuary;
}

function ptSaveCurrentRosterToStorage(){
  const n=Math.max(2,Math.min(30, Number(document.getElementById('pt_playerCount')?.value)||10));
  const m=Math.max(0,Math.min(5, Number(document.getElementById('pt_altCount')?.value)||2));
  const roundCount=m+1;

  const players=[];
  for(let p=0;p<n;p++){
    const chars=[];
    for(let c=0;c<roundCount;c++){
      chars.push({
        name: document.getElementById(`pt_p${p}_c${c}_name`)?.value || '',
        job: document.getElementById(`pt_p${p}_c${c}_job`)?.value || '',
        cp: document.getElementById(`pt_p${p}_c${c}_cp`)?.value || ''
      });
    }
    players.push(chars);
  }

  try{
    localStorage.setItem(ptStorageKey(PT_CURRENT_SANCTUARY), JSON.stringify({n, m, players}));
  }catch(e){}
}

function ptLoadRosterFromStorage(sanctuary){
  try{
    const raw=localStorage.getItem(ptStorageKey(sanctuary));
    return raw ? JSON.parse(raw) : null;
  }catch(e){
    return null;
  }
}

function ptRenderSanctuaryTabs(){
  const box=document.getElementById('pt_sanctuary_tabs');
  if(!box) return;

  box.innerHTML=PARTY_SANCTUARIES.map(s=>
    `<button type="button" class="subtab${s.key===PT_CURRENT_SANCTUARY?' active':''}" onclick="ptSwitchSanctuary('${s.key}')">${s.label}</button>`
  ).join('');
}

function ptSwitchSanctuary(key){
  if(key===PT_CURRENT_SANCTUARY) return;

  ptSaveCurrentRosterToStorage();
  PT_CURRENT_SANCTUARY=key;

  const saved=ptLoadRosterFromStorage(key);
  if(saved){
    document.getElementById('pt_playerCount').value=saved.n||10;
    document.getElementById('pt_altCount').value=saved.m??2;
  }else{
    document.getElementById('pt_playerCount').value=10;
    document.getElementById('pt_altCount').value=2;
  }

  renderPartyRoster();

  const resultBox=document.getElementById('pt_result');
  if(resultBox) resultBox.innerHTML='';
}

function ptJobOptions(selected){
  return PARTY_JOBS.map(j=>`<option value="${j}"${j===selected?' selected':''}>${j}</option>`).join('');
}

function renderPartyRoster(){
  const box=document.getElementById('pt_roster');
  if(!box) return;

  ptRenderSanctuaryTabs();

  const n=Math.max(2,Math.min(30, Number(document.getElementById('pt_playerCount').value)||10));
  const m=Math.max(0,Math.min(5, Number(document.getElementById('pt_altCount').value)||2));
  const roundCount=m+1;

  const saved=ptLoadRosterFromStorage(PT_CURRENT_SANCTUARY);

  let headRow1='<th rowspan="2">#</th>';
  let headRow2='';
  for(let c=0;c<roundCount;c++){
    const label=c===0 ? '본캐' : ('부캐'+c);
    headRow1+=`<th colspan="3">${label}</th>`;
    headRow2+='<th>닉네임</th><th>직업</th><th>전투력</th>';
  }

  let bodyRows='';
  for(let p=0;p<n;p++){
    let row=`<tr><th>${p+1}<i>번 유저</i></th>`;
    for(let c=0;c<roundCount;c++){
      const savedChar=saved?.players?.[p]?.[c];
      const defaultJob=savedChar?.job || PARTY_JOBS[(p+c)%PARTY_JOBS.length];
      const savedName=savedChar?.name || '';
      const savedCp=savedChar?.cp || '';
      row+=`<td><input id="pt_p${p}_c${c}_name" placeholder="${c===0?'본캐':'부캐'+c} 이름" value="${savedName.replace(/"/g,'&quot;')}"></td>`;
      row+=`<td><select id="pt_p${p}_c${c}_job">${ptJobOptions(defaultJob)}</select></td>`;
      row+=`<td><input id="pt_p${p}_c${c}_cp" class="num-comma" placeholder="전투력" inputmode="numeric" value="${savedCp}"></td>`;
    }
    row+='</tr>';
    bodyRows+=row;
  }

  box.innerHTML=`<div class="pt-roster-wrap"><table class="pt-roster-table">
    <thead><tr>${headRow1}</tr><tr>${headRow2}</tr></thead>
    <tbody>${bodyRows}</tbody>
  </table></div>`;

  if(!box.dataset.roleCheckBound){
    box.addEventListener('change', e=>{
      if(e.target && e.target.id && e.target.id.startsWith('pt_p')){
        if(e.target.id.includes('_job')) ptUpdateRoleCheck();
        ptSaveCurrentRosterToStorage();
      }
    });
    box.addEventListener('input', e=>{
      if(e.target && e.target.id && e.target.id.startsWith('pt_p')) ptSaveCurrentRosterToStorage();
    });
    box.dataset.roleCheckBound='1';
  }

  ptUpdateRoleCheck();
}

/* 라운드별 필수 조합(1파티 탱커+치유, 2파티 딜러+치유)을 기준으로 지금 입력된 직업들로
   충분한지 인원수만 보고 확인한다 (실제 배치 가능 여부까지 보장하진 않는 참고용 확인). */
function ptUpdateRoleCheck(){
  const box=document.getElementById('pt_role_check');
  if(!box) return;

  const m=Math.max(0,Math.min(5, Number(document.getElementById('pt_altCount').value)||2));
  const roundCount=m+1;

  const jobEls=document.querySelectorAll('#pt_roster select[id$="_job"]');
  const jobs=Array.from(jobEls).map(el=>el.value);

  const tankCount=jobs.filter(j=>ptIsTank(j)).length;
  const healCount=jobs.filter(j=>ptIsHeal(j)).length;
  const dealerCount=jobs.filter(j=>['살성','검성','권성'].includes(j)).length;

  const tankNeeded=roundCount;
  const healNeeded=roundCount*2;
  const dealerNeeded=roundCount;

  function item(label, have, need){
    const ok=have>=need;
    return `<div class="pt-role-item ${ok?'ok':'bad'}">
      <div class="pt-role-label">${ok?'✅':'⚠️'} ${label}</div>
      <div class="pt-role-count">필요 <b>${need}</b>명 · 입력됨 <b>${have}</b>명</div>
    </div>`;
  }

  box.innerHTML=`<div class="pt-role-check">
    ${item('⭐ 별징 (수호성·검성)', tankCount, tankNeeded)}
    ${item('치유 (치유성)', healCount, healNeeded)}
    ${item('💀 해골징 (살성·검성·권성)', dealerCount, dealerNeeded)}
  </div>
  <div style="margin-top:8px;font-size:11px;color:#7f8fa8;">
    라운드 ${roundCount}개 기준 필요 인원수만 계산한 참고용 확인입니다. 검성은 탱커·딜러 어느 쪽으로도 셀 수 있어 실제 배치 결과와는 다를 수 있습니다.
  </div>`;
}

/* 부캐 수를 바꾸면 "새로고침"을 누르기 전에도 필요 인원수가 바로 갱신되도록 */
document.getElementById('pt_altCount')?.addEventListener('input', ptUpdateRoleCheck);
document.getElementById('pt_playerCount')?.addEventListener('input', ptUpdateRoleCheck);

function ptReadRoster(){
  const n=Math.max(2,Math.min(30, Number(document.getElementById('pt_playerCount').value)||10));
  const m=Math.max(0,Math.min(5, Number(document.getElementById('pt_altCount').value)||2));
  const roundCount=m+1;
  const players=[];

  for(let p=0;p<n;p++){
    const chars=[];
    for(let c=0;c<roundCount;c++){
      const nameEl=document.getElementById(`pt_p${p}_c${c}_name`);
      const jobEl=document.getElementById(`pt_p${p}_c${c}_job`);
      const cpEl=document.getElementById(`pt_p${p}_c${c}_cp`);
      if(!jobEl || !cpEl) return null;

      const rawName=(nameEl?.value || '').trim();
      const fallback=(c===0 ? `P${p+1} 본캐` : `P${p+1} 부캐${c}`);

      chars.push({
        player:p,
        charIndex:c,
        label: rawName || fallback,
        job:jobEl.value,
        cp:Number(String(cpEl.value).replace(/[^0-9]/g,''))||0
      });
    }
    players.push(chars);
  }

  return {n, m, roundCount, players};
}

/* 라운드 배정 — 매 배치마다 "그 역할이 지금 가장 적게 배정된 라운드"를 실시간으로 골라서 채운다
   (돌아가면서 채우는 방식이 아니라, 그때그때 라운드별 개수를 세서 제일 부족한 곳으로 보낸다).
   1단계: 본캐를 라운드별 인원 수 균등(예: 10명/3라운드 -> 4·3·3) 한도 안에서, 탱커/치유 본캐부터
          그 역할이 가장 적은 라운드에 배정.
   2단계: 탱커·치유 부캐를 그 역할이 가장 적은, 아직 그 플레이어가 안 쓴 라운드에 배정.
   3단계: 나머지 캐릭터는 전투력 합이 가장 낮은 라운드부터 채운다. */
function ptAssignRounds(roster){
  const {roundCount, players}=roster;
  const n=players.length;
  const roundSlots=Array.from({length:roundCount}, ()=>[]);
  const playerRoundUsed=players.map(()=>new Array(roundCount).fill(false));
  const charUsed=players.map(chars=>chars.map(()=>false));
  const roundTankCount=new Array(roundCount).fill(0);
  const roundHealCount=new Array(roundCount).fill(0);
  const roundMainCount=new Array(roundCount).fill(0);

  function place(p, c, r){
    const ch=players[p][c];
    roundSlots[r].push(ch);
    playerRoundUsed[p][r]=true;
    charUsed[p][c]=true;
    if(ptIsTank(ch.job)) roundTankCount[r]++;
    if(ptIsHeal(ch.job)) roundHealCount[r]++;
    if(c===0) roundMainCount[r]++;
  }

  function openRounds(p){
    const list=[];
    for(let r=0;r<roundCount;r++) if(!playerRoundUsed[p][r]) list.push(r);
    return list;
  }

  function leastLoaded(cands, countArr){
    let best=cands[0];
    cands.forEach(r=>{ if(countArr[r]<countArr[best]) best=r; });
    return best;
  }

  /* 1단계: 본캐 — 라운드별 인원 수 한도 안에서, 탱커/치유 본캐부터 그 역할이 가장 적은 라운드로 */
  const base=Math.floor(n/roundCount);
  const remainder=n%roundCount;
  const roundMainCap=Array.from({length:roundCount}, (_,r)=> base + (r<remainder?1:0));

  const mainOrder=players.map((chars,p)=>p).sort((pa,pb)=>{
    const rank=p=>{
      const job=players[p][0].job;
      return ptIsTank(job) ? 0 : (ptIsHeal(job) ? 1 : 2);
    };
    return rank(pa)-rank(pb);
  });

  mainOrder.forEach(p=>{
    const cands=openRounds(p).filter(r=>roundMainCount[r]<roundMainCap[r]);
    if(!cands.length) return;

    const job=players[p][0].job;
    const countArr= ptIsTank(job) ? roundTankCount : (ptIsHeal(job) ? roundHealCount : roundMainCount);
    place(p, 0, leastLoaded(cands, countArr));
  });

  /* 2단계: 탱커·치유 부캐 — 그 역할이 가장 적은, 아직 안 쓴 라운드로 */
  [{test:ptIsTank, countArr:roundTankCount}, {test:ptIsHeal, countArr:roundHealCount}].forEach(({test,countArr})=>{
    for(let p=0;p<players.length;p++){
      for(let c=1;c<players[p].length;c++){
        if(charUsed[p][c] || !test(players[p][c].job)) continue;
        const cands=openRounds(p);
        if(!cands.length) continue;
        place(p, c, leastLoaded(cands, countArr));
      }
    }
  });

  /* 3단계: 남은 캐릭터는 전투력 합이 낮은 라운드부터 채운다 */
  for(let p=0;p<players.length;p++){
    for(let c=0;c<players[p].length;c++){
      if(charUsed[p][c]) continue;

      const cands=openRounds(p);
      if(!cands.length) continue;

      let bestR=cands[0], bestCp=Infinity;
      cands.forEach(r=>{
        const cur=roundSlots[r].reduce((s,x)=>s+x.cp,0);
        if(cur<bestCp){ bestCp=cur; bestR=r; }
      });
      place(p, c, bestR);
    }
  }

  return roundSlots;
}

/* 한 라운드(인원 n)를 두 파티로 분할.
   1파티 1번 자리 = 탱커, 2파티 1번 자리 = 살성으로 고정.
   치유는 1파티 필수, 2파티는 있으면 배치. 호법성 2명 이상이면 양쪽으로 분산.
   본캐는 남는 인원 중 1파티에 우선 배치하고, 나머지 부캐는 전투력 균형으로 채운다. */
function ptSplitRound(roundChars, n){
  const party1Size=Math.ceil(n/2);
  const party2Size=n-party1Size;
  const pool=roundChars.slice();
  const party1=[], party2=[];

  function takeAny(predicate){
    const idx=pool.findIndex(x=>predicate(x.job));
    if(idx>=0) return pool.splice(idx,1)[0];
    return null;
  }
  /* 본캐를 우선 고른다 (탱커 자리용): 본캐 수호성/검성이 있으면 그걸 쓰고,
     정말 없을 때만 부캐 탱커로 채운다. */
  function takeMainFirst(predicate){
    let idx=pool.findIndex(x=>predicate(x.job) && x.charIndex===0);
    if(idx<0) idx=pool.findIndex(x=>predicate(x.job));
    if(idx>=0) return pool.splice(idx,1)[0];
    return null;
  }
  /* 부캐를 우선 고른다 (2파티 채울 때용): 같은 직업의 부캐가 있으면 부캐를 먼저 쓰고
     본캐는 남겨서 1파티로 보낸다. */
  function takeAltFirst(predicate){
    let idx=pool.findIndex(x=>predicate(x.job) && x.charIndex!==0);
    if(idx<0) idx=pool.findIndex(x=>predicate(x.job));
    if(idx>=0) return pool.splice(idx,1)[0];
    return null;
  }
  /* 2파티 1번 자리: 살성 1순위, 없으면 검성, 그마저 없으면 권성.
     부캐인지 여부가 직업 우선순위보다 먼저다 — 세 직업 중 부캐가 하나라도 있으면
     그 부캐를 쓰고(직업 우선순위대로), 셋 다 부캐가 없을 때만 본캐로 채운다. */
  function takeAltAcrossJobs(jobs){
    for(const job of jobs){
      const idx=pool.findIndex(x=>x.job===job && x.charIndex!==0);
      if(idx>=0) return pool.splice(idx,1)[0];
    }
    for(const job of jobs){
      const idx=pool.findIndex(x=>x.job===job);
      if(idx>=0) return pool.splice(idx,1)[0];
    }
    return null;
  }

  /* ===== 자리 배치 순서: 1번 탱커/딜러 → 2~3번 본캐·전투력 균형 → 4번 호법성 → 5번 치유 ===== */

  /* 1번 자리 */
  const tank=takeMainFirst(ptIsTank);
  if(tank) party1.push(tank);

  const dealer=takeAltAcrossJobs(['살성','검성','권성']);
  if(dealer) party2.push(dealer);

  /* 본캐 수호성이 1파티 탱커로 들어갔는데 부캐 수호성이 같은 라운드에 더 있으면 2파티로 */
  let offTank=null;
  if(tank && tank.job==='수호성' && tank.charIndex===0){
    const idx=pool.findIndex(x=>x.job==='수호성' && x.charIndex!==0);
    if(idx>=0) offTank=pool.splice(idx,1)[0];
  }

  /* 5번 자리(치유)와 4번 자리(호법성)는 미리 빼서 맨 마지막에 순서대로 붙인다 */
  const heal1=takeAny(ptIsHeal);
  const heal2=takeAltFirst(ptIsHeal);

  const guardianIdxs=pool.map((x,i)=>i).filter(i=>ptIsGuardian(pool[i].job));
  const guardianForParty1=[], guardianForParty2=[];
  if(guardianIdxs.length>=1){
    const guardianObjs=guardianIdxs
      .map(i=>pool[i])
      .sort((a,b)=>(a.charIndex===0?1:0)-(b.charIndex===0?1:0));

    guardianObjs.forEach(obj=>{
      const idx=pool.indexOf(obj);
      if(idx>=0) pool.splice(idx,1);
    });

    const total=guardianObjs.length;
    const targetP2=total>=2 ? Math.floor(total/2) : 0;

    guardianObjs.forEach((obj,i)=>{
      if(i<targetP2) guardianForParty2.push(obj);
      else guardianForParty1.push(obj);
    });
  }

  /* 2~3번 자리: 본캐를 1파티로 몰아주고, 나머지 부캐는 전투력 균형으로 채운다
     (치유·호법성·오프탱커 몫은 이미 빼뒀으므로 그만큼 자리를 남겨둔다) */
  const p1Reserved=(heal1?1:0)+guardianForParty1.length;
  const p2Reserved=(heal2?1:0)+guardianForParty2.length+(offTank?1:0);
  let p1MidRemaining=Math.max(0, party1Size-party1.length-p1Reserved);
  let p2MidRemaining=Math.max(0, party2Size-party2.length-p2Reserved);

  const mainsInPool=[];
  for(let i=pool.length-1;i>=0;i--){
    if(pool[i].charIndex===0) mainsInPool.push(pool.splice(i,1)[0]);
  }
  mainsInPool.forEach(ch=>{
    if(p1MidRemaining>0){ party1.push(ch); p1MidRemaining--; }
    else if(p2MidRemaining>0){ party2.push(ch); p2MidRemaining--; }
    else party1.push(ch);
  });

  pool.sort((a,b)=>b.cp-a.cp);
  pool.forEach(ch=>{
    const p1Room=p1MidRemaining>0;
    const p2Room=p2MidRemaining>0;
    const p1Cp=party1.reduce((s,x)=>s+x.cp,0);
    const p2Cp=party2.reduce((s,x)=>s+x.cp,0);

    if(p1Room && (!p2Room || p1Cp<=p2Cp)){ party1.push(ch); p1MidRemaining--; }
    else if(p2Room){ party2.push(ch); p2MidRemaining--; }
    else party1.push(ch);
  });

  /* 오프탱커 → 2파티, 4번 자리(호법성) → 5번 자리(치유) 순으로 마지막에 붙인다 */
  if(offTank) party2.push(offTank);

  party1.push(...guardianForParty1);
  party2.push(...guardianForParty2);

  if(heal1) party1.push(heal1);
  if(heal2) party2.push(heal2);

  return {party1, party2};
}

function ptRenderMember(x){
  return `<div class="pt-member"><span class="pt-member-name">${x.label}</span><span class="pt-member-job">${x.job}</span><span class="pt-member-cp">${x.cp.toLocaleString()} 전투력</span></div>`;
}

/* 닉네임에서 [서버명] 태그를 떼고, 너무 길면 앞 2글자만 남겨 어색하지 않게 줄인다 */
function ptShortName(rawLabel){
  const stripped=String(rawLabel||'').replace(/\[[^\]]*\]/g,'').trim();
  if(!stripped) return stripped;
  return stripped.length<=3 ? stripped : stripped.slice(0,2);
}

let PT_ROUND_RESULTS=[];

function computePartyPlan(){
  const roster=ptReadRoster();
  const resultBox=document.getElementById('pt_result');
  if(!roster || !resultBox) return;

  const roundSlots=ptAssignRounds(roster);
  let html='';
  PT_ROUND_RESULTS=[];

  roundSlots.forEach((chars, r)=>{
    const {party1, party2}=ptSplitRound(chars, roster.n);
    PT_ROUND_RESULTS.push({party1, party2});

    const p1Cp=party1.reduce((s,x)=>s+x.cp,0);
    const p2Cp=party2.reduce((s,x)=>s+x.cp,0);
    const hasTank=party1.some(x=>ptIsTank(x.job));
    const hasHeal1=party1.some(x=>ptIsHeal(x.job));
    const hasAssassin2=party2.some(x=>['살성','검성','권성'].includes(x.job));
    const hasHeal2=party2.some(x=>ptIsHeal(x.job));

    html+=`<div class="card" style="margin-top:14px;">
      <div class="head" style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
        <h2>라운드 ${r+1} / ${roundSlots.length}</h2>
        <button type="button" class="pt-copy-btn" onclick="ptCopyRound(${r}, this)">📋 라운드 전체 복사</button>
      </div>
      <div class="body">
        <div class="pt-party-grid">
          <div class="pt-party-col">
            <div class="pt-party-title">1파티 · ${hasTank?'✅':'⚠️'} 탱커 · ${hasHeal1?'✅':'⚠️'} 치유<span class="pt-party-cp">전투력 합 ${p1Cp.toLocaleString()}</span></div>
            ${party1.map(ptRenderMember).join('')}
          </div>
          <div class="pt-party-col">
            <div class="pt-party-title">2파티 · ${hasAssassin2?'✅':'ℹ️'} 딜러(살성>검성>권성) · ${hasHeal2?'✅':'ℹ️'} 치유<span class="pt-party-cp">전투력 합 ${p2Cp.toLocaleString()}</span></div>
            ${party2.map(ptRenderMember).join('')}
          </div>
        </div>
      </div>
    </div>`;
  });

  resultBox.innerHTML=html;
  resultBox.scrollIntoView({ behavior:'smooth', block:'start' });
}

/* 라운드 전체(1파티+2파티) 인원 닉네임을 서버 태그 없이 줄여서 " // "로 이어 붙여 복사 */
async function ptCopyRound(r, btn){
  const round=PT_ROUND_RESULTS[r];
  if(!round) return;

  const names=[...round.party1, ...round.party2].map(x=>ptShortName(x.label));
  const text=names.join(' // ');
  const oldText=btn.textContent;

  try{
    await navigator.clipboard.writeText(text);
    btn.textContent='✅ 복사됨';
  }catch(e){
    prompt('아래 내용을 복사해주세요.', text);
  }

  setTimeout(()=>{ btn.textContent=oldText; }, 1800);
}

