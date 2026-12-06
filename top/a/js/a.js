// A案（作り直し）の動き
// 1) FV：Root → Proceed → Succeed の3場面を順に切り替える（ボタンで選ぶ・止めることもできる）
// 2) [data-ink]：文を1文字ずつ <span class="ik"> に分け、固定区間の進み具合（--p）に合わせて読む位置から濃くする
// 動きを減らす設定では、自動の切り替えをせず、文字も最初から濃く表示する（CSS側）
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- 1) FV の場面 ----------
  const fv = document.querySelector('.fv');
  const stage = fv && fv.querySelector('.fv__stage');
  if (stage) {
    const scenes = [...stage.querySelectorAll('.scene')];
    const dots = [...fv.querySelectorAll('.fv__dot')];
    const pause = fv.querySelector('.fv__pause');
    const DUR = 5600;
    let cur = 0, timer = 0, paused = reduce, visible = true;

    // 英字を1文字ずつに分け、場面が切り替わるたびに下からせり上がらせる
    scenes.forEach((s) => {
      const w = s.querySelector('.scene__word');
      if (!w) return;
      const t = w.textContent; w.textContent = '';
      [...t].forEach((c, i) => { const sp = document.createElement('span'); sp.textContent = c; sp.style.setProperty('--i', i); w.append(sp); });
    });

    const show = (i) => {
      cur = (i + scenes.length) % scenes.length;
      stage.dataset.scene = String(cur);
      scenes.forEach((s, k) => { s.classList.toggle('is-on', k === cur); s.setAttribute('aria-hidden', String(k !== cur)); });
      dots.forEach((d, k) => { d.classList.toggle('is-on', k === cur); d.setAttribute('aria-pressed', String(k === cur)); });
      // 進み具合の線をやり直す
      fv.classList.remove('is-run'); void fv.offsetWidth; if (!paused) fv.classList.add('is-run');
      schedule();
    };
    const schedule = () => { clearTimeout(timer); if (!paused && visible) timer = setTimeout(() => show(cur + 1), DUR); };
    const setPaused = (v) => {
      paused = v; fv.classList.toggle('is-paused', v);
      pause.setAttribute('aria-label', v ? '場面の自動切り替えを再開する' : '場面の自動切り替えを止める');
      if (v) { clearTimeout(timer); fv.classList.remove('is-run'); } else show(cur + 1);
    };
    fv.style.setProperty('--dur', DUR + 'ms');
    dots.forEach((d) => d.addEventListener('click', () => show(+d.dataset.go)));
    pause.addEventListener('click', () => setPaused(!paused));
    // FVが画面にないとき・タブが裏にあるときは切り替えを止める
    if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => { visible = e.isIntersecting; schedule(); }).observe(fv);
    document.addEventListener('visibilitychange', () => { visible = !document.hidden; schedule(); });
    if (reduce) { fv.classList.add('is-paused'); pause.hidden = true; }
    show(0);
  }

  // ---------- 1b) FVを抜けるとき：少しスクロールしたら、あとは自動で再生する ----------
  // FVの中身が消えて背景が紺に変わりながら、2画面目（Root〜）の位置まで自動でスクロールする（約1.4秒）。
  // 再生中のホイール・タッチは止める。いちばん上まで戻ったら、もう一度再生できる状態に戻す
  const open = document.querySelector('.open'), intro = document.querySelector('.intro');
  if (fv && open && intro && !reduce) {
    let busy = false, done = false, lastY = scrollY, input = 0;
    // 手でスクロールしたとき（ホイール・タッチ・キー）だけ再生する。ページ内リンクの移動などでは再生しない
    const mark = () => { input = performance.now(); };
    const block = (e) => { mark(); if (busy) e.preventDefault(); };
    addEventListener('wheel', block, { passive: false });
    addEventListener('touchmove', block, { passive: false });
    addEventListener('touchstart', mark, { passive: true });
    addEventListener('keydown', (e) => { if (['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(e.key)) mark(); });
    const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
    const go = () => {
      busy = true; done = true; open.classList.add('is-leave');
      const from = scrollY, to = intro.getBoundingClientRect().top + scrollY, D = 1400; let t0 = 0;
      const step = (now) => {
        if (!t0) t0 = now; const t = Math.min(1, (now - t0) / D);
        scrollTo({ top: from + (to - from) * ease(t), behavior: 'instant' });
        if (t > .62) intro.classList.add('is-on');
        if (t < 1) requestAnimationFrame(step); else { busy = false; intro.classList.add('is-on'); }
      };
      requestAnimationFrame(step);
    };
    addEventListener('scroll', () => {
      const y = scrollY, to = intro.getBoundingClientRect().top + y;
      if (!busy) {
        if (y < 4) { done = false; open.classList.remove('is-leave'); }
        else if (!done && y > lastY && y < to - 4 && performance.now() - input < 400) go();
        else if (y > 4 && y < to - 4) { open.classList.add('is-leave'); done = true; }
        else if (y >= to - 4) { open.classList.add('is-leave'); intro.classList.add('is-on'); done = true; }
      }
      lastY = y;
    }, { passive: true });
    if (scrollY > 4) { open.classList.add('is-leave'); done = true; if (scrollY >= intro.getBoundingClientRect().top + scrollY - 4) intro.classList.add('is-on'); }
  }

  // ---------- 1c) 事業の図（PC・動きありのみ） ----------
  // 紺の面が丸に分かれて散る（自動再生）→ 白地に全体の図 → 青い丸が広がる（--fill）→ 円ごとに寄る（data-stage 1〜4）
  const zoom = document.querySelector('.zoom');
  const pc = matchMedia('(min-width: 1024px)');
  if (zoom && !reduce) {
    const cv = zoom.querySelector('.zoom__dots');
    const cx = cv.getContext('2d');
    const INK = [20, 33, 61], COLS = [[47, 102, 219], [238, 122, 50], [31, 154, 104]];
    let dots = [], W = 0, H = 0, dpr = 1, lastSc = -1, tick = 0;
    // 散る動きはスクロールと切り離し、図が画面の下から少し入ったところで自動で再生する（約2.2秒）。上へ戻って図が画面から出たら、紺に戻して次に備える
    // 区切り：全体図 〜.13 ／ 青が広がる .13〜.21 ／ 01〜行政書士 ／ .97〜 白に切り替えて次の「継ぐ」へ
    const STEPS = [.21, .4, .59, .78];
    const PLAY = 2200; let sc = 0, playing = 0, t0 = 0;
    const play = (now) => { if (!t0) t0 = now; sc = Math.min(1, (now - t0) / PLAY); draw(sc); zoom.classList.toggle('is-scatter', sc < 1); if (sc < 1) playing = requestAnimationFrame(play); else playing = 0; };
    const build = () => {
      dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      const g = Math.max(28, Math.round(W / 34)); dots = [];
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let y = -g / 2; y < H + g; y += g * .86) for (let x = -g / 2; x < W + g; x += g) {
        const ox = x + (Math.round(y / g) % 2 ? g / 2 : 0), dx = ox - W * .5, dy = y - H * .56, d = Math.hypot(dx, dy) || 1;
        const col = rnd() < .16 ? COLS[Math.floor(rnd() * 3)] : null;
        dots.push({ x: ox, y, r: g * (.72 + rnd() * .2), ux: dx / d + (rnd() - .5) * .8, uy: dy / d + (rnd() - .5) * .8, sp: .35 + rnd() * .9, dl: (d / Math.hypot(W, H)) * .35 + rnd() * .15, col });
      }
      lastSc = -1;
    };
    const draw = (sc) => {
      if (Math.abs(sc - lastSc) < .001) return; lastSc = sc;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      if (sc >= 1) return;
      const reach = Math.hypot(W, H) * .55;
      for (const o of dots) {
        const t = Math.min(1, Math.max(0, (sc - o.dl * .6) / (1 - o.dl * .6)));
        const e = 1 - Math.pow(1 - t, 3);
        const r = o.col ? o.r * (1 - e * .82) * (t > .85 ? (1 - t) / .15 : 1) : o.r * Math.pow(1 - t, 1.6);
        if (r < .4) continue;
        const k = Math.min(1, t * 3), c = o.col ? o.col.map((v, i) => Math.round(INK[i] + (v - INK[i]) * k)) : INK;
        cx.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
        cx.beginPath(); cx.arc(o.x + o.ux * e * reach * o.sp, o.y + o.uy * e * reach * o.sp, r, 0, 6.2832); cx.fill();
      }
    };
    const upd = () => {
      tick = 0;
      if (!pc.matches) { zoom.removeAttribute('data-stage'); return; }
      const r = zoom.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
      const fill = Math.min(1, Math.max(0, (p - .13) / .08));
      if (r.top < innerHeight * .75 && sc === 0 && !playing) { t0 = 0; playing = requestAnimationFrame(play); }
      else if (r.top >= innerHeight && sc > 0) { cancelAnimationFrame(playing); playing = 0; sc = 0; lastSc = -1; draw(0); zoom.classList.add('is-scatter'); }
      let st = 0; STEPS.forEach((v, i) => { if (p >= v) st = i + 1; });
      zoom.style.setProperty('--fill', fill.toFixed(4));
      zoom.classList.toggle('is-fill', fill > 0 || st > 0);
      zoom.classList.toggle('is-blue', fill > .5 || st > 0);
      zoom.classList.toggle('is-out', p >= .97);
      if (zoom.dataset.stage !== String(st)) zoom.dataset.stage = String(st);
    };
    const req = () => { if (!tick) tick = requestAnimationFrame(upd); };
    zoom.classList.add('is-scatter'); build(); draw(0); upd();
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', () => { build(); draw(sc); upd(); });
  }

  // ---------- 1d) 仕事の進め方：次のカードが重なってきた分だけ、下のカードを小さく暗くする（--cv） ----------
  const ways = [...document.querySelectorAll('.ways li')];
  if (ways.length > 1 && !reduce) {
    let tk = 0;
    const upd = () => {
      tk = 0;
      ways.forEach((li, i) => {
        const nx = ways[i + 1]; if (!nx) return;
        const a = li.getBoundingClientRect(), b = nx.getBoundingClientRect();
        const v = Math.min(1, Math.max(0, 1 - (b.top - a.top) / a.height));
        li.style.setProperty('--cv', v.toFixed(3));
      });
    };
    addEventListener('scroll', () => { if (!tk) tk = requestAnimationFrame(upd); }, { passive: true });
    upd();
  }

  // ---------- 2) 読む位置から濃くなる文 ----------
  if (!reduce) document.querySelectorAll('[data-progress]').forEach((box) => {
    const parts = box.querySelectorAll('[data-ink]');
    if (!parts.length) return;
    let i = 0;
    parts.forEach((el) => {
      const walk = (node) => [...node.childNodes].forEach((c) => {
        if (c.nodeType === 1) { walk(c); return; }
        if (c.nodeType !== 3 || !c.textContent.trim()) return;
        const f = document.createDocumentFragment();
        for (const ch of c.textContent) {
          if (/\s/.test(ch)) { f.append(ch); continue; }
          const s = document.createElement('span'); s.className = 'ik'; s.textContent = ch; s.style.setProperty('--i', i++); f.append(s);
        }
        c.replaceWith(f);
      });
      walk(el);
    });
    box.style.setProperty('--n', i);
    box.classList.add('has-ink');
  });
})();
