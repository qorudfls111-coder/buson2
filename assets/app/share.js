/* ===== 계산 결과 공유 링크 ===== */

function shareTabPrefix(tab){
  return tab==='driver' ? 'd' : (tab==='main' ? 'm' : 's');
}

function buildShareUrl(tab){
  const data={};
  fieldsFor(tab).forEach(id=>{
    const el=document.getElementById(id);
    if(el) data[id]=el.value;
  });
  const payload=encodeURIComponent(JSON.stringify(data));
  return window.location.origin + BO_PATHS[tab] + '?s=' + payload;
}

async function shareTabResult(tab, btn){
  const url=buildShareUrl(tab);
  const oldText=btn.textContent;

  try{
    await navigator.clipboard.writeText(url);
    btn.textContent='✅ 링크 복사 완료 (붙여넣기 해보세요)';
  }catch(e){
    prompt('아래 링크를 복사해주세요.', url);
  }

  setTimeout(()=>{ btn.textContent=oldText; }, 2500);
}

function applySharedTabState(tab, data){
  const prefix=shareTabPrefix(tab);
  const contentTypeId=prefix+'_content_type';

  if(data[contentTypeId] && document.getElementById(contentTypeId)){
    document.getElementById(contentTypeId).value=data[contentTypeId];
    updateIncomeOptions(prefix);
  }

  if(tab==='driver' && data.d_driverCount){
    document.getElementById('d_driverCount').value=data.d_driverCount;
    syncDriverPartySettings();
    renderDrivers(Number(data.d_driverCount)===2);
  }

  specMigrate(data);
  Object.entries(data).forEach(([id,v])=>{
    const el=document.getElementById(id);
    if(el) el.value=v;
  });
  restoreIncome(prefix,data);

  document.querySelectorAll('.money').forEach(formatMoneyInput);

  if(tab==='driver'){
    syncDriverPartySettings();
    calcDriver();
  }else{
    calcSimple(prefix);
  }
}

window.addEventListener('load', function(){
  const params=new URLSearchParams(window.location.search);
  const raw=params.get('s');
  if(!raw) return;

  const tab=BO_KEY;
  if(!['driver','sub'].includes(tab)) return;

  try{
    const data=JSON.parse(decodeURIComponent(raw));

    setTimeout(()=>{
      applySharedTabState(tab, data);

      const banner=document.createElement('div');
      banner.textContent='🔗 공유된 계산 결과를 불러왔습니다. 필요하면 값을 수정해서 다시 계산해보세요.';
      banner.style.cssText='max-width:1000px;margin:0 auto 14px;padding:12px 16px;border:1px solid #3577d4;border-radius:12px;background:#0b1a2f;color:#9db8ff;font-size:13px;font-weight:700;text-align:center;';

      const target=document.querySelector('#page-'+tab);
      if(target) target.prepend(banner);

      window.scrollTo({ top: 0, behavior: 'smooth' });
    }, 60);
  }catch(e){
    console.error(e);
  }
});
