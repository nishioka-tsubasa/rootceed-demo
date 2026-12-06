// ROOTSEED B案の動き（motion.js のあとに読む）
// ・ヘッダー：スクロールしたら下線
// ・FV（PC）：画面を固定し、大きな写真が縮んで9枚の写真の中央になる
// ・事業紹介（PC）：面が重なるとき、下の面を少し縮めて薄くする。左の目次で今の面を示す
// ・仕事の進め方（PC）：読んでいる段階に合わせて、左の写真の枠を切り替える
(() => {
  const d = document.documentElement;
  const rm = d.classList.contains('rm');
  const pc = matchMedia('(min-width: 1024px)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  const hd = document.querySelector('.hd');
  const fv = document.querySelector('.fv');
  const hero = fv && fv.querySelector('.fv__hero');
  const cell = fv && fv.querySelector('.fv__cell');
  const copy = fv && fv.querySelector('.fv__copy');
  const tiles = fv ? [...fv.querySelectorAll('.fv__t')] : [];
  const panels = [...document.querySelectorAll('.panel')];
  const idx = [...document.querySelectorAll('.biz__idx a')];

  // FVの登場の動きが終わったら、スクロールの演出に切り替える
  if (fv) {
    const ready = () => fv.classList.add('is-ready');
    if (rm || d.classList.contains('is-repeat')) ready();
    else setTimeout(ready, 1700);
  }

  const frame = () => {
    const vh = innerHeight;
    if (hd) hd.classList.toggle('is-scrolled', scrollY > 10);

    // FV
    if (fv && !rm && pc.matches && fv.classList.contains('is-ready')) {
      const r = fv.getBoundingClientRect();
      const pin = fv.querySelector('.fv__pin').getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - pin.height));
      const e = ease(clamp(p / .7));
      const c = cell.getBoundingClientRect();
      // 写真の枠そのものを縮める（写真は枠に合わせて切り抜き直されるので、縮んでも場面全体が見える）
      hero.style.inset = `${(c.top - pin.top) * e}px ${(pin.right - c.right) * e}px ${(pin.bottom - c.bottom) * e}px ${(c.left - pin.left) * e}px`;
      copy.style.opacity = 1 - clamp(p / .22);
      copy.style.visibility = p > .23 ? 'hidden' : '';
      tiles.forEach((el, i) => el.classList.toggle('is-on', e > .35 + i * .05));
      fv.classList.toggle('is-grid', e > .3);
      fv.classList.toggle('is-end', p > .78);
    } else if (hero && hero.style.inset) {
      hero.style.inset = '';
      copy.style.opacity = ''; copy.style.visibility = '';
    }

    // 事業紹介：次の面がかぶさってくる量に合わせて、下の面を縮める
    if (panels.length && !rm && pc.matches) {
      panels.forEach((el, i) => {
        const next = panels[i + 1];
        let q = 0;
        if (next) {
          const a = el.getBoundingClientRect(), n = next.getBoundingClientRect();
          q = clamp((a.bottom - n.top) / a.height);
        }
        el.style.scale = 1 - .06 * q;
        el.style.setProperty('--dim', (q * .55).toFixed(3));
      });
    } else panels.forEach((el) => { el.style.scale = ''; el.style.removeProperty('--dim'); });

    // 目次：画面の上から 45% の位置にかかっている面
    if (idx.length) {
      let cur = 0;
      panels.forEach((el, i) => { if (el.getBoundingClientRect().top < vh * .45) cur = i; });
      idx.forEach((a, i) => a.classList.toggle('is-cur', i === cur));
    }
  };

  let req = 0;
  const tick = () => { if (!req) req = requestAnimationFrame(() => { req = 0; frame(); }); };
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', tick);
  if (fv) setTimeout(tick, 1750);
  frame();

  // 仕事の進め方：画面の中央にきた段階
  const wf = document.querySelector('.way__frame');
  const steps = [...document.querySelectorAll('.way__steps li')];
  if (wf && steps.length && 'IntersectionObserver' in window) {
    const cnt = wf.querySelector('.way__cnt b');
    const set = (n) => {
      wf.dataset.cur = n;
      if (cnt) cnt.textContent = String(n + 1).padStart(2, '0');
      steps.forEach((s, i) => s.classList.toggle('is-cur', i === n));
    };
    set(0);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) set(+e.target.dataset.step); }), { rootMargin: '-50% 0px -50% 0px' });
    steps.forEach((s) => io.observe(s));
  } else steps.forEach((s) => s.classList.add('is-cur'));

})();
