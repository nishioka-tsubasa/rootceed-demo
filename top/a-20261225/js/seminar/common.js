/* セミナー・イベントの共通処理：日付・受付状況・参加費の表示 */
(() => {
  const RS = (window.RS = window.RS || {});
  RS.SEC = 'セミナー・イベント';
  RS.KIND_LABEL = { seminar: 'セミナー', course: '勉強会', event: 'イベント' };
  RS.FORMAT_LABEL = { venue: '会場', online: 'オンライン', hybrid: '会場＋オンライン' };
  RS.PAY_SHORT = { card: 'カード決済', invoice: '請求書払い（銀行振込）', both: 'カード・請求書払いから選べます' };
  RS.payOf = (s) => s.payMethod || 'card';
  const DOW = ['日', '月', '火', '水', '木', '金', '土'];
  const toDate = (d, t = '00:00') => new Date(`${d}T${t}:00+09:00`);
  RS.now = () => new Date(RS.TODAY || Date.now());
  RS.all = () => RS.LIST;
  RS.byId = (id) => RS.LIST.find((s) => s.id === id);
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

  /* 受付状況
     open 受付中／few 残りわずか（残り20%以下、または3以下）／soon 受付開始前
     full 満席／closed 受付終了（申込期限を過ぎた）／ended 開催終了 */
  RS.status = (s) => {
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

  RS.formatText = (s) => (s.format ? RS.FORMAT_LABEL[s.format] : '調整中');

  RS.METHOD = RS.payOf(RS.byId(new URLSearchParams(location.search).get('id')) || {});
  RS.payLine = () => ({ card: 'クレジットカード', invoice: '請求書払い（銀行振込）', both: 'クレジットカード、または請求書払い（銀行振込）' })[RS.METHOD];
  RS.kindLine = (s) => `${RS.kindLabel(s)}・${RS.isPaid(s) ? '有料' : '無料'}`;
  RS.titleOf = (s) => RS.esc(s.title) + (s.titleNote ? `<small class="ev__n">（${RS.esc(s.titleNote)}）</small>` : '');
  RS.statusTag = (st) => `<span class="sst sst--${st}">${RS.STATUS_LABEL[st]}</span>`;
  const arrow = '<svg class="ico" viewBox="0 0 26 12" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true"><path d="M0 6h24M19 1.5 24.5 6 19 10.5"/></svg>';
  RS.icon = { arrow, ext: '', yen: '' };
  RS.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  RS.reveal = () => {};
})();
