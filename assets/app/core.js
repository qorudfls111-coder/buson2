// 휴대폰에서 표를 카드로 보여줄 때(m-table.css의 m-cards) 쓸 칸 이름을 붙인다. head: 카드 제목이 될 칸
function mLabels(root, head=0){
 root?.querySelectorAll('.m-cards table').forEach(t=>{
  const names=[...t.querySelectorAll('thead th')].map(h=>h.textContent.trim());
  t.querySelectorAll('tbody tr').forEach(r=>[...r.children].forEach((d,i)=>{ d.dataset.label=names[i]||''; d.classList.toggle('m-head',i===head); }));
 });
}
const $=s=>document.querySelector(s);
const parseNum=v=>Number(String(v ?? '').replace(/,/g,''))||0;
const val=id=>{const el=document.getElementById(id);return el?parseNum(el.value):0};
const nf=n=>Math.round(Number(n)||0).toLocaleString('ko-KR');
const money=n=>nf(n)+' 키나';
function short(n){const a=Math.abs(n);if(a>=100000000)return(n/100000000).toFixed(a>=1000000000?1:2).replace(/\.0+$/,'')+'억 키나';if(a>=10000)return(n/10000).toFixed(a>=1000000?0:1).replace(/\.0$/,'')+'만 키나';return money(n)}
function formatMoneyInput(el){
 // 숫자만 남겨 천 단위 콤마로 표기하고, 입력 중인 커서 위치(앞쪽 숫자 개수 기준)를 유지
 const v=String(el.value), focused=document.activeElement===el;
 const pos=focused&&el.selectionStart!=null?el.selectionStart:v.length;
 const digitsBefore=v.slice(0,pos).replace(/[^\d]/g,'').length;
 const neg=el.classList.contains('money')&&v.trim().startsWith('-');
 const digits=v.replace(/[^\d]/g,'');
 if(digits===''){el.value=neg?'-':'';return}
 const out=(neg?'-':'')+Number(digits).toLocaleString('ko-KR');
 if(out===v)return;
 el.value=out;
 if(focused){let i=neg?1:0,d=0;while(i<out.length&&d<digitsBefore){if(/\d/.test(out[i]))d++;i++}try{el.setSelectionRange(i,i)}catch(e){}}
}
document.querySelectorAll('.money').forEach(el=>{el.addEventListener('input',()=>formatMoneyInput(el));el.addEventListener('blur',()=>formatMoneyInput(el))});
// 나중에 그려지는 입력칸까지 포함해 .num-comma 는 모두 자동 콤마 (계산 리스너보다 먼저 처리)
document.addEventListener('input',e=>{const t=e.target;if(t&&t.classList&&t.classList.contains('num-comma'))formatMoneyInput(t)},true);
window.addEventListener('load',()=>document.querySelectorAll('.num-comma').forEach(formatMoneyInput));

function syncOdeFromDungeon(prefix){
 const incomeSel=$('#'+prefix+'_income');
 const odeSel=$('#'+prefix+'_ode');
 if(!incomeSel||!odeSel)return;
 const opt=incomeSel.options[incomeSel.selectedIndex];
 if(opt && opt.dataset.ode!==undefined) odeSel.value=opt.dataset.ode;
}
  function syncSanctuaryRunLock(){
  const typeEl = $('#d_content_type');
  const runsEl = $('#d_fare_runs');

  if(!typeEl || !runsEl) return;

  const isSanctuary = typeEl.value === 'sanctuary';

  if(isSanctuary){
    runsEl.innerHTML = '<option value="1">1판</option>';
    runsEl.value = '1';
    runsEl.disabled = true;
  }else{
    const current = Math.max(1, Number(runsEl.value) || 1);

    runsEl.innerHTML = Array.from(
      {length:10},
      (_,i) => `<option value="${i+1}">${i+1}판</option>`
    ).join('');

    runsEl.value = String(Math.min(current,10));
    runsEl.disabled = false;
  }
}
function driverMaxCount(){
 return $('#d_content_type')?.value==='sanctuary'?9:3;
}
function syncDriverPartySettings(){
  const countEl = $('#d_driverCount');
  const passengerEl = $('#d_passengers');
  const passengerLabel = $('#d_passengers_label');

  if(!countEl || !passengerEl) return;

  // 기존 기사 수 기억
  const previousDriver = Math.max(1, Number(countEl.value) || 1);

  // 기존에 선택한 손님 수 기억
  const previousPassenger = Math.max(1, Number(passengerEl.value) || 1);

  const maxDriver = driverMaxCount();

  // 기사 수 선택지 생성
  countEl.innerHTML = Array.from(
    {length:maxDriver},
    (_,i) => `<option value="${i+1}">${i+1}명</option>`
  ).join('');

  countEl.value = String(Math.min(previousDriver, maxDriver));

  const isSanctuary = $('#d_content_type')?.value === 'sanctuary';
  const driverCount = Number(countEl.value) || 1;

  // 파티 최대 인원
  const partySize = isSanctuary ? 10 : 5;

  // 기사 수를 제외하고 들어갈 수 있는 최대 손님 수
  const maxPassenger = Math.max(1, partySize - driverCount);

  // 손님 수는 직접 선택
  passengerEl.innerHTML = Array.from(
    {length:maxPassenger},
    (_,i) => `<option value="${i+1}">${i+1}명</option>`
  ).join('');

  // 기존 선택값이 가능한 범위면 그대로 유지
  // 초과할 때만 최대값으로 보정
  passengerEl.value = String(
    Math.min(previousPassenger, maxPassenger)
  );

  if(passengerLabel){
    passengerLabel.textContent = isSanctuary
      ? '손님 수 (10인 파티)'
      : '손님 수 (5인 파티)';
  }

  passengerEl.title = isSanctuary
    ? '기사 수를 제외한 범위에서 손님 수를 직접 선택합니다.'
    : '기사 수를 제외한 범위에서 손님 수를 직접 선택합니다.';

  setTimeout(renderFareCopyRows, 0);
}
  /* ===== 손님 수금 문구 생성기 ===== */
/* ===== 인기 버스 모집글 저장 / 복사 ===== */

const RECRUIT_DEFAULTS = {
  1: '2인버스/2판350만/입구대기/기여도O',
  2: '마족 올참딜버스/3판250만/기여도O',
  3: '천족/2인버스/2판350만/미터기O/입구대기'
};

function recruitStorageKey(n){
  return `buson2_recruit_template_${n}`;
}

function saveRecruitTemplate(n){
  const el = document.getElementById(`recruit_text_${n}`);
  if(!el) return;

  localStorage.setItem(recruitStorageKey(n), el.value);

  const oldText = el.value;
  el.value = '✅ 저장되었습니다.';

  setTimeout(()=>{
    el.value = oldText;
  },700);
}

async function copyRecruitTemplate(n){
  const el = document.getElementById(`recruit_text_${n}`);
  if(!el) return;

  const text = el.value.trim();
  if(!text) return;

  try{
    await navigator.clipboard.writeText(text);

    const oldText = el.value;
    el.value = '📋 복사되었습니다.';

    setTimeout(()=>{
      el.value = oldText;
    },700);

  }catch(err){
    el.select();
    document.execCommand('copy');
  }
}

function resetRecruitTemplate(n){
  const el = document.getElementById(`recruit_text_${n}`);
  if(!el) return;

  const defaultText = RECRUIT_DEFAULTS[n] || '';

  el.value = defaultText;
  localStorage.removeItem(recruitStorageKey(n));
}

function loadRecruitTemplates(){
  [1,2,3].forEach(n=>{
    const el = document.getElementById(`recruit_text_${n}`);
    if(!el) return;

    const saved = localStorage.getItem(recruitStorageKey(n));

    if(saved !== null){
      el.value = saved;
    }
  });
}

document.addEventListener('DOMContentLoaded', loadRecruitTemplates);
function fareCopyFormatKina(value){
  const n=Math.max(
    0,
    Math.floor(
      Number(String(value ?? '').replace(/,/g,'')) || 0
    )
  );

  if(!n)return '0키나';

  const eok=Math.floor(n / 100000000);
  const afterEok=n % 100000000;

  const man=Math.floor(afterEok / 10000);
  const rest=afterEok % 10000;

  const parts=[];

  if(eok>0){
    parts.push(eok.toLocaleString('ko-KR')+'억');
  }

  if(man>0){
    parts.push(man.toLocaleString('ko-KR')+'만');
  }

  if(rest>0){
    parts.push(rest.toLocaleString('ko-KR'));
  }

  return parts.join(' ')+'키나';
}


function fareCopyGetCurrentRows(){
  return Array.from(
    document.querySelectorAll('.fare-copy-row')
  ).map(row=>({
    name:row.querySelector('.fare-name')?.value || '',
    price:row.querySelector('.fare-price')?.value || ''
  }));
}


function fareCopyBuildText(name,price){
  const cleanName=String(name||'').trim();
  const amount=parseNum(price);

  return `${cleanName} > ${fareCopyFormatKina(amount).replace(/키나$/,'')}`;
}

function fareCopyUpdatePreview(row){
  if(!row)return;

  const name=row.querySelector('.fare-name')?.value || '';
  const price=row.querySelector('.fare-price')?.value || '';
  const preview=row.querySelector('.fare-copy-preview');

  if(!preview)return;

  if(!name.trim() && !parseNum(price)){
    preview.textContent='아이디와 수금액을 입력해주세요.';
    return;
  }

  preview.textContent=fareCopyBuildText(
    name || '아이디',
    price
  );
}


function renderFareCopyRows(){
  const box=$('#fare_copy_rows');
  if(!box)return;

  const old=fareCopyGetCurrentRows();

  const passengerCount=Math.max(
    0,
    Math.floor(val('d_passengers'))
  );

  const defaultFare=val('d_fare');

  if(passengerCount<=0){
    box.innerHTML=
      '<div class="note">손님 수가 설정되면 입력칸이 자동으로 생성됩니다.</div>';
    return;
  }

  box.innerHTML=Array.from(
    {length:passengerCount},
    (_,index)=>{

      const saved=old[index] || {};

      const name=saved.name || '';

      const price=
        saved.price !== undefined &&
        saved.price !== ''
          ? saved.price
          : defaultFare || '';

      return `
        <div class="fare-copy-row" data-fare-row="${index}">

          <div class="fare-copy-number">
            ${index+1}
          </div>

          <input
            class="fare-name"
            type="text"
            value="${escapeHtml(name)}"
            placeholder="손님 아이디"
            autocomplete="off"
          >

          <input
            class="fare-price money"
            type="text"
            value="${price ? nf(price) : ''}"
            placeholder="예: 2000211"
            inputmode="numeric"
          >

          <button
            type="button"
            class="fare-row-copy"
          >
            복사
          </button>

          <div class="fare-copy-preview"></div>

        </div>
      `;
    }
  ).join('');


  document.querySelectorAll('.fare-copy-row').forEach(row=>{

    const name=row.querySelector('.fare-name');
    const price=row.querySelector('.fare-price');
    const copy=row.querySelector('.fare-row-copy');

    fareCopyUpdatePreview(row);

    name?.addEventListener('input',()=>{
      fareCopyUpdatePreview(row);
    });

    price?.addEventListener('input',()=>{
      formatMoneyInput(price);
      fareCopyUpdatePreview(row);
    });

    copy?.addEventListener('click',async()=>{

      const customer=name?.value.trim() || '';
      const amount=parseNum(price?.value);

      if(!customer){
        fareCopySetStatus('손님 아이디를 입력해주세요.');
        name?.focus();
        return;
      }

      if(amount<=0){
        fareCopySetStatus('수금액을 입력해주세요.');
        price?.focus();
        return;
      }

      const text=fareCopyBuildText(customer,amount);

      await fareCopyToClipboard(text);

      copy.textContent='✓ 복사됨';

      setTimeout(()=>{
        copy.textContent='복사';
      },1200);

      fareCopySetStatus(
        customer+' 문구를 복사했습니다.'
      );
    });

  });
}


async function fareCopyToClipboard(text){
  try{

    if(
      navigator.clipboard &&
      window.isSecureContext
    ){
      await navigator.clipboard.writeText(text);
      return;
    }

  }catch(e){}

  const textarea=document.createElement('textarea');

  textarea.value=text;
  textarea.style.position='fixed';
  textarea.style.opacity='0';

  document.body.appendChild(textarea);

  textarea.focus();
  textarea.select();

  document.execCommand('copy');

  textarea.remove();
}


function fareCopySetStatus(text){
  const status=$('#fare_copy_status');

  if(!status)return;

  status.textContent=text;

  clearTimeout(
    window.fareCopyStatusTimer
  );

  window.fareCopyStatusTimer=setTimeout(()=>{
    status.textContent='';
  },2500);
}


/* 현재 버스비를 모든 손님에게 적용 */
$('#fare_fill_default')?.addEventListener('click',()=>{

  const fare=val('d_fare');

  document.querySelectorAll(
    '.fare-copy-row'
  ).forEach(row=>{

    const price=row.querySelector('.fare-price');

    if(price){
      price.value=fare ? nf(fare) : '';
      fareCopyUpdatePreview(row);
    }

  });

  fareCopySetStatus(
    '현재 버스비를 전체 손님에게 적용했습니다.'
  );
});

