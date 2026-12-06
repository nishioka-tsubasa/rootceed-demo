// 3案共通（rootseed-top7）：スクロールに連動した表示の切り替え
// ・JSが動かない環境では html.js が付かず、すべての文字・写真が最終状態で表示される
// ・prefers-reduced-motion: reduce では連動を止め、最終状態で表示する
// [data-reveal]   … 画面に入ったら .is-in を付与（一度だけ）
// [data-progress] … 進み具合を CSS変数 --p（0〜1）に書き込む
//    sticky : 固定表示の区間をどれだけ進んだか ／ enter : 要素の上端が画面下から上部10%に来るまで
//    leave  : 要素が画面上端から出ていく割合 ／ through : 画面下から入って上へ抜けるまで
//    data-anchor="id" があれば、その要素の位置で計算する
//    data-stages="n" があれば data-stage（0〜n-1）も付与
(() => {
  const d = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.classList.add('js');
  // ?empty で「開催予定がない場合」の表示を確認できる（デザイン確認用）
  if (/[?&]empty\b/.test(location.search)) d.classList.add('is-empty');
  if (reduce) d.classList.add('rm');
  // 2回目以降の表示（同じタブ内）では、FVの登場演出を省いて最初から完成した状態で見せる
  try { if (sessionStorage.getItem('rs-seen')) d.classList.add('is-repeat'); sessionStorage.setItem('rs-seen', '1'); } catch (e) {}

  // SPのメニュー：.hd__menu で html.nav-open を切り替える（Esc・リンク選択で閉じる）
  const menu = document.querySelector('.hd__menu');
  const nav = document.querySelector('.hd__nav');
  if (menu && nav) {
    nav.id = nav.id || 'site-nav';
    menu.setAttribute('aria-controls', nav.id);
    menu.setAttribute('aria-expanded', 'false');
    const set = (open) => { d.classList.toggle('nav-open', open); menu.setAttribute('aria-expanded', String(open)); menu.setAttribute('aria-label', open ? 'メニューを閉じる' : 'メニューを開く'); };
    set(false);
    menu.addEventListener('click', () => set(!d.classList.contains('nav-open')));
    nav.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
    matchMedia('(min-width: 1024px)').addEventListener('change', (e) => { if (e.matches) set(false); });
  }

  // [data-split] … 見出しの文字を1文字ずつ <span class="ch"> に分ける（下から順にせり上がって現れる）。
  //   読み上げは見出し全体を aria-label で1回だけ読ませ、分けた文字は aria-hidden にする。
  //   動きを減らす設定・JSなしでは分けずにそのまま表示する
  if (!reduce) document.querySelectorAll('[data-split]').forEach((el) => {
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ''));
    let i = 0;
    const walk = (node) => [...node.childNodes].forEach((c) => {
      if (c.nodeType === 1) { walk(c); return; }
      if (c.nodeType !== 3 || !c.textContent.trim()) return;
      const f = document.createDocumentFragment();
      for (const ch of c.textContent) {
        if (/\s/.test(ch)) { f.append(ch); continue; }
        const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', i++); f.append(s);
      }
      c.replaceWith(f);
    });
    walk(el);
    el.style.setProperty('--n', i);
    if (el.dataset.split !== 'catch') el.setAttribute('data-reveal', '');
  });

  const reveal = document.querySelectorAll('[data-reveal]');
  if (reduce || !('IntersectionObserver' in window)) reveal.forEach((el) => el.classList.add('is-in'));
  else {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -12% 0px' });
    reveal.forEach((el) => io.observe(el));
  }

  const prog = [...document.querySelectorAll('[data-progress]')];
  if (!prog.length) return;
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const update = () => {
    const vh = innerHeight;
    prog.forEach((el) => {
      const r = (el.dataset.anchor ? document.getElementById(el.dataset.anchor) : el).getBoundingClientRect();
      let p = 1;
      if (!reduce) {
        if (el.dataset.progress === 'sticky') p = clamp(-r.top / Math.max(1, r.height - vh));
        else if (el.dataset.progress === 'leave') p = clamp(-r.top / Math.max(1, r.height));
        else if (el.dataset.progress === 'through') p = clamp((vh - r.top) / (vh + r.height));
        else p = clamp((vh - r.top) / (vh * 0.9));
      }
      el.style.setProperty('--p', p.toFixed(4));
      const n = +el.dataset.stages;
      if (n) el.dataset.stage = String(Math.min(n - 1, Math.floor(p * n * 0.999 + (reduce ? n : 0))));
    });
  };
  let raf = 0;
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); }, { passive: true });
  addEventListener('resize', update);
  update();
})();
