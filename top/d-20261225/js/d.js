(function(){
  var btn=document.querySelector('.mbtn'),dr=document.getElementById('drawer'),hd=document.querySelector('.hd');
  function set(o){dr.classList.toggle('open',o);btn.setAttribute('aria-expanded',o);btn.querySelector('span').textContent=o?'閉じる':'メニュー';document.body.style.overflow=o?'hidden':'';paint()}
  function paint(){hd.classList.toggle('solid',scrollY>40||dr.classList.contains('open'))}
  btn.addEventListener('click',function(){set(!dr.classList.contains('open'))});
  dr.addEventListener('click',function(e){if(e.target.closest('a'))set(false)});
  addEventListener('keydown',function(e){if(e.key==='Escape'){if(dr.classList.contains('open')){set(false);btn.focus()}else if(document.activeElement.closest&&document.activeElement.closest('.gnav'))document.activeElement.blur()}});
  matchMedia('(min-width:1280px)').addEventListener('change',function(m){if(m.matches)set(false)});
  addEventListener('scroll',paint,{passive:true});paint();
  // 文字と写真が、見えたところで一度だけ静かに現れる
  var t=document.querySelectorAll('main section:not(.fv) h2,main section:not(.fv) .copy,main section:not(.fv) li,.rinen,.about-txt,.scene-txt,.works article,.office p');
  if(!('IntersectionObserver' in window)||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('on');io.unobserve(e.target)}})},{rootMargin:'0px 0px -6% 0px'});
  t.forEach(function(el){if(el.parentElement.closest('.rv'))return;el.classList.add('rv');io.observe(el)});
})();
