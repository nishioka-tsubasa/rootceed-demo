(function () {
  var html = document.documentElement, body = document.body;
  var rm = html.classList.contains('rm');
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };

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

  /* 最初の画面の2つの写真を、社名の「O」へ送る */
  var os = [].slice.call(document.querySelectorAll('.o[data-dock]'));
  var lens = document.querySelector('.o__lens');
  var cap = document.querySelector('.fv__cap');
  var frc = document.querySelector('.o__tag');
  var end = 1, plan = [];
  function measure() {
    var sy = window.scrollY;
    os.forEach(function (o) { o.style.transform = ''; });
    plan = os.map(function (o) {
      var slot = document.querySelector('.wm__s[data-slot="' + o.dataset.dock + '"]');
      var a = o.getBoundingClientRect(), b = slot.getBoundingClientRect();
      var k = 1, size = b.width * k, off = b.width * (1 - k) / 2;
      var img = o.querySelector('img'); if (img) img.style.transformOrigin = o.dataset.zo || '50% 50%';
      return { o: o, img: img, z: parseFloat(o.dataset.zoom || '1'), dx: b.left + off - a.left, dy: b.top + off - a.top, s: size / a.width, top: b.top + sy };
    });
    var top = Math.min.apply(null, plan.map(function (p) { return p.top; }));
    end = Math.max(180, top - window.innerHeight * 0.44);
  }
  function update() {
    var sy = window.scrollY;
    hd.classList.toggle('is-scrolled', sy > 24);
    if (rm || !plan.length) return;
    var p = clamp(sy / end), e = p * p * (3 - 2 * p);
    plan.forEach(function (q) {
      q.o.style.transform = 'translate(' + (q.dx * e).toFixed(2) + 'px,' + (q.dy * e).toFixed(2) + 'px) scale(' + (1 + (q.s - 1) * e).toFixed(4) + ')';
      if (q.img) q.img.style.transform = 'scale(' + (1 + (q.z - 1) * e).toFixed(4) + ')';
    });
    if (lens) lens.style.opacity = (1 - clamp(p * 3.2)).toFixed(3);
    if (cap) cap.style.opacity = (1 - clamp(p * 5)).toFixed(3);
    if (frc) frc.style.opacity = (1 - clamp(p * 4)).toFixed(3);
  }
  var tick = false;
  function onScroll() { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; update(); }); }
  function relayout() { if (!rm) measure(); update(); }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', relayout);
  window.addEventListener('load', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  relayout();
})();