/* 전체 복사 */
$('#fare_copy_all')?.addEventListener('click',async()=>{

  const lines=[];

  document.querySelectorAll(
    '.fare-copy-row'
  ).forEach(row=>{

    const name=row.querySelector('.fare-name')?.value.trim() || '';
    const price=parseNum(
      row.querySelector('.fare-price')?.value
    );

    if(name && price>0){
      lines.push(
        fareCopyBuildText(name,price)
      );
    }

  });

  if(!lines.length){
    fareCopySetStatus(
      '복사할 손님 정보를 입력해주세요.'
    );
    return;
  }

  await fareCopyToClipboard(
lines.join(' / ')
  );

  fareCopySetStatus(
    lines.length+'명의 문구를 전체 복사했습니다.'
  );
});
function renderDrivers(preserve=true){
 const count=Math.max(1,Math.min(driverMaxCount(),Number($('#d_driverCount').value)||1));
 const old={};
 if(preserve){document.querySelectorAll('[data-block-driver]').forEach(x=>old[x.dataset.blockDriver]=x.value)}
 const names=Array.from({length:9},(_,i)=>String(i+1));

 const previous=$('#d_myDriver').value;
 $('#d_myDriver').innerHTML=names.slice(0,count).map(n=>`<option value="${n}">기사 ${n}</option>`).join('');
 const oldNameMap={A:'1',B:'2',C:'3'};
 const normalizedPrevious=oldNameMap[previous]||previous;
 if(names.slice(0,count).includes(normalizedPrevious))$('#d_myDriver').value=normalizedPrevious;

 if(count===2){
   $('#driverBlocks').innerHTML=names.slice(0,2).map(n=>`
   <div class="driver-block">
     <b>기사 ${n}</b>
     <label>연속 수금 판수</label>
     <div class="iwrap"><input id="d_block${n}" class="num-comma" inputmode="numeric" data-block-driver="${n}" value="${old[n]??0}"><span class="unit">판</span></div>
   </div>`).join('');
   $('#rotationNote').textContent='기사 1이 설정한 판수만큼 수금한 뒤 기사 2가 설정한 판수만큼 수금하고, 다시 1 → 2 순서로 반복합니다.';
   document.querySelectorAll('[data-block-driver]').forEach(x=>x.addEventListener('input',calcDriver));
 }else{
   $('#driverBlocks').innerHTML='';
   if(count===1){
     $('#rotationNote').textContent='기사 1명이 모든 판의 손님에게 계속 수금합니다. 연속 수금 판수 설정은 필요하지 않습니다.';
   }else{
     const passengers=Math.max(0,Math.floor(val('d_passengers')));
     const isSanctuary=$('#d_content_type')?.value==='sanctuary';
     if(isSanctuary && passengers>0){
       const totalFare=val('d_fare')*passengers;
       const fairPerDriver=count?totalFare/count:0;
       $('#rotationNote').textContent=`성역은 1판 고정입니다. 승객 ${passengers}명의 총 버스비를 기사 ${count}명에게 나누며, 필요한 승객은 아이템을 2개 이상 나눠 구매합니다. 기사 1명당 약 ${money(fairPerDriver)}씩 받습니다.`;
     }else{
       $('#rotationNote').textContent=`기사 ${count}명은 1 → ${count} 순서로 1판씩 번갈아 수금하는 방식으로 계산합니다.`;
     }
   }
 }
  setTimeout(renderFareCopyRows, 0);
 calcDriver();
}
function getDriverConfig(){
 const count=Math.max(1,Math.min(driverMaxCount(),Number($('#d_driverCount').value)||1));
 if(count===1) return [{name:'1',block:1}];
 if(count===2){
   return ['1','2'].map(n=>({name:n,block:Math.max(0,Math.floor(val('d_block'+n)))}));
 }
 return Array.from({length:count},(_,i)=>({name:String(i+1),block:1}));
}
function buildSanctuaryFairPlan(fare,passengers,driverCount){
 const totalFare=Math.max(0,Math.round(fare))*Math.max(0,passengers);
 const roundUnit=100000;
 const driverGross=[];
 let previousBoundary=0;

 for(let driverIndex=1;driverIndex<=driverCount;driverIndex++){
   const boundary=driverIndex===driverCount
     ?totalFare
     :Math.max(previousBoundary,Math.min(totalFare,Math.round((totalFare*driverIndex/driverCount)/roundUnit)*roundUnit));
   driverGross.push(boundary-previousBoundary);
   previousBoundary=boundary;
 }

 const transactions=[];
 let passengerIndex=0,driverIndex=0;
 let passengerRemaining=Math.max(0,Math.round(fare));
 let driverRemaining=driverGross[0]||0;

 while(passengerIndex<passengers && driverIndex<driverCount){
   if(passengerRemaining<=0){passengerIndex++;passengerRemaining=Math.max(0,Math.round(fare));continue}
   if(driverRemaining<=0){driverIndex++;driverRemaining=driverGross[driverIndex]||0;continue}
   const amount=Math.min(passengerRemaining,driverRemaining);
   if(amount>0)transactions.push({passenger:passengerIndex+1,driver:String(driverIndex+1),amount});
   passengerRemaining-=amount;
   driverRemaining-=amount;
 }

 return{totalFare,driverGross,transactions};
}
function calcDriver(){
 dgSync('d');
 const income=incomeOf('d'),cost=val('d_cost'),ode=val('d_ode'),mins=val('d_minutes'),fareInput=val('d_fare'),passengers=Math.max(0,Math.floor(val('d_passengers')));
const mine=$('#d_myDriver').value||'1',runs=Math.max(0,Math.floor(val('d_fare_runs'))),cfg=getDriverConfig();
const isSanctuary=$('#d_content_type')?.value==='sanctuary';
 const fare = runs > 0 ? fareInput / runs : 0;

 const farePerRunEl = $('#d_fare_per_run');
 if(farePerRunEl){
   farePerRunEl.textContent = '1판당 1명 버스비: ' + money(fare);
 }
 const schedule=[]; cfg.forEach(x=>{for(let i=0;i<x.block;i++)schedule.push(x.name)});
 const fairSanctuaryPlan=isSanctuary?buildSanctuaryFairPlan(fare,passengers,cfg.length):null;

 const WORLD_RATE=0.20;
 const LISTING_RATE=0.02;

 let total=0,paidPassengers=0,grossFareTotal=0,netFareTotal=0,totalSaleFee=0,totalListingFee=0,rows=[];

 if(runs>0){
   for(let i=0;i<runs;i++){
     const receiver=schedule.length?schedule[i%schedule.length]:'-';

     // 성역은 한 판 안에서 승객별 결제를 쪼개 모든 기사에게 거의 같은 금액이 돌아가게 한다.
     let grossFare=0,netFare=0,saleFee=0,listingFee=0;
     let receiverLabel=receiver==='-'?'-':`<span class="badge">기사 ${receiver}</span>`;

     if(fairSanctuaryPlan){
       const assigned=fairSanctuaryPlan.transactions;
       const mineTransactions=assigned.filter(x=>x.driver===mine);
       paidPassengers=new Set(mineTransactions.map(x=>x.passenger)).size;
       grossFare=mineTransactions.reduce((sum,x)=>sum+x.amount,0);
       saleFee=grossFare*WORLD_RATE;
       listingFee=grossFare*LISTING_RATE;
       netFare=grossFare-saleFee-listingFee;
       grossFareTotal+=grossFare;
       netFareTotal+=netFare;
       totalSaleFee+=saleFee;
       totalListingFee+=listingFee;
       receiverLabel=assigned.length?assigned.map(x=>`<span class="badge">손님 ${x.passenger} → 기사 ${x.driver} · ${money(x.amount)}</span>`).join(' '):'-';
     }else if(receiver===mine && fare>0 && passengers>0){
      paidPassengers=passengers;
      grossFare=fare*passengers;
       saleFee=grossFare*WORLD_RATE;
       listingFee=grossFare*LISTING_RATE;
       netFare=grossFare-saleFee-listingFee;

       grossFareTotal+=grossFare;
       netFareTotal+=netFare;
       totalSaleFee+=saleFee;
       totalListingFee+=listingFee;
     }

     const net=income+netFare-cost;
     total+=net;

     if(i<24){
       rows.push(`<tr>
         <td>${i+1}판</td>
         <td>${receiverLabel}</td>
         <td>${money(netFare)}</td>
         <td>${money(net)}</td>
       </tr>`);
     }
   }
 }

 const avg=runs?total/runs:0,perOde=ode?avg/ode:0,hour=mins?avg*60/mins:0;
 $('#d_avg').textContent=money(avg);$('#d_avg_short').textContent=short(avg);
 $('#d_total').textContent=money(total);$('#d_total_short').textContent=short(total);
 $('#d_perOde').textContent=ode?money(perOde):'오드 소모 없음';
 $('#d_hour').textContent=money(hour);$('#d_hour_short').textContent=short(hour)+'/시간';
 $('#d_paidRuns').textContent=nf(paidPassengers)+' 명';
 $('#d_fareTotal').textContent=money(netFareTotal);
 $('#d_table').innerHTML=rows.join('');

 $('#d_marketGross').textContent=money(grossFareTotal);
 const grossSub=$('#d_marketGrossSub');
 if(grossSub)grossSub.textContent=isSanctuary?'선택 기사에게 배정된 아이템 판매가 합계':'수금판 × 손님 수 × 버스비';
 $('#d_marketFees').textContent=money(totalSaleFee+totalListingFee);
 $('#d_marketNet').textContent=money(netFareTotal);
 $('#d_grandTotal').textContent=money(total);
 $('#d_marketFeesSub').textContent=`판매 ${money(totalSaleFee)} + 등록 ${money(totalListingFee)}`;

 if(fairSanctuaryPlan){
   const minDriverFare=Math.min(...fairSanctuaryPlan.driverGross);
   const maxDriverFare=Math.max(...fairSanctuaryPlan.driverGross);
   const splitPassengers=new Set(
     fairSanctuaryPlan.transactions
       .filter((x,index,all)=>all.some(y=>y.passenger===x.passenger && y.driver!==x.driver))
       .map(x=>x.passenger)
   );
$('#rotationNote').textContent=
  `성역 1판 공평 정산: 승객 ${passengers}명은 각각 ${money(fare)}를 결제합니다. ` +
  `${splitPassengers.size}명은 아이템을 나눠 구매하며, ` +
  `기사별 판매가는 ${money(minDriverFare)}~${money(maxDriverFare)}로 최대 ${money(maxDriverFare-minDriverFare)} 차이 납니다.`;
 }

 const note=$('#marketNote');
 if(note){
   const oneGross=fare;
   const oneSaleFee=oneGross*WORLD_RATE;
   const oneListingFee=oneGross*LISTING_RATE;
   const oneNet=Math.max(0,oneGross-oneSaleFee-oneListingFee);
   if(fairSanctuaryPlan){
     note.innerHTML=`승객 ${passengers}명 × <b>${money(fare)}</b> = 총 <b>${money(fairSanctuaryPlan.totalFare)}</b>을 기사 ${cfg.length}명에게 한 판 안에서 공평하게 나눕니다. 각 승객의 총 결제액은 그대로이며, 아래 결과표에 구매할 기사와 아이템 가격이 표시됩니다.`;
 }else{
  const totalGross = fareInput;
  const totalSaleFee = totalGross * WORLD_RATE;
  const totalListingFee = totalGross * LISTING_RATE;
  const totalNet = Math.max(0, totalGross - totalSaleFee - totalListingFee);
  const netPerRun = runs > 0 ? totalNet / runs : 0;

  note.innerHTML=
    `손님 1명당 총 버스비 <b>${money(totalGross)}</b> → ` +
    `거래 수수료 <b>${money(totalSaleFee)}</b> + ` +
    `등록 수수료 2% <b>${money(totalListingFee)}</b> 차감 → ` +
    `실제 총 수금 <b>${money(totalNet)}</b> / 1명` +
    (runs > 0
      ? `<br><span style="color:#8df0bd;font-weight:800;">${runs}판 기준 1판당 실제 수금: ${money(netPerRun)}</span>`
      : '');
}
 }
}
function simpleStats(p){
  const income = incomeOf(p);
  const inputCost = val(p+'_cost');
  const ode = val(p+'_ode');
  const mins = val(p+'_minutes');
  const runs = Math.max(0, Math.floor(val(p+'_runs')));
  const owned = val(p+'_ownedOde');

  // 부캐 버스는 입력한 금액을 전체 판수의 총 버스비로 사용
  // 본부는 기존처럼 판당 소비 키나로 사용
  const cost = (p === 's' && runs > 0)
    ? inputCost / runs
    : inputCost;

  const net = income - cost;
  const perOde = ode ? net / ode : 0;
  const hour = mins ? net * 60 / mins : 0;
  const total = net * runs;
  const possible = ode ? Math.floor(owned / ode) : 0;

  return {
    income,
    cost,
    inputCost,
    ode,
    mins,
    runs,
    owned,
    net,
    perOde,
    hour,
    total,
    possible,
    possibleProfit: possible * net
  };
}
function calcSimple(p){
 dgSync(p);
 const x=simpleStats(p);
   if(p === 's'){
   const perRunEl = $('#s_cost_per_run');
   if(perRunEl){
     perRunEl.textContent = '1판당 버스비: ' + money(x.cost);
   }
 }
 let extra='';
 if(p==='s'){
   const busSpend=x.inputCost;

   // 부캐 버스에서 선택한 던전/보상 프리셋을 그대로 본부 기준으로 사용.
   const sameDungeonIncome=x.income;
   const sameDungeonOde=val('s_ode');
   const mainNetPerRun=sameDungeonIncome; // 본부는 같은 던전, 버스비 지출 0으로 비교
   const mainTotalForSameRuns=mainNetPerRun*x.runs;
   const diff=mainTotalForSameRuns-x.total;

   extra=`
   <div class="metric"><div class="k">버스 총 지출</div><div class="v">${money(busSpend)}</div><div class="s">${x.runs}판 × ${money(x.cost)}</div></div>
   <div class="metric"><div class="k">같은 던전 본부 총 순수익</div><div class="v">${money(mainTotalForSameRuns)}</div><div class="s">${x.runs}판 · 버스비 지출 0 기준</div></div>
   <div class="metric"><div class="k">본부 대비 손익</div><div class="v ${diff>0?'spec-bad':diff<0?'spec-ok':''}">${diff>0?'- ':diff<0?'+ ':''}${money(Math.abs(diff))}</div><div class="s">${diff>0?'같은 던전을 본부로 돌았을 때보다 손해':diff<0?'같은 던전을 본부로 돌았을 때보다 이득':'본부와 동일'}</div></div>
   <div class="metric"><div class="k">같은 던전 오드 기준</div><div class="v">${sameDungeonOde?nf(sameDungeonOde)+' 오드':'오드 소모 없음'}</div><div class="s">부캐 버스에서 선택한 던전 기준</div></div>`;
 }
 $('#'+p+'_metrics').innerHTML=`<div class="metric"><div class="k">한 판 순수익</div><div class="v green">${money(x.net)}</div><div class="s">${short(x.net)}</div></div><div class="metric"><div class="k">오드 1당 순수익</div><div class="v">${x.ode?money(x.perOde):'오드 소모 없음'}</div><div class="s">오드 효율</div></div><div class="metric"><div class="k">시간당 순수익</div><div class="v gold">${money(x.hour)}</div><div class="s">${short(x.hour)}/시간</div></div><div class="metric"><div class="k">${x.runs}판 총 순수익</div><div class="v">${money(x.total)}</div><div class="s">${short(x.total)}</div></div><div class="metric"><div class="k">보유 오드로 가능한 판수</div><div class="v">${x.ode?nf(x.possible)+' 판':'오드 소모 없음'}</div><div class="s">오드 ${nf(x.owned)}</div></div><div class="metric"><div class="k">보유 오드 예상 순수익</div><div class="v">${x.ode?money(x.possibleProfit):'-'}</div><div class="s">${x.ode?short(x.possibleProfit):'오드를 쓰지 않는 던전'}</div></div>${extra}`
}

function fieldsFor(tab){
 if(tab==='driver'){
const arr=['d_content_type','d_dungeon','d_income','d_loot','d_ode','d_minutes','d_fare','d_fare_runs','d_passengers','d_driverCount','d_myDriver'];
   if(Number($('#d_driverCount').value)===2){
     arr.push('d_block1','d_block2');
   }
   return arr;
 }
 if(tab==='main')return['m_content_type','m_income','m_cost','m_ode','m_minutes','m_runs','m_ownedOde'];
 return['s_content_type','s_dungeon','s_income','s_loot','s_cost','s_ode','s_minutes','s_runs','s_ownedOde'];
}
  /* ===== 손님 수금 문구 저장 / 복원 ===== */
function captureFareCopyRows(){
  return Array.from(document.querySelectorAll('.fare-copy-row')).map(row=>({
    name: row.querySelector('.fare-name')?.value || '',
    price: row.querySelector('.fare-price')?.value || ''
  }));
}

function restoreFareCopyRows(rows){
  if(!Array.isArray(rows)) return;

  // 현재 기사 수/손님 수 기준으로 칸을 먼저 생성
  renderFareCopyRows();

  setTimeout(()=>{
    const rowEls=document.querySelectorAll('.fare-copy-row');

    rows.forEach((saved,index)=>{
      const row=rowEls[index];
      if(!row) return;

      const nameEl=row.querySelector('.fare-name');
      const priceEl=row.querySelector('.fare-price');

      if(nameEl) nameEl.value=saved.name || '';

      if(priceEl){
        priceEl.value=saved.price || '';
        if(priceEl.value) formatMoneyInput(priceEl);
      }

      fareCopyUpdatePreview(row);
    });
  },0);
}
function saveTab(tab){const data={};fieldsFor(tab).forEach(id=>data[id]=$('#'+id).value);try{localStorage.setItem('buson2-v5-'+tab,JSON.stringify(data));const msg=$('#msg_'+tab);msg.textContent='✓ '+({driver:'버스 기사',main:'본부',sub:'부캐 버스'}[tab])+' 설정을 따로 저장했습니다.';setTimeout(()=>msg.textContent='',3000)}catch(e){$('#msg_'+tab).textContent='저장에 실패했습니다.'}}
function loadTab(tab){try{const raw=localStorage.getItem('buson2-v5-'+tab),msg=$('#msg_'+tab);if(!raw){msg.textContent='저장된 설정이 없습니다.';return}const d=JSON.parse(raw);
 if(tab==='driver'){
   $('#d_driverCount').value=d.d_driverCount||1;
   if(d.d_myDriver==='A')d.d_myDriver='1';
   if(d.d_myDriver==='B')d.d_myDriver='2';
   if(d.d_myDriver==='C')d.d_myDriver='3';
   if(d.d_blockA!=null && d.d_block1==null)d.d_block1=d.d_blockA;
   if(d.d_blockB!=null && d.d_block2==null)d.d_block2=d.d_blockB;
   syncDriverPartySettings();
   renderDrivers(false);
   Object.entries(d).forEach(([id,v])=>{if($('#'+id))$('#'+id).value=v});
   if(Number($('#d_driverCount').value)===2){
     renderDrivers(true);
     Object.entries(d).forEach(([id,v])=>{if($('#'+id))$('#'+id).value=v});
   }
   restoreIncome('d',d);
   syncDriverPartySettings();
   calcDriver();
 }else{Object.entries(d).forEach(([id,v])=>{if($('#'+id))$('#'+id).value=v});if(tab!=='main')restoreIncome('s',d);calcSimple(tab==='main'?'m':'s')}
 document.querySelectorAll('.money').forEach(formatMoneyInput);msg.textContent='✓ 저장된 설정을 불러왔습니다.';setTimeout(()=>msg.textContent='',3000)}catch(e){$('#msg_'+tab).textContent='불러오기에 실패했습니다.'}}

