// C案のみ（rootceed-top11-c）：通りを進む区間（.walk）の動き
// ・PC（固定区間）：縦のスクロール量から「通りの移動量」と「歩く人の画面内の位置」の目標を決め、
//   実際の表示はその目標を一定の速さ以下で追いかける（速くスクロールしても、人は歩く速さで進む）。
//   足は時間で振る（1秒に約1.5往復）。通りが動いている間だけ歩き、各事業の前で立ち止まる。
// ・SP：各場面の絵の中を人が歩いてきて、建物の前で止まる（同じく時間で足を振る）。
// ・現在地を data-stop（0〜3）に書き、メニュー・道のりのリンク・キーボード（←→）・横方向のスクロールで各事業へ移動できるようにする。
(() => {
  const w = document.querySelector('.walk'); if (!w) return;
  const d = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // 進む区間：[始まり, 長さ]（.walk 全体の進み具合 0〜1 に対する割合）。その間は止まって読む
  const SEG = [[.06, .15], [.33, .14], [.58, .13]];
  const STEP = 144; // 1回に進む距離（rem）
  // 各場所で人が立つ位置（画面内の左端からの rem）：入口、01、02、03
  const SX = (w.dataset.sx || '40,61,104,84').split(',').map(Number);
  // 各事業の位置（.walk 全体の進み具合）。止まって読む区間の中ほど
  const AT = { business: .27, consulting: .27, succession: .52, experience: .80 };
  const LAST = SEG.length;
  const VMAX = 56;   // 通りが動く速さの上限（rem/秒）
  const TAU = .22;   // 目標に近づく速さ（秒。小さいほど速く追いつく）
  const CAD = 1.5;   // 1秒あたりの足の往復（歩いているとき）
  const ease = (t) => t * t * (3 - 2 * t);
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const mq = matchMedia('(min-width: 1024px) and (max-aspect-ratio: 219/100), (min-width: 1441px) and (min-height: 660px)');
  const pinned = () => mq.matches && !reduce;
  const rem = () => parseFloat(getComputedStyle(d).fontSize) || 10;
  const prog = () => { const r = w.getBoundingClientRect(); return reduce ? 1 : clamp(-r.top / Math.max(1, r.height - innerHeight)); };
  const go = (id, smooth) => scrollTo({ top: w.offsetTop + AT[id] * (w.offsetHeight - innerHeight), behavior: smooth ? 'smooth' : 'instant' });

  // 進み具合 p から、目標の「通りの移動量 x」と「人の画面内の位置 sx」を求める
  const target = (p) => {
    let x = 0, sx = SX[0];
    SEG.forEach(([a, l], i) => { const e = ease(clamp((p - a) / l)); x += STEP * e; if (p > a) sx = SX[i] + (SX[i + 1] - SX[i]) * e; });
    return { x, sx };
  };

  const pcW = w.querySelector('.walker--pc');
  const spW = [...document.querySelectorAll('.walker--sp')];
  // 足の動き：phase（ラジアン）を時間で進め、amp（0〜1）で振れ幅を出し入れする
  const legs = (el, st, moving, dt) => {
    st.amp = clamp(st.amp + (moving ? dt / .18 : -dt / .3));
    if (st.amp > 0) st.ph += dt * Math.PI * 2 * CAD;
    if (!moving && st.amp === 0) st.ph = 0;
    const s = Math.sin(st.ph);
    el.style.setProperty('--a', (22 * s * st.amp).toFixed(2));
    el.style.setProperty('--bob', (-2.4 * Math.abs(s) * st.amp).toFixed(2));
    el.classList.toggle('is-stand', st.amp === 0);
  };

  const cur = { x: 0, sx: SX[0], face: 1, init: false, st: { ph: 0, amp: 0 } };
  const sp = spW.map(() => ({ x: null, face: 1, st: { ph: 0, amp: 0 } }));
  let last = 0, raf = 0;

  const frame = (now) => {
    raf = 0;
    const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now;
    let busy = false;
    const p = prog();
    const t = target(p);
    // 通りの終わり（03を読み終えたあと。03に着いてから約1画面分は止めて読めるようにする）：景色がぼけて空の色に変わり、次の行政書士事務所へつながる（--q：0〜1）
    w.style.setProperty('--q', pinned() ? clamp((p - .88) / .12).toFixed(4) : '0');
    if (!pinned()) {
      w.style.removeProperty('--x'); cur.init = false;
      w.dataset.stop = String(clamp(Math.round(t.x / STEP), 0, LAST));
    } else {
      // 最初の表示と、リンクで移動した直後は、歩かずにその場所へ置く
      if (!cur.init) { cur.x = t.x; cur.sx = t.sx; cur.init = true; }
      // 目標へ近づける（指数的に近づき、速さには上限をかける）
      const k = 1 - Math.exp(-dt / TAU);
      const lim = VMAX * dt;
      const dx = clamp((t.x - cur.x) * k, -lim, lim), dsx = clamp((t.sx - cur.sx) * k, -lim, lim);
      cur.x += dx; cur.sx += dsx;
      if (Math.abs(t.x - cur.x) < .02) cur.x = t.x;
      if (Math.abs(t.sx - cur.sx) < .02) cur.sx = t.sx;
      const moving = dt > 0 && (Math.abs(dx) + Math.abs(dsx)) / dt > 1.2;
      busy = cur.x !== t.x || cur.sx !== t.sx;
      // 現在地：表示中の通りの位置から（進む区間の半分を過ぎたら次の場所）
      w.dataset.stop = String(clamp(Math.round(cur.x / STEP), 0, LAST));
      w.style.setProperty('--x', cur.x.toFixed(3) + 'rem'); w.style.setProperty('--xn', cur.x.toFixed(2));
      w.style.setProperty('--bar', ((cur.x + cur.sx - SX[0]) / (STEP * LAST + SX[LAST] - SX[0])).toFixed(4));
      if (pcW) {
        if (Math.abs(dx + dsx) > .01) cur.face = dx + dsx > 0 ? 1 : -1;
        pcW.style.setProperty('--wx', cur.sx.toFixed(3));
        pcW.style.setProperty('--face', cur.face);
        legs(pcW, cur.st, moving, dt);
        if (cur.st.amp > 0) busy = true;
      }
    }
    // SP：絵が画面の下から入ってくる間に、人が左から歩いてきて建物の前（--tx：絵の幅に対する割合）で止まる
    if (!mq.matches && !reduce) {
      const r10 = rem();
      spW.forEach((el, i) => {
        const f = el.parentElement, r = f.getBoundingClientRect(), s = sp[i];
        const q = clamp((innerHeight - r.top) / (innerHeight + r.height));
        const tx = parseFloat(getComputedStyle(f).getPropertyValue('--tx')) || .3;
        const goal = (-0.18 + (tx + .18) * ease(clamp((q - .12) / .36))) * r.width / r10;
        if (s.x === null) s.x = goal;
        const k = 1 - Math.exp(-dt / TAU), lim = 24 * dt; // SPは絵が小さいので、速さの上限も小さく
        const dx = clamp((goal - s.x) * k, -lim, lim); s.x += dx; if (Math.abs(goal - s.x) < .02) s.x = goal;
        if (Math.abs(dx) > .005) s.face = dx > 0 ? 1 : -1;
        el.style.setProperty('--wx', s.x.toFixed(3)); el.style.setProperty('--face', s.face);
        legs(el, s.st, dt > 0 && Math.abs(dx) / dt > .6, dt);
        if (s.x !== goal || s.st.amp > 0) busy = true;
      });
    }
    if (busy) raf = requestAnimationFrame(frame); else last = 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick); mq.addEventListener('change', kick);
  kick();

  // メニュー・道のり・FVの印のリンク：固定区間のときは、その事業の前へすぐに移る（自動のスクロールや歩く間を待たせない）。
  // 移る瞬間だけ画面を短く暗転させ、場面が切り替わったことを分かりやすくする
  const jump = (id) => {
    const st = w.querySelector('.walk__stage');
    go(id, false); cur.init = false; last = 0; cur.st.amp = 0; kick();
    if (st && !reduce) { st.classList.remove('is-jump'); void st.offsetWidth; st.classList.add('is-jump'); }
  };
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); const id = a && a.getAttribute('href').slice(1);
    if (!a || !(id in AT) || !pinned()) return; e.preventDefault(); jump(id); history.replaceState(null, '', '#' + id); });
  // キーボード操作で画面外の事業へフォーカスが移ったら、その事業の位置まで通りを進める
  const order = ['consulting', 'succession', 'experience'];
  w.addEventListener('focusin', (e) => { const s = e.target.closest('.stop'); if (!s || !pinned() || e.target.closest('.route, .tree')) return;
    const id = s.id; if (id in AT && String(order.indexOf(id) + 1) !== w.dataset.stop) jump(id); });
  // 通りが画面にある間：←→キーで前後の場所へ、横方向のスクロール（トラックパッド）は縦のスクロールとして扱う
  const inWalk = () => { const r = w.getBoundingClientRect(); return pinned() && r.top <= 1 && r.bottom >= innerHeight - 1; };
  addEventListener('keydown', (e) => {
    if (!inWalk() || e.altKey || e.metaKey || e.ctrlKey || /input|textarea|select/i.test(e.target.tagName)) return;
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    // 歩いている途中でも、スクロール位置から決まる目標の場所を基準に前後へ
    const s = clamp(Math.round(target(prog()).x / STEP), 0, LAST), n = clamp(s + (e.key === 'ArrowRight' ? 1 : -1), 0, LAST);
    if (n === s) return; e.preventDefault();
    if (n === 0) scrollTo({ top: w.offsetTop, behavior: 'smooth' }); else go(order[n - 1], true);
  });
  w.addEventListener('wheel', (e) => { if (!inWalk() || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); scrollBy(0, e.deltaX); }, { passive: false });
  if (location.hash.slice(1) in AT && pinned()) requestAnimationFrame(() => go(location.hash.slice(1), false));
  // 画像の読み込みでページの高さが変わったあとにも、もう一度その事業の位置へ合わせる
  addEventListener('load', () => { if (location.hash.slice(1) in AT && pinned()) { go(location.hash.slice(1), false); cur.init = false; kick(); } });
})();
