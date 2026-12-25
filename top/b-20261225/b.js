(function () {
  'use strict';
  var root = document.documentElement;
  var params = new URLSearchParams(location.search);
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';

  /* 開催予定がないときは、告知とセミナー欄を出さない（?noseminar で確認） */
  if (params.has('noseminar')) $$('[data-seminar]').forEach(function (el) { el.remove(); });

  /* ───────── 線のグラフィック ───────── */
  function isPC() { return window.innerWidth >= 900; }
  function f(n) { return Math.round(n * 10) / 10; }
  function pt(el, host) {
    var r = el.getBoundingClientRect(), h = host.getBoundingClientRect();
    return { x: r.left + r.width / 2 - h.left, y: r.top + r.height / 2 - h.top };
  }
  /* 糸：起点から終点へ。主線1本に、ごく薄い添え線を2本だけ重ねる */
  function thread(src, tg) {
    var dx = tg.x - src.x;
    function c(k1, k2) { return 'M' + f(src.x) + ',' + f(src.y) + ' C' + f(src.x + dx * k1) + ',' + f(src.y) + ' ' + f(tg.x - dx * k2) + ',' + f(tg.y) + ' ' + f(tg.x) + ',' + f(tg.y); }
    return [{ d: c(0.45, 0.6), echo: 1 }, { d: c(0.6, 0.45), echo: 1 }, { d: c(0.52, 0.52) }];
  }
  /* 幹と枝：まっすぐ下り、丸く曲がって終点へ入る */
  function elbow(src, tg, R) {
    var dx = tg.x - src.x; R = Math.min(R, dx * 0.8); var Ry = Math.min(R * 1.7, Math.abs(tg.y - src.y));
    return [{ d: 'M' + f(src.x) + ',' + f(src.y) + ' L' + f(src.x) + ',' + f(tg.y - Ry) + ' Q' + f(src.x) + ',' + f(tg.y) + ' ' + f(src.x + R) + ',' + f(tg.y) + ' L' + f(tg.x) + ',' + f(tg.y) }];
  }
  function clear(svg, host) {
    var r = svg.getBoundingClientRect(); svg.setAttribute('viewBox', '0 0 ' + f(r.width) + ' ' + f(r.height));
    svg.setAttribute('preserveAspectRatio', 'none');
    while (svg.firstChild) svg.removeChild(svg.firstChild);
  }
  function paint(svg, host, groups, o) {
    o = o || {};
    clear(svg, host);
    groups.forEach(function (paths, b) {
      var G = document.createElementNS(NS, 'g');
      G.setAttribute('class', 'br'); G.setAttribute('data-b', b);
      paths.forEach(function (p) {
        var el = document.createElementNS(NS, 'path');
        el.setAttribute('d', p.d); el.setAttribute('pathLength', '1');
        el.setAttribute('class', 'st ' + (p.echo ? 'echo' : 'main'));
        el.style.setProperty('--d', f((o.delay || 0) + b * (o.step == null ? 0.12 : o.step) + (p.echo ? 0.12 : 0)) + 's');
        if (o.dur) el.style.setProperty('--dur', o.dur + 's');
        G.appendChild(el);
      });
      svg.appendChild(G);
    });
  }
  function pts(sel, host) { return $$(sel).map(function (n) { return pt(n, host); }); }

  var BLUES = [['#2f5bee', '#9db9ff'], ['#16309f', '#5b84f6'], ['#5a8bff', '#b9cfff'], ['#0e2077', '#3a63e8']];
  function hex(c) { return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]; }
  function mix(a, b, t) {
    var A = hex(a), B = hex(b);
    return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')';
  }

  /* 最初の画面の線の動き。経過時間 fvElapsed（ミリ秒）ひとつから、次の3つを決める。
     1) 現れ方：開いた直後、帯ごとに少しずつ遅れて、左から右へ濃淡を伴って現れる
     2) 流れ　：濃淡が左から右へ送られ続ける（FLOW_MS で1周。主役）
     3) 形　　：帯の幅やねじれがゆっくり揺れる（SHAPE_MS で1周。補助）
     SHAPE_MS は FLOW_MS の整数倍なので、全体として継ぎ目なくくり返す */
  var fvState = null, fvElapsed = 0, fvNoReveal = false;
  var FLOW_MS = 8000, SHAPE_MS = 32000, FLOW_LO = 0.46, REVEAL_MS = 3000, REVEAL_STEP = 150;
  function g2(n) { return Math.round(n * 100) / 100; }
  /* 出だしから進み、終わりだけゆるめる（画面が出た瞬間に線が伸び始める） */
  function ease(p) { return p <= 0 ? 0 : p >= 1 ? 1 : 1 - (1 - p) * (1 - p); }
  /* 線の形：左では向きの違う線が入り混じり、中ほどでほどけて、右では等しい間隔にそろって進む。
     b＝帯の番号、t＝帯の中での位置、s＝そろった後の並び順 */
  function hump(x) { return x * x * (3 - 2 * x); }
  function fvShape(ph) {
    var S = fvState, o = S.o, P = o.steps;
    for (var j = 0; j < S.lines.length; j++) {
      var L = S.lines[j], d = '', q = L.s - 0.5;
      for (var i = 0; i <= P; i++) {
        var x = i / P, X = o.x0 + (o.x1 - o.x0) * x;
        var k = 1 - hump(Math.min(1, Math.max(0, (x - o.a) / (o.b - o.a)))); /* 1＝入り混じる 0＝そろう */
        var g = L.b * 1.9 + 0.4, u = L.t - 0.5, sway = 0.24 * Math.sin(ph + g);
        /* 帯どうしが行き違い、帯の中でもねじれて裏返る */
        var mess = o.amp * Math.sin(x * o.f1 * (0.86 + 0.13 * L.b) + g * 1.7 + sway + u * 0.9) +
          u * o.mess * Math.cos(x * o.f2 * (0.8 + 0.12 * L.b) + g + sway) + o.amp * 0.3 * Math.sin(x * o.f2 + g * 2.3 - sway - u * 1.6);
        var c = o.c0 + (o.c1 - o.c0) * Math.pow(Math.max(0, (x - o.cs) / (1 - o.cs)), o.cp);
        var w = o.w0 + (o.w1 - o.w0) * hump(Math.min(1, Math.max(0, (x - o.b * 0.8) / (1 - o.b * 0.8))));
        var tidy = c + q * w + 5 * o.k * Math.sin(ph + x * 3 + q * 1.2);
        var Y = k * (o.m0 + mess) + (1 - k) * tidy;
        if (!i) d = 'M' + g2(X) + ',' + g2(Y);
        S.pt[i * 2] = X; S.pt[i * 2 + 1] = Y;
      }
      /* なめらかな曲線でつなぐ */
      var A = S.pt;
      for (i = 0; i < P; i++) {
        var x0 = A[i * 2], y0 = A[i * 2 + 1], x3 = A[i * 2 + 2], y3 = A[i * 2 + 3], h = (x3 - x0) / 3;
        var m0 = i ? (y3 - A[i * 2 - 1]) / 6 : (y3 - y0) / 3, m1 = i < P - 1 ? (A[i * 2 + 5] - y0) / 6 : (y3 - y0) / 3;
        d += 'C' + g2(x0 + h) + ',' + g2(y0 + m0) + ' ' + g2(x3 - h) + ',' + g2(y3 - m1) + ' ' + g2(x3) + ',' + g2(y3);
      }
      L.el.setAttribute('d', d);
    }
  }
  function fvDraw(shape) {
    var S = fvState; if (!S) return;
    var fl = (fvElapsed % FLOW_MS) / FLOW_MS;
    for (var b = 0; b < S.bands.length; b++) {
      var B = S.bands[b];
      B.flow.setAttribute('gradientTransform', 'translate(' + g2(((fl + b * 0.27) % 1) * B.L) + ' 0)');
      if (B.shown) continue;
      var p = fvNoReveal ? 1 : ease((fvElapsed - b * REVEAL_STEP) / REVEAL_MS);
      if (p >= 1) { B.cover.setAttribute('display', 'none'); B.shown = true; }
      else B.rev.setAttribute('gradientTransform', 'translate(' + g2(S.from + (S.to - S.from) * p) + ' 0) skewX(-16)');
    }
    if (shape) fvShape((fvElapsed % SHAPE_MS) / SHAPE_MS * Math.PI * 2);
  }
  /* ループ：画面に見えているあいだだけ動かす。濃淡は毎コマ、形は1コマおきに描く。
     fvRaf に予約中のコマの番号を持ち、二重に走らないようにする */
  var fvRaf = 0, fvSeen = true, fvLast = 0, fvOdd = false, fvHeld = false;
  /* ?still を付けると、線が現れたあとは止まる（流れ続ける動きとの見比べ用） */
  var fvStill = params.has('still'), STILL_AT = REVEAL_MS + REVEAL_STEP * 3 + 60;
  function fvStopped() { return fvStill && fvElapsed >= STILL_AT; }
  function fvTick(now) {
    fvRaf = 0;
    fvElapsed += Math.min(Math.max(now - fvLast, 0), 100); fvLast = now;
    fvOdd = !fvOdd;
    if (fvStopped()) { fvElapsed = STILL_AT; fvDraw(true); return; }
    fvDraw(fvOdd);
    fvRaf = requestAnimationFrame(fvTick);
  }
  function fvSync() {
    var want = !reduce && !fvHeld && fvSeen && !document.hidden && !fvStopped();
    if (want && !fvRaf) { fvLast = performance.now(); fvRaf = requestAnimationFrame(fvTick); }
    else if (!want && fvRaf) { cancelAnimationFrame(fvRaf); fvRaf = 0; }
  }
  document.addEventListener('visibilitychange', fvSync);
  /* 確認用：形の1周（0〜1）の位置を指定して止める。rcSeek() で引数なしならループに戻る */
  window.rcSeek = function (p) {
    if (p == null) { fvHeld = false; fvSync(); return; }
    fvHeld = true; fvSync(); fvNoReveal = true; fvElapsed = p * SHAPE_MS; fvDraw(true);
  };
  window.rcLoops = function () { return fvRaf ? 1 : 0; };
  /* 確認用：開いてからの経過時間（ミリ秒）を指定して止める。現れ方の途中も再現できる */
  window.rcTime = function (ms) {
    fvHeld = true; fvSync(); fvNoReveal = false; fvElapsed = ms;
    if (fvState) fvState.bands.forEach(function (B) { B.shown = false; B.cover.removeAttribute('display'); });
    fvDraw(true);
  };

  var builders = [
    /* 最初の画面：線は、相談の項目とはつながない一枚の絵。
       左では4つの帯が行き違って入り混じり、中ほどでほどけて、右では等しい間隔にそろって広がる
       （こみ入った現状が整理され、先へ進む様子）。
       帯ごとにマスクを1枚持ち、その濃淡を左から右へ送ることで「流れ」を見せる */
    { id: 'fvLines', host: '.fv', build: function (svg, host) {
        var H = $('.fv__in').offsetHeight, W = host.clientWidth;
        svg.style.height = H + 'px';
        var hr = host.getBoundingClientRect(), o, ends;
        if (isPC()) {
          var lead = $('.fv__lead').getBoundingClientRect().bottom - hr.top;
          o = { n: 30, x0: -14, k: 1, len: [0.86, 1.02, 0.78, 0.94] };
          ends = [0, 1, 2, 3];
          /* 説明文の右端までは上げない（文に線を重ねない） */
          var right = 0; $$('.fv__lead span').forEach(function (e) { right = Math.max(right, e.getBoundingClientRect().right - hr.left); });
          o.steps = 14; o.x1 = W + 20; o.a = 0.16; o.b = 0.48; o.m0 = (lead + 34 + H) / 2 + 16; o.mess = (H - lead) * 0.56; o.amp = (H - lead) * 0.23; o.f1 = 11; o.f2 = 15;
          o.c0 = H * 0.86; o.c1 = H * 0.5; o.cs = Math.max(0.36, right / W - 0.01); o.cp = 1.5; o.w0 = H * 0.15; o.w1 = H * 0.62;
        } else {
          var a = $('.fv__art').getBoundingClientRect(), t0 = a.top - hr.top, h = a.height;
          o = { n: 16, x0: -10, k: h / 420, len: [1.3, 1.5, 1.2, 1.4] };
          ends = [0, 1, 2, 3];
          o.steps = 12; o.x1 = W + 10; o.a = 0.2; o.b = 0.62; o.m0 = t0 + h * 0.6; o.mess = h * 0.46; o.amp = h * 0.2; o.f1 = 8.5; o.f2 = 12;
          o.c0 = t0 + h * 0.62; o.c1 = t0 + h * 0.34; o.cs = 0.45; o.cp = 1.6; o.w0 = h * 0.3; o.w1 = h * 0.62;
        }
        var r = svg.getBoundingClientRect(), SH = r.height;
        svg.setAttribute('viewBox', '0 0 ' + f(r.width) + ' ' + f(SH));
        svg.setAttribute('preserveAspectRatio', 'none');
        while (svg.firstChild) svg.removeChild(svg.firstChild);
        function mk(tag, at, parent) {
          var e = document.createElementNS(NS, tag);
          for (var k in at) e.setAttribute(k, at[k]);
          if (parent) parent.appendChild(e);
          return e;
        }
        var defs = mk('defs', {}, svg), K = ends.length, lines = [], bands = [];
        var soft = W * (isPC() ? 0.26 : 0.4), slant = Math.tan(16 * Math.PI / 180) * SH;
        ends.forEach(function (nd, b) {
          var L = W * o.len[b];
          /* 流れ：帯の長さ L を1周期として、濃淡が右へ送られる（線が消えないよう、薄い所でも FLOW_LO を保つ） */
          var flow = mk('linearGradient', { id: 'fvF' + b, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: f(L), y2: 0, spreadMethod: 'repeat' }, defs);
          for (var s = 0; s <= 16; s++) {
            var u = s / 16, v = FLOW_LO + (1 - FLOW_LO) * Math.pow(0.5 - 0.5 * Math.cos(u * Math.PI * 2), 1.25);
            mk('stop', { offset: u, 'stop-color': '#fff', 'stop-opacity': g2(v) }, flow);
          }
          /* 現れ方：先端は幅 soft の濃淡で、斜めの面として右へ進む */
          var rev = mk('linearGradient', { id: 'fvR' + b, gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, x2: f(soft), y2: 0 }, defs);
          [[0, 0], [0.35, 0.3], [0.7, 0.78], [1, 1]].forEach(function (p) { mk('stop', { offset: p[0], 'stop-color': '#000', 'stop-opacity': p[1] }, rev); });
          var mask = mk('mask', { id: 'fvM' + b, maskUnits: 'userSpaceOnUse', x: -80, y: -80, width: f(W + 240), height: f(SH + 160) }, defs);
          mk('rect', { x: -80, y: -80, width: f(W + 240), height: f(SH + 160), fill: 'url(#fvF' + b + ')' }, mask);
          var cover = mk('rect', { x: -80, y: -80, width: f(W + 240), height: f(SH + 160), fill: 'url(#fvR' + b + ')' }, mask);
          var G = mk('g', { 'class': 'br', mask: 'url(#fvM' + b + ')' }, svg), c = BLUES[b];
          for (var i = 0; i < o.n; i++) {
            var t = i / (o.n - 1);
            var el = mk('path', {}, G);
            el.style.stroke = mix(c[0], c[1], t);
            el.style.strokeWidth = '1';
            el.style.strokeOpacity = f(1 - 0.48 * t);
            var n = b * o.n + i;
            lines.push({ el: el, b: b, t: t, s: n / (K * o.n - 1) });
          }
          bands.push({ flow: flow, rev: rev, cover: cover, L: L, shown: false });
        });
        fvState = { pt: [], o: o, ends: ends, lines: lines, K: K, bands: bands, from: slant * 0.75 - soft * 0.6, to: W + slant + 120 };
        fvDraw(true);
      } }
  ];
  function buildOne(id) {
    builders.forEach(function (b) {
      if (b.id !== id) return;
      var svg = document.getElementById(b.id), host = $(b.host);
      if (svg && host) { try { b.build(svg, host); } catch (e) { /* 図が描けなくても本文は読める */ } }
    });
  }
  function buildAll() {
    builders.forEach(function (b) {
      var svg = document.getElementById(b.id), host = $(b.host);
      if (svg && host) { try { b.build(svg, host); } catch (e) { /* 図が描けなくても本文は読める */ } }
    });
  }
  function settle(svg) { svg.classList.add('draw'); setTimeout(function () { svg.classList.add('done'); }, 4200); }

  /* 最初の画面 */
  var fv = $('.fv');
  function startHero() {
    var svg = $('#fvLines');
    requestAnimationFrame(function () { requestAnimationFrame(function () { fv.classList.add('is-on'); settle(svg); }); });
    fvElapsed = 0; fvNoReveal = false; fvHeld = false; buildOne('fvLines'); fvSync();
  }
  /* 開き直して動きを確認する（?replay、またはコンソールから rcReplay()） */
  window.rcReplay = function () {
    var svg = $('#fvLines'); svg.classList.remove('draw', 'done'); fv.classList.remove('is-on');
    void svg.getBoundingClientRect(); startHero();
  };
  window.rcShowAll = function () {
    $$('.rv,.h2,.flow,.words').forEach(function (el) { el.classList.add('in'); });
    $$('.lines').forEach(function (s) { s.classList.add('draw', 'done'); }); fv.classList.add('is-on');
    fvNoReveal = true; fvDraw(true);
  };

  buildAll();
  if (reduce) { window.rcShowAll(); } else { startHero(); }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { fvSeen = es[es.length - 1].isIntersecting; fvSync(); }, { threshold: 0 }).observe(fv);
  }
  fvSync();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(buildAll);
  window.addEventListener('load', buildAll);
  var lastW = window.innerWidth, rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (window.innerWidth === lastW) return;
      lastW = window.innerWidth; buildAll();
      $$('.lines.draw').forEach(function (s) { s.classList.add('done'); });
    }, 120);
  });

  /* スクロールで線と見出しが現れる */
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var el = e.target; io.unobserve(el);
        if (el.classList.contains('lines')) settle(el); else el.classList.add('in');
        if (el.classList.contains('flow')) settle($('#flowLines'));
      });
    }, { rootMargin: '0px 0px -14% 0px', threshold: 0.12 });
    $$('.rv,.h2,.flow,.words').forEach(function (el) { io.observe(el); });
    /* 親要素を見て、その中の線を描く */
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io2.unobserve(e.target); var s = $('.lines', e.target); if (s) settle(s); } });
    }, { rootMargin: '0px 0px -18% 0px', threshold: 0.2 });
    $$('.tree').forEach(function (el) { io2.observe(el); });
  } else if (!reduce) { window.rcShowAll(); }

  /* 項目と線を連動させる（マウス・キーボード） */
  function link(svgId, scope) {
    var svg = document.getElementById(svgId); if (!svg) return;
    function on(b) { svg.classList.add('has-active'); $$('.br', svg).forEach(function (g) { g.classList.toggle('is-active', g.getAttribute('data-b') === String(b)); }); }
    function off() { svg.classList.remove('has-active'); $$('.br', svg).forEach(function (g) { g.classList.remove('is-active'); }); }
    $$('[data-branch]', $(scope)).forEach(function (a) {
      var b = a.getAttribute('data-branch');
      a.addEventListener('mouseenter', function () { on(b); }); a.addEventListener('mouseleave', off);
      a.addEventListener('focus', function () { on(b); }); a.addEventListener('blur', off);
    });
  }

  /* ヘッダー */
  var hd = $('#hd');
  function onScroll() { hd.classList.toggle('is-solid', window.scrollY > 24 || root.classList.contains('has-trail')); }
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* すべてのメニュー（右上と画面下の「メニュー」から開く） */
  var menuBtn = $('.tab__menu'), topBtn = $('.menu-btn'), topLabel = $('.menu-btn__t'), drawer = $('#drawer'), opener = menuBtn;
  function setMenu(open) {
    drawer.hidden = !open;
    document.body.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.textContent = open ? '閉じる' : 'メニュー';
    if (topBtn) { topBtn.setAttribute('aria-expanded', String(open)); topLabel.textContent = open ? '閉じる' : 'メニュー'; }
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) { drawer.scrollTop = 0; var first = $('a', drawer); if (first) first.focus({ preventScroll: true }); }
  }
  menuBtn.addEventListener('click', function () { opener = menuBtn; setMenu(drawer.hidden); });
  if (topBtn) topBtn.addEventListener('click', function () { opener = topBtn; setMenu(drawer.hidden); });
  drawer.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  $('#tab').addEventListener('click', function (e) { if (e.target.closest('a') && !drawer.hidden) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !drawer.hidden) { setMenu(false); opener.focus(); } });
  window.matchMedia('(min-width:1200px)').addEventListener('change', function (m) { if (m.matches && !drawer.hidden) setMenu(false); });

  /* 下層ページの概要 */
  var lastOpener = null;
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-dialog]');
    if (a) {
      var d = document.getElementById(a.getAttribute('data-dialog'));
      if (d && d.showModal) { e.preventDefault(); lastOpener = a; d.showModal(); }
      return;
    }
    var c = e.target.closest('dialog [data-close]');
    if (c) { lastOpener = null; c.closest('dialog').close(); return; }
    if (e.target.tagName === 'DIALOG') e.target.close();
  });
  $$('dialog').forEach(function (d) {
    d.addEventListener('close', function () { if (lastOpener) { lastOpener.focus(); lastOpener = null; } });
  });

  /* 選んだ相談内容を、ヘッダーの下に残す */
  var trail = $('#trail'), trailName = $('#trailName'), entries = $$('[data-entry]');
  function setTrail(id) {
    var chosen = null;
    entries.forEach(function (a) {
      var on = a.getAttribute('data-entry') === id;
      if (on) { chosen = a; a.setAttribute('aria-current', 'true'); } else { a.removeAttribute('aria-current'); }
    });
    trail.hidden = !chosen;
    root.classList.toggle('has-trail', !!chosen);
    if (chosen) trailName.textContent = chosen.getAttribute('data-entry-name');
    try { if (chosen) sessionStorage.setItem('rc-entry', id); else sessionStorage.removeItem('rc-entry'); } catch (err) {}
    onScroll();
  }
  /* 別のページへ移動する入口では、帯を出さない（同じページ内の移動のときだけ残す） */
  entries.forEach(function (a) {
    if (a.getAttribute('href').charAt(0) !== '#') return;
    a.addEventListener('click', function () { setTrail(a.getAttribute('data-entry')); });
  });
  $('.trail__close').addEventListener('click', function () { setTrail(null); });
  try { var saved = sessionStorage.getItem('rc-entry'); if (saved && location.hash && location.hash !== '#top') setTrail(saved); } catch (err) {}

  /* ページ内の移動先へフォーカスを移す */
  function focusTarget() {
    var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    var el = document.getElementById(id); if (!el || el.tagName === 'DIALOG') return;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', focusTarget);
})();
