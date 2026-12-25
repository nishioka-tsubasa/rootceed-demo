(function () {
  var html = document.documentElement, body = document.body;
  var rm = html.classList.contains('rm');

  /* ヘッダー */
  var hd = document.querySelector('.hd');
  var menu = document.querySelector('.hd__menu');
  var label = menu.querySelector('.hd__menu-t');
  function setNav(open) {
    html.classList.toggle('nav-open', open);
    body.classList.toggle('is-lock', open);
    menu.setAttribute('aria-expanded', open ? 'true' : 'false');
    label.textContent = open ? '閉じる' : 'メニュー';
  }
  menu.addEventListener('click', function () { setNav(!html.classList.contains('nav-open')); });
  document.querySelectorAll('.hd__nav a').forEach(function (a) { a.addEventListener('click', function () { setNav(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setNav(false); });

  /* 下層ページは未制作。行き先のないリンクでは移動しない */
  document.querySelectorAll('a[href="#"]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); }); });

  /* スクロールで出す */
  var rv = document.querySelectorAll('[data-rv]');
  if (!rm && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add('is-in'); });
  }

  /* スクロールしたらヘッダーを詰める */
  function update() { hd.classList.toggle('is-scrolled', window.scrollY > 24); }
  var tick = false;
  window.addEventListener('scroll', function () { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; update(); }); }, { passive: true });
  update();
})();
