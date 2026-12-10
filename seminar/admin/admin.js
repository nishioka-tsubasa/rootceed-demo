/* =========================================================
   管理画面（CMS）カンプ
   - 表示する時点：2027年5月20日（無料セミナーは開催済み、全5回の勉強会は受付中）を想定した見本
   - 申込者は自動で作った見本です（実在の人物ではありません）。数値は提案資料の画面例（申込28／入金済23／未入金5、48／60）に合わせています
   - 操作しても保存・送信・決済・返金・CSV出力は行いません（画面の動きだけを確認できます）
   - 申込状況と決済状況は別の項目として持ち、混ぜて表示しない
   - 請求書払い（検討案・?method=invoice|both）：支払方法・請求書の状態を、決済（入金）状況とは別に持つ
     請求書の宛名は、申込フォームの会社名・氏名から自動で作る（js/form-config.js の RS.billAddr）
   ========================================================= */
(() => {
  const RS = window.RS;
  // 公開側の app.js は読み込まないため、管理画面で使う表示用の関数だけをここで用意する
  const DW = ['日', '月', '火', '水', '木', '金', '土'];
  RS.isPaid = RS.isPaid || ((s) => (s.fee == null ? s.kind === 'course' : s.fee > 0));
  RS.formatText = RS.formatText || ((s) => (s.format ? RS.FORMAT_LABEL[s.format] : '形式は調整中'));
  RS.fmtDate = RS.fmtDate || ((s) => { const d = new Date(`${s.date}T00:00:00+09:00`); return s.dateApprox ? `${d.getFullYear()}年${d.getMonth() + 1}月頃` : `${d.getFullYear()}年${d.getMonth() + 1}月${d.getDate()}日（${DW[d.getDay()]}）`; });
  RS.fmtTime = RS.fmtTime || ((s) => (s.start ? `${s.start}〜${s.end || ''}` : '時間は調整中'));
  const page = document.body.dataset.page;
  const qs = new URLSearchParams(location.search);
  const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DOW = ['日', '月', '火', '水', '木', '金', '土'];
  const TODAY = '2027年5月20日（木）';
  const fmtD = (d) => { const x = new Date(d); return `${x.getMonth() + 1}/${x.getDate()}（${DOW[x.getDay()]}）`; };
  const fmtDT = (d) => { const x = new Date(d); return `${x.getMonth() + 1}/${x.getDate()} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; };
  const I = {
    home: '<path d="M3 9.5 10 4l7 5.5V17H3z" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    list: '<path d="M4 5h12M4 10h12M4 15h12" stroke="currentColor" stroke-width="1.5"/>',
    plus: '<path d="M10 4v12M4 10h12" stroke="currentColor" stroke-width="1.6"/>',
    user: '<circle cx="10" cy="7" r="3.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3.5 17c.8-3.4 3.2-5.2 6.5-5.2s5.7 1.8 6.5 5.2" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    mail: '<rect x="2.5" y="4.5" width="15" height="11" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m3 5.5 7 5.5 7-5.5" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    check: '<rect x="3" y="3" width="14" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m6.5 10 2.5 2.5 4.5-5" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    dl: '<path d="M10 3v9m-4-4 4 4 4-4M4 16h12" fill="none" stroke="currentColor" stroke-width="1.6"/>',
    ext: '<path d="M11 3.5h5.5V9M16.5 3.5 9.5 10.5M14 11.5v5H3.5V6h5" fill="none" stroke="currentColor" stroke-width="1.5"/>',
    menu: '<path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" stroke-width="1.6"/>',
    x: '<path d="M5 5l10 10M15 5 5 15" stroke="currentColor" stroke-width="1.6"/>',
    copy: '<rect x="6.5" y="6.5" width="10" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M13.5 6.5v-3h-10v10h3" fill="none" stroke="currentColor" stroke-width="1.5"/>',
  };
  const ico = (k) => `<svg viewBox="0 0 20 20" aria-hidden="true">${I[k]}</svg>`;

  /* ---------- 見本のデータ ---------- */
  // 開催情報は公開側と同じ data.js を使い、管理画面の時点（5/20）での状態だけをここで持つ
  const ADMIN = {
    'ma-open': { pub: 'pub', rec: 'ended', capacity: 60, held: true },
    'shigyo-ma': { pub: 'pub', rec: 'open', capacity: 40, held: false },
  };
  const EVENTS = RS.SEMINARS.map((s) => ({ ...s, ...ADMIN[s.id] }));
  const evById = (id) => EVENTS.find((e) => e.id === id);
  const kindTag = (s) => `<span class="kd kd--${s.kind}">${RS.KIND_LABEL[s.kind]}<small>${s.kind === 'course' ? `全${s.series.length}回` : '1回'}</small></span>`;
  const whenText = (s) => (s.kind === 'course' ? `${new Date(s.date).getMonth() + 1}月頃開始・全${s.series.length}回` : `${fmtD(s.date)}${s.start ? ` ${s.start}` : ''}`);

  // 擬似乱数（毎回同じ見本になるように固定）
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const FAM = ['佐藤', '鈴木', '高橋', '田中', '伊藤', '渡辺', '山本', '中村', '小林', '加藤', '吉田', '山田', '松本', '井上', '木村', '林', '清水', '山口', '森', '池田', '橋本', '石川', '前田', '藤田', '岡田', '後藤', '長谷川', '村上', '近藤', '坂本'];
  const GIV = ['一郎', '健', '誠', '浩', '隆', '洋子', '恵子', '直樹', '和也', '美穂', '大輔', '智子', '剛', '由美', '修', '明美', '哲也', '亮', '裕子', '学'];
  const CO = ['', '', '株式会社〇〇製作所', '〇〇工業株式会社', '有限会社〇〇商店', '〇〇建設株式会社', '株式会社〇〇', '〇〇運輸株式会社'];
  const CO_SHIGYO = ['〇〇税理士事務所', '〇〇会計事務所', '〇〇法律事務所', '司法書士〇〇事務所', '〇〇社会保険労務士事務所', ''];
  const mkPeople = (ev, n, from, to, cos) => Array.from({ length: n }, (_, i) => {
    const f = pick(FAM), g = pick(GIV);
    const t = new Date(from).getTime() + (new Date(to).getTime() - new Date(from).getTime()) * ((i + rnd() * .8) / n);
    const dt = new Date(t); dt.setHours(8 + Math.floor(rnd() * 14), Math.floor(rnd() * 60));
    return {
      id: `RC-${ev === 'ma-open' ? '1' : '2'}${String(i + 1).padStart(3, '0')}`, ev, at: dt.toISOString(),
      name: `${f} ${g}`, company: pick(cos), email: `${'abcdefghkmnprstuy'[Math.floor(rnd() * 17)]}***@example.com`,
      tel: rnd() > .45 ? `0${pick(['90', '80', '70'])}-****-**${String(Math.floor(rnd() * 90) + 10)}` : '',
      attend: '',
    };
  });
  const P1 = mkPeople('ma-open', 48, '2027-02-15T10:00:00+09:00', '2027-04-09T12:00:00+09:00', CO);
  P1.forEach((p, i) => {
    p.app = i === 7 || i === 30 ? 'cancel' : 'ok'; p.pay = 'free';
    p.attend = p.app === 'cancel' ? '' : [3, 12, 19, 27, 40].includes(i) ? 'absent' : 'present';
    p.inAt = p.attend === 'present' ? `13:${String(30 + Math.floor(rnd() * 28)).padStart(2, '0')}` : '';
  });
  const P2 = mkPeople('shigyo-ma', 28, '2027-04-15T10:00:00+09:00', '2027-05-19T18:00:00+09:00', CO_SHIGYO);
  // 管理画面は、カード決済と請求書払いの両方の申込者がいる状態で表示する（?method=card|invoice で変更できる）
  const M = RS.METHODS[qs.get('method')] ? qs.get('method') : 'both';
  P2.forEach((p, i) => {
    p.app = i === 5 ? 'cancel' : 'ok';
    p.pay = i === 5 ? 'refunded' : [11, 21, 26].includes(i) ? 'wait' : i === 17 ? 'failed' : 'paid';
    // 支払方法：カード（資料の案）／請求書（検討案）。「選べる」場合は一部の方が請求書を選んだ見本
    p.method = M === 'invoice' || (M === 'both' && [1, 4, 8, 11, 14, 19, 21, 26].includes(i)) ? 'invoice' : 'card';
    if (p.method === 'invoice') {
      if (p.pay === 'wait' || p.pay === 'failed') p.pay = 'bank';
      // 請求書の状態：最近のお申し込みは未作成、それ以外は送付済み
      p.inv = p.pay === 'bank' && i >= 21 ? 'none' : p.pay === 'bank' && i === 19 ? 'made' : 'sent';
      p.invNo = `INV-2027-${String(i + 1).padStart(4, '0')}`;
    }
    p.sessions = [0, 0, 0, 0, 0].map(() => (p.pay === 'paid' ? 'future' : ''));
  });
  const PEOPLE = { 'ma-open': P1, 'shigyo-ma': P2 };
  const APP = { ok: ['受付済み', 'ok'], cancel: ['キャンセル', 'off'] };
  const PAY = { paid: ['入金済み', 'ok'], wait: ['お支払い待ち', 'wait'], failed: ['決済失敗', 'ng'], bank: ['振込待ち', 'wait'], refunded: ['返金済み', 'off'], free: ['—（無料）', 'none'], void: ['—（請求なし）', 'none'] };
  const PAY_KEYS = { card: ['paid', 'wait', 'failed', 'refunded'], invoice: ['paid', 'bank', 'refunded'], both: ['paid', 'wait', 'failed', 'bank', 'refunded'] }[M];
  const INV = { none: ['未作成', 'wait'], made: ['作成済み（未送付）', 'info'], sent: ['送付済み', 'ok'] };
  const METHOD_L = { card: 'カード（Stripe）', invoice: '請求書（銀行振込）' };
  const billOf = (p) => (RS.billAddr ? RS.billAddr({ name: p.name, company: p.company, billsame: 'same' }) : { to: p.company || p.name, sub: p.company ? p.name : '', hon: '様', auto: true });
  const lb = ([t, c]) => `<span class="lb lb--${c}">${t}</span>`;
  const count = (arr, k, v) => arr.filter((p) => p[k] === v).length;
  const isNeed = (p) => p.app === 'ok' && (p.pay === 'wait' || p.pay === 'failed' || (p.pay === 'bank' && p.inv !== 'sent'));
  const needAction = P2.filter(isNeed);
  const needText = M === 'card' ? 'お支払い待ち・決済失敗' : M === 'invoice' ? '請求書の未作成・未送付' : 'お支払い待ち・決済失敗・請求書の未送付';

  /* ---------- 共通の枠 ---------- */
  const NAV = [
    ['dash', '概要', 'index.html', 'home'],
    ['events', `${RS.SEC}一覧`, 'events.html', 'list'],
    ['new', '新規登録', 'edit.html', 'plus'],
    ['applicants', '申込者・決済', 'applicants.html', 'user', needAction.length],
    ['mail', 'メール配信', 'mail.html', 'mail'],
    ['checkin', '当日受付・集計', 'checkin.html', 'check'],
  ];
  const cur = page === 'edit' && !qs.get('id') ? 'new' : page === 'edit' ? 'events' : page === 'invoice' ? 'applicants' : page;
  document.body.insertAdjacentHTML('afterbegin', `
    <a class="skip" href="#main">本文へ移動</a>
    <div class="ad">
      <aside class="side" id="side" aria-label="管理メニュー">
        <div class="side__logo"><b>ROOTCEED</b><span>${esc(RS.SEC)} 管理</span></div>
        <nav><ul>${NAV.map(([k, t, h, ic, n]) => `<li><a href="${h}"${k === cur ? ' aria-current="page"' : ''}>${ico(ic)}<span>${esc(t)}</span>${n ? `<span class="cnt" aria-label="対応が必要なお申し込み${n}件">${n}</span>` : ''}</a></li>`).join('')}</ul>
          <p class="side__g">公開ページ</p>
          <ul><li><a href="../list.html" target="_blank" rel="noopener">${ico('ext')}<span>公開側の一覧を開く</span></a></li></ul>
        </nav>
        <div class="side__ft"><span class="side__user">ログイン中：担当者A</span>担当者ごとにアカウントを分け、CSV出力などの権限を設定できる想定です。</div>
      </aside>
      <main class="main" id="main" tabindex="-1"></main>
    </div>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>
    <dialog id="dlg" aria-labelledby="dlg-h"></dialog>`);
  const main = document.getElementById('main');
  const side = document.getElementById('side');
  const head = (title, acts = '', bc = '') => `
    <div class="top">
      <div>${bc ? `<p class="top__bc">${bc}</p>` : ''}<h1>${title}</h1><p class="top__date">${TODAY}時点</p></div>
      <div class="top__acts"><button class="btn menu-btn" type="button" id="menu-btn" aria-expanded="false" aria-controls="side">${ico('menu')}メニュー</button>${acts}</div>
    </div>`;
  const toast = (t) => { const el = document.getElementById('toast'); el.textContent = t; el.classList.add('is-on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('is-on'), 2600); };
  const dlg = document.getElementById('dlg');
  // 確認ダイアログ：取り消せない操作や、申込者に影響する操作の前に必ず出す
  const confirmDlg = ({ title, body, ok, danger }) => new Promise((res) => {
    dlg.innerHTML = `<form method="dialog"><div class="dlg__hd"><h2 id="dlg-h">${title}</h2></div><div class="dlg__bd">${body}</div>
      <div class="dlg__ft"><button class="btn" value="cancel" type="submit">やめる</button><button class="btn ${danger ? 'btn--danger-fill' : 'btn--pri'}" value="ok" type="submit">${ok}</button></div></form>`;
    dlg.addEventListener('close', () => res(dlg.returnValue === 'ok'), { once: true });
    dlg.showModal();
    dlg.querySelector('[value="cancel"]').focus();
  });
  const bindMenu = () => {
    const b = document.getElementById('menu-btn');
    b?.addEventListener('click', () => { const o = !side.classList.contains('is-open'); side.classList.toggle('is-open', o); b.setAttribute('aria-expanded', String(o)); if (o) side.querySelector('a').focus(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && side.classList.contains('is-open')) { side.classList.remove('is-open'); b?.setAttribute('aria-expanded', 'false'); b?.focus(); } });
  };
  const recLabel = (e) => ({ open: ['受付中', 'ok'], soon: ['受付開始前', 'info'], ended: ['開催済み', 'off'], closed: ['受付終了', 'off'], stop: ['受付停止中', 'wait'] }[e.rec]);
  const pubLabel = (e) => ({ pub: ['公開中', 'ok'], draft: ['下書き', 'off'], stop: ['公開停止', 'wait'] }[e.pub]);
  const seatCell = (e) => {
    const n = count(PEOPLE[e.id] || [], 'app', 'ok');
    return `<span class="num">${n}</span> / ${e.capacity ?? '—'}${e.capacity ? `<span class="meter" aria-hidden="true"><i style="width:${Math.min(100, n / e.capacity * 100)}%"></i></span>` : ''}`;
  };
  const payCell = (e) => {
    if (!RS.isPaid(e)) return '<span class="lb lb--none">—（無料）</span>';
    const a = PEOPLE[e.id].filter((p) => p.app === 'ok' || p.pay === 'refunded');
    const parts = [['wait', '待ち'], ['failed', '失敗'], ['bank', '振込待ち'], ['refunded', '返金']].filter(([k]) => PAY_KEYS.includes(k)).map(([k, t]) => `${t}${count(a, 'pay', k)}`);
    return `入金済 <b class="num">${count(a, 'pay', 'paid')}</b><span class="t-sub">未入金 ${a.length - count(a, 'pay', 'paid')}（${parts.join('・')}）</span>`;
  };

  /* =========================================================
     概要（ダッシュボード）
     ========================================================= */
  const dash = () => {
    const c = EVENTS.find((e) => e.id === 'shigyo-ma');
    main.innerHTML = `${head('概要', `<a class="btn btn--pri" href="edit.html">${ico('plus')}新規登録</a>`)}
      <dl class="kpis">
        <a class="kpi" href="events.html"><dt>開催予定</dt><dd><span class="num">1</span><small>件</small></dd><p>受付中 1・受付開始前 0</p></a>
        <a class="kpi" href="events.html"><dt>公開中 ／ 下書き</dt><dd><span class="num">2</span><small>／ 0 件</small></dd><p>公開停止 0</p></a>
        <a class="kpi" href="applicants.html?ev=shigyo-ma"><dt>受付中の申込</dt><dd><span class="num">${count(P2, 'app', 'ok')}</span><small>件</small></dd><p>士業向けM&amp;A勉強会（キャンセル1件を除く）</p></a>
        <a class="kpi" href="applicants.html?ev=shigyo-ma&pay=paid"><dt>入金済み</dt><dd><span class="num">${count(P2, 'pay', 'paid')}</span><small>件</small></dd><p>未入金 ${P2.length - count(P2, 'pay', 'paid')}（返金済みを含む）</p></a>
        <a class="kpi kpi--alert" href="applicants.html?ev=shigyo-ma&need=1"><dt>対応が必要</dt><dd><span class="num">${needAction.length}</span><small>件</small></dd><p>${needText}</p></a>
      </dl>
      <section class="card" aria-labelledby="h-up">
        <div class="card__hd"><h2 id="h-up">開催予定・受付状況</h2><a class="btn btn--sm" href="events.html">すべて見る</a></div>
        <div class="tbl-wrap"><table class="tbl tbl--cards">
          <thead><tr><th>開催</th><th>日程</th><th>公開</th><th>受付</th><th>申込 / 定員</th><th>入金（決済）</th><th><span class="vh">操作</span></th></tr></thead>
          <tbody>${EVENTS.map((e) => `<tr>
            <td class="t-main"><div class="t-title">${kindTag(e)} <a href="edit.html?id=${e.id}">${esc(e.title)}</a><span class="t-sub">${esc(e.titleNote ? `（${e.titleNote}）` : '')}${RS.isPaid(e) ? `有料・${{ card: 'オンライン決済', invoice: '請求書払い', both: 'カード／請求書' }[M]}` : '無料'}</span></div></td>
            <td class="t-nw" data-l="日程">${whenText(e)}</td>
            <td data-l="公開">${lb(pubLabel(e))}</td>
            <td data-l="受付">${lb(recLabel(e))}</td>
            <td class="t-nw" data-l="申込">${seatCell(e)}</td>
            <td data-l="入金">${payCell(e)}</td>
            <td><div class="t-acts"><a class="btn btn--sm" href="applicants.html?ev=${e.id}">申込者</a>${e.held ? `<a class="btn btn--sm" href="checkin.html?ev=${e.id}">集計</a>` : ''}</div></td>
          </tr>`).join('')}</tbody>
        </table></div>
      </section>
      <div class="grid">
        <section class="card" aria-labelledby="h-need">
          <div class="card__hd"><div><h2 id="h-need">対応が必要なお申し込み</h2><p>${M === 'card' ? '受講が確定していない申込です。再決済の案内を送るか、期限後の扱いを決めます。' : '受講が確定していない申込のうち、再決済の案内や請求書の作成・送付が必要なものです。'}</p></div><a class="btn btn--sm" href="applicants.html?ev=shigyo-ma&need=1">一覧で見る</a></div>
          <div class="tbl-wrap"><table class="tbl tbl--cards"><thead><tr><th>申込番号</th><th>氏名</th><th>申込状況</th><th>決済状況</th><th>申込日時</th></tr></thead>
          <tbody>${needAction.map((p) => `<tr><td class="num t-nw">${p.id}</td><td class="t-main"><a href="applicants.html?ev=shigyo-ma&open=${p.id}">${esc(p.name)}</a></td><td data-l="申込">${lb(APP[p.app])}</td><td data-l="決済">${lb(PAY[p.pay])}${p.method === 'invoice' ? `<span class="t-sub">請求書：${INV[p.inv][0]}</span>` : ''}</td><td class="num t-nw" data-l="申込">${fmtDT(p.at)}</td></tr>`).join('')}</tbody></table></div>
        </section>
        <div>
          <section class="card" aria-labelledby="h-mail">
            <div class="card__hd"><h2 id="h-mail">メール配信の予定</h2><a class="btn btn--sm" href="mail.html">メール配信へ</a></div>
            <div class="card__bd"><ul class="tl">
              <li><time>申込のたびに自動</time>受付完了のメール（全開催）</li>
              <li><time>入金の確認時に自動</time>入金確認・受講確定のメール（士業向けM&amp;A勉強会）</li>
              ${M === 'card' ? '' : '<li><time>請求書の作成後</time>請求書の送付（請求書払いを選んだ方・検討案）</li>'}
              <li><time>日程の確定後に設定</time>第1回のリマインド（開催1週間前の例）</li>
            </ul></div>
          </section>
          <section class="card" aria-labelledby="h-past">
            <div class="card__hd"><h2 id="h-past">開催後の集計</h2></div>
            <div class="card__bd"><p class="t-title">M&amp;Aオープニングセミナー（4/14）</p>
              <p style="margin-top:.6rem;font-size:1.3rem;color:var(--sub)">出席 <b class="num" style="color:var(--ink);font-size:1.8rem">${count(P1, 'attend', 'present')}</b> 名 ／ 申込 ${count(P1, 'app', 'ok')} 名（欠席 ${count(P1, 'attend', 'absent')}・キャンセル ${count(P1, 'app', 'cancel')}）</p>
              <p style="margin-top:1.2rem"><a class="btn btn--sm" href="checkin.html?ev=ma-open">出席の一覧を見る</a></p></div>
          </section>
        </div>
      </div>`;
  };

  /* =========================================================
     セミナー・イベント一覧
     ========================================================= */
  const events = () => {
    const rows = EVENTS.map((e) => ({ ...e }));
    let f = 'all';
    main.innerHTML = `${head(`${esc(RS.SEC)}一覧`, `<a class="btn btn--pri" href="edit.html">${ico('plus')}新規登録</a>`)}
      <section class="card">
        <div class="tools">
          <div class="tools__q"><label for="q">開催名で探す</label><input class="inp" id="q" type="search" placeholder="例）M&amp;A"></div>
          <div><span class="fld__lb" id="pf">公開状態</span><div class="seg" role="group" aria-labelledby="pf">${[['all', 'すべて'], ['pub', '公開中'], ['draft', '下書き'], ['stop', '公開停止']].map(([k, t]) => `<button type="button" data-f="${k}" aria-pressed="${k === 'all'}">${t}<small data-c="${k}"></small></button>`).join('')}</div></div>
        </div>
        <div class="tbl-wrap"><table class="tbl tbl--cards">
          <thead><tr><th>開催</th><th>日程</th><th>公開状態</th><th>受付状態</th><th>申込 / 定員</th><th>入金（決済）</th><th class="t-r">操作</th></tr></thead>
          <tbody id="rows"></tbody>
        </table></div>
        <p class="pager"><span id="cnt"></span><span>「調整中」の項目は、公開ページでも「調整中」と表示されます</span></p>
      </section>`;
    const draw = () => {
      const q = document.getElementById('q').value.trim();
      const list = rows.filter((e) => (f === 'all' || e.pub === f) && (!q || e.title.includes(q)));
      document.querySelectorAll('[data-c]').forEach((el) => { const k = el.dataset.c; el.textContent = rows.filter((e) => k === 'all' || e.pub === k).length; });
      document.getElementById('cnt').textContent = `${list.length}件`;
      document.getElementById('rows').innerHTML = list.length ? list.map((e) => `<tr data-id="${e.id}">
        <td class="t-main"><div class="t-title">${kindTag(e)} <a href="edit.html?id=${e.copyOf || e.id}">${esc(e.title)}</a><span class="t-sub">${e.copyOf ? '複製した下書き' : `${RS.isPaid(e) ? '有料' : '無料'}・${esc(RS.formatText(e))}`}</span></div></td>
        <td class="t-nw" data-l="日程">${whenText(e)}</td>
        <td data-l="公開">${lb(pubLabel(e))}</td>
        <td data-l="受付">${lb(e.pub === 'stop' ? ['受付停止中', 'wait'] : e.copyOf ? ['受付前', 'off'] : recLabel(e))}</td>
        <td class="t-nw" data-l="申込">${e.copyOf ? '—' : seatCell(e)}</td>
        <td data-l="入金">${e.copyOf ? '—' : payCell(e)}</td>
        <td><div class="t-acts">
          <a class="btn btn--sm" href="edit.html?id=${e.copyOf || e.id}">編集</a>
          <a class="btn btn--sm" href="../detail.html?id=${e.copyOf || e.id}" target="_blank" rel="noopener">表示を確認</a>
          <button class="btn btn--sm" type="button" data-act="copy">${ico('copy')}複製</button>
          ${e.pub === 'pub' ? '<button class="btn btn--sm btn--danger" type="button" data-act="stop">公開停止</button>' : e.pub === 'stop' ? '<button class="btn btn--sm" type="button" data-act="pub">再公開</button>' : ''}
        </div></td></tr>`).join('') : '<tr><td colspan="7" class="empty">条件に合う開催はありません</td></tr>';
    };
    main.addEventListener('input', (ev) => { if (ev.target.id === 'q') draw(); });
    main.addEventListener('click', async (ev) => {
      const fb = ev.target.closest('[data-f]');
      if (fb) { f = fb.dataset.f; document.querySelectorAll('[data-f]').forEach((b) => b.setAttribute('aria-pressed', String(b === fb))); draw(); return; }
      const b = ev.target.closest('[data-act]'); if (!b) return;
      const tr = b.closest('tr'); const e = rows.find((x) => x.id === tr.dataset.id);
      if (b.dataset.act === 'copy') {
        rows.push({ ...e, id: `${e.id}-copy${rows.length}`, copyOf: e.id, title: `${e.title}（コピー）`, pub: 'draft' });
        draw(); toast('下書きとして複製しました');
      } else if (b.dataset.act === 'stop') {
        const n = count(PEOPLE[e.id] || [], 'app', 'ok');
        const ok = await confirmDlg({ title: `「${esc(e.title)}」の公開を停止しますか`, danger: true, ok: '公開を停止する',
          body: `<p>公開を停止すると、次のようになります。</p><ul><li>一覧・詳細ページに表示されなくなります</li><li>新しいお申し込みを受け付けなくなります</li><li>お申し込み済みの <b>${n}名</b> には、自動では連絡しません（中止の場合は、メール配信から「変更・中止のお知らせ」を送ります）</li></ul><p class="note">あとから「再公開」で元に戻せます。</p>` });
        if (ok) { e.pub = 'stop'; draw(); toast('公開を停止しました'); }
      } else if (b.dataset.act === 'pub') { e.pub = 'pub'; draw(); toast('再公開しました'); }
    });
    draw();
  };

  /* =========================================================
     登録・編集
     ========================================================= */
  const edit = () => {
    const src = evById(qs.get('id'));
    const s = src || { kind: 'seminar', title: '', sub: '', category: 'M&A', date: '', start: '', end: '', format: null, venue: '', fee: 0, capacity: null, organizer: 'ROOTCEED（ルートシード株式会社）', tbd: {}, pub: 'draft', series: null, applyUnit: 'bundle' };
    const tb = (k) => (s.tbd && s.tbd[k] ? ' checked' : '');
    const tbdChk = (k, t = '「調整中」と表示する') => `<label class="tbd-chk"><input type="checkbox" data-tbd="${k}"${tb(k)}>${t}</label>`;
    const series = s.series || Array.from({ length: 5 }, (_, i) => ({ no: i + 1, when: '', theme: '' }));
    const isSeries = s.kind === 'course';
    main.innerHTML = `${head(src ? '開催情報の編集' : '新規登録', src ? `<a class="btn" href="../detail.html?id=${s.id}" target="_blank" rel="noopener">${ico('ext')}公開ページで確認</a>` : '', `<a href="events.html">${esc(RS.SEC)}一覧</a> ／ ${src ? esc(s.title) : '新規登録'}`)}
      ${src ? `<p class="note">この開催には、すでに <b>${count(PEOPLE[s.id] || [], 'app', 'ok')}名</b> のお申し込みがあります。日時・会場・参加費を変えた場合は、保存の後に「変更のお知らせ」を送るかを確認します。</p>` : ''}
      <div class="grid" style="margin-top:2.4rem">
      <form class="card" id="ef" novalidate>
        <section class="fsec" aria-labelledby="s1"><div class="fsec__hd"><h2 id="s1">種別・基本情報</h2><p>一覧・詳細ページに表示する内容です。</p></div><div class="fsec__bd">
          <fieldset class="fld" style="border:0;padding:0;margin:0"><legend class="fld__lb">種別<span class="req">必須</span></legend><div class="choice">
            ${[['seminar', 'セミナー', '講演・パネルディスカッションなど'], ['course', '勉強会', '連続講座（全5回など）'], ['event', 'イベント', '交流会など、講演・講座以外の催し']].map(([k, t, d]) => `<label><input type="radio" name="kind" value="${k}"${s.kind === k ? ' checked' : ''}><b>${t}</b><small>${d}</small></label>`).join('')}
          </div></fieldset>
          <div class="fld"><label for="e-title">開催名<span class="req">必須</span></label><input class="inp" id="e-title" value="${esc(s.title)}" placeholder="例）M&amp;Aオープニングセミナー">${tbdChk('title', '仮称として表示する（開催名の後に「（仮称）」）').replace(`data-tbd="title"${tb('title')}`, `data-tbd="title"${s.titleNote ? ' checked' : ''}`)}</div>
          <div class="fld"><label for="e-sub">ひとことの説明</label><input class="inp" id="e-sub" value="${esc(s.sub || '')}"></div>
          <div class="fld"><label for="e-lead">内容の説明</label><textarea class="inp" id="e-lead">${esc(s.lead || '')}</textarea></div>
          <div class="fld"><span class="fld__lb">画像</span><div class="drop"><div class="drop__img" style="background-image:url(${s.img ? `../${s.img}` : ''})"></div><div class="drop__box">画像をここにドラッグするか、ファイルを選んでください（JPEG・PNG、横長の写真を推奨）。<br>画像がない場合は、種別ごとの標準の画像を表示します。<br><button class="btn btn--sm" type="button" data-toast="画像を選ぶ画面が開きます" style="margin-top:.8rem">ファイルを選ぶ</button></div></div></div>
        </div></section>

        <section class="fsec" aria-labelledby="s2"><div class="fsec__hd"><h2 id="s2">日程</h2><p>連続講座は、回ごとに日程・形式を登録します。未定の回は「調整中」と表示します。</p></div><div class="fsec__bd">
          <div><span class="fld__lb" id="cnt-l">開催の回数</span><div class="seg" role="radiogroup" aria-labelledby="cnt-l"><label><input type="radio" name="multi" value="single"${isSeries ? '' : ' checked'}>1回（単発）</label><label><input type="radio" name="multi" value="series"${isSeries ? ' checked' : ''}>複数回（連続講座）</label></div></div>
          <div id="single"${isSeries ? ' hidden' : ''}><div class="fld__row">
            <div class="fld"><label for="e-date">開催日<span class="req">必須</span></label><input class="inp" type="date" id="e-date" value="${s.kind !== 'course' ? s.date || '' : ''}"></div>
            <div class="fld"><label for="e-start">開始</label><input class="inp" type="time" id="e-start" value="${s.start || ''}"></div>
            <div class="fld"><label for="e-end">終了</label><input class="inp" type="time" id="e-end" value="${s.end || ''}"></div>
          </div>${tbdChk('time', '時刻は「調整中」と表示する')}</div>
          <div id="series"${isSeries ? '' : ' hidden'}>
            <div class="sessions"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>回</th><th>開催日</th><th>開始</th><th>形式</th><th>テーマ</th><th>未定</th></tr></thead><tbody>
              ${series.map((x) => `<tr><td class="t-nw"><b>第${x.no}回</b></td><td><input class="inp" type="date" aria-label="第${x.no}回の開催日"></td><td><input class="inp" type="time" aria-label="第${x.no}回の開始時刻" style="min-width:9rem"></td>
                <td><select class="inp" aria-label="第${x.no}回の形式" style="min-width:12rem"><option>調整中</option><option>会場</option><option>オンライン</option><option>会場＋オンライン</option></select></td>
                <td><input class="inp" value="${esc(x.theme)}" aria-label="第${x.no}回のテーマ" style="min-width:22rem"></td>
                <td class="t-nw"><label class="tbd-chk" style="margin:0"><input type="checkbox" checked aria-label="第${x.no}回の日程を調整中と表示">調整中</label></td></tr>`).join('')}
            </tbody></table></div></div>
            <p style="margin-top:1rem"><button class="btn btn--sm" type="button" data-toast="回の入力欄が追加されます">${ico('plus')}回を追加</button></p>
            <p class="fld__help">開始の目安（公開ページの表示）：<input class="inp" style="display:inline-block;width:auto;min-height:3.2rem" value="${isSeries ? '2027年6月頃' : ''}" aria-label="開始の目安"></p>
          </div>
        </div></section>

        <section class="fsec" aria-labelledby="s3"><div class="fsec__hd"><h2 id="s3">形式・会場</h2></div><div class="fsec__bd">
          <div class="choice">${[['venue', '会場'], ['online', 'オンライン'], ['hybrid', '会場＋オンライン']].map(([k, t]) => `<label><input type="radio" name="format" value="${k}"${s.format === k ? ' checked' : ''}><b>${t}</b></label>`).join('')}</div>
          ${tbdChk('format', '形式は「調整中」と表示する')}
          <div class="fld"><label for="e-venue">会場名・所在地</label><input class="inp" id="e-venue" value="${esc(s.venue || '')}" placeholder="例）〇〇会議室（〇〇市〇〇町1-2-3）">${tbdChk('venue')}</div>
          <p class="fld__help">オンラインの参加URLは公開ページには載せず、申込者へのメールでお送りします。</p>
        </div></section>

        <section class="fsec" aria-labelledby="s4"><div class="fsec__hd"><h2 id="s4">主催・登壇者</h2><p>名前・経歴は、ご本人の確認後に掲載します。</p></div><div class="fsec__bd">
          <div class="fld__row"><div class="fld"><label for="e-org">主催</label><input class="inp" id="e-org" value="${esc(s.organizer || '')}"></div><div class="fld"><label for="e-pt">協力</label><input class="inp" id="e-pt" value="${esc(s.partners || '')}"></div></div>
          <div class="fld"><span class="fld__lb">登壇者・講師</span><div class="sessions"><div class="tbl-wrap"><table class="tbl"><thead><tr><th>役割</th><th>名前・肩書き</th><th>掲載</th></tr></thead><tbody>
            ${(s.panel || [{ role: '講師', who: '' }]).map((x, i) => `<tr><td><input class="inp" value="${esc(x.role)}" aria-label="${i + 1}人目の役割"></td><td><input class="inp" value="" placeholder="${esc(x.who || '確定後に入力')}" aria-label="${i + 1}人目の名前・肩書き" style="min-width:20rem"></td><td><select class="inp" aria-label="${i + 1}人目の掲載" style="min-width:14rem"><option>「調整中」と表示</option><option>掲載する</option><option>掲載しない</option></select></td></tr>`).join('')}
          </tbody></table></div></div>${tbdChk('speakers', '登壇者の欄全体を「調整中」と表示する')}</div>
        </div></section>

        <section class="fsec" aria-labelledby="s5"><div class="fsec__hd"><h2 id="s5">参加費・申込</h2><p>${M === 'card' ? '有料の場合、お申し込みの後に決済サービス（Stripe）でお支払いいただきます。カード情報は当サイトで扱いません。' : '有料の場合のお支払い方法を選びます。カード情報は当サイトで扱いません。'}</p></div><div class="fsec__bd">
          <div class="choice"><label><input type="radio" name="fee" value="free"${RS.isPaid(s) ? '' : ' checked'}><b>無料</b></label><label><input type="radio" name="fee" value="paid"${RS.isPaid(s) ? ' checked' : ''}><b>有料</b><small>お支払い方法は下で選びます</small></label></div>
          <fieldset class="fld" id="methodbox" style="border:0;padding:0;margin:0"${RS.isPaid(s) ? '' : ' hidden'}><legend class="fld__lb">お支払い方法（複数選べます）</legend><div class="choice">
            <label><input type="checkbox" name="method" value="card"${M !== 'invoice' ? ' checked' : ''}><b>クレジットカード（Stripe）</b><small>資料の案・決済手数料 3.6%（資料の想定）</small></label>
            <label><input type="checkbox" name="method" value="invoice"${M !== 'card' ? ' checked' : ''}><b>請求書（銀行振込）</b><small>検討案・宛名は申込内容から自動で入る</small></label>
          </div><p class="fld__help">両方を選ぶと、申込者がお支払い方法を選べます。請求書払いは、ご要望をもとにした検討案で、正式な仕様ではありません。</p></fieldset>
          <div class="fld__row" id="feebox"${RS.isPaid(s) ? '' : ' hidden'}><div class="fld"><label for="e-fee">金額（税込・円）</label><input class="inp" id="e-fee" inputmode="numeric" value="${s.fee > 0 ? s.fee : ''}">${tbdChk('fee', '金額は「調整中」と表示する')}</div>
            <div class="fld" id="unitbox"${isSeries ? '' : ' hidden'}><span class="fld__lb">申込の単位</span><div class="choice"><label><input type="radio" name="unit" value="bundle"${s.applyUnit !== 'each' ? ' checked' : ''}><b>全回まとめて</b><small>基本の候補</small></label><label><input type="radio" name="unit" value="each"${s.applyUnit === 'each' ? ' checked' : ''}><b>回ごと</b><small>対応するか調整中</small></label></div></div></div>
          <div class="fld__row">
            <div class="fld"><label for="e-cap">定員</label><input class="inp" id="e-cap" inputmode="numeric" value="${s.capacity ?? ''}">${tbdChk('capacity')}</div>
            <div class="fld"><label for="e-open">受付開始</label><input class="inp" type="datetime-local" id="e-open" value="${(s.opensAt || '').slice(0, 16)}">${tbdChk('opensAt', '「予定」と表示する')}</div>
            <div class="fld"><label for="e-dl">申込期限</label><input class="inp" type="datetime-local" id="e-dl" value="${(s.deadline || '').slice(0, 16)}">${tbdChk('deadline', '「予定」と表示する')}</div>
          </div>
          <p class="fld__help">定員に達すると、自動で「満席」にして受付を止めます。申込期限を過ぎると「受付終了」になります。</p>
        </div></section>

        <section class="fsec" aria-labelledby="s6"><div class="fsec__hd"><h2 id="s6">公開・受付</h2><p>公開状態と受付状態は別に設定します。</p></div><div class="fsec__bd">
          <fieldset class="fld" style="border:0;padding:0;margin:0"><legend class="fld__lb">公開状態</legend><div class="choice">${[['draft', '下書き', '公開ページに出さない'], ['pub', '公開', '一覧・詳細ページに表示'], ['stop', '公開停止', '一度公開したものを取り下げる']].map(([k, t, d]) => `<label><input type="radio" name="pub" value="${k}"${(s.pub || 'draft') === k ? ' checked' : ''}><b>${t}</b><small>${d}</small></label>`).join('')}</div></fieldset>
          <fieldset class="fld" style="border:0;padding:0;margin:0"><legend class="fld__lb">受付状態</legend><div class="choice"><label><input type="radio" name="rec" value="auto" checked><b>受付期間に合わせて自動</b><small>受付開始前・受付中・満席・受付終了を自動で切り替え</small></label><label><input type="radio" name="rec" value="stop"><b>受付を止める</b><small>公開したまま、申込だけを止める</small></label></div></fieldset>
        </div></section>
      </form>

      <aside class="preview-pane" aria-label="一覧での表示">
        <section class="card"><div class="card__hd"><h2>一覧での表示</h2><p>入力に合わせて変わります</p></div><div class="card__bd"><div class="pv" id="pv"></div>
          <p class="fld__help" style="margin-top:1.2rem">「調整中」にした項目の数：<b id="tbdn" class="num"></b></p></div></section>
      </aside>
      </div>
      <div class="sticky-acts"><p class="sticky-acts__st" id="dirty">変更はありません</p><div class="sticky-acts__btns">
        ${src ? `<button class="btn" type="button" data-toast="下書きとして複製しました">${ico('copy')}複製</button>` : ''}
        <button class="btn" type="button" id="save-draft">下書き保存</button>
        <button class="btn btn--pri" type="button" id="publish">${s.pub === 'pub' ? '変更を公開する' : '公開する'}</button>
      </div></div>`;
    const f = document.getElementById('ef');
    const val = (n) => f.querySelector(`[name="${n}"]:checked`)?.value;
    const pv = () => {
      const kind = val('kind'); const multi = val('multi') === 'series';
      const t = document.getElementById('e-title').value || '（開催名を入力）';
      const kn = f.querySelector('[data-tbd="title"]').checked;
      const paid = val('fee') === 'paid';
      const d = document.getElementById('e-date').value;
      document.getElementById('pv').innerHTML = `<div class="pv__img" style="background-image:url(${s.img ? `../${s.img}` : ''})"></div>
        <p class="pv__tags"><span class="kd kd--${kind}">${RS.KIND_LABEL[kind]}<small>${multi ? `全${series.length}回` : '1回'}</small></span><span class="lb ${paid ? 'lb--info' : 'lb--ok'}">${paid ? '有料' : '無料'}</span></p>
        <p class="pv__t">${esc(t)}${kn ? '<small style="font-size:.55em;color:var(--mute)">（仮称）</small>' : ''}</p>
        <p class="pv__m">${multi ? `${esc(f.querySelector('[aria-label="開始の目安"]').value || '日程調整中')}・全${series.length}回` : d ? fmtD(d) : '日付未入力'}　${f.querySelector('[data-tbd="format"]').checked || !val('format') ? '形式：調整中' : ({ venue: '会場', online: 'オンライン', hybrid: '会場＋オンライン' })[val('format')]}</p>`;
      document.getElementById('tbdn').textContent = f.querySelectorAll('[data-tbd]:checked').length;
      document.getElementById('single').hidden = multi; document.getElementById('series').hidden = !multi;
      document.getElementById('feebox').hidden = !paid; document.getElementById('methodbox').hidden = !paid; document.getElementById('unitbox').hidden = !multi;
    };
    let dirty = false;
    f.addEventListener('input', () => { pv(); if (!dirty) { dirty = true; document.getElementById('dirty').textContent = '保存していない変更があります'; } });
    f.addEventListener('change', () => { if (val('kind') === 'course' && val('multi') !== 'series') f.querySelector('[name="multi"][value="series"]').checked = true; pv(); });
    pv();
    addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
    document.getElementById('save-draft').addEventListener('click', () => { dirty = false; document.getElementById('dirty').textContent = '下書きを保存しました'; toast('下書きを保存しました'); });
    document.getElementById('publish').addEventListener('click', async () => {
      const title = document.getElementById('e-title').value.trim();
      if (!title) { toast('開催名を入力してください'); document.getElementById('e-title').focus(); return; }
      const tbdList = [...f.querySelectorAll('[data-tbd]:checked')].map((c) => c.closest('label').textContent.replace(/「調整中」と表示する|「予定」と表示する|と表示する/g, '').trim() || c.dataset.tbd);
      const n = src ? count(PEOPLE[s.id] || [], 'app', 'ok') : 0;
      const ok = await confirmDlg({ title: '公開ページに反映しますか', ok: '公開する',
        body: `<p><b>${esc(title)}</b>（${RS.KIND_LABEL[val('kind')]}・${val('fee') === 'paid' ? '有料' : '無料'}）</p>
          ${tbdList.length ? `<p style="margin-top:1rem">次の <b>${tbdList.length}項目</b> は「調整中」「予定」と表示されます。</p><ul>${tbdList.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p style="margin-top:1rem">「調整中」の項目はありません。</p>'}
          ${n ? `<p class="note note--warn">お申し込み済みの ${n}名 には、自動では連絡しません。日時・会場・参加費を変えた場合は、メール配信から「変更のお知らせ」を送ってください。</p>` : ''}` });
      if (ok) { dirty = false; document.getElementById('dirty').textContent = '公開しました'; toast('公開しました'); }
    });
  };

  /* =========================================================
     申込者・決済
     ========================================================= */
  const applicants = () => {
    let ev = evById(qs.get('ev')) ? qs.get('ev') : 'shigyo-ma';
    const st = { q: '', app: 'all', pay: qs.get('pay') || (qs.get('need') ? 'need' : 'all'), method: 'all', page: 1 };
    const PER = 15;
    main.innerHTML = `${head('申込者・決済', `${M === 'card' ? '' : `<button class="btn" type="button" id="inv-bulk">${ico('copy')}請求書をまとめて作成</button><button class="btn" type="button" id="inv-csv">${ico('dl')}会計ソフト用のCSV</button>`}<button class="btn" type="button" id="csv">${ico('dl')}CSV出力</button><a class="btn" href="mail.html">${ico('mail')}メールを送る</a>`)}
      <section class="card">
        <div class="tools">
          <div class="tools__f" style="flex-basis:32rem"><label for="ev">開催</label><select class="inp" id="ev">${EVENTS.map((e) => `<option value="${e.id}"${e.id === ev ? ' selected' : ''}>${esc(e.title)}（${whenText(e)}）</option>`).join('')}</select></div>
        </div>
        <div class="card__bd" id="sum"></div>
      </section>
      <section class="card">
        <div class="tools">
          <div class="tools__q"><label for="q">氏名・会社名・申込番号で探す</label><input class="inp" id="q" type="search"></div>
          <div class="tools__f"><label for="fa">申込状況</label><select class="inp" id="fa"><option value="all">すべて</option><option value="ok">受付済み</option><option value="cancel">キャンセル</option></select></div>
          <div class="tools__f"><label for="fp">決済状況</label><select class="inp" id="fp"></select></div>
          ${M === 'both' ? '<div class="tools__f"><label for="fm">支払方法</label><select class="inp" id="fm"><option value="all">すべて</option><option value="card">カード</option><option value="invoice">請求書</option></select></div>' : ''}
        </div>
        <div class="selbar" id="selbar" hidden><p><b id="sel-n">0</b>名を選択中</p><div class="selbar__btns">${M === 'card' ? '' : `<button class="btn btn--sm btn--pri" type="button" id="sel-inv">${ico('copy')}請求書を作成</button><button class="btn btn--sm" type="button" id="sel-csv">${ico('dl')}会計ソフト用のCSV</button>`}<button class="btn btn--sm" type="button" id="sel-clear">選択を解除</button></div></div>
        <div class="tbl-wrap"><table class="tbl tbl--cards">
          <thead><tr><th class="t-chk"><input type="checkbox" id="sel-all" aria-label="このページの申込者をすべて選択"></th><th>申込番号</th><th>氏名・会社名</th><th>メールアドレス</th><th id="th-unit">申込内容</th><th>申込状況</th><th>決済状況</th><th>申込日時</th><th class="t-r"><span class="vh">操作</span></th></tr></thead>
          <tbody id="rows"></tbody>
        </table></div>
        <div class="pager"><span id="pg-t"></span><span><button class="btn btn--sm" type="button" id="prev">前へ</button> <button class="btn btn--sm" type="button" id="next">次へ</button></span></div>
      </section>
      <aside class="drawer" id="drawer" aria-labelledby="dr-h" aria-hidden="true"></aside>`;
    const people = () => PEOPLE[ev];
    const paid = () => RS.isPaid(evById(ev));
    const sum = () => {
      const a = people();
      const blk = (t, items) => `<div><p class="fld__lb">${t}</p><div class="seg" style="background:none;padding:0;gap:.8rem">${items.map(([lab, n]) => `<span>${lb(lab)} <b class="num" style="font-size:1.8rem;margin-left:.2rem">${n}</b></span>`).join('')}</div></div>`;
      document.getElementById('sum').innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:2.4rem 4.8rem">
        ${blk('申込状況', [[APP.ok, count(a, 'app', 'ok')], [APP.cancel, count(a, 'app', 'cancel')]])}
        ${paid() ? blk('決済状況（入金）', PAY_KEYS.map((k) => [PAY[k], count(a, 'pay', k)])) : '<div><p class="fld__lb">決済状況</p><p style="font-size:1.3rem;color:var(--sub)">無料のため、決済はありません</p></div>'}
        ${paid() && M !== 'card' ? blk(`請求書（請求書払い ${a.filter((p) => p.method === 'invoice' && p.app === 'ok').length}名）`, Object.keys(INV).map((k) => [INV[k], a.filter((p) => p.method === 'invoice' && p.app === 'ok' && p.inv === k).length])) : ''}
        <div><p class="fld__lb">定員</p><p><b class="num" style="font-size:1.8rem">${count(a, 'app', 'ok')}</b> / ${evById(ev).capacity}</p></div>
      </div>
      <p class="fld__help" style="margin-top:1.4rem">申込状況（受付済み・キャンセル）と決済状況（入金済み・お支払い待ちなど）は別に管理しています。受講が確定するのは「受付済み」かつ「入金済み」の方です。${paid() && M !== 'card' ? '請求書の状態（作成・送付）も、入金とは別に表示しています。' : ''}</p>`;
      document.getElementById('inv-bulk')?.toggleAttribute('disabled', !paid());
      document.getElementById('inv-csv')?.toggleAttribute('disabled', !paid());
      const fp = document.getElementById('fp');
      fp.disabled = !paid();
      fp.innerHTML = paid() ? `<option value="all">すべて</option><option value="need">要対応（${needText}）</option>${PAY_KEYS.map((k) => `<option value="${k}"${st.pay === k ? ' selected' : ''}>${PAY[k][0]}</option>`).join('')}` : '<option value="all">—（無料）</option>';
      if (paid()) fp.value = st.pay; else st.pay = 'all';
      document.getElementById('th-unit').textContent = evById(ev).kind === 'course' ? '申込内容' : '参加方法';
    };
    const list = () => people().filter((p) => (st.app === 'all' || p.app === st.app)
      && (st.pay === 'all' || (st.pay === 'need' ? isNeed(p) : p.pay === st.pay))
      && (st.method === 'all' || p.method === st.method)
      && (!st.q || `${p.name}${p.company}${p.id}`.includes(st.q)));
    const draw = () => {
      const l = list(); const max = Math.max(1, Math.ceil(l.length / PER)); st.page = Math.min(st.page, max);
      const sl = l.slice((st.page - 1) * PER, st.page * PER);
      const e = evById(ev);
      document.getElementById('rows').innerHTML = sl.length ? sl.map((p) => `<tr data-id="${p.id}"${sel.has(p.id) ? ' class="is-chk"' : ''}>
        <td class="t-chk"><input type="checkbox" data-sel="${p.id}"${sel.has(p.id) ? ' checked' : ''} aria-label="${esc(p.name)}を選択"></td>
        <td class="num t-nw t-hide-sp">${p.id}</td>
        <td class="t-main"><b>${esc(p.name)}</b><span class="t-sub">${esc(p.company || '（会社名なし）')}</span></td>
        <td class="mask t-hide-sp" data-l="メール">${p.email}</td>
        <td class="t-nw t-hide-sp">${e.kind === 'course' ? '全5回まとめて' : '調整中'}</td>
        <td data-l="申込">${lb(APP[p.app])}</td>
        <td data-l="決済">${lb(PAY[p.pay])}${paid() && M !== 'card' ? `<span class="t-sub">${p.method === 'invoice' ? `請求書：${INV[p.inv][0]}` : 'カード'}</span>` : ''}</td>
        <td class="num t-nw t-hide-sp">${fmtDT(p.at)}</td>
        <td><div class="t-acts"><button class="btn btn--sm" type="button" data-open="${p.id}">詳細</button></div></td></tr>`).join('') : '<tr><td colspan="9" class="empty">条件に合うお申し込みはありません</td></tr>';
      document.getElementById('pg-t').textContent = `${l.length}件中 ${l.length ? (st.page - 1) * PER + 1 : 0}〜${Math.min(st.page * PER, l.length)}件`;
      document.getElementById('prev').disabled = st.page <= 1; document.getElementById('next').disabled = st.page >= max;
      selUI(sl);
    };
    /* ---------- 選択した申込者の一括操作 ---------- */
    const sel = new Set();
    const selUI = (sl = []) => {
      const all = document.getElementById('sel-all');
      const onPage = sl.filter((p) => sel.has(p.id)).length;
      all.checked = sl.length > 0 && onPage === sl.length; all.indeterminate = onPage > 0 && onPage < sl.length;
      document.getElementById('selbar').hidden = !sel.size;
      document.getElementById('sel-n').textContent = sel.size;
    };
    const curSlice = () => { const l = list(); return l.slice((st.page - 1) * PER, st.page * PER); };
    main.addEventListener('change', (e) => {
      const c = e.target.closest('[data-sel]');
      if (c) { c.checked ? sel.add(c.dataset.sel) : sel.delete(c.dataset.sel); c.closest('tr').classList.toggle('is-chk', c.checked); selUI(curSlice()); return; }
      if (e.target.id === 'sel-all') { curSlice().forEach((p) => (e.target.checked ? sel.add(p.id) : sel.delete(p.id))); draw(); }
    });
    // 請求書の作成画面へ（請求書払いの方だけ。カード決済の方は除く）
    const goInvoice = (ps) => {
      const t = ps.filter((p) => p.app === 'ok' && p.method === 'invoice');
      if (!t.length) { toast('請求書払いの方が含まれていません'); return; }
      location.href = `invoice.html?ids=${t.map((p) => p.id).join(',')}${t.length < ps.length ? `&skip=${ps.length - t.length}` : ''}`;
    };
    document.getElementById('sel-inv')?.addEventListener('click', () => goInvoice(people().filter((p) => sel.has(p.id))));
    document.getElementById('sel-csv')?.addEventListener('click', () => openCsv(people().filter((p) => sel.has(p.id))));
    document.getElementById('sel-clear').addEventListener('click', () => { sel.clear(); draw(); });
    const drawer = document.getElementById('drawer');
    let lastBtn = null;
    const openDetail = (id, btn) => {
      const p = people().find((x) => x.id === id); if (!p) return;
      lastBtn = btn || null;
      const e = evById(ev);
      const tl = [[fmtDT(p.at), '申込を受け付けました（受付完了メールを自動送信）']];
      const inv = paid() && p.method === 'invoice';
      if (inv) {
        if (p.inv !== 'none') tl.push([fmtDT(new Date(new Date(p.at).getTime() + 26 * 3600000)), `請求書 ${p.invNo} を作成しました（宛名はお申し込みの内容から自動入力）`]);
        if (p.inv === 'sent') tl.push([fmtDT(new Date(new Date(p.at).getTime() + 26.2 * 3600000)), '請求書をメールで送付しました']);
        if (p.pay === 'paid') tl.push([fmtDT(new Date(new Date(p.at).getTime() + 5 * 86400000)), '入金を確認しました（担当者が登録）・受講確定のメールを自動送信']);
        if (p.pay === 'refunded') tl.push(['5/02 10:15', 'キャンセルのご連絡を受け、振込で返金しました']);
      } else if (paid()) {
        if (p.pay === 'paid') tl.push([fmtDT(new Date(new Date(p.at).getTime() + 4 * 60000)), '入金を確認しました（Stripe）・受講確定のメールを自動送信']);
        if (p.pay === 'wait') tl.push([fmtDT(p.at), '決済サービスの画面から戻りました（お支払い未完了）']);
        if (p.pay === 'failed') tl.push([fmtDT(new Date(new Date(p.at).getTime() + 3 * 60000)), '決済に失敗しました（カード会社の承認が得られなかった）']);
        if (p.pay === 'refunded') tl.push(['5/02 10:15', 'キャンセルのご連絡を受け、返金しました（Stripeの管理画面で処理）']);
      }
      if (p.app === 'cancel' && !paid()) tl.push(['4/08 09:20', 'キャンセルのご連絡を受けました']);
      drawer.innerHTML = `<div class="drawer__hd"><div><p class="num" style="font-size:1.2rem;color:var(--mute)">${p.id}（申込番号の形式は調整中）</p><h2 id="dr-h">${esc(p.name)}</h2></div><button class="btn btn--sm" type="button" id="dr-x">${ico('x')}閉じる</button></div>
        <div class="drawer__bd">
          <dl class="st2"><div><dt>申込状況</dt><dd>${lb(APP[p.app])}</dd></div><div><dt>決済状況${paid() && M !== 'card' ? `（${p.method === 'invoice' ? '請求書' : 'カード'}）` : ''}</dt><dd>${lb(PAY[p.pay])}${paid() && p.pay !== 'paid' && p.app === 'ok' ? '<small>受講は確定していません</small>' : ''}</dd></div>${inv ? `<div><dt>請求書</dt><dd>${lb(INV[p.inv])}</dd></div>` : ''}</dl>
          ${inv ? (() => { const b = billOf(p); return `<h3 class="h3">請求書</h3>
          <dl class="dl"><dt>宛名</dt><dd class="bill-to">${esc(b.to)}${b.sub ? `<br>${esc(b.sub)} 様` : ` ${b.hon}`}<span class="auto">申込内容から自動入力</span></dd>
            <dt>送付先</dt><dd><span class="mask">${p.email}</span><small class="t-sub">お申し込みのメールアドレス</small></dd>
            <dt>請求番号</dt><dd class="num">${p.inv === 'none' ? '（作成時に付けます）' : `${p.invNo}<small class="t-sub">形式は調整中</small>`}</dd>
            <dt>金額</dt><dd>${e.fee > 0 ? `${e.fee.toLocaleString()}円` : 'XX,XXX円（金額は調整中）'}</dd></dl>
`; })() : ''}
          <h3 class="h3">お申し込みの内容</h3>
          <dl class="dl"><dt>開催</dt><dd>${esc(e.title)}</dd>
            ${e.kind === 'course' ? '<dt>申込内容</dt><dd>全5回まとめて</dd>' : ''}
            ${paid() ? `<dt>金額</dt><dd>${e.fee > 0 ? `${e.fee.toLocaleString()}円` : 'XX,XXX円（金額は調整中）'}</dd>` : ''}
            <dt>会社名</dt><dd>${esc(p.company || '（未入力）')}</dd>
            <dt>メール</dt><dd><span class="mask" id="em">${p.email}</span><button class="btn btn--txt reveal-btn" type="button" id="reveal">すべて表示</button></dd>
            <dt>電話番号</dt><dd class="mask">${p.tel || '（未入力）'}</dd>
            <dt>ご質問など</dt><dd>（未入力）</dd></dl>
          <p class="fld__help">メールアドレス・電話番号は一部を伏せて表示しています。「すべて表示」を押した記録は、担当者ごとに残す想定です。</p>
          <h3 class="h3">履歴</h3>
          <ul class="tl">${tl.map(([t, x]) => `<li><time>${t}</time>${x}</li>`).join('')}</ul>
          ${inv ? '<p class="fld__help">請求書払いの入金は、担当者が口座への入金を確認して「入金を確認した」を押すと「入金済み」になる想定です（銀行のデータと自動で照合する方法も検討できます）。</p>' : paid() ? '<p class="fld__help">決済の状態は、決済サービス（Stripe）からの通知で自動的に変わります。カード番号などの決済情報は、この画面にも保存されません。</p>' : ''}
        </div>
        <div class="drawer__ft">
          ${inv && p.app === 'ok' ? `<a class="btn btn--pri" href="invoice.html?id=${p.id}">${ico('copy')}${p.inv === 'none' ? '請求書を作成' : '請求書を確認'}</a>` : ''}
          ${paid() && p.app === 'ok' && (p.pay === 'wait' || p.pay === 'failed') ? '<button class="btn btn--pri" type="button" data-d="repay">お支払いの案内を送る</button>' : ''}
          ${inv && p.app === 'ok' && p.pay === 'bank' && p.inv === 'sent' ? '<button class="btn btn--pri" type="button" data-d="bankpaid">入金を確認した</button><button class="btn" type="button" data-d="banknote">お振り込みのお願いを送る</button>' : ''}
          ${p.app === 'ok' ? '<button class="btn btn--danger" type="button" data-d="cancel">キャンセルにする</button>' : ''}
          ${paid() && p.pay === 'paid' ? '<button class="btn" type="button" data-d="refund">返金の状態にする</button>' : ''}
        </div>`;
      drawer.classList.add('is-open'); drawer.setAttribute('aria-hidden', 'false');
      document.querySelectorAll('tr.is-sel').forEach((r) => r.classList.remove('is-sel'));
      document.querySelector(`tr[data-id="${id}"]`)?.classList.add('is-sel');
      document.getElementById('dr-x').focus();
      document.getElementById('dr-x').addEventListener('click', closeDetail);
      document.getElementById('reveal').addEventListener('click', (ev2) => { document.getElementById('em').textContent = `${p.email.replace('***', 'sample')}`; ev2.currentTarget.remove(); toast('表示しました（閲覧の記録を残す想定です）'); });
      drawer.querySelectorAll('[data-d]').forEach((b) => b.addEventListener('click', async () => {
        const k = b.dataset.d;
        if (k === 'repay') {
          if (await confirmDlg({ title: 'お支払いの案内メールを送りますか', ok: '送信する', body: `<p><b>${esc(p.name)}</b> 様に、お支払いの手続きのリンクを記載したメールを送ります。</p>` })) toast('お支払いの案内を送りました');
        } else if (k === 'bankpaid') {
          if (await confirmDlg({ title: '入金済みにしますか', ok: '入金済みにする', body: `<p><b>${esc(p.name)}</b> 様（請求書 ${p.invNo}）の入金を「入金済み」にします。</p><ul><li>受講が確定し、受講確定のメールを自動で送ります</li><li>口座の入金額・振込名義が請求書と合っているかを確認してから押してください</li></ul>` })) { p.pay = 'paid'; sum(); draw(); openDetail(p.id); toast('入金済みにしました'); }
        } else if (k === 'banknote') {
          if (await confirmDlg({ title: 'お振り込みのお願いを送りますか', ok: '送信する', body: `<p><b>${esc(p.name)}</b> 様に、請求書 ${p.invNo} のお振り込みのお願いをメールで送ります。</p>` })) toast('お振り込みのお願いを送りました');
        } else if (k === 'cancel') {
          if (await confirmDlg({ title: 'このお申し込みをキャンセルにしますか', danger: true, ok: 'キャンセルにする', body: `<p><b>${esc(p.name)}</b> 様のお申し込みを「キャンセル」にします。</p><ul><li>申込状況が「キャンセル」になり、定員の枠が1つ空きます</li>${paid() && (p.pay === 'wait' || p.pay === 'failed' || p.pay === 'bank') ? `<li>未入金のため、決済状況は「請求なし」になります${inv && p.inv === 'sent' ? '（送付済みの請求書を取り消す連絡が必要です）' : ''}</li>` : ''}${paid() && p.pay === 'paid' ? '<li><b>入金済みのため、返金は別に行います</b>（決済状況は「入金済み」のまま残ります）</li>' : ''}<li>キャンセルのお知らせメールを送るかは、次の画面で選びます</li></ul>` })) { p.app = 'cancel'; if (p.pay === 'wait' || p.pay === 'failed' || p.pay === 'bank') p.pay = 'void'; sum(); draw(); openDetail(p.id); toast('キャンセルにしました'); }
        } else if (k === 'refund') {
          if (await confirmDlg({ title: '返金済みの状態にしますか', ok: '返金済みにする', body: '<p>返金の手続きは、決済サービス（Stripe）の管理画面で行います。この操作は、手続き後に状態を「返金済み」にするためのものです（Stripeから通知を受けて自動で変える方法も検討しています）。</p><p class="note">返金の条件（いつまでなら全額か、など）は調整中です。</p>' })) { p.pay = 'refunded'; sum(); draw(); openDetail(p.id); toast('返金済みにしました'); }
        }
      }));
    };
    const closeDetail = () => { drawer.classList.remove('is-open'); drawer.setAttribute('aria-hidden', 'true'); document.querySelectorAll('tr.is-sel').forEach((r) => r.classList.remove('is-sel')); lastBtn?.focus(); };
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && drawer.classList.contains('is-open') && !dlg.open) closeDetail(); });
    main.addEventListener('click', (e) => { const b = e.target.closest('[data-open]'); if (b) openDetail(b.dataset.open, b); });
    document.getElementById('ev').addEventListener('change', (e) => { ev = e.target.value; st.page = 1; st.pay = 'all'; closeDetail(); sum(); draw(); });
    document.getElementById('q').addEventListener('input', (e) => { st.q = e.target.value.trim(); st.page = 1; draw(); });
    document.getElementById('fa').addEventListener('change', (e) => { st.app = e.target.value; st.page = 1; draw(); });
    document.getElementById('fp').addEventListener('change', (e) => { st.pay = e.target.value; st.page = 1; draw(); });
    document.getElementById('fm')?.addEventListener('change', (e) => { st.method = e.target.value; st.page = 1; draw(); });
    // まとめて作成：請求書がまだの方（請求書払い）を、請求書の作成画面でまとめて確認・作成する
    document.getElementById('inv-bulk')?.addEventListener('click', () => {
      const todo = people().filter((p) => p.app === 'ok' && p.method === 'invoice' && p.inv === 'none');
      if (!todo.length) { toast('請求書がまだの方はいません'); return; }
      goInvoice(todo);
    });
    // B案：請求書は御社の会計ソフト・請求書サービスで作る。宛名・金額・申込番号などをCSVで渡す
    const openCsv = async (picked) => {
      const e = evById(ev);
      const all = (picked || people()).filter((p) => p.app === 'ok' && p.method === 'invoice');
      const todo = picked ? all : all.filter((p) => p.inv === 'none');
      if (!all.length) { toast('請求書払いのお申し込みはありません'); return; }
      const fee = e.fee > 0 ? e.fee.toLocaleString() : 'XX,XXX';
      const item = `${e.title}${e.titleNote ? '（仮称）' : ''} 受講料`;
      const row = (p) => { const b = billOf(p); return `<tr><td data-l="宛名">${esc(b.to)}${b.sub ? '' : ` ${b.hon}`}</td><td data-l="宛名2行目">${b.sub ? `${esc(b.sub)} 様` : '—'}</td><td data-l="金額（税込）" class="t-r num">${fee}</td><td data-l="申込番号" class="num">${p.id}</td><td data-l="送付先" class="mask">${p.email}</td><td data-l="品目">${esc(item)}</td></tr>`; };
      const ok = await confirmDlg({ title: '会計ソフト用のCSVを出力しますか', ok: 'CSVを出力する',
        body: `<p class="note">B案（請求書は御社の会計ソフト・請求書サービスで作る）の検討用の画面です。</p>
          <fieldset style="border:0;padding:0;margin:1.2rem 0 0"><legend class="fld__lb">出力する範囲</legend>
            ${picked ? `<p>選択した方のうち、請求書払いの <b>${all.length}名</b>${picked.length > all.length ? `（カード決済・キャンセルの${picked.length - all.length}名は除きます）` : ''}</p></fieldset>` : `<label class="tbd-chk" style="margin:0 0 .4rem"><input type="radio" name="csv-r" checked>請求書がまだの方（${todo.length}名）</label>
            <label class="tbd-chk" style="margin:0"><input type="radio" name="csv-r">請求書払いの全員（${all.length}名）</label></fieldset>`}
          <p class="fld__lb" style="margin-top:1.4rem">出力する項目（先頭の${Math.min(3, (todo.length ? todo : all).length)}件）</p>
          <div class="tbl-wrap"><table class="tbl tbl--mini"><thead><tr><th>請求書の宛名</th><th>宛名2行目</th><th class="t-r">金額（税込）</th><th>申込番号</th><th>送付先メール</th><th>品目</th></tr></thead>
            <tbody>${(todo.length ? todo : all).slice(0, 3).map(row).join('')}</tbody></table></div>
          <p class="fld__help" style="margin-top:1rem">宛名は、お申し込みの会社名・氏名から自動で入ります（別の宛名を入力した方は、その宛名）。列の並び・文字コードは、お使いのソフトの取り込み形式に合わせます（ソフト名は未定です）。</p>
          <p class="note">CSVには個人情報が含まれます。出力できる担当者は権限で限定し、出力の記録を残す想定です。</p>` });
      if (ok) toast('会計ソフト用のCSVを出力しました');
    };
    document.getElementById('inv-csv')?.addEventListener('click', () => openCsv());
    document.getElementById('prev').addEventListener('click', () => { st.page--; draw(); });
    document.getElementById('next').addEventListener('click', () => { st.page++; draw(); });
    document.getElementById('csv').addEventListener('click', async () => {
      const ok = await confirmDlg({ title: 'CSVを出力しますか', ok: 'CSVを出力する',
        body: `<p><b>${esc(evById(ev).title)}</b> の申込者 ${list().length}件（いまの絞り込みの結果）を出力します。</p>
          <fieldset style="border:0;padding:0;margin:1.2rem 0 0"><legend class="fld__lb">出力する項目</legend><div style="display:flex;flex-wrap:wrap;gap:.4rem 1.6rem">${['申込番号', '氏名', '会社名', 'メールアドレス', '電話番号', '申込状況', '決済状況', ...(M === 'card' ? [] : ['支払方法', '請求書の宛名', '請求書の状態']), '申込日時'].map((t, i) => `<label class="tbd-chk" style="margin:0"><input type="checkbox"${i === 4 ? '' : ' checked'}>${t}</label>`).join('')}</div></fieldset>
          <p class="note">CSVには個人情報が含まれます。出力できる担当者は権限で限定し、出力の記録を残す想定です。</p>` });
      if (ok) toast('CSVを出力しました');
    });
    sum(); draw();
    if (qs.get('open')) openDetail(qs.get('open'));
  };

  /* =========================================================
     メール配信
     ========================================================= */
  const mail = () => {
    const TPL = [
      { k: 'thanks', t: '受付完了', auto: '申込のたびに自動', subj: '【ROOTCEED】お申し込みを受け付けました（{開催名}）', body: '{氏名} 様\n\n{開催名} へのお申し込みを受け付けました。\n\n申込番号：{申込番号}\n日時：{開催日時}\n\n当日の詳細は、開催前にあらためてご案内します。' },
      { k: 'paid', t: '入金確認・受講確定', auto: '入金の確認時に自動', subj: '【ROOTCEED】お支払いを確認しました（{開催名}）', body: '{氏名} 様\n\n受講料のお支払いを確認し、受講が確定しました。\n\n申込番号：{申込番号}\nお支払い金額：{金額}\n\n各回の日程・会場は、確定後にご案内します。' },
      { k: 'repay', t: 'お支払いのお願い', auto: '', subj: '【ROOTCEED】お支払いの手続きのお願い（{開催名}）', body: '{氏名} 様\n\nお申し込みいただいた {開催名} のお支払いが、まだ完了していません。\n下のリンクから、お支払いの手続きをお願いします。\n\n{お支払いのリンク}\n\nお支払いの期限：{期限}' },
      ...(M === 'card' ? [] : [{ k: 'invoice', t: '請求書の送付（検討案）', auto: '請求書の作成後', subj: '【ROOTCEED】ご請求書の送付（{開催名}）', body: '{請求書の宛名}\n\nこのたびは {開催名} にお申し込みいただき、ありがとうございます。\nご請求書をお送りします（PDF）。\n\n請求番号：{請求番号}\nご請求金額：{金額}\nお支払い期限：{期限}\n\n振込先は、ご請求書に記載しています。\nお振り込みを確認した時点で、受講が確定します。' }]),
      { k: 'info', t: '開催のご案内', auto: '', subj: '【ROOTCEED】{開催名} のご案内', body: '{氏名} 様\n\n{開催名} の当日のご案内です。\n\n日時：{開催日時}\n会場：{会場}\n\n当日は、受付でお名前または申込番号をお伝えください。' },
      { k: 'remind', t: 'リマインド（1週間前の例）', auto: '日時を指定して送信', subj: '【ROOTCEED】来週開催の {開催名} について', body: '{氏名} 様\n\n来週、{開催名} を開催します。\n\n日時：{開催日時}\n会場：{会場}\n\nご都合が悪くなった場合は、このメールへの返信でお知らせください。' },
      { k: 'change', t: '変更・中止のお知らせ', auto: '', subj: '【ROOTCEED】{開催名} の変更のお知らせ', body: '{氏名} 様\n\nお申し込みいただいた {開催名} について、次のとおり変更があります。\n\n（変更の内容）\n\nご不便をおかけしますが、よろしくお願いいたします。' },
      { k: 'free', t: '自由に作成', auto: '', subj: '', body: '' },
    ];
    const HIST = [
      ['4/07 10:00', 'M&Aオープニングセミナー', 'リマインド（1週間前の例）', '受付済みの方', 46, '送信済み'],
      ['4/13 15:00', 'M&Aオープニングセミナー', '開催のご案内', '受付済みの方', 46, '送信済み'],
      ['4/15 09:30', 'M&Aオープニングセミナー', 'ご参加のお礼', '出席した方', 41, '送信済み'],
      ['5/18 10:00', '士業向けM&A勉強会', 'お支払いのお願い', 'お支払い待ち・決済失敗の方', 4, '送信済み'],
    ];
    let tpl = TPL[3];
    let ev = 'shigyo-ma';
    const TO = {
      'shigyo-ma': [['ok', '受付済みの方すべて', count(P2, 'app', 'ok')], ['paid', '入金済みの方（受講確定）', P2.filter((p) => p.app === 'ok' && p.pay === 'paid').length], ['need', `${needText}の方`, needAction.length], ...(M === 'card' ? [] : [['bank', '振込待ちの方（請求書送付済み）', P2.filter((p) => p.app === 'ok' && p.pay === 'bank' && p.inv === 'sent').length]])],
      'ma-open': [['ok', '受付済みの方すべて', count(P1, 'app', 'ok')], ['present', '出席した方', count(P1, 'attend', 'present')], ['absent', '欠席した方', count(P1, 'attend', 'absent')]],
    };
    main.innerHTML = `${head('メール配信')}
      <div class="grid" style="grid-template-columns:minmax(0,26rem) minmax(0,1fr)">
        <section class="card" aria-labelledby="h-tpl"><div class="card__hd"><h2 id="h-tpl">ひな形</h2></div><div class="card__bd"><div class="tpl" id="tpl">${TPL.map((x, i) => `<button type="button" data-i="${i}" aria-pressed="${x === tpl}"><b>${x.t}</b>${x.auto ? `<span class="lb lb--info">${x.auto}</span>` : ''}</button>`).join('')}</div>
          <p class="fld__help" style="margin-top:1.2rem">「受付完了」「入金確認」は条件を満たすと自動で送ります。それ以外は、宛先を選んで送ります。</p></div></section>
        <section class="card" aria-labelledby="h-new"><div class="card__hd"><h2 id="h-new">メールを作成</h2></div>
          <div class="card__bd" style="display:grid;gap:2rem">
            <div class="fld"><label for="m-ev">対象の開催</label><select class="inp" id="m-ev">${EVENTS.map((e) => `<option value="${e.id}"${e.id === ev ? ' selected' : ''}>${esc(e.title)}</option>`).join('')}</select></div>
            <fieldset class="fld" style="border:0;padding:0;margin:0"><legend class="fld__lb">宛先</legend><div class="choice" id="to"></div></fieldset>
            <div class="fld"><label for="m-subj">件名</label><input class="inp" id="m-subj"></div>
            <div class="fld"><label for="m-body">本文</label><textarea class="inp" id="m-body" style="min-height:20rem"></textarea>
              <div class="ph" aria-label="差し込み項目">${['{氏名}', '{開催名}', '{開催日時}', '{会場}', '{申込番号}', ...(M === 'card' ? [] : ['{請求書の宛名}'])].map((t) => `<button type="button" data-ph="${t}">${t}</button>`).join('')}</div>
              <p class="fld__help">{ } の項目は、宛先の方ごとに差し替えて送ります。</p></div>
            <fieldset class="fld" style="border:0;padding:0;margin:0"><legend class="fld__lb">送信のタイミング</legend><div class="seg"><label><input type="radio" name="when" value="now" checked>すぐに送る</label><label><input type="radio" name="when" value="later">日時を指定</label></div>
              <input class="inp" type="datetime-local" id="m-at" style="margin-top:.8rem;max-width:28rem" hidden aria-label="送信日時"></fieldset>
            <div><p class="fld__lb">送られるメールのプレビュー（1人目の方の場合）</p><div class="mail-pv" id="mpv"></div></div>
            <div style="display:flex;flex-wrap:wrap;gap:.8rem"><button class="btn" type="button" data-toast="担当者のアドレスにテスト送信しました">自分あてにテスト送信</button><button class="btn btn--pri" type="button" id="send">送信内容を確認する</button></div>
          </div></section>
      </div>
      <section class="card" aria-labelledby="h-hist"><div class="card__hd"><h2 id="h-hist">配信の履歴</h2></div>
        <div class="tbl-wrap"><table class="tbl tbl--cards"><thead><tr><th>送信日時</th><th>開催</th><th>件名・ひな形</th><th>宛先</th><th class="t-r">件数</th><th>状態</th></tr></thead><tbody id="hist"></tbody></table></div></section>`;
    const drawTo = () => {
      document.getElementById('to').innerHTML = TO[ev].map(([k, t, n], i) => `<label><input type="radio" name="to" value="${k}"${i === 0 ? ' checked' : ''}><b>${t}</b><small>${n}名</small></label>`).join('');
    };
    const fill = () => { document.getElementById('m-subj').value = tpl.subj; document.getElementById('m-body').value = tpl.body; };
    const p1 = () => (ev === 'shigyo-ma' ? P2[0] : P1[0]);
    const pvw = () => {
      const e = evById(ev); const p = p1();
      const rep = (t) => esc(t).replace(/\{(氏名|開催名|開催日時|会場|申込番号|金額|お支払いのリンク|期限)\}/g, (m, k) => `<mark>${esc({ 氏名: p.name, 開催名: e.title, 開催日時: e.kind === 'course' ? '（第1回の日時：調整中）' : `${RS.fmtDate(e)} ${RS.fmtTime(e)}`, 会場: e.venue || '（会場：調整中）', 申込番号: p.id, 金額: 'XX,XXX円', お支払いのリンク: 'https://…（本人ごとのリンク）', 期限: '（調整中）' }[k])}</mark>`);
      document.getElementById('mpv').innerHTML = `<div class="mail-pv__hd">件名：<b>${rep(document.getElementById('m-subj').value) || '（件名なし）'}</b><br>宛先：${esc(p.name)} 様（${p.email}）</div><div class="mail-pv__bd">${rep(document.getElementById('m-body').value) || '（本文なし）'}</div>`;
    };
    const drawHist = () => { document.getElementById('hist').innerHTML = HIST.slice().reverse().map(([t, e, s, to, n, st]) => `<tr><td class="num t-nw" data-l="送信">${t}</td><td class="t-hide-sp">${esc(e)}</td><td class="t-main">${esc(s)}</td><td data-l="宛先">${esc(to)}</td><td class="t-r num" data-l="件数">${n}</td><td>${lb(st === '予約' ? ['送信予約', 'info'] : ['送信済み', 'ok'])}</td></tr>`).join(''); };
    drawTo(); fill(); pvw(); drawHist();
    document.getElementById('tpl').addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; tpl = TPL[b.dataset.i]; document.querySelectorAll('#tpl [data-i]').forEach((x) => x.setAttribute('aria-pressed', String(x === b))); fill(); pvw(); });
    document.getElementById('m-ev').addEventListener('change', (e) => { ev = e.target.value; drawTo(); pvw(); });
    main.addEventListener('input', (e) => { if (['m-subj', 'm-body'].includes(e.target.id)) pvw(); });
    main.addEventListener('change', (e) => { if (e.target.name === 'when') document.getElementById('m-at').hidden = e.target.value !== 'later'; });
    main.addEventListener('click', (e) => { const b = e.target.closest('[data-ph]'); if (!b) return; const ta = document.getElementById('m-body'); const at = ta.selectionStart ?? ta.value.length; ta.value = ta.value.slice(0, at) + b.dataset.ph + ta.value.slice(ta.selectionEnd ?? at); ta.focus(); pvw(); });
    document.getElementById('send').addEventListener('click', async () => {
      const to = TO[ev].find(([k]) => k === document.querySelector('[name="to"]:checked').value);
      const subj = document.getElementById('m-subj').value.trim();
      if (!subj) { toast('件名を入力してください'); document.getElementById('m-subj').focus(); return; }
      const later = document.querySelector('[name="when"]:checked').value === 'later';
      const ok = await confirmDlg({ title: `${to[2]}名にメールを${later ? '予約' : '送信'}しますか`, ok: later ? '送信を予約する' : '送信する',
        body: `<p>開催：<b>${esc(evById(ev).title)}</b><br>宛先：<b>${to[1]}（${to[2]}名）</b><br>件名：<b>${esc(subj)}</b></p><p class="note note--warn">${later ? '予約した送信は、送信日時の前なら取り消せます。' : '送信したメールは取り消せません。'}</p>` });
      if (ok) { HIST.push([later ? '予約' : '5/20 11:00', evById(ev).title, subj, to[1], to[2], later ? '予約' : '送信済み']); drawHist(); toast(later ? '送信を予約しました' : '送信しました'); }
    });
  };

  /* =========================================================
     当日受付・集計
     ========================================================= */
  const checkin = () => {
    const OPTS = [['ma-open|0', 'M&Aオープニングセミナー（4/14・開催済み）'], ...[1, 2, 3, 4, 5].map((n) => [`shigyo-ma|${n}`, `士業向けM&A勉強会 第${n}回（${n === 1 ? '6月予定' : '日程調整中'}）`])];
    let key = qs.get('ev') === 'shigyo-ma' ? 'shigyo-ma|1' : 'ma-open|0';
    main.innerHTML = `${head('当日受付・集計', `<button class="btn" type="button" id="csv">${ico('dl')}出席の一覧をCSV出力</button>`)}
      <section class="card"><div class="tools">
        <div class="tools__f" style="flex-basis:40rem"><label for="ses">受付する開催・回</label><select class="inp" id="ses">${OPTS.map(([v, t]) => `<option value="${v}"${v === key ? ' selected' : ''}>${t}</option>`).join('')}</select></div>
      </div><div class="card__bd" id="ci-sum"></div></section>
      <div class="grid">
        <section class="card" aria-labelledby="h-roster"><div class="card__hd"><h2 id="h-roster">名簿で受付</h2><p>QRコードを持っていない方も、名前で探して受付できます。</p></div>
          <div class="tools"><div class="tools__q ci-search" style="display:block"><label for="cq">氏名・会社名・申込番号</label><input class="inp" id="cq" type="search" placeholder="例）佐藤" autocomplete="off"></div>
            <div><span class="fld__lb" id="cf-l">表示</span><div class="seg" role="group" aria-labelledby="cf-l">${[['all', 'すべて'], ['todo', '未受付'], ['done', '受付済み']].map(([k, t]) => `<button type="button" data-cf="${k}" aria-pressed="${k === 'all'}">${t}</button>`).join('')}</div></div></div>
          <div class="tbl-wrap"><table class="tbl tbl--cards"><thead><tr><th>申込番号</th><th>氏名・会社名</th><th id="th-x">参加</th><th class="t-r">受付</th></tr></thead><tbody id="roster"></tbody></table></div>
        </section>
        <div>
          <section class="card" aria-labelledby="h-qr"><div class="card__hd"><h2 id="h-qr">QRコードで受付</h2><span class="lb lb--wait">方式は検討中</span></div>
            <div class="card__bd"><div class="qr"><div class="qr__cam"><span>カメラの映像</span></div><div><p style="font-size:1.3rem;line-height:1.85;color:var(--sub)">受付完了メールに、申込者ごとのQRコードを載せる想定です。受付の端末で読み取ると、名簿の「受付済み」に自動で反映します。</p>
              <p class="fld__help">QRコードの方式（メールに画像を載せるか、リンクで表示するか）は調整中です。</p></div></div></div>
          </section>
          <section class="card" aria-labelledby="h-att" id="att-card"></section>
        </div>
      </div>`;
    let cf = 'all';
    const state = () => { const [ev, n] = key.split('|'); return { ev, n: Number(n), e: evById(ev) }; };
    const roster = () => {
      const { ev, n } = state();
      if (ev === 'ma-open') return P1.filter((p) => p.app === 'ok').map((p) => ({ p, done: p.attend === 'present', at: p.inAt }));
      return P2.filter((p) => p.app === 'ok' && p.pay === 'paid').map((p) => ({ p, done: p.sessions[n - 1] === 'present', at: p['at' + n] || '' }));
    };
    const drawSum = () => {
      const { ev, n, e } = state(); const r = roster(); const d = r.filter((x) => x.done).length;
      const excluded = ev === 'shigyo-ma' ? P2.filter((p) => p.app === 'ok' && p.pay !== 'paid').length : 0;
      document.getElementById('ci-sum').innerHTML = `
        ${ev === 'ma-open' ? '<p class="note" style="margin-bottom:1.6rem">開催済みの回です。当日の受付の記録を表示しています。受付の取り消し・追加もできます。</p>' : `<p class="note" style="margin-bottom:1.6rem">第${n}回は${n === 1 ? '6月に開催予定' : '日程調整中'}です。当日はこの画面で受付します（いまは受付前の状態）。全5回の講座は、回ごとに出席を記録します。</p>`}
        <dl class="ci-big">
          <div class="kpi"><dt>名簿の人数</dt><dd><span class="num">${r.length}</span><small>名</small></dd><p>${ev === 'ma-open' ? `キャンセル ${count(P1, 'app', 'cancel')}名を除く` : `受講確定（入金済み）の方。未入金の ${excluded}名 は含めていません`}</p></div>
          <div class="kpi"><dt>受付済み（出席）</dt><dd><span class="num" id="n-done">${d}</span><small>名</small></dd><p>${e.kind === 'course' ? `第${n}回` : '4/14'}</p></div>
          <div class="kpi"><dt>未受付</dt><dd><span class="num" id="n-todo">${r.length - d}</span><small>名</small></dd><p>${ev === 'ma-open' ? '欠席として集計' : '開始後に確認'}</p></div>
        </dl>`;
      document.getElementById('th-x').textContent = ev === 'ma-open' ? '受付時刻' : '入金';
    };
    const drawRoster = () => {
      const q = document.getElementById('cq').value.trim();
      const r = roster().filter((x) => (cf === 'all' || (cf === 'done') === x.done) && (!q || `${x.p.name}${x.p.company}${x.p.id}`.includes(q)));
      const { ev } = state();
      document.getElementById('roster').innerHTML = r.length ? r.map((x) => `<tr><td class="num t-nw t-hide-sp">${x.p.id}</td><td class="t-main"><b>${esc(x.p.name)}</b><span class="t-sub">${esc(x.p.company || '（会社名なし）')}</span></td>
        <td class="num t-nw" data-l="${ev === 'ma-open' ? '受付' : '入金'}">${ev === 'ma-open' ? (x.at || '—') : '入金済み'}</td>
        <td><div class="t-acts"><button class="btn ci-btn" type="button" data-ci="${x.p.id}" aria-pressed="${x.done}">${x.done ? '受付済み' : '受付する'}</button></div></td></tr>`).join('') : '<tr><td colspan="4" class="empty">該当する方はいません。名前の表記（漢字・かな）を変えて探すか、申込番号で探してください。</td></tr>';
    };
    const drawAtt = () => {
      const { ev } = state(); const card = document.getElementById('att-card');
      if (ev === 'ma-open') {
        card.innerHTML = `<div class="card__hd"><h2 id="h-att">開催後の集計</h2></div><div class="card__bd"><dl class="dl">
          <dt>申込</dt><dd>${P1.length}件（キャンセル ${count(P1, 'app', 'cancel')}）</dd><dt>出席</dt><dd><b>${count(P1, 'attend', 'present')}名</b>（出席率 ${Math.round(count(P1, 'attend', 'present') / count(P1, 'app', 'ok') * 100)}%）</dd><dt>欠席</dt><dd>${count(P1, 'attend', 'absent')}名</dd></dl>
          <p class="fld__help">出席した方・欠席した方を宛先にして、メール配信からお礼や資料のご案内を送れます。</p></div>`;
        return;
      }
      const rows = P2.filter((p) => p.app === 'ok' && p.pay === 'paid').slice(0, 8);
      card.innerHTML = `<div class="card__hd"><h2 id="h-att">回ごとの出席</h2><p>全5回の出席を一覧で確認します</p></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>氏名</th>${[1, 2, 3, 4, 5].map((n) => `<th class="att">第${n}回</th>`).join('')}</tr></thead><tbody>
        ${rows.map((p) => `<tr><td class="t-nw">${esc(p.name)}</td>${p.sessions.map((v, i) => `<td class="att">${v === 'present' ? '<b class="y" aria-label="出席">○</b>' : v === 'absent' ? '<b class="n" aria-label="欠席">×</b>' : `<b class="f" aria-label="第${i + 1}回は未開催">－</b>`}</td>`).join('')}</tr>`).join('')}
        </tbody></table></div><p class="pager"><span>○ 出席　× 欠席　－ 未開催</span><span>${P2.filter((p) => p.app === 'ok' && p.pay === 'paid').length}名中 8名を表示</span></p>`;
    };
    const all = () => { drawSum(); drawRoster(); drawAtt(); };
    document.getElementById('ses').addEventListener('change', (e) => { key = e.target.value; all(); });
    document.getElementById('cq').addEventListener('input', drawRoster);
    main.addEventListener('click', (e) => {
      const fb = e.target.closest('[data-cf]');
      if (fb) { cf = fb.dataset.cf; document.querySelectorAll('[data-cf]').forEach((b) => b.setAttribute('aria-pressed', String(b === fb))); drawRoster(); return; }
      const b = e.target.closest('[data-ci]'); if (!b) return;
      const { ev, n } = state(); const p = (ev === 'ma-open' ? P1 : P2).find((x) => x.id === b.dataset.ci);
      const now = '13:58';
      if (ev === 'ma-open') { const on = p.attend !== 'present'; p.attend = on ? 'present' : 'absent'; p.inAt = on ? now : ''; toast(on ? `${p.name} 様を受付しました` : `${p.name} 様の受付を取り消しました`); }
      else { const on = p.sessions[n - 1] !== 'present'; p.sessions[n - 1] = on ? 'present' : 'future'; p['at' + n] = on ? now : ''; toast(on ? `${p.name} 様を第${n}回の出席にしました` : `${p.name} 様の第${n}回の受付を取り消しました`); }
      drawSum(); drawRoster(); drawAtt();
      document.querySelector(`[data-ci="${p.id}"]`)?.focus();
    });
    document.getElementById('csv').addEventListener('click', () => toast('出席の一覧をCSV出力しました'));
    all();
  };


  /* =========================================================
     請求書の作成（検討案）：申込フォームの会社名・氏名から宛名を自動で入れる
     カンプ：PDFの作成・メールの送付は行わない。表示は見本
     ========================================================= */
  const invoicePage = () => {
    // ?id=RC-xxxx（1人分）／?ids=RC-xxxx,RC-yyyy（まとめて作成：一覧で選んだ方・請求書がまだの方）
    const ids = (qs.get('ids') || qs.get('id') || '').split(',').filter(Boolean);
    let T = ids.map((id) => P2.find((x) => x.id === id)).filter(Boolean);
    if (!T.length) T = [P2.find((x) => x.method === 'invoice' && x.app === 'ok') || P2[1]];
    const multi = T.length > 1;
    const EDIT = {};
    let ci = 0;
    const render = () => {
    const p = T[ci];
    const e = evById(p.ev);
    const fee = e.fee > 0 ? e.fee.toLocaleString() : 'XX,XXX';
    const tax = e.fee > 0 ? Math.floor(e.fee / 11).toLocaleString() : 'X,XXX';
    const b0 = billOf(p);
    const init = () => ({ to: b0.to, sub: b0.sub, hon: b0.sub ? '様' : b0.hon, mail: p.email.replace('***', 'sample') });
    let b = EDIT[p.id] || init();
    const no = p.invNo || `INV-2027-${p.id.slice(-4)}`;
    const af = (t) => `<span class="af" data-af>${t}</span>`;
    const bOf = (x) => { const d = billOf(x); const v = EDIT[x.id] || { to: d.to, sub: d.sub, hon: d.sub ? '様' : d.hon }; return `${esc(v.to)}${v.sub ? `　${esc(v.sub)} 様` : ` ${esc(v.hon)}`}`; };
    main.innerHTML = `${head(multi ? `請求書の作成（${T.length}件）` : '請求書の作成', '', `<a href="applicants.html?ev=${p.ev}${multi ? '' : `&open=${p.id}`}">申込者・決済</a> ／ ${multi ? 'まとめて作成' : `${esc(p.name)} ／ 請求書`}`)}
      <p class="note">請求書払い（ご要望をもとにした検討案）の画面です。宛名・品目・金額は、お申し込みの内容から自動で入ります。</p>
      ${+qs.get('skip') > 0 ? `<p class="note note--warn" style="margin-top:1rem">選択した方のうち、カード決済・キャンセルの${+qs.get('skip')}名は請求書の対象ではないため除きました。</p>` : ''}
      ${multi ? `<section class="card inv-list" aria-labelledby="h-list">
        <div class="card__hd"><div><h2 id="h-list">作成する請求書（${T.length}件）</h2><p>1件ずつ宛名を確認できます。確認が済んだら、下の「${T.length}件のPDFをまとめて作成」を押します</p></div></div>
        <ol class="inv-list__l">${T.map((x, i) => `<li><button type="button" class="inv-list__b${i === ci ? ' is-on' : ''}" data-ci="${i}"${i === ci ? ' aria-current="true"' : ''}><span class="num">${i + 1}</span><b>${bOf(x)}</b><small>${x.id}・${esc(x.name)}</small>${lb(INV[x.inv || 'none'])}${EDIT[x.id] ? '<em>宛名を直しました</em>' : ''}</button></li>`).join('')}</ol>
      </section>` : ''}
      <div class="grid inv-grid" style="margin-top:2.4rem">
        <section class="card" aria-labelledby="h-sheet">
          <div class="card__hd"><div><h2 id="h-sheet">請求書のプレビュー</h2><p>この内容でPDFを作ります</p></div>
            <label class="tbd-chk" style="margin:0"><input type="checkbox" id="af-on" checked>自動で入った項目に印を付ける</label></div>
          <div class="card__bd"><article class="sheet is-af" id="sheet" aria-label="請求書のプレビュー">
            <h3 class="sheet__h">請求書</h3>
            <div class="sheet__top">
              <div class="sheet__to" id="sh-to"></div>
              <dl class="sheet__meta"><dt>請求番号</dt><dd class="num">${no}</dd><dt>発行日</dt><dd>2027年5月20日</dd><dt>申込番号</dt><dd class="num">${af(p.id)}</dd></dl>
            </div>
            <div class="sheet__from"><b>ROOTCEED（ルートシード株式会社）</b><br>所在地：調整中<br>登録番号：T＋13桁（調整中）</div>
            <p class="sheet__lead">下記のとおりご請求申し上げます。</p>
            <p class="sheet__total"><span>ご請求金額（税込）</span><b>${af(`${fee}円`)}</b></p>
            <table class="sheet__tbl"><thead><tr><th>品目</th><th class="t-r">数量</th><th class="t-r">単価</th><th class="t-r">金額</th></tr></thead>
              <tbody><tr><td>${af(`${esc(e.title)}${e.titleNote ? '（仮称）' : ''} 受講料（全${e.series ? e.series.length : 1}回）`)}</td><td class="t-r">1</td><td class="t-r num">${fee}</td><td class="t-r num">${fee}</td></tr></tbody>
              <tfoot><tr><th colspan="3">合計（10%対象・税込）</th><td class="t-r num">${fee}</td></tr><tr><th colspan="3">うち消費税（10%）</th><td class="t-r num">${tax}</td></tr></tfoot></table>
            <dl class="sheet__pay"><dt>お支払い期限</dt><dd>調整中</dd><dt>振込先</dt><dd>調整中（銀行名・支店名・口座番号）</dd><dt>備考</dt><dd>振込名義の前に申込番号（${af(p.id)}）を付けてお振り込みください（案）。振込手数料のご負担は調整中です。</dd></dl>
            ${e.fee > 0 ? '' : '<p class="sheet__ft">受講料は調整中のため、金額は「XX,XXX」と表示しています。</p>'}
          </article></div>
        </section>
        <div>
          <section class="card" aria-labelledby="h-to">
            <div class="card__hd"><div><h2 id="h-to">宛名・送付先の確認</h2><p>申込内容から自動で入っています。必要なときだけ直します</p></div></div>
            <div class="card__bd" style="display:grid;gap:1.6rem">
              <div class="fld"><label for="b-to">宛名（1行目）</label><input class="inp" id="b-to"></div>
              <div class="fld"><label for="b-sub">宛名（2行目：部署名・氏名）</label><input class="inp" id="b-sub"></div>
              <div class="fld"><label for="b-hon">敬称</label><select class="inp" id="b-hon" style="max-width:16rem"><option>御中</option><option>様</option></select><p class="fld__help">2行目がある場合は、2行目に「様」を付けます。</p></div>
              <div class="fld"><label for="b-mail">送付先メールアドレス</label><input class="inp" id="b-mail" type="email"></div>
              <p class="fld__help" id="b-st"></p>
              <p><button class="btn btn--sm" type="button" id="b-reset">申込内容に戻す</button></p>
              <p class="fld__help">ここで直しても、お申し込みの内容（氏名・会社名）は変わりません。直した記録は履歴に残す想定です。</p>
            </div>
          </section>
          <section class="card" aria-labelledby="h-map">
            <div class="card__hd"><h2 id="h-map">申込フォームから自動で入る項目</h2></div>
            <div class="tbl-wrap"><table class="tbl"><thead><tr><th>申込フォーム</th><th>請求書</th></tr></thead><tbody>
              <tr><td>会社名・団体名</td><td>宛名の1行目（＋御中）</td></tr>
              <tr><td>氏名</td><td>宛名の2行目（＋様）<span class="t-sub">会社名がない場合は1行目</span></td></tr>
              <tr><td>別の宛名（入力した場合）</td><td>宛名（申込フォームの値より優先）</td></tr>
              <tr><td>請求書の送付先メール</td><td>送付先<span class="t-sub">空欄の場合は申込のメールアドレス</span></td></tr>
              <tr><td>開催名・申込方法</td><td>品目</td></tr>
              <tr><td>受講料（開催情報）</td><td>金額・消費税</td></tr>
              <tr><td>申込番号</td><td>備考（振込名義の照合用）</td></tr>
            </tbody></table></div>
          </section>
          <section class="card" aria-labelledby="h-how">
            <div class="card__hd"><h2 id="h-how">請求書を作る場所（検討中）</h2></div>
            <div class="card__bd"><ul class="tl">
              <li><time>A案</time>この管理画面で作成し、PDFをメールで送る（この画面の形）</li>
              <li><time>B案</time>御社で使っている会計ソフト・請求書サービスに、申込の内容（宛名・金額など）をCSVまたは連携で渡し、そちらで作成・送付する<span class="t-sub">申込者・決済の画面の「会計ソフト用のCSV」から出力する形</span></li>
            </ul><p class="fld__help" style="margin-top:1.2rem">どちらの案でも、宛名にはお申し込みの会社名・氏名を使います。B案の場合、お使いのサービス名と、取り込める形式を確認させてください。</p></div>
          </section>
        </div>
      </div>
      <div class="sticky-acts"><p class="sticky-acts__st" id="inv-st"></p><div class="sticky-acts__btns">
        <a class="btn" href="applicants.html?ev=${p.ev}${multi ? '' : `&open=${p.id}`}">${multi ? '申込者・決済に戻る' : '申込者の詳細に戻る'}</a>
        ${multi && ci < T.length - 1 ? '<button class="btn" type="button" id="inv-next">次の請求書を確認</button>' : ''}
        <button class="btn" type="button" id="inv-make">${multi ? `${T.length}件のPDFをまとめて作成` : 'PDFを作成する'}</button>
        <button class="btn btn--pri" type="button" id="inv-send">${multi ? `${T.length}件をまとめて送付` : 'メールで送付する'}</button>
      </div></div>`;
    const $ = (id) => document.getElementById(id);
    const drawTo = () => {
      const edited = b.to !== b0.to || b.sub !== b0.sub;
      $('sh-to').innerHTML = `<p class="sheet__to1">${af(esc(b.to) || '（宛名なし）')}${b.sub ? '' : ` <small>${esc(b.hon)}</small>`}</p>${b.sub ? `<p class="sheet__to2">${af(esc(b.sub))} <small>様</small></p>` : ''}<p class="sheet__to3">送付先：${af(esc(b.mail))}</p>`;
      $('b-st').textContent = edited ? '申込内容から直しています' : '申込内容のとおりです（自動入力）';
      $('inv-st').textContent = multi ? `${ci + 1}件目／${T.length}件　請求書の状態：${INV[p.inv || 'none'][0]}` : `請求書の状態：${INV[p.inv || 'none'][0]}`;
    };
    const fillForm = () => { $('b-to').value = b.to; $('b-sub').value = b.sub; $('b-hon').value = b.hon; $('b-mail').value = b.mail; };
    ['b-to', 'b-sub', 'b-hon', 'b-mail'].forEach((id) => $(id).addEventListener('input', () => { b = { to: $('b-to').value.trim(), sub: $('b-sub').value.trim(), hon: $('b-hon').value, mail: $('b-mail').value.trim() }; EDIT[p.id] = b; drawTo(); }));
    $('b-reset').addEventListener('click', () => { b = init(); delete EDIT[p.id]; fillForm(); drawTo(); toast('申込内容の宛名に戻しました'); });
    main.querySelectorAll('[data-ci]').forEach((x) => x.addEventListener('click', () => { ci = +x.dataset.ci; render(); }));
    $('inv-next')?.addEventListener('click', () => { ci++; render(); document.getElementById('h-list')?.scrollIntoView({ block: 'start' }); });
    $('af-on').addEventListener('change', (ev2) => $('sheet').classList.toggle('is-af', ev2.target.checked));
    $('inv-make').addEventListener('click', async () => {
      if (multi) {
        if (await confirmDlg({ title: `請求書のPDFを${T.length}件作成しますか`, ok: `${T.length}件を作成する`, body: `<p>次の宛名で、請求書のPDFを作成します。</p><ul>${T.map((x) => `<li>${bOf(x)}</li>`).join('')}</ul><p class="note">作成した請求書は「作成済み（未送付）」になります。送付は「まとめて送付」で行います。</p>` })) { T.forEach((x) => { if (x.inv === 'none') x.inv = 'made'; }); render(); toast(`請求書を${T.length}件作成しました`); }
        return;
      }
      if (await confirmDlg({ title: '請求書のPDFを作成しますか', ok: '作成する', body: `<p>宛名「${esc(b.to)}${b.sub ? `　${esc(b.sub)} 様` : ` ${esc(b.hon)}`}」で、請求書 ${no} を作成します。</p>` })) { if (p.inv === 'none') p.inv = 'made'; drawTo(); toast('請求書を作成しました'); }
    });
    $('inv-send').addEventListener('click', async () => {
      if (multi) {
        if (await confirmDlg({ title: `請求書を${T.length}件メールで送付しますか`, ok: `${T.length}件を送付する`, body: `<p>それぞれの送付先メールアドレスに、請求書（PDF）を送ります。</p><ul>${T.map((x) => `<li>${bOf(x)}</li>`).join('')}</ul><p class="note">送付後、請求書の状態が「送付済み」になります。</p>` })) { T.forEach((x) => { x.inv = 'sent'; }); render(); toast(`請求書を${T.length}件送付しました`); }
        return;
      }
      if (await confirmDlg({ title: '請求書をメールで送付しますか', ok: '送付する', body: `<p><b>${esc(b.mail)}</b> に、請求書 ${no}（PDF）を送ります。</p><ul><li>件名：【ROOTCEED】ご請求書の送付（${esc(e.title)}）</li><li>送付後、請求書の状態が「送付済み」になります</li></ul>` })) { p.inv = 'sent'; drawTo(); toast('請求書を送付しました'); }
    });
    fillForm(); drawTo();
    if (render.n++) bindMenu(); // 描き直したときは、メニューのボタンをつなぎ直す
    };
    render.n = 0;
    render();
  };

  ({ dash, events, edit, applicants, mail, checkin, invoice: invoicePage })[page]?.();
  bindMenu();
  main.addEventListener('click', (e) => { const b = e.target.closest('[data-toast]'); if (b) toast(b.dataset.toast); });
  document.addEventListener('click', (e) => { if (side.classList.contains('is-open') && !side.contains(e.target) && !e.target.closest('#menu-btn')) { side.classList.remove('is-open'); document.getElementById('menu-btn')?.setAttribute('aria-expanded', 'false'); } });
  document.title = `${({ dash: '概要', events: `${RS.SEC}一覧`, edit: qs.get('id') ? '開催情報の編集' : '新規登録', applicants: '申込者・決済', mail: 'メール配信', checkin: '当日受付・集計', invoice: '請求書の作成' })[page]}｜管理画面｜ROOTCEED`;
})();