const TAB_SLOT_COUNT=5;
const TAB_SLOT_LABELS={driver:'버스 기사',main:'본부',sub:'부캐 버스'};
function tabSlotKey(tab,slot){return`buson2-${tab}-slot-${slot}`}
function tabSlotNameKey(tab,slot){return`buson2-${tab}-slot-name-${slot}`}
function readTabSlot(tab,slot){
 try{const data=JSON.parse(localStorage.getItem(tabSlotKey(tab,slot))||'{}');return data&&typeof data==='object'?data:{}}catch(e){return{}}
}
function readTabSlotName(tab,slot){return localStorage.getItem(tabSlotNameKey(tab,slot))||''}
function renderTabSaveSlots(){
 document.querySelectorAll('[data-tab-save-slots]').forEach(panel=>{
   const tab=panel.dataset.tabSaveSlots;
   panel.innerHTML=`<div class="spec-save-head"><div><b>💾 ${TAB_SLOT_LABELS[tab]} 설정 저장</b><span>이름을 적고 최대 5개까지 저장할 수 있습니다.</span></div></div><div class="spec-save-grid">${Array.from({length:TAB_SLOT_COUNT},(_,index)=>{
     const slot=index+1;
     return `<div class="spec-save-slot tab-save-slot" data-tab="${tab}" data-tab-slot="${slot}"><div class="slot-top"><b>저장 ${slot}</b><span id="${tab}_slot_status_${slot}">비어 있음</span></div><input id="${tab}_slot_name_${slot}" class="slot-name" placeholder="예: 성역 기사 ${slot}" maxlength="20"><div class="slot-actions"><button type="button" class="slot-save" data-tab-slot-save="${slot}" data-tab="${tab}">저장</button><button type="button" class="slot-load" data-tab-slot-load="${slot}" data-tab="${tab}">불러오기</button><button type="button" class="slot-delete" data-tab-slot-delete="${slot}" data-tab="${tab}">삭제</button></div></div>`;
   }).join('')}</div>`;
   updateTabSlotUI(tab);
 });
}
function updateTabSlotUI(tab){
 for(let slot=1;slot<=TAB_SLOT_COUNT;slot++){
   const hasData=Object.keys(readTabSlot(tab,slot)).length>0;
   const card=document.querySelector(`.tab-save-slot[data-tab="${tab}"][data-tab-slot="${slot}"]`);
   const status=$('#'+tab+'_slot_status_'+slot);
   const input=$('#'+tab+'_slot_name_'+slot);
   card?.classList.toggle('has-data',hasData);
   if(status)status.textContent=hasData?'저장됨':'비어 있음';
   if(input && document.activeElement!==input)input.value=readTabSlotName(tab,slot);
 }
}
function saveTabSlot(tab,slot){
 const data={};

 fieldsFor(tab).forEach(id=>{
   const el=$('#'+id);
   if(el)data[id]=el.value;
 });

 // 버스 기사 저장 시 손님 아이디 + 수금액도 같이 저장
 if(tab==='driver'){
   data.fareCopyRows=captureFareCopyRows();
 }
 const input=$('#'+tab+'_slot_name_'+slot);
 const name=(input?.value||'').trim()||('저장 '+slot);
 localStorage.setItem(tabSlotKey(tab,slot),JSON.stringify(data));
 localStorage.setItem(tabSlotNameKey(tab,slot),name);
 $('#msg_'+tab).textContent=`✓ ${TAB_SLOT_LABELS[tab]} 저장 ${slot} · "${name}"에 저장했습니다.`;
 updateTabSlotUI(tab);
}
function applyTabSlotSettings(tab,data){
 if(tab==='driver'){
   if(data.d_content_type){$('#d_content_type').value=data.d_content_type;updateIncomeOptions('d')}
   $('#d_driverCount').value=data.d_driverCount||1;
   syncDriverPartySettings();renderDrivers(false);
   Object.entries(data).forEach(([id,value])=>{if($('#'+id))$('#'+id).value=value});
   if(Number($('#d_driverCount').value)===2){renderDrivers(true);Object.entries(data).forEach(([id,value])=>{if($('#'+id))$('#'+id).value=value})}
restoreIncome('d',data);
syncDriverPartySettings();
syncSanctuaryRunLock();
calcDriver();

if(data.fareCopyRows){
  restoreFareCopyRows(data.fareCopyRows);
}
 }else{
   const prefix=tab==='main'?'m':'s';
   if(data[prefix+'_content_type']){$('#'+prefix+'_content_type').value=data[prefix+'_content_type'];updateIncomeOptions(prefix)}
   Object.entries(data).forEach(([id,value])=>{if($('#'+id))$('#'+id).value=value});
   restoreIncome(prefix,data);
   calcSimple(prefix);
 }
 document.querySelectorAll('.money').forEach(formatMoneyInput);
}
function loadTabSlot(tab,slot){
 const data=readTabSlot(tab,slot);
 const name=readTabSlotName(tab,slot)||('저장 '+slot);
 if(!Object.keys(data).length){$('#msg_'+tab).textContent=`${TAB_SLOT_LABELS[tab]} 저장 ${slot}은 비어 있습니다.`;return}
 applyTabSlotSettings(tab,data);
 $('#msg_'+tab).textContent=`✓ ${TAB_SLOT_LABELS[tab]} 저장 ${slot} · "${name}"을 불러왔습니다.`;
}
function deleteTabSlot(tab,slot){
 const name=readTabSlotName(tab,slot)||('저장 '+slot);
 if(!Object.keys(readTabSlot(tab,slot)).length){$('#msg_'+tab).textContent=`${TAB_SLOT_LABELS[tab]} 저장 ${slot}은 이미 비어 있습니다.`;return}
 localStorage.removeItem(tabSlotKey(tab,slot));
 localStorage.removeItem(tabSlotNameKey(tab,slot));
 $('#msg_'+tab).textContent=`✓ ${TAB_SLOT_LABELS[tab]} 저장 ${slot} · "${name}"을 삭제했습니다.`;
 updateTabSlotUI(tab);
}
function saveTabSlotName(tab,slot){
 const input=$('#'+tab+'_slot_name_'+slot);
 if(!input)return;
 const name=input.value.trim();
 if(name)localStorage.setItem(tabSlotNameKey(tab,slot),name);else localStorage.removeItem(tabSlotNameKey(tab,slot));
 updateTabSlotUI(tab);
}

function selectedDungeonLabel(prefix){
 const select=$('#'+prefix+'_income');
 return select?.options?.[select.selectedIndex]?.textContent||'-';
}

function selectedContentTypeLabel(prefix){
 const type=$('#'+prefix+'_content_type')?.value||'expedition';
 return type==='transcendence'?'초월':type==='sanctuary'?'성역':'원정';
}

function driverAverage(){
 const cfg=getDriverConfig();
 const totalBlocks=cfg.reduce((a,x)=>a+x.block,0);
 const mine=$('#d_myDriver').value||'1';
 const myBlock=(cfg.find(x=>x.name===mine)||{block:0}).block;
 const income=incomeOf('d');
 const cost=val('d_cost');
 const ode=val('d_ode');
 const mins=val('d_minutes');
const fareInput=val('d_fare');
const passengers=val('d_passengers');
const runs=Math.max(0,Math.floor(val('d_fare_runs')));
const fare=runs>0 ? fareInput/runs : 0;
const isSanctuary=$('#d_content_type')?.value==='sanctuary';
const share=isSanctuary
  ? (cfg.length ? 1/cfg.length : 0)
  : (totalBlocks ? myBlock/totalBlocks : 0);

const grossFare=fare*passengers*share;
const netFare=grossFare*0.78;
const net=income+netFare-cost;

 return{
   key:'driver',
   name:'버스 기사 '+mine,
   type:selectedContentTypeLabel('d'),
   dungeon:selectedDungeonLabel('d'),
   net,
   ode,
   mins,
   perOde:ode?net/ode:0,
   hour:mins?net*60/mins:0
 };
}

function compareItemFromSimple(prefix,name){
 const x=simpleStats(prefix);
 return{
   key:prefix,
   name,
   type:selectedContentTypeLabel(prefix),
   dungeon:selectedDungeonLabel(prefix),
   net:x.net,
   ode:x.ode,
   mins:x.mins,
   perOde:x.perOde,
   hour:x.hour
 };
}

function compareRank(items,key){
 return [...items]
   .filter(x=>Number.isFinite(x[key]) && x[key]>0)
   .sort((a,b)=>b[key]-a[key]);
}

