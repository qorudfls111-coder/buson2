// 쿠폰 복사 버튼과 기간 지난 쿠폰 표시. 홈의 패치 요약 탭과 /patch/ 가 함께 쓴다.
(function(){
  function markEnded(){
    document.querySelectorAll('[data-cp-box]').forEach(function(box){
      var items=box.querySelectorAll('[data-cp-end]'), ended=0;
      items.forEach(function(el){
        if(Date.now()<Date.parse(el.getAttribute('data-cp-end')))return;
        ended++;
        el.style.opacity='.45';
        var b=el.querySelector('.cp-copy');
        if(b){b.disabled=true;b.textContent='종료';}
      });
      var none=box.querySelector('[data-cp-none]');
      if(none)none.hidden=!(items.length&&ended===items.length);
    });
  }
  function fallbackCopy(text){
    var t=document.createElement('textarea');
    t.value=text;t.style.position='fixed';t.style.opacity='0';
    document.body.appendChild(t);t.select();
    var ok=false;try{ok=document.execCommand('copy');}catch(e){}
    t.remove();return ok;
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('.cp-copy');
    if(!b||b.disabled)return;
    var code=b.getAttribute('data-code');
    function done(ok){
      b.textContent=ok?'복사됨':'직접 복사해주세요';
      setTimeout(function(){b.textContent='복사';},1600);
    }
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(code).then(function(){done(true);},function(){done(fallbackCopy(code));});
    }else done(fallbackCopy(code));
  });
  markEnded();
})();
