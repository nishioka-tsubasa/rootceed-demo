/* セミナー・イベント詳細（v4）　detail.html?id=ma-open｜shigyo-ma
   - 単発のセミナー：パネルディスカッションの内容、対象、登壇者、主催・協力、開催概要
   - 全5回の勉強会：講座の趣旨、対象、全5回のカリキュラム（各回の日程・形式）、申込方法・お支払い、講師、主催、注意事項
   - 未確定の項目は「調整中」と表示し、仮の情報を確定した情報として見せない
   - PC：右に申込カードを固定／SP：開催概要の下に申込ボタン、読み進めると画面下に申込バー（v3 と同じ）
   - ?state=open|few|soon|full|closed|ended で受付状況、?unit=each で「回ごとの申込」の表示を確認できる */
(() => {
  const { esc, icon } = RS;
  const qs = new URLSearchParams(location.search);
  const id = qs.get('id') || 'ma-open';
  const s = RS.byId(id);
  const main = document.getElementById('main');
  if (!s) {
    main.innerHTML = `<div class="wrap"><div class="nores" style="margin:8rem 0"><p class="nores__t">お探しのページは見つかりませんでした</p><p>掲載が終了したか、URLが変わった可能性があります。</p><div class="nores__acts"><a class="btn btn--line" href="list.html">${RS.SEC}一覧へ</a></div></div></div>`;
    return;
  }
  const course = s.kind === 'course';
  const unit = qs.get('unit') === 'each' ? 'each' : (s.applyUnit || 'bundle');
  const st = RS.status(s);
  const can = RS.canApply(st);
  const p = RS.dateParts(s);
  const u = RS.unit(s);
  const rem = RS.remaining(s);
  const pic = RS.pic(s);
  const paid = RS.isPaid(s);
  const keep = (qs.has('many') ? '&many' : '') + (qs.get('state') ? `&state=${qs.get('state')}` : '') + (qs.get('unit') ? `&unit=${qs.get('unit')}` : '');
  const applyHref = `apply.html?id=${s.id}${keep}`;
  const T = (k) => (RS.isTbd(s, k) ? RS.TBD : '');
  const kindWord = RS.kindWord(s);
  document.title = `${s.title}｜${RS.SEC}｜ROOTCEED`;

  /* ---------- 表示用の文言 ---------- */
  const venueText = !s.format ? '会場で開催するか、オンラインで開催するかを調整中です' : s.format === 'online' ? 'オンライン（Zoom）' : s.format === 'hybrid' ? `${s.venue}／オンライン（Zoom）` : s.venue;
  const feeBig = !paid ? '無料' : s.fee > 0 ? `<span class="num">${s.fee.toLocaleString('ja-JP')}</span>円` : '有料';
  const feeSmall = !paid ? '事前のお申し込みが必要です' : s.fee > 0 ? (s.feeNote || '税込') : `金額は調整中です。${course ? `全${s.series.length}回分をまとめてお支払いいただく形を予定しています。` : ''}`;
  const seatBig = st === 'full' ? '満席' : s.capacity == null ? '調整中' : can && rem != null ? `残り<span class="num">${rem}</span>${RS.seatWord(s)}` : `${s.capacity}${u}`;
  const deadlineBig = RS.fmtDeadline(s.deadline).replace(/（.）.*/, '');
  const deadlineSm = RS.isTbd(s, 'deadline') ? '仮の日付です。受付開始時に確定します。' : `${RS.fmtDeadline(s.deadline)}まで`;
  const whenText = course ? `${RS.fmtDate(s)} 開始・全${s.series.length}回` : `${RS.fmtDate(s)}　${RS.fmtTime(s)}`;
  const pct = s.capacity ? Math.min(100, Math.round((s.booked / s.capacity) * 100)) : 0;

  const closedMsg = {
    full: ['満席のため、受付を終了しました', `定員に達しました。次回の開催は、${RS.SEC}一覧でお知らせします。`],
    closed: ['受付を終了しました', `申込期限（${RS.fmtDeadline(s.deadline)}）を過ぎたため、お申し込みを締め切りました。`],
    ended: [`この${kindWord}は終了しました`, `次回の開催は、${RS.SEC}一覧でお知らせします。`],
    soon: [RS.isTbd(s, 'opensAt') ? `受付開始は${RS.fmtDeadline(s.opensAt).replace(/（.）.*/, '')}頃の予定です` : `${RS.fmtDeadline(s.opensAt)}から受付を開始します`,
      paid ? '受付開始日・受講料・お支払い方法は、決まり次第このページでお知らせします。' : '受付開始日から、このページでお申し込みいただけます。'],
    cancelled: [`この${kindWord}は中止になりました`, 'お申し込みの方には、メールでご連絡しています。'],
  }[st];
  const ctaLabel = course ? (unit === 'each' ? '受講する回を選んで申し込む' : `全${s.series.length}回まとめて申し込む`) : `この${kindWord}に申し込む`;
  const ctaBtn = () => `<a class="btn btn--primary btn--wide btn--lg" href="${applyHref}">${ctaLabel}${icon.arrow}</a>`;
  const ctaHelp = paid
    ? { card: '入力は3分ほどです。確認画面の後、決済サービス（Stripe）の画面でお支払いいただきます。お支払いの確認後に受講が確定します。',
      invoice: '入力は3分ほどです。お申し込みの後、請求書をメールでお送りします。お振り込みの確認後に受講が確定します。',
      both: '入力は3分ほどです。お支払いは、クレジットカードと請求書（銀行振込）から選べます。お支払いの確認後に受講が確定します。' }[RS.METHOD]
    : '入力は3分ほどで終わります。お申し込みの後、受付完了のメールをお送りします。';
  const closedBox = () => (closedMsg
    ? `<div class="closed-box"><b>${RS.statusTag(st)}</b><p><strong>${closedMsg[0]}</strong><br>${closedMsg[1]}</p><a class="txtlink" href="list.html"><span>開催予定を見る</span>${icon.arrow}</a></div>` : '');

  /* ---------- 本文の各節 ---------- */
  let no = 0;
  const sec = (key, title, body) => `
          <section class="ds" aria-labelledby="h-${key}" data-reveal>
            <h2 class="ds__h2" id="h-${key}"><span class="num">${String(++no).padStart(2, '0')}</span>${title}</h2>
            ${body}
          </section>`;
  const targets = s.targetList && s.targetList.length ? s.targetList : [s.target];
  const notes = [...(s.notes || []), ...RS.COMMON_NOTES.filter((t) => !(course && /キャンセル/.test(t)))];

  const about = () => sec('about', esc(s.learnLabel || (course ? 'この勉強会のねらい' : s.kind === 'event' ? 'このイベントの内容' : 'このセミナーで分かること')), `
            ${s.learn && s.learn.length ? `<ol class="lrn">${s.learn.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}
            ${s.learnNote ? `<p class="lrn-note">${esc(s.learnNote)}</p>` : ''}
            <p class="ds__lead ds__lead--after">${esc(s.lead)}</p>
            ${s.body && s.body.length ? `<div class="ds__body">${s.body.map((t) => `<p>${esc(t)}</p>`).join('')}</div>` : ''}`);
  const target = () => sec('target', 'このような方に', `<div class="panel"><ul class="chk">${targets.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`);

  // 単発：登壇者（パネルディスカッション）
  const panel = () => (s.panel ? sec('panel', '登壇者', `
            <p class="ds__note">パネルディスカッションの形で、次の立場の方に登壇していただく予定です。お名前・ご経歴は、ご本人の確認を得たうえで掲載します。</p>
            <ul class="pnl">${s.panel.map((x) => `
              <li class="pnl__i">
                <span class="pnl__ph" aria-hidden="true"><svg viewBox="0 0 40 40"><circle cx="20" cy="15" r="7" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M7 36c1.6-8 6.6-12 13-12s11.4 4 13 12" fill="none" stroke="currentColor" stroke-width="1.4"/></svg></span>
                <span class="pnl__role">${esc(x.role)}</span>
                <span class="pnl__who">${esc(x.who)}</span>
                <span class="pnl__st"><span class="tbd tbd--plain">${esc(x.note)}</span></span>
              </li>`).join('')}
            </ul>`) : '');

  // 連続講座：全5回のカリキュラム
  const series = () => sec('series', `全${s.series.length}回のカリキュラム`, `
            <div class="crs__hd">
              <p>各回の日程・形式・テーマは調整中です。下のテーマは、講座の流れを示すための<b>仮のテーマ案</b>で、確定後に差し替えます。</p>
              <dl class="crs__sum"><div><dt>開始</dt><dd>${RS.fmtDate(s)}</dd></div><div><dt>回数</dt><dd>全${s.series.length}回</dd></div><div><dt>形式</dt><dd>${RS.formatText(s)}</dd></div></dl>
            </div>
            <ol class="crs">${s.series.map((x) => `
              <li class="crs__i${x.no === 1 ? ' is-first' : ''}">
                <p class="crs__no"><span>第</span><b class="num">${x.no}</b><span>回</span></p>
                <div class="crs__body">
                  <p class="crs__when">${esc(x.when)}${/調整中/.test(x.when) ? '' : '<span class="tbd">日付は調整中</span>'}</p>
                  <p class="crs__t">${esc(x.theme)}<span class="crs__tag">テーマ案</span></p>
                  <p class="crs__meta"><span>${icon.clock}時間：調整中</span><span>${s.format ? RS.formatLabel(s) : `${icon.venue}形式：調整中`}</span></p>
                </div>
                ${unit === 'each' && can ? `<a class="btn btn--line crs__btn" href="${applyHref}&session=${x.no}">第${x.no}回に申し込む</a>` : ''}
              </li>`).join('')}
            </ol>
            ${s.termNote ? `<p class="crs__note">今回は${esc(s.term)}として開催する予定です。${esc(s.termNote)}。</p>` : ''}`);

  // 連続講座：申込方法・お支払い
  const howto = () => sec('apply', 'お申し込みとお支払い', `
            <div class="unit">
              <div class="unit__o${unit === 'bundle' ? ' is-on' : ''}"><p class="unit__lb">基本の候補${unit === 'bundle' ? '<span class="unit__now">このページの表示</span>' : ''}</p><p class="unit__t">全${s.series.length}回まとめてのお申し込み</p><p class="unit__d">1回のお申し込みで、全${s.series.length}回の受講を申し込みます。受講料も全${s.series.length}回分をまとめてお支払いいただきます。</p></div>
              <div class="unit__o${unit === 'each' ? ' is-on' : ''}"><p class="unit__lb">対応するか調整中${unit === 'each' ? '<span class="unit__now">このページの表示</span>' : ''}</p><p class="unit__t">回ごとのお申し込み</p><p class="unit__d">受講したい回を選んで申し込みます。受講料は回ごとにお支払いいただきます。</p></div>
            </div>
            <ol class="pflow${RS.METHOD === 'both' ? ' pflow--4' : ''}">
              <li><b>申込内容の入力・確認</b><span>お名前・連絡先を入力し、内容を確認します。</span></li>
              ${RS.METHOD !== 'invoice' ? `<li><b>オンライン決済${RS.METHOD === 'both' ? '（カードの場合）' : ''}</b><span>決済サービス（Stripe）の画面で、クレジットカードでお支払いいただきます。カード番号は当サイトには保存しません。</span></li>` : ''}
              ${RS.METHOD !== 'card' ? `<li><b>請求書払い${RS.METHOD === 'both' ? '（請求書の場合）' : ''}</b><span>請求書をメールでお送りします。宛名は、お申し込みの会社名・氏名から自動で入ります。銀行振込でお支払いください。</span></li>` : ''}
              <li><b>受講の確定</b><span>${RS.METHOD === 'invoice' ? 'お振り込み' : 'お支払い'}を確認した時点で受講が確定し、確認のメールをお送りします。</span></li>
            </ol>
            <p class="ds__note">お支払いが完了しなかった場合、お申し込みは「お支払い待ち」のままになり、受講は確定しません。お支払いの手続きをやり直す方法を、画面とメールでご案内します。領収書の発行方法、キャンセル・返金の条件は、受付開始までにお知らせします。</p>`);

  const speakers = () => sec('spk', '講師', `
            <div class="spk">
              <div class="spk__ph" aria-hidden="true">講師写真<br>（確定後）</div>
              <div>
                <p class="spk__role">各回のテーマに応じて、M&amp;Aの実務に携わる専門家が担当する予定です</p>
                <p class="spk__name">講師は確定後に掲載します <span class="tag-dummy">調整中</span></p>
                <p class="spk__note">プロフィール・経歴は、ご本人の確認を得たうえで掲載します。</p>
              </div>
            </div>`);

  const org = () => sec('org', course ? '主催' : '主催・協力', `
            <dl class="vt vt--org">
              <div><dt>主催</dt><dd>${esc(s.organizer)}<small>${esc(s.organizerNote || '')}</small></dd></div>
              ${s.partners ? `<div><dt>協力</dt><dd>${esc(s.partners)}<small>協力いただく専門家・団体は、確定後に掲載します。</small></dd></div>` : ''}
            </dl>`);

  const overview = () => sec('venue', '開催概要', `
            <dl class="vt">
              <div><dt>開催日${course ? '' : '時'}</dt><dd>${whenText}${course ? `${RS.TBD}<small>各回の日程は、上の「全${s.series.length}回のカリキュラム」をご覧ください。</small>` : (s.start ? '' : `${RS.TBD}<small>開始・終了の時刻は、確定後に掲載します。</small>`)}</dd></div>
              <div><dt>開催形式</dt><dd>${RS.formatText(s)}${s.format ? '' : '<small>会場で開催するか、オンラインでも参加できるようにするかを調整中です。</small>'}</dd></div>
              <div><dt>会場</dt><dd>${s.venue ? esc(s.venue) : '未定'}${T('venue')}<small>所在地・地図は、会場の確定後に掲載します。</small></dd></div>
              <div><dt>対象</dt><dd>${esc(s.target)}</dd></div>
              <div><dt>${course ? '受講料' : '参加費'}</dt><dd>${RS.fmtFee(s)}${paid ? `<small>${RS.payLine()}でのお支払いを予定しています。</small>` : ''}</dd></div>
              <div><dt>定員</dt><dd>${s.capacity ? `${s.capacity}${u}（先着順）` : '未定'}${T('capacity')}</dd></div>
              ${course ? `<div><dt>申込方法</dt><dd>${unit === 'each' ? '回ごとのお申し込み' : `全${s.series.length}回まとめてのお申し込み（基本の候補）`}${T('unit')}</dd></div>` : ''}
              <div><dt>受付期間</dt><dd>${RS.fmtDeadline(s.opensAt).replace(/（.）.*/, '')}〜${RS.fmtDeadline(s.deadline).replace(/（.）.*/, '')}（予定）${T('deadline')}<small>定員に達した場合は、期限の前に受付を終了します。</small></dd></div>
              <div><dt>主催</dt><dd>${esc(s.organizer)}</dd></div>
            </dl>`);
  const noteSec = () => sec('notes', 'ご参加にあたって', `<ul class="nts">${notes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`);

  const sections = (course
    ? [about, target, series, howto, speakers, overview, noteSec]
    : [about, target, panel, org, overview, noteSec]).map((f) => f()).join('');

  const related = RS.all().filter((x) => x.id !== s.id && RS.isUpcoming(x)).slice(0, 3);

  main.innerHTML = `
  <div class="dh dh--${course ? 'course' : 'seminar'}">
    <div class="wrap">
      <nav class="bc" aria-label="現在の位置"><ol><li><a href="#" data-dummy="トップページ">トップ</a></li><li><a href="list.html">セミナー・イベント</a></li><li><span aria-current="page">${esc(s.title)}</span></li></ol></nav>
      <div class="dh__grid">
        <header class="dh__text">
          <p class="ev__kind">${RS.kindTag(s)}${RS.feeTag(s)}${s.sample ? '<span class="tag-sample">表示確認用</span>' : ''}</p>
          <p class="ev__status">${RS.statusTag(st)}${can && rem != null ? `<span class="seat${st === 'few' ? ' seat--few' : ''}">残り${rem}${RS.seatWord(s)}</span>` : ''}<span class="cat">${esc(s.category)}</span></p>
          <h1 class="dh__h1">${esc(s.title)}${s.titleNote ? `<small class="dh__tn">（${esc(s.titleNote)}）</small>` : ''}</h1>
          ${s.sub ? `<p class="dh__sub">${esc(s.sub)}</p>` : ''}
          ${course
            ? `<p class="when when--course"><span class="when__y">${p.y}年</span><span class="when__d num">${p.m}<small>月</small></span><span class="when__dow">頃 開始</span><span class="when__t">全<b class="num">${s.series.length}</b>回・各回の日程は調整中</span></p>`
            : `<p class="when"><span class="when__y">${p.y}年</span><span class="when__d num">${p.m}.${p.d}</span><span class="when__dow">${p.dow}曜日</span><span class="when__t">${icon.clock}${RS.fmtTime(s)}</span></p>`}
        </header>
        <figure class="dh__fig">
          <div class="pic pic--lg" style="--pos:${pic.pos}"><img src="${pic.src}" alt="" width="${pic.w}" height="${pic.h}" fetchpriority="high"></div>
          <figcaption class="dh__cap">${RS.picCap()}</figcaption>
          <span class="dh__deco" aria-hidden="true"></span>
        </figure>
      </div>

      <dl class="kf" id="kf">
        <div><dt>${s.format ? icon[s.format] : icon.venue}形式・会場</dt><dd><span class="kf__big">${RS.formatText(s)}</span><span class="kf__sm">${esc(venueText)}</span></dd></div>
        <div><dt>${icon.yen}${course ? '受講料' : '参加費'}</dt><dd><span class="kf__big">${feeBig}</span><span class="kf__sm">${esc(feeSmall)}</span></dd></div>
        <div><dt>${icon.seat}定員</dt><dd><span class="kf__big">${seatBig}</span><span class="kf__sm">${s.capacity ? `定員${s.capacity}${u}・先着順` : '会場の確定後に決めます'}</span>${s.capacity && (can || st === 'full') ? `<span class="meter${st === 'few' ? ' is-few' : ''}${st === 'full' ? ' is-zero' : ''}" aria-hidden="true"><i style="width:${pct}%"></i></span>` : ''}</dd></div>
        <div><dt>${icon.flag}申込期限</dt><dd><span class="kf__big">${deadlineBig}${RS.isTbd(s, 'deadline') ? '<small class="kf__opt">（予定）</small>' : ''}</span><span class="kf__sm">${deadlineSm}</span></dd></div>
      </dl>
      <div class="kf-cta" id="kf-cta">${can ? `${ctaBtn()}<p class="ap__help">${ctaHelp}</p>` : closedBox()}</div>

      <div class="dl">
        <div class="dl__main">${sections}
        </div>

        <aside class="dl__side" aria-label="お申し込み">
          <div class="ap">
            <p class="ap__top">${RS.statusTag(st)}${RS.feeTag(s)}${RS.kindTag(s)}</p>
            <p class="ap__lb">お申し込みの前にご確認ください</p>
            <dl class="ap__rows">
              ${course
                ? `<div><dt>日程</dt><dd><span class="big num">${p.m}月</span>頃 開始<small>全${s.series.length}回・各回の日程は調整中</small></dd></div>
                   <div><dt>申込方法</dt><dd>${unit === 'each' ? '回ごと' : `全${s.series.length}回まとめて`}<small>${unit === 'each' ? '回ごとの申込に対応するかは調整中' : '基本の候補（回ごとの申込は調整中）'}</small></dd></div>`
                : `<div><dt>日時</dt><dd><span class="big num">${p.m}.${p.d}</span>（${p.dow}）<small>${p.y}年　${RS.fmtTime(s)}</small></dd></div>`}
              <div><dt>形式</dt><dd>${RS.formatText(s)}</dd></div>
              <div><dt>${course ? '受講料' : '参加費'}</dt><dd><b>${RS.fmtFee(s)}</b>${paid ? `<small>${RS.payLine()}</small>` : ''}</dd></div>
              <div><dt>定員</dt><dd>${st === 'full' ? '満席' : s.capacity == null ? '調整中' : can ? `残り${rem}${RS.seatWord(s)}<small>定員${s.capacity}${u}</small>` : `${s.capacity}${u}`}</dd></div>
              <div><dt>申込期限</dt><dd>${RS.fmtDeadline(s.deadline)}${RS.isTbd(s, 'deadline') ? '<small>予定（受付開始時に確定）</small>' : ''}</dd></div>
            </dl>
            ${can ? `<div class="ap__btn">${ctaBtn()}</div><p class="ap__help">${ctaHelp}</p>` : closedBox()}
            <p class="ap__sub"><a class="btn btn--ghost" href="#" data-dummy="お問い合わせ">内容についてのお問い合わせ</a></p>
          </div>
        </aside>
      </div>

      <section class="dcta" id="dcta" aria-labelledby="dcta-h" data-reveal>
        <div>
          <p class="dcta__t">${can ? 'お申し込み' : RS.STATUS_LABEL[st]}</p>
          <p class="dcta__h" id="dcta-h">${esc(s.title)}</p>
          <p class="dcta__m"><span><b>${course ? `${RS.fmtDate(s)} 開始・全${s.series.length}回` : RS.fmtDate(s)}</b></span><span>${RS.formatText(s)}</span><span>${course ? '受講料' : '参加費'} <b>${RS.fmtFee(s)}</b></span>${can ? `<span>申込期限 <b>${RS.fmtDeadline(s.deadline)}</b></span>` : ''}</p>
        </div>
        ${can ? `<a class="btn btn--primary btn--lg" href="${applyHref}">${ctaLabel}${icon.arrow}</a>` : `<p class="dcta__closed">${closedMsg ? closedMsg[1] : ''}</p>`}
      </section>
    </div>
  </div>

  ${related.length ? `
  <section class="rel" aria-labelledby="h-rel">
    <div class="wrap">
      <div class="sec__hd">
        <div><p class="eb">Next</p><h2 class="sec__h2" id="h-rel">ほかの開催予定</h2></div>
        <a class="txtlink" href="list.html"><span>セミナー・イベント一覧へ</span>${icon.arrow}</a>
      </div>
      <div class="rel__list">${related.map((r) => {
        const rs = RS.status(r), rp = RS.dateParts(r), rpic = RS.pic(r);
        return `<article class="rc${rs === 'full' || rs === 'closed' ? ' is-muted' : ''}" data-reveal>
          <figure class="rc__img pic" style="--pos:${rpic.pos}"><img src="${rpic.src}" alt="" width="${rpic.w}" height="${rpic.h}" loading="lazy"></figure>
          <div>
            <p class="rc__meta"><span class="num">${r.dateApprox ? `${rp.m}月` : `${rp.m}.${rp.d}`}</span><span>${r.dateApprox ? '頃 開始' : `${rp.dow}曜日`}</span>${RS.statusTag(rs)}</p>
            <h3 class="rc__t"><a href="detail.html?id=${r.id}${r.sample ? '&many' : ''}">${esc(r.title)}</a></h3>
            <p class="cat">${RS.kindLabel(r)}・${RS.isPaid(r) ? '有料' : '無料'}</p>
            <p aria-hidden="true"><span class="more"><span>詳細を見る</span>${icon.arrow}</span></p>
          </div>
        </article>`;
      }).join('')}</div>
    </div>
  </section>` : '<div style="height:12rem" aria-hidden="true"></div>'}

  ${can ? `
  <div class="sbar" id="sbar" aria-hidden="true">
    <p class="sbar__info"><b>${course ? `${p.m}月頃開始・全${s.series.length}回` : `${p.m}月${p.d}日（${p.dow}）`}</b><span>${paid ? '有料' : '無料'}・締切 ${(() => { const d = new Date(s.deadline); return `${d.getMonth() + 1}/${d.getDate()}`; })()}${RS.isTbd(s, 'deadline') ? '（予定）' : ''}</span></p>
    <a class="btn btn--primary" href="${applyHref}" tabindex="-1">申し込む</a>
  </div>` : ''}`;

  /* SP：申込バー（v3 と同じ。スクロールのたびに位置を測る） */
  const sbar = document.getElementById('sbar');
  if (sbar) {
    const mq = matchMedia('(max-width: 1023px)');
    const anchor = document.getElementById('kf-cta'), dcta = document.getElementById('dcta'), ft = document.getElementById('site-footer');
    let ticking = false;
    const update = () => {
      ticking = false;
      const vh = innerHeight;
      const on = mq.matches && anchor.getBoundingClientRect().bottom < 0
        && dcta.getBoundingClientRect().top > vh && ft.getBoundingClientRect().top > vh;
      if (sbar.classList.contains('is-on') !== on) {
        sbar.classList.toggle('is-on', on);
        sbar.setAttribute('aria-hidden', String(!on));
        sbar.querySelector('a').tabIndex = on ? 0 : -1;
      }
      document.documentElement.classList.toggle('has-sbar', mq.matches);
    };
    const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    update();
  }
  RS.reveal();
})();