function buildCompare(){
  const odeBudget=Math.max(0,Math.floor(val('cmp_ode_budget')||0));

  const items=[
    driverAverage(),
    compareItemFromSimple('s','부캐 버스')
  ].map(x=>{
    const odeRuns=x.ode>0?Math.floor(odeBudget/x.ode):0;
    const odeProfit=odeRuns*x.net;

    return{
      ...x,
      odeRuns,
      odeProfit
    };
  });

  const netRank=compareRank(items,'net');
  const odeRank=compareRank(items,'perOde');
  const budgetRank=compareRank(items,'odeProfit');

  function bestCard(label,rank,valueKey,valueFormat,subFn){
    const x=rank[0];

    if(!x){
      return `<div class="compare-best">
        <div class="compare-best-label">${label}</div>
        <div class="compare-best-name">비교 대상 없음</div>
        <div class="compare-best-sub">각 탭의 입력값을 확인해주세요.</div>
      </div>`;
    }

    return `<div class="compare-best winner">
      <div class="compare-best-label">${label}</div>
      <div class="compare-best-name">🏆 ${x.name}</div>
      <div class="compare-best-value">${valueFormat(x[valueKey])}</div>
      <div class="compare-best-sub">${subFn(x)}</div>
    </div>`;
  }

  $('#compareBest').innerHTML=[
    bestCard(
      '판당 순수익 1위',
      netRank,
      'net',
      money,
      x=>`${x.type} · ${escapeHtml(x.dungeon)}`
    ),
    bestCard(
      '오드 1당 순수익 1위',
      odeRank,
      'perOde',
      money,
      x=>`판당 ${nf(x.ode)} 오드`
    ),
    bestCard(
      `오드 ${nf(odeBudget)} 기준 총수익 1위`,
      budgetRank,
      'odeProfit',
      money,
      x=>`${nf(x.odeRuns)}판 가능 · 판당 ${nf(x.ode)} 오드`
    )
  ].join('');

  const netMap=new Map(netRank.map((x,i)=>[x.key,i+1]));
  const odeMap=new Map(odeRank.map((x,i)=>[x.key,i+1]));

  const rows=[...items]
    .sort((a,b)=>(b.net||0)-(a.net||0))
    .map((x,i)=>{
      const netRankNo=netMap.get(x.key);
      const odeRankNo=odeMap.get(x.key);
      const invalidOde=x.ode<=0;

      return `<tr class="${i===0&&x.net>0?'compare-row-rank1':''}">
        <td>
          <span class="compare-rank-badge ${netRankNo===1?'first':''}">
            ${netRankNo?netRankNo+'위':'-'}
          </span>
        </td>

        <td>
          <div class="compare-method">
            <b>${x.name}</b>
            <small>${x.type} · ${escapeHtml(x.dungeon)}</small>
          </div>
        </td>

        <td>
          ${money(x.net)}
          ${netRankNo===1?'<span class="compare-positive"> · 최고</span>':''}
        </td>

        <td class="${invalidOde?'compare-muted':''}">
          ${invalidOde?'-':money(x.perOde)}
          ${odeRankNo===1?'<span class="compare-positive"> · 최고</span>':''}
        </td>

        <td class="${invalidOde?'compare-muted':''}">
          ${invalidOde?'오드 소모 없음':`${nf(x.ode)} 오드`}
        </td>

        <td class="${invalidOde?'compare-muted':''}">
          ${invalidOde?'-':`${nf(x.odeRuns)}판<br><b>${money(x.odeProfit)}</b>`}
        </td>
      </tr>`;
    }).join('');

  $('#compareBox').innerHTML=`
    <div class="compare-table-wrap m-cards m-two m-stack">
      <table>
        <thead>
          <tr>
            <th>판당 수익 순위</th>
            <th>방식</th>
            <th>판당 순수익</th>
            <th>오드 1당 순수익</th>
            <th>판당 소비 오드</th>
            <th>오드 ${nf(odeBudget)} 사용 시</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
  mLabels($('#compareBox'),1);
}

function escapeHtml(text){
 return String(text??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}
const SPEC_IDS=[
 'sp_attack_on','sp_destroy','sp_power','sp_weapon_min','sp_weapon_max','sp_atk_inc',
 'sp_dmg','sp_weapon','sp_critdmg','sp_fb','sp_front','sp_back','sp_smash','sp_perfect','sp_multihit','sp_pve','sp_boss',
 'sp_mode','sp_crit_rate','sp_direction','sp_fb_rate','sp_smash_resist','sp_party_healer','sp_party_dmg','sp_target_crit_resist','sp_target_dmg_resist','sp_target_critdmg_resist','sp_target_perfect_resist','sp_guaranteed_crit_share'
];
const SIM_IDS=['sim_attack','sim_weapon','sim_dmg','sim_critdmg','sim_fb','sim_smash'];
// 파티 버프 (9/27 인게임 툴팁 + 11/11 공식 업데이트 노트의 변화량)
// - 격앙 파티 PVE 피해 증폭 = 레벨당 0.5% (Lv35 17.5%), 수호성은 고결의 갑주를 항상 켜므로 1.5배 26.25%로 본다
// - 불패의 진언·보호의 빛 Lv25: PVE 피해 증폭 17.5% (5% + 레벨당 0.5%), 완벽 10% (둘은 중복되지 않는다)
// - 불패의 진언: 강타 5%, 치명타 피해 증폭 5%
//   질풍의 권능: 파티원 공격력 10%, 무기 피해 증폭 5% (22.5초 유지·재시전 1분 30초 → 평균 25%로 반영)
// - 보호의 빛 Lv25 특화: 강타 5%
//   대지의 축복(대지의 징벌 적중, 유지 30초·재시전 30초): 파티원 강타 5%, 공격력 5%
const PARTY_HEALER_BUFF={
 none:{dmg:0,smash:0,perfect:0,critDmg:0,atk:0,weapon:0,note:''},
 hobeop:{dmg:17.5,smash:5,perfect:10,critDmg:5,atk:10*0.25,weapon:5*0.25,
  note:'피해 증폭 17.5% · 강타 5% · 완벽 10% · 치명타 피해 증폭 5% + 질풍의 권능 공격력 10% · 무기 피해 증폭 5% (22.5초/1분 30초라 평균 25%로 반영)'},
 chiyu:{dmg:17.5,smash:10,perfect:10,critDmg:0,atk:5,weapon:0,
  note:'피해 증폭 17.5% · 강타 10% (보호의 빛 5% + 대지의 축복 5%) · 완벽 10% · 공격력 5%'}
};
function partyHealerBuff(){return PARTY_HEALER_BUFF[$('#sp_party_healer')?.value]||PARTY_HEALER_BUFF.none}
// 예전 저장값(파티 강타 / 파티 피해증폭 선택)을 힐러 버프 / 격앙 버프로 바꿔 불러온다
const SPEC_OLD_GYEOK=['40','28','33.75','65','53','47.5','56.25','58.75'];
const SPEC_OLD_HEALER_DMG=['25','22.5','65','53','47.5','56.25','58.75'];
function specMigrate(d){
 if(!d||typeof d!=='object')return d;
 const dm=String(d.sp_party_dmg??'0');
 if(!('sp_party_healer' in d)&&('sp_party_smash' in d||'sp_party_dmg' in d)){
  const sm=String(d.sp_party_smash??'0');
  d.sp_party_healer=sm==='5'?'hobeop':(sm==='10'||sm==='12')?'chiyu':SPEC_OLD_HEALER_DMG.includes(dm)?'hobeop':'none';
 }
 delete d.sp_party_smash;
 // 격앙 하향(11/11) 전 값은 현재 값으로 바꾼다
 if('sp_party_dmg' in d)d.sp_party_dmg=(dm==='26.25'||SPEC_OLD_GYEOK.includes(dm))?'26.25':'0';
 // 돌파 부위 수 입력칸은 없어졌다 (돌파 효과가 스탯창 피해 증폭으로 이동)
 ['sp_break','sp_break5','sp_break4','sp_break3','sp_break2','sp_break1'].forEach(k=>{delete d[k]});
 if('sp_attack_on' in d&&!('sp_atk_inc' in d))d.sp_atk_inc='12';
 // 1인 모드 버튼이 생기기 전 저장값은 파티 기준
 if('sp_attack_on' in d&&d.sp_mode!=='solo')d.sp_mode='party';
 // 전후방 피해 증폭 칸(12/23)이 생기기 전 저장값은 0
 if('sp_attack_on' in d&&!('sp_fb' in d))d.sp_fb='0';
 return d;
}

function clamp(v,min,max){return Math.max(min,Math.min(max,v))}
function sv(id){return parseNum($('#'+id)?.value)}

function getSpec(){
 const healer=partyHealerBuff();
 return {
  // 펫 이해도 옵션 때문에 "모든 장비 해제 시 공격력"을 정확히 알 수 없어 입력을 없애고, 스탯창 공격력 전체를 장비 공격력으로 본다
  attackOn:sv('sp_attack_on'), attackOff:0,
  destroy:sv('sp_destroy'), power:sv('sp_power'), atkExtra:Math.max(0,sv('sp_atk_inc')), weaponMin:sv('sp_weapon_min'), weaponMax:sv('sp_weapon_max'), weaponEnhance:0,
  dmg:sv('sp_dmg'), weapon:sv('sp_weapon'), critDmg:sv('sp_critdmg'),
fb:sv('sp_fb'), front:sv('sp_front'), back:sv('sp_back'), smash:sv('sp_smash'),
perfect:sv('sp_perfect'),
multihit:sv('sp_multihit'),
pve:sv('sp_pve'),
boss:sv('sp_boss'),
  solo:$('#sp_mode')?.value==='solo',
  critRate:clamp(sv('sp_crit_rate'),0,80), direction:($('#sp_direction')?.value||'back'), fbRate:clamp(sv('sp_fb_rate'),0,100),
  smashResist:clamp(sv('sp_smash_resist'),0,100),
  partySmash:healer.smash, partyDmg:healer.dmg+sv('sp_party_dmg'),
  partyPerfect:healer.perfect, partyCritDmg:healer.critDmg, partyAtk:healer.atk, partyWeapon:healer.weapon,
  targetCritResist:clamp(sv('sp_target_crit_resist'),0,100),
  targetDmgResist:clamp(sv('sp_target_dmg_resist'),0,100),
  targetCritDmgResist:clamp(sv('sp_target_critdmg_resist'),0,100),
  targetPerfectResist:clamp(sv('sp_target_perfect_resist'),0,100),
  guaranteedCritShare:clamp(sv('sp_guaranteed_crit_share'),0,100)
 }
}

// 공개된 계산 구조를 참고한 독립 구현.
// 공격력 증가는 파괴 0.1%p + 위력 0.1%p + 그 외 공격력 증가(데바니온·장비 각인) 합산.
// 돌파는 11/11 패치로 피해 증폭이 되어 스탯창 피해 증폭에 포함되므로 여기서 더하지 않는다.
// 완벽 계산의 무기 범위에는 주무기 최소/최대만 사용한다.
// 가더 공격력은 attackOn에 이미 포함되므로 완벽 최대값 기준에는 별도로 중복 반영하지 않는다.
function perfectData(s){
  const min=Math.max(0,s.weaponMin||0);
  const max=Math.max(min,s.weaponMax||0);

  const hasRange=max>min && min>0;

  const chance=
    clamp(
      (s.perfect||0)+(s.partyPerfect||0)-(s.targetPerfectResist||0),
      0,
      100
    )/100;

  if(!hasRange){
    return {
      hasRange:false,
      chance,
      factor:1,
      min,
      max,
      avg:0,
      perfectDamage:0
    };
  }

  // 완벽이 발동하지 않았을 때 평균 데미지
  const avg=(min+max)/2;

  // 완벽 발동:
  // 최대 공격력 기반 데미지 + 추가 피해 5%
  const perfectDamage=max*1.05;

  // 완벽 확률을 반영한 기대값
  const expected=
    avg*(1-chance)
    +
    perfectDamage*chance;

  const factor=
    avg>0
      ? expected/avg
      : 1;

  return {
    hasRange:true,
    chance,
    factor,
    min,
    max,
    avg,
    perfectDamage
  };
}
  function multihitExpected(statPercent){
  const s = Math.max(0, Number(statPercent) || 0) / 100;

  const first = Math.min(1, s + 0.20);
  const chain = Math.min(1, s + 0.50);

  return 1 + 0.055 * first * (
    1 +
    chain +
    chain * chain +
    chain * chain * chain
  );
}

function multihitGain(statPercent, addPercent = 1){
  const before = multihitExpected(statPercent);
  const after = multihitExpected(
    Number(statPercent) + Number(addPercent)
  );

  if(before <= 0) return 0;

  return (after / before - 1) * 100;
}

  // 추가 공격력은 공격력 증가 효과를 받고, 최대 공격력은 현재 완벽 확률과 추가피해 5%를 반영해 계산.
function deriveAttack(s, flatGearAdd=0, extraAdditionalAttack=0, extraMaxAttack=0){
 // 공격력 증가 % = 파괴 0.1 + 위력 0.1 + 그 외(데바니온·장비 각인, 입력값)
 const wornInc=1+(s.destroy*0.1+s.power*0.1+(s.atkExtra||0))/100;
 const offInc=wornInc;

 const baseRaw=offInc>0 ? s.attackOff/offInc : s.attackOff;
 const wornRaw=wornInc>0 ? s.attackOn/wornInc : s.attackOn;
 const gearRaw=Math.max(0,wornRaw-baseRaw);

 const baseAttack=baseRaw*wornInc;
 const gearAttack=(gearRaw+flatGearAdd)*wornInc;
 const perfect=perfectData(s);

 // 파티 공격력 버프는 공격력 증가 %에 더하고, 파티 무기 피해 증폭은 무피증에 더한다
 const buffScale=wornInc>0 ? (wornInc+(s.partyAtk||0)/100)/wornInc : 1;
 const weaponMul=1+(s.weapon+(s.partyWeapon||0))/100;

 // 기존 계산기의 공격력 비교값
 const coreAttack=(baseAttack + gearAttack*weaponMul)*buffScale;

 // 추가 공격력: 공증 적용, 무피증은 적용하지 않는 비교 모델
 const additionalDelta=extraAdditionalAttack*wornInc*buffScale;

// 최대 공격력: 비완벽 구간에서는 평균적으로 절반 기여,
// 완벽 발동 구간에서는 최대공격력 전부에 추가피해 5%까지 반영.
const maxWeight=0.5+(0.55*perfect.chance);
const maxDelta=extraMaxAttack*wornInc*buffScale*maxWeight*weaponMul;

// 완벽은 무기 최소~최대 평균 대비
// 최대공격력 기반 데미지 × 1.05가 발동할 확률로 기대값을 계산.
 const perfectAdjustedCore=coreAttack*perfect.factor;
 const effectiveAttack=perfectAdjustedCore+additionalDelta+maxDelta;

 return {
   wornInc,offInc,baseRaw,gearRaw,baseAttack,gearAttack,
   coreAttack,effectiveAttack,additionalDelta,maxDelta,perfect
 };
}
// 1인 모드(11/25)와 악몽(12/2): 후방 피해 증폭의 50%가 전방 피해 증폭에 더해진다
// 12/23부터 펫·마석·영석 몫은 전후방 피해 증폭(방향 상관없이 적용)이라 여기에는 아르카나·날개 등에 남은 후방 값만 들어간다
function specFrontAmp(s){return s.front+(s.solo?s.back*0.5:0)}
let SP_MODE_PREV=null;
function spSetMode(mode){
 const now=$('#sp_mode').value==='solo'?'solo':'party';
 if(mode===now)return;
 const ids=['sp_direction','sp_party_healer','sp_party_dmg'];
 if(mode==='solo'){
  // 혼자 들어가므로 전방 기준·파티 버프 없음으로 바꾸고, 파티로 돌아오면 되돌린다
  SP_MODE_PREV=Object.fromEntries(ids.map(id=>[id,$('#'+id).value]));
  $('#sp_direction').value='front';$('#sp_party_healer').value='none';$('#sp_party_dmg').value='0';
 }else if(SP_MODE_PREV){
  ids.forEach(id=>{$('#'+id).value=SP_MODE_PREV[id]});
  SP_MODE_PREV=null;
 }else $('#sp_direction').value='back';
 $('#sp_mode').value=mode;
 calcSpec();
}
function spRenderMode(s){
 document.querySelectorAll('.sp-mode-btn').forEach(b=>{const on=(b.dataset.spMode==='solo')===!!s.solo;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});
 const note=$('#sp_mode_note');if(!note)return;
 const f=v=>Number(v.toFixed(2));
 note.innerHTML=s.solo
  ?`후방 피해 증폭의 50%를 전방에 더해 계산합니다: 전방 ${f(s.front)}% + 후방 ${f(s.back)}%의 절반 ${f(s.back*0.5)}% = <b style="color:#8df0bd">전방 ${f(specFrontAmp(s))}%</b>. 전후방 피해 증폭 ${f(s.fb||0)}%는 방향과 상관없이 그대로 들어갑니다. 위 칸에는 스탯창 값을 그대로 두세요. 누르면 주 공격 방향은 전방, 파티 버프는 없음으로 바뀝니다. 내가 호법성·치유성·수호성이면 내 버프는 아래에서 다시 고르세요.`
  :'원정·초월 1인 모드나 악몽 기준으로 보려면 "1인 모드 · 악몽"을 누르세요. 후방 피해 증폭의 50%가 전방에 더해지는 효과가 자동으로 들어갑니다. 12/23부터 펫·마석 몫은 전후방 피해 증폭이라 방향과 상관없이 들어가고, 이 효과는 아르카나·날개 등에 남은 후방 피해 증폭에만 해당합니다.';
}
document.querySelectorAll('.sp-mode-btn').forEach(b=>b.addEventListener('click',()=>spSetMode(b.dataset.spMode)));
function totalMultiplier(s, flatGearAdd=0, extraAdditionalAttack=0, extraMaxAttack=0){
 const a=deriveAttack(s,flatGearAdd,extraAdditionalAttack,extraMaxAttack);

 const cappedDmg=clamp(s.dmg,0,200);
 const cappedPve=clamp(s.pve,0,200);
 const cappedBoss=clamp(s.boss,0,200);
 const effectiveDmgPct=cappedDmg+cappedPve+cappedBoss+s.partyDmg-s.targetDmgResist;
 const general=Math.max(0.01,1+effectiveDmgPct/100);

 const normalCritChance=clamp(s.critRate-s.targetCritResist,0,80)/100;
 const critBonus=Math.max(0,0.5+(s.critDmg+(s.partyCritDmg||0)-s.targetCritDmgResist)/100);
 const normalCritExpected=1+normalCritChance*critBonus;
 const guaranteedCritExpected=1+critBonus;

 const mainDirChance=clamp(s.fbRate,0,100)/100;
 const frontChance=s.direction==='front' ? mainDirChance : (1-mainDirChance);
 const backChance=s.direction==='back' ? mainDirChance : (1-mainDirChance);
 const fbAll=s.fb||0;
 const fbExpected=1+((specFrontAmp(s)+fbAll)/100)*frontChance+((s.back+fbAll)/100)*backChance;

 const smashChance=clamp(s.smash+s.partySmash-s.smashResist,0,100)/100;
 const smashExpected=1+smashChance;

 const common=a.effectiveAttack*general*fbExpected*smashExpected;
 const normalTotal=common*normalCritExpected;
 const guaranteedTotal=common*guaranteedCritExpected;
 const share=clamp(s.guaranteedCritShare,0,100)/100;
 const mixedTotal=normalTotal*(1-share)+guaranteedTotal*share;

 return {
  attack:a,general,fbExpected,smashExpected,smashChance,perfectExpected:a.perfect.factor,perfectChance:a.perfect.chance,
  normalCritChance,normalCritExpected,guaranteedCritExpected,
  normalTotal,guaranteedTotal,mixedTotal,total:mixedTotal
 };
}

function gainPct(base,next){return base>0?(next/base-1)*100:0}

let currentRankMode='mixed';
function scoreByMode(result,mode){
 if(mode==='normal')return result.normalTotal;
 if(mode==='guaranteed')return result.guaranteedTotal;
 return result.mixedTotal;
}
function calcSpec(){
 const s=getSpec();
 const base=totalMultiplier(s);
 const partyNote=$('#sp_party_note');
 if(partyNote)partyNote.textContent=partyHealerBuff().note;
 spRenderMode(s);


 $('#sp_base_attack').textContent=nf(Math.round(s.attackOn));
 $('#sp_gear_attack').textContent=nf(Math.round(base.attack.gearAttack*(1+s.weapon/100)));
 $('#sp_effective_attack').textContent=nf(Math.round(base.attack.effectiveAttack));
 $('#sp_base_mult').textContent='공격력 증가 × '+base.attack.wornInc.toFixed(2)+' (파괴+위력 '+((s.destroy+s.power)*0.1).toFixed(1)+'% · 그 외 '+s.atkExtra.toFixed(1)+'%)';
 $('#sp_gear_mult').textContent='무피증 × '+(1+s.weapon/100).toFixed(2);

 $('#sp_normal_score').textContent=nf(Math.round(base.normalTotal));
 $('#sp_guaranteed_score').textContent=nf(Math.round(base.guaranteedTotal));
 $('#sp_mixed_score').textContent=nf(Math.round(base.mixedTotal));
 $('#sp_mixed_desc').textContent='확정 치명 비중 '+s.guaranteedCritShare.toFixed(0)+'%';

 $('#sp_expectations').innerHTML=[
   `피증 기대 × ${base.general.toFixed(3)}`,
   `일반 치명 × ${base.normalCritExpected.toFixed(3)} (${(base.normalCritChance*100).toFixed(1)}%)`,
   `확정 치명 × ${base.guaranteedCritExpected.toFixed(3)}`,
   `강타 × ${base.smashExpected.toFixed(3)} (실발동 ${(base.smashChance*100).toFixed(1)}%)`,
   `완벽 × ${base.perfectExpected.toFixed(3)} (실발동 ${(base.perfectChance*100).toFixed(1)}%)`,
   `방향피증 × ${base.fbExpected.toFixed(3)} (${s.direction==='back'?'후방':'전방'} ${s.fbRate.toFixed(0)}%${s.solo?' · 1인 모드':''})`
 ].map(x=>`<span class="pill">${x}</span>`).join('');

 renderRankings();
 calcSimulator();
 renderABCompare();
 calcGearCompare();
}

function renderRankings(){
 const s=getSpec();
 const base=totalMultiplier(s);
 const pctStep=1;
 const attackStep=10;

const tests=[
  {key:'fb',name:'전후방 피해 증폭',amount:pctStep,unit:'%',apply:t=>({...t,fb:(t.fb||0)+pctStep})},
  {key:'front',name:'전방 피해 증폭',amount:pctStep,unit:'%',apply:t=>({...t,front:t.front+pctStep})},
  {key:'back',name:'후방 피해 증폭',amount:pctStep,unit:'%',apply:t=>({...t,back:t.back+pctStep})},
  {key:'smash',name:'강타',amount:pctStep,unit:'%',apply:t=>({...t,smash:t.smash+pctStep})},
  {key:'perfect',name:'완벽',amount:pctStep,unit:'%',apply:t=>({...t,perfect:t.perfect+pctStep})},
  {key:'multihit',
  name:'다단히트',
  amount:1,
  unit:'%',
  multihit:true
},
  {key:'weapon',name:'무기 피해 증폭',amount:pctStep,unit:'%',apply:t=>({...t,weapon:t.weapon+pctStep})},
  {key:'critDmg',name:'치명타 피해 증폭',amount:pctStep,unit:'%',apply:t=>({...t,critDmg:t.critDmg+pctStep})},
  {key:'dmg',name:'피해 증폭',amount:pctStep,unit:'%',apply:t=>({...t,dmg:t.dmg+pctStep})},
  {key:'pve',name:'PVE 피해 증폭',amount:pctStep,unit:'%',apply:t=>({...t,pve:t.pve+pctStep})},
  {key:'boss',name:'보스 피해 증폭',amount:pctStep,unit:'%',apply:t=>({...t,boss:t.boss+pctStep})},

  // 1티어 공격력 +10
  // 공격력% + 무기 피해 증폭 적용
  {
    key:'attack',
    name:'공격력',
    amount:10,
    unit:'',
    flat:10
  },

  // 추가 공격력 +16
  // 공격력%만 적용 / 무기 피해 증폭 미적용
  {
    key:'addAttack',
    name:'추가 공격력',
    amount:16,
    unit:'',
    extraAdditionalAttack:16
  },

// 최대 공격력 +20
// 비완벽 평균 기여 = +10
// 완벽 발동 시 기여 = +21 (+20 × 1.05)
// 현재 완벽 확률에 따라 자동 가중
  {
    key:'maxAttack',
    name:'최대 공격력',
    amount:20,
    unit:'',
    extraMaxAttack:20
  }
];

 const baseScore=scoreByMode(base,currentRankMode);
 const rows=tests.map(t=>{
  let next;

  if(t.key==='attack'){
    // 일반 공격력:
    // 공격력% + 무기 피해 증폭 적용
    next=totalMultiplier(s,t.flat,0,0);

  }else if(t.key==='addAttack'){
    // 추가 공격력:
    // 공격력%만 적용
    next=totalMultiplier(s,0,t.extraAdditionalAttack,0);

  }else if(t.key==='maxAttack'){
// 최대 공격력:
// 비완벽에서는 증가량의 평균 절반,
// 완벽 발동 시 최대 증가량 + 추가피해 5%까지 반영
// deriveAttack()의 완벽 기대값과 함께 계산
    next=totalMultiplier(s,0,0,t.extraMaxAttack);
}else if(t.key==='multihit'){
  const gain=multihitGain(s.multihit,1);

  return {
    ...t,
    gain,
    perUnit:gain
  };

  }else{
    next=totalMultiplier(t.apply(s));
  }

  const gain=gainPct(
    baseScore,
    scoreByMode(next,currentRankMode)
  );

  return {
    ...t,
    gain,
    perUnit:t.amount>0 ? gain/t.amount : 0
  };
}).sort((a,b)=>b.gain-a.gain);

 const max=Math.max(...rows.map(x=>x.gain),0.001);

 $('#sp_rankings').innerHTML=rows.map(r=>`
   <div class="eff-row">
    <div class="eff-label">
  ${r.key==='multihit'
    ? `다단히트 <span class="muted">${s.multihit.toFixed(0)}% → ${(s.multihit+1).toFixed(0)}%</span>`
    : `${escapeHtml(r.name)} <span class="muted">+${nf(r.amount)}${r.unit}</span>`
  }
</div>
    <div class="eff-track"><div class="eff-fill" style="width:${Math.max(2,r.gain/max*100)}%"></div></div>
    <div class="eff-value-wrap">
      <span class="eff-value">+${r.gain.toFixed(2)}%</span>
      <small>1단위당 +${r.perUnit.toFixed(3)}%</small>
    </div>
   </div>`).join('');

 const top=rows.slice(0,3);
 $('#sp_invest_summary').innerHTML=top.map((r,i)=>`
   <div class="invest-best-card ${i===0?'first':''}">
     <div class="rank">${i===0?'🏆 1위':i===1?'🥈 2위':'🥉 3위'}</div>
     <div class="name">
  ${r.key==='multihit'
    ? `다단히트 ${s.multihit.toFixed(0)}% → ${(s.multihit+1).toFixed(0)}%`
    : `${escapeHtml(r.name)} +${nf(r.amount)}${r.unit}`
  }
</div>
     <div class="gain">+${r.gain.toFixed(2)}%</div>
     <div class="unitgain">1단위당 +${r.perUnit.toFixed(3)}%</div>
   </div>`).join('');

 const warnings=[];
 if(!(s.weaponMax>s.weaponMin && s.weaponMin>0)){
   warnings.push('완벽·최대 공격력 효율을 계산하려면 주무기 기본 최소/최대 공격력을 입력해주세요. 괄호 안 (+숫자)는 현재 총 공격력에 이미 포함되므로 입력하지 않습니다.');
 }
 const effectiveSmash=s.smash+s.partySmash-s.smashResist;
 const smashRemain=Math.max(0,100-effectiveSmash);

 if(smashRemain<=0){
   warnings.push('강타는 현재 조건에서 실발동률 100%에 도달해 추가 강타 효율이 0%입니다.');
 }else if(smashRemain<pctStep){
   warnings.push(`강타는 약 +${smashRemain.toFixed(1)}%까지만 현재 보스 저항 기준으로 추가 효율이 있습니다.`);
 }

 if(s.direction==='back'&&s.fbRate>=70){
   warnings.push(`후방 유지율 ${s.fbRate.toFixed(0)}% 기준으로 후방 피해 증폭이 더 유리하게 반영됩니다.`);
 }else if(s.direction==='front'&&s.fbRate>=70){
   warnings.push(`전방 유지율 ${s.fbRate.toFixed(0)}% 기준으로 전방 피해 증폭이 더 유리하게 반영됩니다.`);
 }

 if(base.normalCritChance>=0.8){
   warnings.push('일반 스킬 예상 치명타율은 현재 80% 상한으로 계산되고 있습니다.');
 }

 warnings.push('무기 피해 증폭은 스탯창 공격력 전체에 적용되는 것으로 계산한 근사값이라, 펫 이해도처럼 장비 밖에서 오는 공격력이 많으면 실제보다 조금 높게 나올 수 있습니다.');

 const warningEl=$('#sp_invest_warning');
 warningEl.innerHTML=warnings.map(x=>'• '+escapeHtml(x)).join('<br>');
 warningEl.classList.toggle('show',warnings.length>0);

 const maxRollTests=[
   {name:'피해 증폭',roll:3.0,unit:'%',apply:t=>({...t,dmg:Math.min(200,t.dmg+3.0)}),capped:s.dmg>=200},
   {name:'PVE 피해 증폭',roll:3.0,unit:'%',apply:t=>({...t,pve:Math.min(200,t.pve+3.0)}),capped:s.pve>=200},
   {name:'보스 피해 증폭',roll:3.0,unit:'%',apply:t=>({...t,boss:Math.min(200,t.boss+3.0)}),capped:s.boss>=200},
   {name:'무기 피해 증폭',roll:2.4,unit:'%',apply:t=>({...t,weapon:t.weapon+2.4})},
   {name:'치명타 피해 증폭',roll:3.0,unit:'%',apply:t=>({...t,critDmg:t.critDmg+3.0})},
   {name:'전후방 피해 증폭',roll:3.0,unit:'%',apply:t=>({...t,fb:(t.fb||0)+3.0})},
   {name:'강타',roll:2.4,unit:'%',apply:t=>({...t,smash:t.smash+2.4})},
   {name:'추가 공격력',roll:16,unit:'',kind:'additionalAttack'},
   {name:'최대 공격력',roll:20,unit:'',kind:'maxAttack'}
 ];

 const mrBase=scoreByMode(base,currentRankMode);
 const mrRows=maxRollTests.map(t=>{
  let next;
  let gain;

  if(t.kind==='additionalAttack'){
    next=totalMultiplier(s,0,16,0);
    gain=gainPct(mrBase,scoreByMode(next,currentRankMode));
  }
  else if(t.kind==='maxAttack'){
    next=totalMultiplier(s,0,0,20);
    gain=gainPct(mrBase,scoreByMode(next,currentRankMode));
  }
  else{
    next=totalMultiplier(t.apply(s));
    gain=gainPct(mrBase,scoreByMode(next,currentRankMode));
  }

  const unavailable=t.kind==='maxAttack' && !base.attack.perfect.hasRange;

  if(unavailable) gain=-1;

  return {...t,gain,unavailable};

}).sort((a,b)=>b.gain-a.gain);

 const mrBox=$('#sp_maxroll_eff');
 if(mrBox){
   mrBox.innerHTML=mrRows.map((r,i)=>`
     <div class="maxroll-card ${i===0?'best':''}">
       <div class="mr-name">${i===0?'🏆 ':''}${escapeHtml(r.name)}</div>
       <div class="mr-roll">맥옵 +${Number.isInteger(r.roll)?r.roll:r.roll.toFixed(1)}${r.unit||""}</div>
       <div class="mr-gain">${r.unavailable?"—":"+"+r.gain.toFixed(2)+"%"}</div>
       <div class="mr-status">${r.kind==='maxAttack'&&!base.attack.perfect.hasRange?'무기 최소/최대 입력 필요':(r.capped?'상한 도달':'현재 세팅 기준 예상 딜 상승')}</div>
     </div>
   `).join('');
 }
}

const GEAR_COMPARE_FIELDS=[
 ['attack','공격력',''],['addatk','추가 공격력',''],['maxatk','최대 공격력',''],
 ['dmg','피해 증폭','%'],['weapon','무기 피해 증폭','%'],['critdmg','치명타 피해 증폭','%'],
 ['fb','전후방 피해 증폭','%'],['front','전방 피해 증폭','%'],['back','후방 피해 증폭','%'],['smash','강타','%'],
 ['perfect','완벽','%'],['pve','PVE 피해 증폭','%'],['boss','보스 피해 증폭','%'],
 ['atkinc','공격력 증가','%']
];


let gearCompareType='gear';

function setGearCompareType(type){
 gearCompareType=type;
 document.querySelectorAll('.gc-type').forEach(btn=>btn.classList.toggle('active',btn.dataset.gcType===type));

 const cfg={
  gear:{
   title:'🛡️ 장비 교체 비교',
   subtitle:'현재 장비 한 부위와 교체할 장비의 옵션을 입력하면 현재 캐릭터 스펙을 기준으로 예상 실딜 변화를 비교합니다.',
   a:'현재 장비',as:'지금 착용 중인 한 부위',b:'교체 장비',bs:'바꿀 장비 한 부위',
   guide:'현재 스탯창에는 기존 장비 옵션이 이미 반영되어 있습니다. 아래에는 비교할 장비 한 부위의 옵션만 입력하세요.'
  },
  pet:{
   title:'🐾 펫 이해도 옵션 비교',
   subtitle:'현재 펫 이해도 옵션과 바꿀 옵션의 실전 딜 효율을 같은 계산식으로 비교합니다.',
   a:'현재 펫 옵션',as:'현재 적용 중인 이해도 옵션',b:'변경 펫 옵션',bs:'바꿀 이해도 옵션',
   guide:'현재 전체 스펙에는 기존 펫작이 이미 포함되어 있으므로 현재 옵션과 변경 옵션만 입력하세요.'
  }
 }[type]||null;
 if(!cfg)return;

 $('#gc_title').textContent=cfg.title;
 $('#gc_subtitle').textContent=cfg.subtitle;
 $('#gc_a_title').textContent=cfg.a;
 $('#gc_a_sub').textContent=cfg.as;
 $('#gc_b_title').textContent=cfg.b;
 $('#gc_b_sub').textContent=cfg.bs;
 $('#gc_guide').innerHTML='<b>입력 방법</b> '+cfg.guide+' 계산기는 <b>B − A 차이만</b> 현재 스펙에 반영합니다.';
 calcGearCompare();
}

document.querySelectorAll('.gc-type').forEach(btn=>btn.addEventListener('click',()=>setGearCompareType(btn.dataset.gcType)));

function gearCompareRead(side){
 const o={};
 GEAR_COMPARE_FIELDS.forEach(([key])=>{o[key]=parseNum($('#gc_'+side+'_'+key)?.value)});
 return o;
}
function gearCompareAdjustedSpec(base,a,b){
 const d={};
 GEAR_COMPARE_FIELDS.forEach(([key])=>d[key]=(b[key]||0)-(a[key]||0));
 // 공격력 증가 %가 바뀌면 스탯창 공격력도 같은 비율로 바뀐다
 const inc=1+(base.destroy*0.1+base.power*0.1+(base.atkExtra||0))/100;
 const nextInc=Math.max(0.01,inc+d.atkinc/100);
 return {
   spec:{...base,attackOn:base.attackOn*nextInc/inc,atkExtra:(base.atkExtra||0)+d.atkinc,dmg:base.dmg+d.dmg,weapon:base.weapon+d.weapon,critDmg:base.critDmg+d.critdmg,
     fb:(base.fb||0)+(d.fb||0),front:base.front+d.front,back:base.back+d.back,smash:base.smash+d.smash,
     perfect:base.perfect+d.perfect,pve:base.pve+d.pve,boss:base.boss+d.boss},
   delta:d
 };
}
function signedPct(v){const n=Number(v)||0;return (n>=0?'+':'')+n.toFixed(2)+'%'}

function calcGearCompare(){
 const baseSpec=getSpec();
 const a=gearCompareRead('a'),b=gearCompareRead('b');
 const adjusted=gearCompareAdjustedSpec(baseSpec,a,b),d=adjusted.delta;
 const before=totalMultiplier(baseSpec);
 const after=totalMultiplier(adjusted.spec,d.attack,d.addatk,d.maxatk);

 const normal=gainPct(before.normalTotal,after.normalTotal);
 const guaranteed=gainPct(before.guaranteedTotal,after.guaranteedTotal);
 const mixed=gainPct(before.mixedTotal,after.mixedTotal);

 const gainEl=$('#gc_gain');
 if(gainEl){
   gainEl.textContent=signedPct(mixed);
   gainEl.classList.toggle('negative',mixed<-0.005);
   gainEl.classList.toggle('neutral',Math.abs(mixed)<=0.005);
 }
 $('#gc_normal').textContent=signedPct(normal);
 $('#gc_guaranteed').textContent=signedPct(guaranteed);
 $('#gc_mixed').textContent=signedPct(mixed);

 let verdict='거의 동일한 세팅입니다.';
 if(mixed>0.05)verdict=gearCompareType==='gear'?'✅ B 장비 교체 추천':'✅ B 펫 옵션 변경 추천';
 else if(mixed<-0.05)verdict=gearCompareType==='gear'?'❌ 현재 A 장비 유지 추천':'❌ 현재 A 펫 옵션 유지 추천';
 $('#gc_verdict').textContent=verdict;

 const chips=[];
 GEAR_COMPARE_FIELDS.forEach(([key,label,unit])=>{
   const v=d[key]||0;
   if(Math.abs(v)<1e-9)return;
   chips.push(`<span class="gear-delta-chip ${v>0?'pos':'neg'}">${escapeHtml(label)} ${v>0?'+':''}${nf(v)}${unit}</span>`);
 });
 $('#gc_deltas').innerHTML=chips.length?chips.join(''):'<span class="gear-delta-chip">A와 B의 입력 옵션이 같습니다.</span>';

 const notes=[];
 if((a.maxatk||b.maxatk)&&!(baseSpec.weaponMax>baseSpec.weaponMin&&baseSpec.weaponMin>0))
   notes.push('최대 공격력 효율은 스펙 입력에서 주무기 최소/최대 공격력을 입력해야 정확히 비교할 수 있습니다.');
 if(a.perfect!==b.perfect&&!(baseSpec.weaponMax>baseSpec.weaponMin&&baseSpec.weaponMin>0))
   notes.push('완벽 효율은 주무기 최소/최대 공격력 범위가 없으면 차이가 반영되지 않습니다.');
 notes.push('공격력·추가 공격력·최대 공격력도 현재 A 장비 수치를 다시 더하지 않고 B−A 차이만 반영합니다.');
 if(gearCompareType==='gear')notes.push('돌파 단계가 다르면 무기·가더·장신구는 단계마다 피해 증폭 1%(인장은 무기 피해 증폭, 아뮬렛은 PVE 피해 증폭)를 위 칸에 더해 주세요. 무기·가더는 공격력 30, 목걸이·귀걸이·반지·팔찌·브로치는 공격력 20도 단계마다 오릅니다.');
 notes.push('현재 입력된 보스 저항, 전/후방 유지율, 치명 조건과 딜사이클을 그대로 사용합니다.');
 $('#gc_note').innerHTML=notes.map(x=>'• '+escapeHtml(x)).join('<br>');
}

function swapGearCompare(){
 GEAR_COMPARE_FIELDS.forEach(([key])=>{
   const a=$('#gc_a_'+key),b=$('#gc_b_'+key);
   if(!a||!b)return;
   const tmp=a.value;a.value=b.value;b.value=tmp;
 });
 calcGearCompare();
}
function resetGearCompare(){
 GEAR_COMPARE_FIELDS.forEach(([key])=>{
   const a=$('#gc_a_'+key),b=$('#gc_b_'+key);
   if(a)a.value='0';if(b)b.value='0';
 });
 calcGearCompare();
}

function calcSimulator(){
 const s=getSpec();
 const base=totalMultiplier(s);
 const nextSpec={...s,
   weapon:s.weapon+sv('sim_weapon'),
   dmg:s.dmg+sv('sim_dmg'),
   critDmg:s.critDmg+sv('sim_critdmg'),
   fb:(s.fb||0)+sv('sim_fb'),
   smash:s.smash+sv('sim_smash')
 };
 const next=totalMultiplier(nextSpec,sv('sim_attack'));
 const g=gainPct(base.mixedTotal,next.mixedTotal);
 $('#sim_gain').textContent=(g>=0?'+':'')+g.toFixed(2)+'%';
 $('#sim_effective').textContent=`혼합 기준 ${nf(Math.round(base.mixedTotal))} → ${nf(Math.round(next.mixedTotal))}`;
}


function snapshotSpec(){
 const d={};
 SPEC_IDS.forEach(id=>d[id]=$('#'+id)?.value??'');
 return d;
}
function specFromSnapshot(d){
 const current=snapshotSpec();
 Object.entries(specMigrate(d)||{}).forEach(([id,v])=>{if($('#'+id))$('#'+id).value=v});
 const s=getSpec();
 Object.entries(current).forEach(([id,v])=>{if($('#'+id))$('#'+id).value=v});
 return s;
}
function saveAB(which){
 const d=snapshotSpec();
 localStorage.setItem('buson2-spec-'+which,JSON.stringify(d));
 const select=$('#sp_ab_slot_'+which);
 if(select)select.value='';
 renderABCompare();
}
function getABData(which){
 const select=$('#sp_ab_slot_'+which);
 const slot=select?.value||'';
 if(slot){
   const data=readSpecSlot(Number(slot));
   const savedName=readSpecSlotName(Number(slot))||('저장 '+slot);
   if(!data||!Object.keys(data).length){
     return {data:{},name:'저장 '+slot+' · 비어 있음',empty:true};
   }
   return {data,name:'저장 '+slot+' · '+savedName,empty:false};
 }
 let data={};
 try{data=specMigrate(JSON.parse(localStorage.getItem('buson2-spec-'+which)||'{}'))}catch(e){data={}}
 return {
   data,
   name:Object.keys(data).length?'직접 저장한 '+which.toUpperCase()+' 세팅':'저장값 없음',
   empty:!Object.keys(data).length
 };
}
function updateABSlotOptions(){
 ['a','b'].forEach(which=>{
   const select=$('#sp_ab_slot_'+which);
   if(!select)return;
   const currentValue=select.value;
   for(let slot=1;slot<=SPEC_SLOT_COUNT;slot++){
     const option=select.querySelector('option[value="'+slot+'"]');
     if(!option)continue;
     const data=readSpecSlot(slot);
     const name=readSpecSlotName(slot)||('저장 '+slot);
     option.textContent=Object.keys(data).length
       ? '저장 '+slot+' · '+name
       : '저장 '+slot+' · 비어 있음';
   }
   select.value=currentValue;
 });
}
const AB_DIFF_FIELDS=[
 {id:'sp_attack_on',label:'공격력',type:'number',digits:0},
 {id:'sp_destroy',label:'파괴',type:'number',digits:0},
 {id:'sp_power',label:'위력',type:'number',digits:0},
 {id:'sp_weapon_min',label:'무기 최소 공격력',type:'number',digits:0},
 {id:'sp_weapon_max',label:'무기 최대 공격력',type:'number',digits:0},
 {id:'sp_atk_inc',label:'그 외 공증',type:'percent',digits:1},
 {id:'sp_dmg',label:'피증',type:'percent',digits:1},
 {id:'sp_weapon',label:'무피증',type:'percent',digits:1},
 {id:'sp_critdmg',label:'치피증',type:'percent',digits:1},
 {id:'sp_fb',label:'전후방피증',type:'percent',digits:1},
 {id:'sp_front',label:'전피증',type:'percent',digits:1},
 {id:'sp_back',label:'후피증',type:'percent',digits:1},
 {id:'sp_smash',label:'강타',type:'percent',digits:1},
 {id:'sp_perfect',label:'완벽',type:'percent',digits:1},
 {id:'sp_multihit',label:'다단히트',type:'percent',digits:1},
 {id:'sp_pve',label:'PVE피증',type:'percent',digits:1},
 {id:'sp_boss',label:'보스피증',type:'percent',digits:1},
 {id:'sp_crit_rate',label:'치명타율',type:'percent',digits:1},
 {id:'sp_fb_rate',label:'방향 유지율',type:'percent',digits:1},
 {id:'sp_smash_resist',label:'강타 저항',type:'percent',digits:1},
 {id:'sp_party_dmg',label:'격앙 버프',type:'percent',digits:2},
 {id:'sp_target_crit_resist',label:'치명 저항',type:'percent',digits:1},
 {id:'sp_target_dmg_resist',label:'피해 내성',type:'percent',digits:1},
 {id:'sp_target_critdmg_resist',label:'치피 내성',type:'percent',digits:1},
 {id:'sp_target_perfect_resist',label:'완벽 저항',type:'percent',digits:1},
 {id:'sp_guaranteed_crit_share',label:'확정치명 비중',type:'percent',digits:1}
];

function abSnapshotNumber(data,id){
 return Number(String(data?.[id]??'0').replace(/,/g,''))||0;
}
function abPrettyNumber(v,digits=1){
 const n=Number(v)||0;
 if(digits===0)return Math.round(n).toLocaleString('ko-KR');
 return n.toFixed(digits).replace(/\.0+$/,'');
}
function renderABDifferences(aData,bData){
  const box=$('#sp_ab_differences');
  if(!box)return;

  const positive=[];
  const negative=[];
  const changes=[];

  const dirA=aData?.sp_direction||'back';
  const dirB=bData?.sp_direction||'back';

  /* 방향이 바뀐 경우 */
  if(dirA!==dirB){
    const name=v=>v==='front'?'전방':'후방';

    changes.push(
      `<span class="ab-diff-chip change">방향 ${name(dirA)} → ${name(dirB)}</span>`
    );
  }

  /* 파티 / 1인 모드가 바뀐 경우 */
  const modeA=aData?.sp_mode==='solo',modeB=bData?.sp_mode==='solo';
  if(modeA!==modeB){
    changes.push(`<span class="ab-diff-chip change">콘텐츠 ${modeA?'1인 모드':'파티'} → ${modeB?'1인 모드':'파티'}</span>`);
  }

  /* 힐러 버프가 바뀐 경우 */
  const healerA=aData?.sp_party_healer||'none';
  const healerB=bData?.sp_party_healer||'none';
  if(healerA!==healerB){
    const name=v=>v==='hobeop'?'호법성':v==='chiyu'?'치유성':'없음';
    changes.push(
      `<span class="ab-diff-chip change">힐러 버프 ${name(healerA)} → ${name(healerB)}</span>`
    );
  }

  /* 각 스탯의 A → B 차이 계산 */
  AB_DIFF_FIELDS.forEach(field=>{
    const a=abSnapshotNumber(aData,field.id);
    const b=abSnapshotNumber(bData,field.id);

    const diff=b-a;

    if(Math.abs(diff)<1e-9)return;

    const sign=diff>0?'+':'-';
    const abs=Math.abs(diff);

    let value='';

    if(field.type==='percent'){
      value=sign+abPrettyNumber(abs,field.digits)+'%';
    }
    else if(field.type==='count'){
      value=sign+abPrettyNumber(abs,0)+'개';
    }
    else{
      value=sign+abPrettyNumber(abs,field.digits);
    }

    const cls=diff>0?'pos':'neg';

    const chip=
      `<span class="ab-diff-chip ${cls}">`+
      `${escapeHtml(field.label)} ${value}`+
      `</span>`;

    if(diff>0){
      positive.push(chip);
    }else{
      negative.push(chip);
    }
  });

  /* A와 B가 완전히 같을 때 */
  if(
    positive.length===0 &&
    negative.length===0 &&
    changes.length===0
  ){
    box.innerHTML=
      '<span class="ab-diff-empty">A와 B의 입력 스탯이 같습니다.</span>';
    return;
  }

  let html='';

  /* + 수치는 첫 번째 줄 */
  if(positive.length){
    html+=
      '<div class="ab-diff-group">'+
      positive.join('')+
      '</div>';
  }

  /* - 수치는 두 번째 줄 */
  if(negative.length){
    html+=
      '<div class="ab-diff-group">'+
      negative.join('')+
      '</div>';
  }

  /* 공격 방향 변경은 마지막 줄 */
  if(changes.length){
    html+=
      '<div class="ab-diff-group">'+
      changes.join('')+
      '</div>';
  }

  box.innerHTML=html;
}

function renderABCompare(){
  updateABSlotOptions();

  const A=getABData('a');
  const B=getABData('b');

  const aStatus=$('#sp_ab_a');
  const bStatus=$('#sp_ab_b');

  if(aStatus)aStatus.textContent=A.empty?A.name:'✓ '+A.name;
  if(bStatus)bStatus.textContent=B.empty?B.name:'✓ '+B.name;

  const gainEl=$('#sp_ab_gain');
  const namesEl=$('#sp_ab_compare_names');
  const diffBox=$('#sp_ab_differences');

  if(namesEl){
    namesEl.innerHTML='A : '+escapeHtml(A.name)+'<br>B : '+escapeHtml(B.name);
  }

  if(A.empty||B.empty){
    if(gainEl)gainEl.textContent='—';

    if(diffBox){
      diffBox.innerHTML=
        '<span class="ab-diff-empty">'+
        'A와 B 세팅을 모두 선택하면 변경점이 표시됩니다.'+
        '</span>';
    }

    return;
  }

  const ar=totalMultiplier(specFromSnapshot(A.data));
  const br=totalMultiplier(specFromSnapshot(B.data));

  const g=gainPct(ar.mixedTotal,br.mixedTotal);

  if(gainEl){

    gainEl.textContent=(g>=0?'+':'')+g.toFixed(2)+'%';

    /* ===== A/B 자동 추천 ===== */

    let recommendText='';
    let recommendColor='';

    if(g >= 0.5){

      recommendText='🏆 B 세팅 추천';
      recommendColor='#8df0bd';

    }else if(g <= -0.5){

      recommendText='🏆 A 세팅 추천';
      recommendColor='#8df0bd';

    }else{

      recommendText='⚖️ 차이 거의 없음';
      recommendColor='#ffd980';

    }

    let recommendEl=document.getElementById('sp_ab_recommend');

    if(!recommendEl){

      recommendEl=document.createElement('div');
      recommendEl.id='sp_ab_recommend';

      recommendEl.style.marginTop='10px';
      recommendEl.style.fontSize='15px';
      recommendEl.style.fontWeight='900';

      gainEl.insertAdjacentElement('afterend',recommendEl);
    }

    recommendEl.textContent=recommendText;
    recommendEl.style.color=recommendColor;
  }

  renderABDifferences(A.data,B.data);
}

const SPEC_SLOT_COUNT=5;
const SPEC_SLOT_PREFIX='buson2-stat-slot-';
const SPEC_SLOT_NAME_PREFIX='buson2-stat-slot-name-';

function captureFullSpec(){
  const data={};

  [...SPEC_IDS,...SIM_IDS].forEach(id=>{
    data[id]=$('#'+id)?.value??'';
  });

  // 다단히트 값 확실히 저장
  data.sp_multihit=$('#sp_multihit')?.value ?? '0';

  return data;
}

function specSlotKey(slot){return SPEC_SLOT_PREFIX+slot}
function specSlotNameKey(slot){return SPEC_SLOT_NAME_PREFIX+slot}

function readSpecSlot(slot){
 let data={};
 try{data=JSON.parse(localStorage.getItem(specSlotKey(slot))||'{}')}catch(e){}
 return data&&typeof data==='object'?specMigrate(data):{};
}

function readSpecSlotName(slot){
 return localStorage.getItem(specSlotNameKey(slot))||'';
}

function updateSpecSlotUI(){
 for(let slot=1;slot<=SPEC_SLOT_COUNT;slot++){
   const data=readSpecSlot(slot);
   const hasData=Object.keys(data).length>0;
   const name=readSpecSlotName(slot);
   const card=document.querySelector('.spec-save-slot[data-slot="'+slot+'"]');
   const status=$('#sp_slot_status_'+slot);
   const nameInput=$('#sp_slot_name_'+slot);

   card?.classList.toggle('has-data',hasData);
   if(status)status.textContent=hasData?'저장됨':'비어 있음';
   if(nameInput && document.activeElement!==nameInput)nameInput.value=name;
 }
}

function saveSpecSlot(slot){
 const data=captureFullSpec();
 const nameInput=$('#sp_slot_name_'+slot);
 const name=(nameInput?.value||'').trim() || ('저장 '+slot);

 localStorage.setItem(specSlotKey(slot),JSON.stringify(data));
 localStorage.setItem(specSlotNameKey(slot),name);

 $('#sp_saved').textContent='저장 '+slot+' · "'+name+'" 스펙을 저장했습니다.';
 updateSpecSlotUI();
 renderABCompare();
}

function loadSpecSlot(slot){
 const d=readSpecSlot(slot);
 const name=readSpecSlotName(slot)||('저장 '+slot);

 if(!Object.keys(d).length){
   $('#sp_saved').textContent='저장 '+slot+'에 저장된 스펙이 없습니다.';
   return;
 }

 Object.entries(d).forEach(([id,v])=>{if($('#'+id))$('#'+id).value=v});
  if($('#sp_multihit')) $('#sp_multihit').value = d.sp_multihit ?? '0';


 $('#sp_saved').textContent='저장 '+slot+' · "'+name+'" 스펙을 불러왔습니다.';
 calcSpec();
}

function deleteSpecSlot(slot){
 const name=readSpecSlotName(slot)||('저장 '+slot);
 if(!Object.keys(readSpecSlot(slot)).length){
   $('#sp_saved').textContent='저장 '+slot+'은 이미 비어 있습니다.';
   return;
 }

 localStorage.removeItem(specSlotKey(slot));
 localStorage.removeItem(specSlotNameKey(slot));

 const input=$('#sp_slot_name_'+slot);
 if(input)input.value='';

 $('#sp_saved').textContent='저장 '+slot+' · "'+name+'" 스펙을 삭제했습니다.';
 updateSpecSlotUI();
 renderABCompare();
}

function saveSpecSlotName(slot){
 const input=$('#sp_slot_name_'+slot);
 if(!input)return;
 const name=input.value.trim();
 if(name)localStorage.setItem(specSlotNameKey(slot),name);
 else localStorage.removeItem(specSlotNameKey(slot));
 updateSpecSlotUI();
 renderABCompare();
}

// 기존 단일 저장값이 있으면 저장 1로 자동 이전(저장 1이 비어 있을 때만).
function migrateOldSpecSave(){
 const slot1=readSpecSlot(1);
 if(Object.keys(slot1).length)return;

 let old={};
 try{old=JSON.parse(localStorage.getItem('buson2-stat-efficiency')||'{}')}catch(e){}
 if(Object.keys(old).length){
   localStorage.setItem(specSlotKey(1),JSON.stringify(old));
   localStorage.setItem(specSlotNameKey(1),'기존 저장 스펙');
 }
}


/* 큐브 1회 기준. 보상: NC 확률 정보 '오드 에너지 큐브'(2026-12-30 갱신), 오드: 11/11·12/9 업데이트 노트, bound=각인 키나
   공허의 아르카니스(12/23) 오드 60은 공식 노트에 없어 게임 화면으로 확인했다(12/23). 서리바람 협곡은 에라쿠스와 최종 보스 처치 횟수(주 5회)를 함께 쓴다 */
const DUNGEONS=[
  {id:'void-n',group:'공허의 아르카니스',contentType:'expedition',name:'공허의 아르카니스',difficulty:'보통',reward:2400000,ode:60,bound:0,source:'official',entryLevel:55,cp:'950K',opt:'공허의 아르카니스 보통',loot:[15,0,0,12,18,3,2,2]},
  {id:'void-h',group:'공허의 아르카니스',contentType:'expedition',name:'공허의 아르카니스',difficulty:'어려움',reward:2700000,ode:60,bound:0,source:'official',entryLevel:55,cp:'1.15M',opt:'공허의 아르카니스 어려움',loot:[15,0,0,12,18,5,2.4,2.4]},
  {id:'fanatic-n',group:'광신',contentType:'expedition',name:'광신의 우루구구 협곡',difficulty:'보통',reward:2100000,ode:60,bound:0,source:'official',entryLevel:55,cp:'800K',opt:'광신 우루구구 보통',loot:[15,0,0,12,18,0,2,2]},
  {id:'fanatic-h',group:'광신',contentType:'expedition',name:'광신의 우루구구 협곡',difficulty:'어려움',reward:2400000,ode:60,bound:0,source:'official',entryLevel:55,cp:'1.0M',opt:'광신 우루구구 어려움',loot:[15,0,0,12,18,5,2.4,2.4]},
  {id:'deus-n-40',group:'데우스',contentType:'expedition',name:'잠식된 데우스 연구기지',difficulty:'보통',reward:1500000,ode:60,bound:750000,source:'official',entryLevel:50,cp:'400K',opt:'데우스 보통',loot:[15,0,0,3,12,0,1.8,1.8]},
  {id:'deus-h-60',group:'데우스',contentType:'expedition',name:'잠식된 데우스 연구기지',difficulty:'어려움',reward:1800000,ode:60,bound:900000,source:'official',entryLevel:50,cp:'500K',opt:'데우스 어려움',loot:[15,0,0,12,18,0,1.8,1.8]},
  {id:'tadeba-n-40',group:'타데바',contentType:'expedition',name:'타락한 데바의 성',difficulty:'보통',reward:1500000,ode:60,bound:750000,source:'official',entryLevel:50,cp:'400K',opt:'타데바 보통',loot:[15,0,0,3,12,0,1.8,1.8]},
  {id:'tadeba-h-60',group:'타데바',contentType:'expedition',name:'타락한 데바의 성',difficulty:'어려움',reward:1800000,ode:60,bound:900000,source:'official',entryLevel:50,cp:'500K',opt:'타데바 어려움',loot:[15,0,0,12,18,0,1.8,1.8]},
  {id:'pusum-n-40',group:'푸섬',contentType:'expedition',name:'푸른 숨의 섬',difficulty:'보통',reward:1200000,ode:60,bound:1200000,source:'official',entryLevel:45,cp:'280K',opt:'푸른 숨의 섬',loot:[14,0,0,3,12,0,1.5,1.5]},
  {id:'cradle-n',group:'무의 요람',contentType:'expedition',name:'무의 요람',difficulty:'보통',reward:900000,ode:60,bound:900000,source:'official',entryLevel:0,cp:'200K',opt:'무의 요람',loot:[14,0,0,3,12,0,1.5,1.5]},
  {id:'fire-n',group:'불의 신전',contentType:'expedition',name:'불의 신전',difficulty:'보통',reward:765000,ode:60,bound:765000,source:'official',entryLevel:0,cp:'120K',opt:'불의 신전',loot:[10,0,0,0,0,0,1.5,1.5]},
  {id:'urugugu-n',group:'우루구구',contentType:'expedition',name:'우루구구 협곡',difficulty:'보통',reward:600000,ode:60,bound:600000,source:'official',entryLevel:0,cp:'100K',opt:'우루구구 협곡',loot:[10,0,0,0,0,0,0,1.4]},
  {id:'draupnir-n',group:'드라웁니르',contentType:'expedition',name:'드라웁니르',difficulty:'보통',reward:450000,ode:60,bound:450000,source:'official',entryLevel:0,cp:'80K',opt:'드라웁니르',loot:[10,0,0,0,0,0,0,1.1]},
  {id:'frost-1',group:'서리바람 협곡',contentType:'transcendence',name:'서리바람 협곡',difficulty:'1단',reward:5300000,ode:80,bound:0,source:'official',entryLevel:55,cp:'950K',opt:'서리바람 협곡 1단',loot:[30,0,28,16,20,6,6,6]},
  {id:'frost-2',group:'서리바람 협곡',contentType:'transcendence',name:'서리바람 협곡',difficulty:'2단',reward:5800000,ode:80,bound:0,source:'official',entryLevel:55,cp:'1.15M',opt:'서리바람 협곡 2단',loot:[30,0,28,16,20,9,8,8]},
  {id:'frost-3',group:'서리바람 협곡',contentType:'transcendence',name:'서리바람 협곡',difficulty:'3단',reward:6300000,ode:80,bound:0,source:'official',entryLevel:55,cp:'1.3M',opt:'서리바람 협곡 3단',loot:[30,0,28,16,20,12,10,10]},
  {id:'erakus-1',group:'에라쿠스',contentType:'transcendence',name:'에라쿠스 유적',difficulty:'1단',reward:4800000,ode:80,bound:0,source:'official',entryLevel:55,cp:'800K',opt:'에라쿠스 유적 1단',loot:[30,0,28,16,20,0,6,6]},
  {id:'erakus-2',group:'에라쿠스',contentType:'transcendence',name:'에라쿠스 유적',difficulty:'2단',reward:5300000,ode:80,bound:0,source:'official',entryLevel:55,cp:'1.0M',opt:'에라쿠스 유적 2단',loot:[30,0,28,16,20,8,8,8]},
  {id:'erakus-3',group:'에라쿠스',contentType:'transcendence',name:'에라쿠스 유적',difficulty:'3단',reward:5800000,ode:80,bound:0,source:'official',entryLevel:55,cp:'1.2M',opt:'에라쿠스 유적 3단',loot:[30,0,28,16,20,10,10,10]},
  {id:'noiran-1-40',group:'노이란',contentType:'transcendence',name:'노이란의 숨겨진 유산',difficulty:'1단',reward:2000000,ode:80,bound:1000000,source:'official',entryLevel:50,cp:'400K',opt:'노이란 1단',loot:[24,6,18,4,16,0,2.4,2.4]},
  {id:'noiran-2-40',group:'노이란',contentType:'transcendence',name:'노이란의 숨겨진 유산',difficulty:'2단',reward:2400000,ode:80,bound:1200000,source:'official',entryLevel:50,cp:'500K',opt:'노이란 2단',loot:[24,9,27,11,20,0,2.4,2.4]},
  {id:'noiran-3-40',group:'노이란',contentType:'transcendence',name:'노이란의 숨겨진 유산',difficulty:'3단',reward:2800000,ode:80,bound:1400000,source:'official',entryLevel:50,cp:'600K',opt:'노이란 3단',loot:[24,14,42,16,24,0,2.4,2.4]},
  {id:'sunken-1',group:'가라앉은 신전',contentType:'transcendence',name:'가라앉은 생명의 신전',difficulty:'1단',reward:400000,ode:60,bound:400000,source:'official',entryLevel:45,cp:'100K',opt:'가라앉은 신전 1단',loot:[10,2,0,3,12,0,1.2,1.2]},
  {id:'sunken-2',group:'가라앉은 신전',contentType:'transcendence',name:'가라앉은 생명의 신전',difficulty:'2단',reward:600000,ode:60,bound:600000,source:'official',entryLevel:45,cp:'200K',opt:'가라앉은 신전 2단',loot:[10,3,0,3,12,0,1.2,1.2]},
  {id:'sunken-3',group:'가라앉은 신전',contentType:'transcendence',name:'가라앉은 생명의 신전',difficulty:'3단',reward:900000,ode:60,bound:900000,source:'official',entryLevel:45,cp:'280K',opt:'가라앉은 신전 3단',loot:[10,4,4,3,12,0,1.2,1.2]},
  {id:'sunken-4',group:'가라앉은 신전',contentType:'transcendence',name:'가라앉은 생명의 신전',difficulty:'4단',reward:1200000,ode:60,bound:1200000,source:'official',entryLevel:45,cp:'350K',opt:'가라앉은 신전 4단',loot:[10,5,5,3,12,0,1.2,1.2]},
  {id:'bitan-e',group:'비탄의 설원',contentType:'sanctuary',name:'비탄의 설원',difficulty:'쉬움',reward:5000000,ode:0,bound:0,source:'official',entryLevel:0,cp:'700K',opt:'비탄의 설원 쉬움',loot:[40,0,0,4,14,0,16,16]},
  {id:'bitan-n',group:'비탄의 설원',contentType:'sanctuary',name:'비탄의 설원',difficulty:'보통',reward:7000000,ode:0,bound:0,source:'official',entryLevel:0,cp:'750K',opt:'비탄의 설원 보통',loot:[40,0,0,4,14,0,16,16]},
  {id:'bitan-h',group:'비탄의 설원',contentType:'sanctuary',name:'비탄의 설원',difficulty:'어려움',reward:8000000,ode:0,bound:0,source:'official',entryLevel:0,cp:'800K',opt:'비탄의 설원 어려움',loot:[40,0,0,4,14,0,16,16]},
  {id:'muspel-e',group:'무스펠',contentType:'sanctuary',name:'무스펠의 성배',difficulty:'쉬움',reward:3500000,ode:0,bound:0,source:'official',entryLevel:0,cp:'380K',opt:'무스펠 쉬움',loot:[40,0,0,4,14,0,16,16]},
  {id:'muspel-n',group:'무스펠',contentType:'sanctuary',name:'무스펠의 성배',difficulty:'보통',reward:5000000,ode:0,bound:0,source:'official',entryLevel:0,cp:'400K',opt:'무스펠 보통',loot:[40,0,0,4,14,0,16,16]},
  {id:'muspel-h',group:'무스펠',contentType:'sanctuary',name:'무스펠의 성배',difficulty:'어려움',reward:6000000,ode:0,bound:0,source:'official',entryLevel:0,cp:'450K',opt:'무스펠 어려움',loot:[40,0,0,4,14,0,16,16]},
  {id:'purify-n',group:'침식의 정화소',contentType:'sanctuary',name:'침식의 정화소',difficulty:'보통',reward:4000000,ode:0,bound:4000000,source:'official',entryLevel:0,cp:'200K',opt:'침식의 정화소',loot:[40,0,0,4,14,0,21,21]},
  {id:'rudra-n',group:'루드라',contentType:'sanctuary',name:'심연의 재련: 루드라',difficulty:'보통',reward:2000000,ode:0,bound:2000000,source:'official',entryLevel:0,cp:'150K',opt:'심연의 재련: 루드라',loot:[40,0,0,0,14,0,21,21]}
];


/* 던전에서 키나와 함께 확정으로 나오는 보상 (NC 확률정보 '오드 에너지 큐브', 12/30 갱신, 큐브 1회)
   loot: [실렌티움, 고결한 결정, 빛나는 고결한·순수한·정화의 결정 합계, 조율석 영웅, 조율석 유일, 상급 돌파석 조각(영웅), 돌파석 조각(영웅), 돌파석 조각(유일)]
   조율석은 성역이면 완제품, 나머지는 파편 개수. 돌파석 조각은 평균 */
const LOOT_SELL=[5000,5000,10000]; // 잡화 상인 판매가 (인벤 6444/2481·2482)
function lootSell(x){ return x&&x.loot?LOOT_SELL.reduce((a,p,i)=>a+p*x.loot[i],0):0; }
// 조율석을 아낀 값: 유일 = 파편 12개 + 10만 키나, 영웅 = 유일 3개 + 70만 키나로 만드는 비용 기준
function lootTune(x,price){
  if(!x||!x.loot||!(price>0)) return 0;
  const hero=price*3+700000, h=x.loot[3], u=x.loot[4];
  return x.contentType==='sanctuary'?h*hero+u*price:h/12*hero+u/12*Math.max(0,price-100000);
}
// 버스 기사(d)·부캐 버스(s)에서 고른 던전의 판매분. 큐브 2회면 두 배
function lootOf(p){
  const inc=document.getElementById(p+'_income'), o=inc&&inc.options[inc.selectedIndex]; if(!o) return 0;
  const n=incomeDungeonName(o.textContent).replace(/ \(큐브 2회\)$/,''), x=DUNGEONS.find(d=>d.opt===n);
  return x?lootSell(x)*Math.max(1,Math.round((Number(o.value)||0)/x.reward)):0;
}
function incomeOf(p){ return val(p+'_income')+(document.getElementById(p+'_loot')?.value==='0'?0:lootOf(p)); }

const CONTENT_DUNGEON_GROUPS={
  expedition:['공허의 아르카니스','광신','데우스','타데바','푸섬','무의 요람','불의 신전','우루구구','드라웁니르'],
  transcendence:['서리바람 협곡','에라쿠스','노이란','가라앉은 신전'],
  sanctuary:['비탄의 설원','무스펠','침식의 정화소','루드라']
};


const CONTENT_LABELS={
  expedition:'원정',
  transcendence:'초월',
  sanctuary:'성역'
};

function updateDungeonFilterOptions(){
  const type=$('#dg_type')?.value||'expedition';
  const filter=$('#dg_filter');
  if(!filter)return;

  const prev=filter.value;
  const groups=CONTENT_DUNGEON_GROUPS[type]||[];

  filter.innerHTML='';

  const all=document.createElement('option');
  all.value='all';
  all.textContent=(CONTENT_LABELS[type]||'')+' 전체';
  filter.appendChild(all);

  groups.forEach(group=>{
    const option=document.createElement('option');
    option.value=group;
    option.textContent=group;
    filter.appendChild(option);
  });

  filter.value=groups.includes(prev)?prev:'all';
}

const INCOME_OPTION_CACHE={};

/* 던전 선택 + 소비 오드 → 한 판 기본 키나 자동 결정
   (실제 계산은 숨겨진 *_income 선택값을 그대로 사용) */
function incomeDungeonName(t){ return String(t||'').split(' - ')[0].trim(); }
function restoreIncome(prefix,data){
  const inc=$('#'+prefix+'_income'); if(!inc||!inc.options.length) return;
  const opts=[...inc.options], n=data[prefix+'_dungeon']||'', v=String(data[prefix+'_income']??''), o=String(data[prefix+'_ode']??'');
  // 2026-12-13 이전에 저장된 값(던전 이름 없음)은 같은 던전의 새 수치로 연결
  const LEGACY={expedition:{1005000:'데우스 보통',2010000:'데우스 보통',810000:'푸른 숨의 섬'},transcendence:{750000:'노이란 1단',1500000:'노이란 1단',855000:'노이란 1단',1710000:'노이란 1단',1005000:'노이란 2단',2010000:'노이란 2단',1200000:'노이란 3단',2400000:'노이란 3단',2100000:'노이란 3단',4200000:'노이란 3단'}};
  const want=n||(LEGACY[$('#'+prefix+'_content_type')?.value]||{})[v]||'';
  const named=want?opts.filter(x=>incomeDungeonName(x.textContent)===want):[];
  const pick=named.find(x=>x.value===v)||named.find(x=>x.dataset.ode===o)||named[0]
    ||opts.find(x=>x.value===v&&x.dataset.ode===o)||opts.find(x=>x.value===v)||opts[0];
  inc.selectedIndex=opts.indexOf(pick);
}
function dgSync(prefix){
  const inc=$('#'+prefix+'_income'), dg=$('#'+prefix+'_dungeon'), ode=$('#'+prefix+'_ode'), view=$('#'+prefix+'_income_view');
  if(!inc||!dg||!ode) return;
  if(inc.selectedIndex<0&&inc.options.length) inc.selectedIndex=0;
  const opts=[...inc.options], cur=inc.options[inc.selectedIndex]; if(!cur) return;
  const names=[...new Set(opts.map(o=>incomeDungeonName(o.textContent)))];
  const sig=names.join('|');
  if(dg.dataset.sig!==sig){ dg.innerHTML=names.map(n=>`<option value="${escapeHtml(n)}">${escapeHtml(n)}</option>`).join(''); dg.dataset.sig=sig; }
  const name=incomeDungeonName(cur.textContent); dg.value=name;
  const odes=[...new Set(opts.filter(o=>incomeDungeonName(o.textContent)===name).map(o=>o.dataset.ode||'0'))];
  const keep0=ode.value==='0';
  const osig=name+'|'+odes.join(',');
  if(ode.dataset.sig!==osig){ ode.innerHTML=['0',...odes.filter(x=>x!=='0')].map(v=>`<option value="${v}">${v} 오드</option>`).join(''); ode.dataset.sig=osig; }
  ode.value=keep0?'0':(cur.dataset.ode||'0');
  if(view){ const sell=$('#'+prefix+'_loot')?.value==='0'?0:lootOf(prefix); view.textContent='한 판 획득 키나: '+money((Number(cur.value)||0)+sell)+(sell?` (확정 ${short(Number(cur.value)||0).replace(' 키나','')} + 판매분 ${short(sell).replace(' 키나','')})`:'')+(keep0?' · 소비 오드 0 (오드 기준 비교 제외)':''); }
}
// 기존 계산 리스너보다 먼저(캡처 단계) 숨겨진 금액 선택을 맞춰 둔다
document.addEventListener('change',e=>{
  const m=((e.target&&e.target.id)||'').match(/^([ds])_(dungeon|ode)$/); if(!m) return;
  const p=m[1], inc=$('#'+p+'_income'), dg=$('#'+p+'_dungeon'), ode=$('#'+p+'_ode'); if(!inc||!dg||!ode) return;
  const all=[...inc.options], opts=all.filter(o=>incomeDungeonName(o.textContent)===dg.value); if(!opts.length) return;
  if(m[2]==='dungeon'){
    const pick=opts.find(o=>o.dataset.ode===ode.value)||opts[0];
    inc.selectedIndex=all.indexOf(pick);
    inc.dispatchEvent(new Event('change',{bubbles:true}));
  }else if(ode.value!=='0'){
    const pick=opts.find(o=>o.dataset.ode===ode.value); if(pick) inc.selectedIndex=all.indexOf(pick);
  }
},true);

function incomeOptionType(label){
  const t=String(label||'');
  if(/무스펠|비탄|정화소|루드라/.test(t)) return 'sanctuary';
  if(/서리바람|에라쿠스|노이란|가라앉은/.test(t)) return 'transcendence';
  if(/공허의 아르카니스|우루구구|데우스|타데바|푸른 숨|무의 요람|불의 신전|드라웁니르/.test(t)) return 'expedition';
  return 'other';
}

function cacheIncomeOptions(prefix){
  const select=$('#'+prefix+'_income');
  if(!select || INCOME_OPTION_CACHE[prefix])return;
  INCOME_OPTION_CACHE[prefix]=Array.from(select.options).map(option=>({
    value:option.value,
    ode:option.dataset.ode||'0',
    text:option.textContent,
    type:incomeOptionType(option.textContent)
  }));
}

function updateIncomeOptions(prefix){
  cacheIncomeOptions(prefix);

  const typeEl=$('#'+prefix+'_content_type');
  const select=$('#'+prefix+'_income');
  if(!typeEl||!select)return;

  const type=typeEl.value||'expedition';
  const prevValue=select.value;
  const prevText=select.options[select.selectedIndex]?.textContent||'';

  const options=(INCOME_OPTION_CACHE[prefix]||[]).filter(x=>x.type===type);

  select.innerHTML='';

  options.forEach((item,index)=>{
    const option=document.createElement('option');
    option.value=item.value;
    option.dataset.ode=item.ode;
    option.textContent=item.text;
    if(index===0)option.selected=true;
    select.appendChild(option);
  });

  const exact=Array.from(select.options).find(
    o=>o.value===prevValue && o.textContent===prevText
  );
  if(exact)exact.selected=true;

  syncOdeFromDungeon(prefix);
  dgSync(prefix);
}

function initContentTypeSelectors(){
  ['d','s'].forEach(prefix=>{
    cacheIncomeOptions(prefix);
    updateIncomeOptions(prefix);

    const typeEl=$('#'+prefix+'_content_type');
    typeEl?.addEventListener('change',()=>{
      updateIncomeOptions(prefix);
      if(prefix==='d'){
  syncDriverPartySettings();
  renderDrivers(true);
  syncSanctuaryRunLock();
  calcDriver();
}
else calcSimple(prefix);
    });
  });

  updateDungeonFilterOptions();
}


function getDungeonSaved(id){
 try{return JSON.parse(localStorage.getItem('buson2-dungeon-'+id)||'{}')}catch(e){return{}}
}
function setDungeonSaved(id,key,value){
 const d=getDungeonSaved(id); d[key]=value; localStorage.setItem('buson2-dungeon-'+id,JSON.stringify(d));
}
const lootShort=n=>short(Math.round(n)).replace(' 키나','');
function lootText(x){
  const n=v=>Number(v.toFixed(1)).toLocaleString('ko-KR'), L=x.loot, w=x.contentType==='sanctuary'?'조율석':'조율석 파편';
  const list=a=>a.filter(([,v])=>v>0).map(([k,v])=>`${k} ${n(v)}`).join(' · ');
  const sell=list([['실렌티움',L[0]],['고결한 결정',L[1]],['빛나는·순수한·정화의 결정',L[2]]]);
  const mat=[[w,list([['영웅',L[3]],['유일',L[4]]])],['돌파석 조각',list([['상급',L[5]],['영웅',L[6]],['유일',L[7]]])]].filter(([,v])=>v).map(([k,v])=>`${k} ${v}`).join(' / ');
  return `<b>팔 수 있는 것</b> ${sell}<br><b>각인 재료</b> ${mat}`;
}
function renderDungeonDB(){
 const contentType=$('#dg_type')?.value||'expedition';
 const filter=$('#dg_filter')?.value||'all';
 const sort=$('#dg_sort')?.value||'kina';
 const defaultMins=Math.max(1,val('dg_minutes')||7);
 const cube=Number($('#dg_cube')?.value)||1;
 const lootMode=$('#dg_loot')?.value||'sell', tunePrice=val('dg_p_j');
 const jw=$('#dg_p_j_wrap'); if(jw) jw.style.display=lootMode==='tune'?'':'none';
 let items=DUNGEONS
   .filter(x=>x.contentType===contentType)
   .filter(x=>filter==='all'||x.group===filter)
   .map(x=>{
   const saved=getDungeonSaved(x.id);
   const mins=Math.max(1,Number(saved.minutes||defaultMins));
   const sell=lootMode==='base'?0:lootSell(x)*cube, tune=lootMode==='tune'?lootTune(x,tunePrice)*cube:0, total=x.reward*cube+sell+tune;
   return {...x,reward:x.reward*cube,sell,tune,total,ode:x.ode*cube,bound:x.bound*cube,minutes:mins,note:saved.note||'',perOde:x.ode?total/(x.ode*cube):0,perHour:total*60/mins,loot:x.loot.map(v=>v*cube)};
 });
 if(sort==='ode')items.sort((a,b)=>b.perOde-a.perOde);
 else if(sort==='hour')items.sort((a,b)=>b.perHour-a.perHour);
 else items.sort((a,b)=>b.total-a.total);

 const maxOde=Math.max(...items.map(x=>x.perOde),0);
 const maxHour=Math.max(...items.map(x=>x.perHour),0);
 const grid=$('#dungeonGrid');
 if(!grid)return;
 if(!items.length){grid.innerHTML='<div class="dungeon-empty">조건에 맞는 던전이 없습니다.</div>';return}
 grid.innerHTML=items.map(x=>{
   const best=[];
   if(maxOde>0&&x.perOde===maxOde)best.push('오드 효율 최고');
   if(x.perHour===maxHour)best.push('시간당 최고');
   const badge=x.source==='official'?'<span class="source-badge">공식 확인</span>':'<span class="source-badge user">BUSON2 설정값</span>';
   return `<div class="dungeon-card">
     <h3>${escapeHtml(x.name)} · ${escapeHtml(x.difficulty)} ${badge}</h3>
     <div class="dungeon-tags"><span class="dungeon-tag">${escapeHtml(x.group)}</span>${x.entryLevel?`<span class="dungeon-tag">입장 Lv.${x.entryLevel}</span>`:''}${x.cp?`<span class="dungeon-tag">전투력 ${escapeHtml(x.cp)}</span>`:''}<span class="dungeon-tag">${x.bound===0?'비각인 키나':x.bound===x.reward?'각인 키나':'각인·비각인 반반'}</span></div>
     <div class="dungeon-stats">
       <div class="dungeon-stat"><div class="k">${lootMode==='base'?'한 판 확정 키나':'한 판 합계'}</div><div class="v">${money(Math.round(x.total))}</div>${lootMode==='base'?'':`<div class="dungeon-sum">확정 ${lootShort(x.reward)} + 판매 ${lootShort(x.sell)}${x.tune?` + 조율석 ${lootShort(x.tune)}`:''}</div>`}</div>
       <div class="dungeon-stat"><div class="k">소비 오드</div><div class="v">${x.ode?nf(x.ode)+' 오드':'없음'}</div></div>
       <div class="dungeon-stat"><div class="k">오드 1당 키나</div><div class="v">${x.ode?money(x.perOde):'오드 소모 없음'}</div></div>
       <div class="dungeon-stat"><div class="k">시간당 키나</div><div class="v">${money(x.perHour)}</div></div>
     </div>
     <div class="dungeon-loot">${lootText(x)}</div>
     <div class="dungeon-extra">
       <label>내 평균 클리어 시간</label>
       <div class="iwrap"><input value="${x.minutes}" data-dg-minutes="${x.id}"><span class="unit">분</span></div>
       <label>추가 보상 메모</label>
       <input value="${escapeHtml(x.note)}" data-dg-note="${x.id}" placeholder="예: 성화, 재료, 장비 등">
     </div>
     <div class="dungeon-rank">${best.length?best.join(' · '):'효율 비교용 데이터'}</div>
   </div>`;
 }).join('');
 document.querySelectorAll('[data-dg-minutes]').forEach(el=>el.addEventListener('change',()=>{setDungeonSaved(el.dataset.dgMinutes,'minutes',el.value);renderDungeonDB()}));
 document.querySelectorAll('[data-dg-note]').forEach(el=>el.addEventListener('change',()=>setDungeonSaved(el.dataset.dgNote,'note',el.value)));
}

$('#d_driverCount').addEventListener('change',()=>{syncDriverPartySettings();renderDrivers(true)});$('#d_myDriver').addEventListener('change',calcDriver);
syncSanctuaryRunLock();
['d_minutes','d_fare','d_passengers'].forEach(id=>$('#'+id)?.addEventListener('input',calcDriver));
$('#d_fare_runs')?.addEventListener('change',calcDriver);
$('#d_income').addEventListener('change',()=>{syncOdeFromDungeon('d');calcDriver()});
$('#d_ode').addEventListener('change',calcDriver);
['s_cost','s_runs','s_ownedOde'].forEach(id=>$('#'+id)?.addEventListener('input',()=>calcSimple('s')));
$('#s_income').addEventListener('change',()=>{syncOdeFromDungeon('s');calcSimple('s')});
$('#s_ode').addEventListener('change',()=>calcSimple('s'));
document.addEventListener('change',e=>{
 const id=e.target && e.target.id ? e.target.id : '';
 if(id==='d_income'){syncOdeFromDungeon('d');calcDriver()}
 else if(id==='d_ode'){calcDriver()}
 else if(id==='s_income'){syncOdeFromDungeon('s');calcSimple('s')}
 else if(id==='s_ode'){calcSimple('s')}
});

document.querySelectorAll('.rank-tab').forEach(btn=>btn.addEventListener('click',()=>{
 document.querySelectorAll('.rank-tab').forEach(x=>x.classList.remove('active'));
 btn.classList.add('active');
 currentRankMode=btn.dataset.rankMode;
 renderRankings();
}));
$('#sp_save_a')?.addEventListener('click',()=>saveAB('a'));
$('#sp_save_b')?.addEventListener('click',()=>saveAB('b'));
$('#sp_ab_slot_a')?.addEventListener('change',renderABCompare);
$('#sp_ab_slot_b')?.addEventListener('change',renderABCompare);

$('#gc_calc')?.addEventListener('click',calcGearCompare);
$('#gc_swap')?.addEventListener('click',swapGearCompare);
$('#gc_reset')?.addEventListener('click',resetGearCompare);
GEAR_COMPARE_FIELDS.forEach(([key])=>{
 $('#gc_a_'+key)?.addEventListener('input',calcGearCompare);
 $('#gc_b_'+key)?.addEventListener('input',calcGearCompare);
});
document.querySelectorAll('[data-slot-save]').forEach(btn=>btn.addEventListener('click',()=>saveSpecSlot(Number(btn.dataset.slotSave))));
document.querySelectorAll('[data-slot-load]').forEach(btn=>btn.addEventListener('click',()=>loadSpecSlot(Number(btn.dataset.slotLoad))));
document.querySelectorAll('[data-slot-delete]').forEach(btn=>btn.addEventListener('click',()=>deleteSpecSlot(Number(btn.dataset.slotDelete))));
for(let slot=1;slot<=SPEC_SLOT_COUNT;slot++){
  const input=$('#sp_slot_name_'+slot);
  input?.addEventListener('change',()=>saveSpecSlotName(slot));
  input?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();saveSpecSlotName(slot);input.blur()}});
}
migrateOldSpecSave();
updateSpecSlotUI();
renderTabSaveSlots();
document.querySelectorAll('[data-tab-slot-save]').forEach(btn=>btn.addEventListener('click',()=>saveTabSlot(btn.dataset.tab,Number(btn.dataset.tabSlotSave))));
document.querySelectorAll('[data-tab-slot-load]').forEach(btn=>btn.addEventListener('click',()=>loadTabSlot(btn.dataset.tab,Number(btn.dataset.tabSlotLoad))));
document.querySelectorAll('[data-tab-slot-delete]').forEach(btn=>btn.addEventListener('click',()=>deleteTabSlot(btn.dataset.tab,Number(btn.dataset.tabSlotDelete))));
Object.keys(TAB_SLOT_LABELS).forEach(tab=>{
 for(let slot=1;slot<=TAB_SLOT_COUNT;slot++){
   const input=$('#'+tab+'_slot_name_'+slot);
   input?.addEventListener('change',()=>saveTabSlotName(tab,slot));
   input?.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();saveTabSlotName(tab,slot);input.blur()}});
 }
});

SPEC_IDS.forEach(id=>$('#'+id)?.addEventListener('input',calcSpec));
SPEC_IDS.forEach(id=>$('#'+id)?.addEventListener('change',calcSpec));
SIM_IDS.forEach(id=>$('#'+id)?.addEventListener('input',calcSimulator));
calcSpec();
calcGearCompare();
$('#cmp_ode_budget')?.addEventListener('input',buildCompare);
$('#dg_loot')?.addEventListener('change',()=>{ const e=$('#dg_p_j'); if(e&&!e.value&&typeof WGS!=='undefined'&&WGS.j) e.value=nf(WGS.j); renderDungeonDB(); });
$('#dg_p_j')?.addEventListener('input',()=>{ if(typeof wgSetPrice==='function') wgSetPrice('j',$('#dg_p_j').value,'dg_p_j'); renderDungeonDB(); });
$('#d_loot')?.addEventListener('change',calcDriver);$('#s_loot')?.addEventListener('change',()=>calcSimple('s'));
$('#dg_type')?.addEventListener('change',()=>{updateDungeonFilterOptions();renderDungeonDB()});$('#dg_filter')?.addEventListener('change',renderDungeonDB);$('#dg_sort')?.addEventListener('change',renderDungeonDB);$('#dg_cube')?.addEventListener('change',renderDungeonDB);$('#dg_minutes')?.addEventListener('input',renderDungeonDB);initContentTypeSelectors();renderDungeonDB();syncDriverPartySettings();renderDrivers(false);syncOdeFromDungeon('d');syncOdeFromDungeon('s');calcDriver();calcSimple('s');buildCompare();
