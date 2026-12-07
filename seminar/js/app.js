/* =========================================================
   ROOTCEED セミナー・イベント（ページ名は切り替え可）｜共通処理（v4）
   - テーマ：配色・書体（theme.css）、ヘッダー・フッター（下の HEADERS）、
             装飾（decor.css）、写真かイラストか（data-media）
   - 受付状況の判定・日付の表示
   - 未制作のリンク（href="#"）の扱い
   - スクロール時の表示（reduced-motion では動かさない）
   ========================================================= */
(() => {
  const RS = (window.RS = window.RS || {});
  const qs = new URLSearchParams(location.search);
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} },
  };

  /* ---------- テーマ ---------- */
  const FONT_URLS = {
    base: 'https://fonts.googleapis.com/css2?family=Zen+Old+Mincho:wght@500;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&family=Jost:wght@300;400;500&display=swap',
    a: 'https://fonts.googleapis.com/css2?family=Zen+Old+Mincho:wght@500;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&family=Jost:wght@300;400;500&display=swap',
    b: 'https://fonts.googleapis.com/css2?family=Shippori+Mincho+B1:wght@500;600;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&display=swap',
    c: 'https://fonts.googleapis.com/css2?family=Zen+Maru+Gothic:wght@500;700&family=Zen+Kaku+Gothic+New:wght@400;500;700&display=swap',
  };
  // 写真かイラストか：C案はイラスト、ほかは写真。?media=photo|illust で上書きできる
  const DEFAULT_MEDIA = { base: 'photo', a: 'photo', b: 'photo', c: 'illust' };
  let theme = qs.get('theme') || store.get('rs2-theme') || 'base';
  if (!FONT_URLS[theme]) theme = 'base';
  store.set('rs2-theme', theme);
  const media = ['photo', 'illust'].includes(qs.get('media')) ? qs.get('media') : DEFAULT_MEDIA[theme];
  const html = document.documentElement;
  html.dataset.theme = theme;
  html.dataset.media = media;
  const fontLink = document.getElementById('font-link');
  if (fontLink && fontLink.getAttribute('href') !== FONT_URLS[theme]) fontLink.href = FONT_URLS[theme];
  RS.theme = theme;
  RS.media = media;

  /* ページ名（data.js の RS.SEC）を、HTMLに直接書いた文言に反映する */
  const DEF = 'セミナー・イベント';
  const swap = (t) => t.split(DEF).join(RS.SEC);
  document.title = swap(document.title);
  document.querySelectorAll('[data-sec]').forEach((el) => { el.innerHTML = swap(el.innerHTML); });
  document.querySelectorAll('[data-sec-en]').forEach((el) => { el.innerHTML = RS.SEC_EN; });
  document.querySelectorAll('[data-sec-h1]').forEach((el) => { const [a, ...b] = RS.SEC.split('・'); el.innerHTML = `<span class="mk">${a}</span>・<br>${b.join('・')}`; });

  /* 一覧・詳細で使う画像（テーマに合わせて写真かイラストを返す） */
  const NOIMG = qs.has('noimg');
  RS.pic = (s) => NOIMG ? { src: 'assets/missing.jpg', w: 4, h: 3, pos: '50% 50%', kind: 'photo' } : (media === 'illust' && s.illust
    ? { src: s.illust, w: s.illustW, h: s.illustH, pos: s.illustPos || '50% 50%', kind: 'illust' }
    : { src: s.img, w: s.imgW, h: s.imgH, pos: s.imgPos || '50% 50%', kind: 'photo' });
  RS.picCap = () => (media === 'illust' ? 'イラストはイメージです' : '写真はイメージです');
  RS.HERO = {
    photo: { src: 'assets/photo/P03-case-public.jpg', w: 1536, h: 1024, pos: '50% 60%', alt: '資料を並べて準備したセミナールームの机' },
    illust: { src: 'assets/illust/K07-seminar.jpg', w: 1536, h: 1024, pos: '50% 96%', alt: '会議室で講師の説明を聞く参加者のイラスト' },
  };

  /* ---------- 日付・状態 ---------- */
  const DOW = ['日', '月', '火', '水', '木', '金', '土'];
  const toDate = (d, t = '00:00') => new Date(`${d}T${t}:00+09:00`);
  RS.now = () => new Date(RS.DEMO_TODAY || Date.now());
  // 掲載件数が増えたときの表示確認用に、?many で仮のサンプル（表示確認用）を足す
  RS.MANY = qs.has('many');
  RS.all = () => (RS.MANY ? [...RS.SEMINARS, ...(RS.SAMPLES || [])] : RS.SEMINARS.slice());
  RS.byId = (id) => [...RS.SEMINARS, ...(RS.SAMPLES || [])].find((s) => s.id === id);
  // 詳細・申込で、?state=open|few|soon|full|closed|ended を付けると、そのページの開催の受付状況を切り替えて確認できる
  RS.focusId = qs.get('id');
  RS.forceState = qs.get('state');
  RS.dateParts = (s) => {
    const d = toDate(s.date, s.start || "00:00");
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate(), dow: DOW[d.getDay()] };
  };
  RS.fmtDate = (s, withYear = true) => {
    const p = RS.dateParts(s);
    if (s.dateApprox === 'month') return `${withYear ? p.y + '年' : ''}${p.m}月頃`;
    return `${withYear ? p.y + '年' : ''}${p.m}月${p.d}日（${p.dow}）`;
  };
  RS.fmtTime = (s) => (s.start ? `${s.start}〜${s.end}` : '時間は調整中');
  RS.fmtDeadline = (iso) => {
    const d = new Date(iso);
    const hh = String(d.getHours()).padStart(2, '0'), mm = String(d.getMinutes()).padStart(2, '0');
    return `${d.getMonth() + 1}月${d.getDate()}日（${DOW[d.getDay()]}）${hh}:${mm}`;
  };
  // 有料かどうか：金額が未定でも、連続講座（勉強会）は有料として扱う
  RS.isPaid = (s) => (s.fee == null ? s.kind === 'course' : s.fee > 0);
  RS.fmtFee = (s) => (s.fee == null ? (RS.isPaid(s) ? '有料（金額は調整中）' : '調整中') : s.fee > 0 ? `${s.fee.toLocaleString('ja-JP')}円` : '無料');
  // 決済画面のデモで使う金額（未定のときは提案資料と同じ伏せ字）
  RS.feeAmount = (s) => (s.fee > 0 ? s.fee.toLocaleString('ja-JP') : 'XX,XXX');
  RS.unit = (s) => s.capacityUnit || '名';
  RS.seatWord = (s) => (RS.unit(s) === '組' ? '組' : '席');
  RS.remaining = (s) => (s.capacity == null ? null : Math.max(0, s.capacity - s.booked));
  RS.TBD = '<span class="tbd">調整中</span>';
  RS.isTbd = (s, k) => !!(s.tbd && s.tbd[k]);
  // 種別：セミナー（1回）／勉強会（全N回の連続講座）／イベント（交流会など）
  RS.kindWord = (s) => RS.KIND_LABEL[s.kind || 'seminar'];
  RS.kindCount = (s) => (s.kind === 'course' ? `全${s.series ? s.series.length : ''}回` : '1回');
  RS.kindLabel = (s) => `${RS.kindWord(s)}（${RS.kindCount(s)}）`;
  RS.kindTag = (s) => `<span class="kd kd--${s.kind || 'seminar'}">${RS.kindWord(s)}<span>${RS.kindCount(s)}</span></span>`;

  /* 受付状況
     open 受付中／few 残りわずか（残り20%以下、または3以下）／soon 受付開始前
     full 満席／closed 受付終了（申込期限を過ぎた）／ended 開催終了 */
  RS.status = (s) => {
    if (RS.forceState && s.id === RS.focusId && RS.STATUS_LABEL[RS.forceState]) return RS.forceState;
    if (s.status) return s.status;
    const now = RS.now();
    if (toDate(s.date, s.end || '23:59') < now) return 'ended';
    if (s.opensAt && new Date(s.opensAt) > now) return 'soon';
    if (new Date(s.deadline) < now) return 'closed';
    const r = RS.remaining(s);
    if (r == null) return 'open';
    if (r <= 0) return 'full';
    if (r <= 3 || r / s.capacity <= 0.2) return 'few';
    return 'open';
  };
  RS.STATUS_LABEL = { open: '受付中', few: '残りわずか', soon: '受付開始前', full: '満席', closed: '受付終了', ended: '開催終了', cancelled: '中止' };
  RS.canApply = (st) => st === 'open' || st === 'few';
  RS.isUpcoming = (s) => RS.status(s) !== 'ended';

  RS.esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  /* 状態のラベル：色だけでなく、形の違う記号と文字で区別する */
  const ST_ICON = {
    open: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4" fill="currentColor"/></svg>',
    few: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M6 1.4 11.2 10.6H.8Z" fill="currentColor"/></svg>',
    soon: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M6 3.4V6l1.8 1.2" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    full: '<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="4.6" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M2.8 9.2 9.2 2.8" stroke="currentColor" stroke-width="1.4"/></svg>',
    closed: '<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1.8" y="1.8" width="8.4" height="8.4" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4 6h4" stroke="currentColor" stroke-width="1.4"/></svg>',
    ended: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2 5 8.6l4.6-5" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    cancelled: '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3 3 9" stroke="currentColor" stroke-width="1.4"/></svg>',
  };
  RS.statusTag = (st, extra = '') => `<span class="st st--${st}">${ST_ICON[st] || ''}<span>${RS.STATUS_LABEL[st]}${extra}</span></span>`;
  RS.feeTag = (s) => `<span class="fee ${RS.isPaid(s) ? 'fee--paid' : 'fee--free'}">${RS.isPaid(s) ? '有料' : '無料'}</span>`;
  RS.icon = {
    venue: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 15s5-4.6 5-8.6A5 5 0 0 0 3 6.4C3 10.4 8 15 8 15Z" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="6.5" r="1.8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    online: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="8.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 14h5M8 11v3" stroke="currentColor" stroke-width="1.3"/></svg>',
    hybrid: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="2.5" width="13" height="8.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.5 14h5M8 11v3" stroke="currentColor" stroke-width="1.3"/><circle cx="8" cy="6.7" r="1.6" fill="currentColor"/></svg>',
    arrow: '<svg class="arw" viewBox="0 0 20 10" aria-hidden="true"><path d="M0 5h18M14 1l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    clock: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M8 4.5V8l2.4 1.6" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    yen: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.3" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M5.6 4.4 8 8l2.4-3.6M8 8v4M5.8 8.6h4.4M5.8 10.4h4.4" fill="none" stroke="currentColor" stroke-width="1.1"/></svg>',
    seat: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="5" r="2.6" fill="none" stroke="currentColor" stroke-width="1.3"/><path d="M2.8 14c.6-3 2.6-4.6 5.2-4.6s4.6 1.6 5.2 4.6" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    flag: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 15V2M3.5 2.5h8l-1.6 2.8 1.6 2.8h-8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    check: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.4 6.4 11.6 13 4.6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    ext: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M9 2.5h4.5V7M13.5 2.5 7.5 8.5M12 9.5v4H2.5V4h4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    x: '<svg class="ico" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.6"/></svg>',
  };
  RS.formatLabel = (s) => (s.format ? `${RS.icon[s.format]}<span>${RS.FORMAT_LABEL[s.format]}</span>` : `<span>会場・オンラインを調整中</span>`);
  RS.formatText = (s) => (s.format ? RS.FORMAT_LABEL[s.format] : '調整中');

  /* ---------- ヘッダー・フッター（テーマごとに形を変える） ---------- */
  const NAV = [['事業紹介', '#'], ['私たちについて', '#'], ['実績・事例', '#'], [RS.SEC, 'list.html'], ['お知らせ・コラム', '#']];
  const navList = () => `<ul>${NAV.map(([t, h]) => `<li><a href="${h}"${h === 'list.html' ? ' aria-current="page"' : ''}>${t}</a></li>`).join('')}</ul>`;
  const menuBtn = `<button class="hd__menu" type="button" aria-expanded="false" aria-controls="gnav"><span class="hd__bars" aria-hidden="true"><i></i><i></i></span><span class="hd__menu-t">メニュー</span></button>`;
  const logo = `<a class="hd__logo" href="#" data-dummy="トップページ"><span class="hd__en">ROOTCEED</span><span class="hd__ja">ルートシード株式会社</span></a>`;
  const cta = `<a class="hd__cta" href="#" data-dummy="お問い合わせ">お問い合わせ</a>`;
  const HEADERS = {
    // 共通・A案：左にロゴ、右にメニューと四角いボタン
    base: () => `<div class="hd__in">${logo}<nav class="hd__nav" id="gnav" aria-label="メインメニュー">${navList()}${cta}</nav>${menuBtn}</div>`,
    // B案：上段にロゴと柱（誌名のような小さな見出し）、下段に罫線で区切ったメニュー
    b: () => `<div class="hd__in">${logo}<p class="hd__issue" aria-hidden="true"><span>${RS.SEC_EN}</span></p><nav class="hd__nav" id="gnav" aria-label="メインメニュー">${navList()}${cta}</nav>${menuBtn}</div>`,
    // C案：ロゴと社名を横に並べ、朱の丸いボタン、下に墨の線（top9 C案と同じ形）
    c: () => `<div class="hd__in">${logo}<nav class="hd__nav" id="gnav" aria-label="メインメニュー">${navList()}${cta}</nav>${menuBtn}</div>`,
  };
  HEADERS.a = HEADERS.base;
  const footer = `<div class="wrap ft__in"><div class="ft__brand"><span class="hd__en">ROOTCEED</span><span class="ft__ja">ルートシード株式会社</span></div>
      <ul class="ft__nav">${NAV.map(([t, h]) => `<li><a href="${h}">${t}</a></li>`).join('')}<li><a href="#" data-dummy="お問い合わせ">お問い合わせ</a></li><li><a href="privacy.html">個人情報の取り扱い（仮）</a></li></ul>
      <p class="ft__copy"><small>© ROOTCEED Inc.（カンプ用の仮表記）</small></p></div>`;

  document.getElementById('site-header')?.insertAdjacentHTML('afterbegin', `
  <a class="skip" href="#main">本文へ移動</a>
  <p class="demo-bar"><b>デザインカンプ</b><span>開催情報は仮の内容です（調整中の項目を含みます）。</span><span>申込・決済・メール送信は行われません。</span></p>
  <header class="hd" id="hd">${(HEADERS[theme] || HEADERS.base)()}</header>`);
  document.getElementById('site-footer')?.insertAdjacentHTML('afterbegin', `<footer class="ft">${footer}</footer>`);

  /* SPメニュー */
  const btn = document.querySelector('.hd__menu');
  const nav = document.getElementById('gnav');
  const setMenu = (open) => {
    if (!btn) return;
    btn.setAttribute('aria-expanded', String(open));
    html.classList.toggle('is-menu', open);
    btn.querySelector('.hd__menu-t').textContent = open ? '閉じる' : 'メニュー';
    if (open) nav.querySelector('a')?.focus();
  };
  btn?.addEventListener('click', () => setMenu(btn.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && btn?.getAttribute('aria-expanded') === 'true') { setMenu(false); btn.focus(); }
  });
  matchMedia('(min-width: 1024px)').addEventListener('change', () => setMenu(false));

  const hd = document.getElementById('hd');
  const onScroll = () => hd?.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* ---------- 未制作のリンク ----------
     カンプで制作していないページ（href="#"）は移動せず、その旨を短く知らせる */
  const toast = document.createElement('p');
  toast.className = 'toast'; toast.setAttribute('role', 'status'); toast.setAttribute('aria-live', 'polite');
  document.body.append(toast);
  let tId;
  RS.toast = (msg) => {
    toast.textContent = msg; toast.classList.add('is-on');
    clearTimeout(tId); tId = setTimeout(() => toast.classList.remove('is-on'), 3200);
  };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href="#"]'); if (!a) return;
    e.preventDefault();
    RS.toast(`「${a.dataset.dummy || a.textContent.trim()}」のページは、このカンプでは制作していません。`);
  });

  /* ---------- スクロールで表示 ---------- */
  RS.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  RS.reveal = (root = document) => {
    const els = root.querySelectorAll('[data-reveal]:not(.is-in)');
    if (RS.reduced || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-in')); return; }
    const io = new IntersectionObserver((ents) => ents.forEach((en) => {
      if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); }
    }), { rootMargin: '0px 0px -6% 0px', threshold: 0.01 });
    els.forEach((el) => io.observe(el));
  };
  /* ---------- 画像が読み込めないとき ----------
     枠の大きさは保ったまま「画像を準備中です」と表示する（レイアウトを崩さない） */
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (img.tagName === 'IMG') img.closest('.pic, .rc__img, .sel__img')?.classList.add('is-missing');
  }, true);
  html.classList.add('js');
})();
