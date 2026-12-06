// ページの先頭へ戻るボタン：1画面ぶんスクロールしたら表示する（JSなしでは常に表示）
(() => {
  const b = document.querySelector('.totop');
  if (!b) return;
  let t = 0;
  const upd = () => { t = 0; b.classList.toggle('is-show', scrollY > innerHeight * .8); };
  addEventListener('scroll', () => { if (!t) t = requestAnimationFrame(upd); }, { passive: true });
  upd();
})();
