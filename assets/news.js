// /patch/ 의 공식 소식 목록. news.json은 30분마다 자동으로 갱신된다(.github/workflows/update-news.yml)
(async function(){
  var box=document.getElementById('official-news'); if(!box) return;
  var name={update:'업데이트',notice:'공지',cm:'CM아지트'};
  try{
    var r=await fetch('/news.json?t='+Date.now(),{cache:'no-store'}); if(!r.ok) throw new Error(r.status);
    var d=await r.json(), all=[];
    Object.keys(name).forEach(function(k){ (d[k]||[]).forEach(function(n){ if(/^https:\/\/aion2\.plaync\.com\//.test(n.url||'')) all.push({k:name[k],t:n.title||'',d:n.datetime||n.date||'',u:n.url}); }); });
    all.sort(function(a,b){ return a.d<b.d?1:a.d>b.d?-1:0; });
    if(!all.length) throw new Error('비어 있음');
    box.textContent='';
    all.slice(0,12).forEach(function(n){
      var li=document.createElement('li'), a=document.createElement('a'), b=document.createElement('b');
      b.textContent=n.k+' '; a.href=n.u; a.target='_blank'; a.rel='noopener'; a.textContent=n.t;
      li.append(b,a,document.createTextNode(' ('+n.d.slice(5,10).replace('-','/')+')')); box.appendChild(li);
    });
    document.getElementById('official-news-at').textContent='최근 확인 '+(d.updated_at||'');
  }catch(e){ console.warn(e); }
})();
