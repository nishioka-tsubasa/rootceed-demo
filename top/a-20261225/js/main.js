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

  /* 実績とお知らせの絞り込み */
  document.querySelectorAll('[data-filter]').forEach((box) => {
    const items = box.querySelectorAll('[data-k]');
    box.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => {
      box.querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      items.forEach((i) => { i.hidden = b.dataset.f !== 'all' && i.dataset.k !== b.dataset.f; });
    }));
  });

  /* フォーム（試作）：入力内容はどこにも送信しない。確認ページへ渡すために、このタブの中だけに一時的に置き、完了したら消す */
  const mem = {
    get(k) { try { return JSON.parse(sessionStorage.getItem('rc-form-' + k)); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem('rc-form-' + k, JSON.stringify(v)); } catch (e) { /* 保存できないときは確認ページに表示しない */ } },
    del(k) { try { sessionStorage.removeItem('rc-form-' + k); } catch (e) { /* 何もしない */ } },
  };
  document.querySelectorAll('form[data-next]').forEach((form) => {
    const key = form.dataset.store;
    const old = key && mem.get(key);
    if (old) old.forEach(([k, v]) => { const el = form.elements[k]; if (el) el.value = v; });
    const desk = new URLSearchParams(location.search).get('desk');
    const radio = desk && Array.from(form.querySelectorAll('[data-desk]')).find((r) => r.dataset.desk === desk);
    if (radio) radio.checked = true;
    /* 電話での連絡を選んだときだけ、電話番号を必須にする */
    const need = form.querySelector('[data-need]');
    if (need) {
      const tel = document.getElementById(need.dataset.need); const mark = form.querySelector(`label[for="${tel.id}"] .rq`);
      const sync = () => { tel.required = need.checked; mark.textContent = need.checked ? '必須' : '任意'; mark.classList.toggle('rq--o', !need.checked); };
      form.addEventListener('change', sync); sync();
    }
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (key) mem.set(key, Array.from(new FormData(form)));
      location.href = form.dataset.next;
    });
  });
  document.querySelectorAll('[data-confirm]').forEach((box) => {
    const rows = mem.get(box.dataset.confirm);
    if (!rows) {
      const p = document.createElement('p'); p.className = 'body';
      const a = document.createElement('a'); a.className = 'tl'; a.href = box.dataset.back; a.textContent = '入力ページ';
      p.append('入力内容がありません。', a, 'からご入力ください。');
      box.append(p); box.nextElementSibling.hidden = true; return;
    }
    const dl = document.createElement('dl'); dl.className = 'tbl';
    rows.forEach(([k, v]) => {
      const div = document.createElement('div'); const dt = document.createElement('dt'); const dd = document.createElement('dd');
      dt.textContent = k; dd.textContent = v || '（未入力）'; div.append(dt, dd); dl.append(div);
    });
    box.append(dl);
  });
  document.querySelectorAll('[data-done]').forEach((el) => mem.del(el.dataset.done));
})();
