/* ROOTCEED A案 */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* メニュー（スマホ・タブレット） */
  const burger = document.querySelector('.burger');
  const gnav = document.getElementById('gnav');
  if (burger && gnav) {
    const setMenu = (open) => {
      gnav.classList.toggle('is-open', open);
      root.classList.toggle('is-menu-open', open);
      burger.setAttribute('aria-expanded', String(open));
      if (label) label.textContent = open ? '閉じる' : 'メニュー';
    };
    const label = burger.querySelector('.burger__t');
    const tabbar = document.querySelector('.tabbar');
    if (tabbar) tabbar.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    burger.addEventListener('click', () => setMenu(burger.getAttribute('aria-expanded') !== 'true'));
    gnav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { setMenu(false); burger.focus(); }
    });
    window.matchMedia('(min-width: 1280px)').addEventListener('change', () => setMenu(false));
  }

  /* 最初の画面：はじめて開いたときに一度だけ、二つの帯が出会い、接点から金茶の線が生まれて同じ方向へ進む映像を流す。
     流すのは PC（1100px以上）だけ。スマホ・タブレットは完成した形の画像のまま。
     流せないとき、1.5秒たっても始まらないとき、通信量を抑える設定・動きを減らす設定のときは、完成した形の画像のままにする。
     映像の最後のコマは画像と同じ形。ただしブラウザによって映像だけ明るさがわずかに違って見えることがあるため、
     見えている間は入れ替えず、最後のコマで止めておく。画像への入れ替えは、最初の画面が見えなくなったときに行う */
  const video = document.querySelector('.fv__video');
  if (video) {
    const still = () => {
      root.classList.remove('intro', 'intro-end'); video.classList.remove('is-on');
      try { video.pause(); } catch (e) { /* 止められなくても画像は表示される */ }
      video.removeAttribute('src'); video.removeAttribute('poster');
    };
    if (root.classList.contains('intro')) {
      const wide = window.matchMedia('(min-width: 1100px)');
      const src = video.dataset.src;
      const first = video.dataset.first;
      let done = false;
      let timer = 0;
      const fail = () => { if (done) return; done = true; clearTimeout(timer); still(); };
      const end = () => {
        if (done) return; done = true; clearTimeout(timer);
        root.classList.add('intro-end'); /* 映像の下に画像を出しておく（映像が消えても画像が見える） */
        const fv = video.closest('.fv');
        const swap = () => { io.disconnect(); document.removeEventListener('visibilitychange', hidden); still(); };
        const hidden = () => { if (document.hidden) swap(); };
        const io = new IntersectionObserver((es) => { if (es.some((e) => !e.isIntersecting)) swap(); });
        io.observe(fv);
        document.addEventListener('visibilitychange', hidden);
      };
      /* 映像が届くまでは、映像の最初のコマと同じ「何も置かれていない床」の画像を見せる（始まるときに背景が変わらないように） */
      const img = new Image();
      img.onload = () => { if (!done && !video.classList.contains('is-on')) { video.poster = first; video.classList.add('is-on'); } };
      img.src = first;
      timer = setTimeout(fail, 1500); /* 遅れて急に始まらないよう、1.5秒で打ち切る */
      video.addEventListener('playing', () => { clearTimeout(timer); video.classList.add('is-on'); timer = setTimeout(fail, 9000); }, { once: true });
      video.addEventListener('ended', end, { once: true });
      video.addEventListener('error', fail, { once: true });
      /* 画面の幅が変わって映像を使わない幅になったら、すぐ画像に戻す */
      wide.addEventListener('change', () => { if (!wide.matches) { done = true; clearTimeout(timer); still(); } });
      video.src = src;
      const p = video.play();
      if (p && p.catch) p.catch(fail);
      try { sessionStorage.setItem('rc-intro', '1'); } catch (e) { /* 記録できなくても表示には影響しない */ }
    }
  }

  /* 仕事の進め方：ボタンで開閉する。#approach へのリンクでも開く */
  const ap = document.getElementById('approach');
  const apBtn = document.getElementById('approach-toggle');
  if (ap && apBtn) {
    const label = apBtn.querySelector('span');
    const setAp = (open) => {
      ap.classList.toggle('is-open', open);
      apBtn.setAttribute('aria-expanded', String(open));
      label.textContent = open ? label.dataset.open : label.dataset.closed;
    };
    apBtn.addEventListener('click', () => {
      const open = apBtn.getAttribute('aria-expanded') !== 'true';
      setAp(open);
      if (open) ap.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
    });
    const byHash = () => { if (location.hash === '#approach') { setAp(true); ap.scrollIntoView({ block: 'start' }); } };
    window.addEventListener('hashchange', byHash);
    byHash();
  }

  /* 画面に入った要素を、一度だけ表示する（html に mo が付いているときだけ。付いていなければ、すべて最初から表示されている）。
     ・まとまりの上端が、画面の下端から 8%（大きな欧文・写真・日付のあるまとまりは 20%）入ったところで始める
     ・速いスクロールやページ内リンクで通り過ぎた要素は、動かさずにすぐ表示する
     ・リンクの行き先と、キーボードで移った先は、待たせずにすぐ表示する */
  if (root.classList.contains('mo')) {
    try {
      const groups = Array.from(document.querySelectorAll('[data-a]'));
      let ioA = null;
      let ioB = null;
      const show = (el, now) => {
        if (el.classList.contains('is-in')) return;
        if (now) {
          el.classList.add('is-now');
          requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('is-now')));
        }
        el.classList.add('is-in');
        ioA.unobserve(el); ioB.unobserve(el);
      };
      const passed = () => groups.forEach((el) => { if (!el.classList.contains('is-in') && el.getBoundingClientRect().bottom < 0) show(el, true); });
      const seen = (es) => {
        let any = false;
        es.forEach((e) => { if (e.isIntersecting) { show(e.target, false); any = true; } });
        if (any) passed();
      };
      ioA = new IntersectionObserver(seen, { rootMargin: '0px 0px -8% 0px' });
      ioB = new IntersectionObserver(seen, { rootMargin: '0px 0px -20% 0px' });
      groups.forEach((el) => (el.dataset.a === 'late' ? ioB : ioA).observe(el));
      /* ページの最後まで来たら、線に届かない要素も表示する */
      let ticking = false;
      window.addEventListener('scroll', () => {
        if (ticking) return; ticking = true;
        requestAnimationFrame(() => {
          ticking = false;
          if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
            groups.forEach((el) => { if (el.getBoundingClientRect().top < window.innerHeight) show(el, false); });
          }
        });
      }, { passive: true });
      /* リンクの行き先：着いたときに見える範囲と、そこまでに通り過ぎる要素を、先に表示しておく */
      const arrive = (target) => {
        if (!target) return;
        const top = target.getBoundingClientRect().top;
        groups.forEach((el) => {
          if (el.classList.contains('is-in')) return;
          const r = el.getBoundingClientRect();
          if (r.top - top < window.innerHeight) show(el, true);
        });
      };
      document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href^="#"]');
        if (a && a.getAttribute('href').length > 1) arrive(document.getElementById(a.getAttribute('href').slice(1)));
      });
      if (location.hash.length > 1) arrive(document.getElementById(location.hash.slice(1)));
      document.addEventListener('focusin', (e) => {
        if (!e.target.closest) return;
        const g = e.target.closest('[data-a]');
        if (g) show(g, true);
      });
      /* ページの途中から開いたとき（再読み込み、戻る操作）：今の位置より上にある要素は、すぐ表示しておく */
      requestAnimationFrame(() => {
        passed();
        if (window.scrollY > 0) groups.forEach((el) => { const r = el.getBoundingClientRect(); if (r.top < window.innerHeight && r.bottom > 0) show(el, false); });
      });
      clearTimeout(window.__rcT);
    } catch (e) {
      root.classList.remove('mo'); /* うまく始められなかったときは、すべて表示する */
    }
  }

  /* フォームからプライバシーポリシーへ移るとき、折りたたみを開いておく */
  document.querySelectorAll('a[href="#privacy"]').forEach((a) => a.addEventListener('click', () => { const d = document.getElementById('privacy'); if (d) d.open = true; }));

  /* お問い合わせ：相談先の選択と、入力内容の確認 */
  const form = document.getElementById('contact-form');
  if (form) {
    const DESKS = {
      keiei: { name: '経営のご相談', org: 'ルートシード株式会社', note: '事業承継・M&A、農業支援・地域活性化のご相談、相談先に迷うときもこちらです。', hint: '記入例：後継者がまだ決まっていない。何から考えればよいか知りたい。' },
      seminar: { name: 'セミナー・イベント', org: 'ルートシード株式会社', note: 'セミナー・イベントの内容や参加方法について承ります。', hint: '記入例：4月のセミナーの参加方法を知りたい。' },
      office: { name: '行政書士事務所へのご相談', org: 'ルートシード行政書士事務所', note: '行政書士事務所の窓口で承ります。', hint: 'ご相談したい内容を、分かる範囲でお書きください。' },
    };
    const org = document.getElementById('desk-org');
    const note = document.getElementById('desk-note');
    const hint = document.getElementById('body-hint');
    const current = () => form.querySelector('input[name="desk"]:checked').value;
    /* 宛先と記入例だけを切り替える。入力済みの本文は書き換えない */
    const showDesk = () => { const d = DESKS[current()]; org.textContent = d.org; note.textContent = d.note; hint.textContent = d.hint; };
    form.addEventListener('change', (e) => { if (e.target.name === 'desk') showDesk(); });
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-desk]');
      if (!a) return;
      const radio = form.querySelector('input[name="desk"][value="' + a.dataset.desk + '"]');
      if (radio && !radio.closest('.desk').matches('[data-seminar="none"] .sem-only')) { radio.checked = true; showDesk(); }
    });
    showDesk();

    const input = document.getElementById('form-input');
    const confirm = document.getElementById('form-confirm');
    const done = document.getElementById('form-done');
    const list = document.getElementById('confirm-list');
    const step = (el) => {
      [input, confirm, done].forEach((x) => { x.hidden = x !== el; });
      if (el !== input) el.focus({ preventScroll: true });
      form.scrollIntoView({ block: 'start' });
    };
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const d = DESKS[current()];
      const rows = [
        ['お問い合わせ先', d.name],
        ['宛先', d.org],
        ['お名前', form.elements.name.value],
        ['会社名・屋号', form.elements.org.value || '（未記入）'],
        ['メールアドレス', form.elements.mail.value],
        ['ご相談の内容', form.elements.body.value],
      ];
      list.textContent = '';
      rows.forEach(([k, v]) => {
        const div = document.createElement('div');
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = k; dd.textContent = v;
        div.append(dt, dd); list.append(div);
      });
      step(confirm);
    });
    document.getElementById('form-back').addEventListener('click', () => step(input));
    /* 試作のため、入力内容はどこにも送信しません */
    document.getElementById('form-send').addEventListener('click', () => { form.reset(); showDesk(); step(done); });
  }
})();
