(function () {
  'use strict';
  var params = new URLSearchParams(location.search);
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion:reduce)').matches;

  /* 開催予定がないときは、セミナー欄を出さない（?noseminar で確認） */
  if (params.has('noseminar')) $$('[data-seminar]').forEach(function (el) { el.remove(); });

  /* スクロールで一度だけ現れる */
  window.rcShowAll = function () { $$('.rv,.h2').forEach(function (el) { el.classList.add('in'); }); };
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); e.target.classList.add('in'); } });
    }, { rootMargin: '0px 0px -14% 0px', threshold: 0.12 });
    $$('.rv,.h2').forEach(function (el) { io.observe(el); });
  } else { window.rcShowAll(); }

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

  /* ページ内の移動先へフォーカスを移す */
  function focusTarget() {
    var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    var el = document.getElementById(id); if (!el || el.tagName === 'DIALOG') return;
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  }
  window.addEventListener('hashchange', focusTarget);
})();
