/* セミナー・イベント一覧（v4）
   - 掲載が2件でも成り立つよう、件数が少ないときは1件ずつ大きく組む（写真・種別・回数・参加費・対象・申込）
   - 種別（セミナー＝単発／勉強会＝連続講座）と参加費（無料／有料）を、色だけでなく文字と形で区別
   - 連続講座は全5回の並びを小さな帯で見せる
   - 件数が増えたとき（4件以上）だけ絞り込みを表示。?many で表示確認用のサンプルを足して確認できる
   - 開催予定／終了済みを分ける */
(() => {
  const { esc, icon } = RS;
  const params = new URLSearchParams(location.search);
  const all = RS.all();
  const byDate = (a, b) => (a.date + (a.start || '')).localeCompare(b.date + (b.start || ''));
  // 申し込める開催（受付中・残りわずか）を先に、日付の近い順に並べる
  const canNow = (s) => RS.canApply(RS.status(s));
  const upcoming = all.filter(RS.isUpcoming).sort((a, b) => (canNow(b) - canNow(a)) || byDate(a, b));
  const past = all.filter((s) => !RS.isUpcoming(s)).sort((a, b) => byDate(b, a));
  if (params.has('empty')) upcoming.length = 0;
  const LARGE = upcoming.length <= 3;

  /* ---------- 冒頭 ---------- */
  const hero = RS.HERO[RS.media] || RS.HERO.photo;
  const himg = document.getElementById('hero-img');
  himg.src = params.has('noimg') ? 'assets/missing.jpg' : hero.src;
  himg.alt = hero.alt;
  himg.closest('.pic').style.setProperty('--pos', hero.pos);
  document.getElementById('hero-cap').textContent = RS.picCap();
  const DECO = {
    a: '<i></i><i></i><i></i>',
    b: `<span>Seminar &amp; Study　2027</span><b>${RS.picCap()}</b>`,
    c: '<span>1回の<br>セミナーと<br>連続講座</span>',
  };
  document.getElementById('hero-deco').innerHTML = DECO[RS.theme] || '';
  document.getElementById('count-up').textContent = upcoming.length;
  document.getElementById('count-past').textContent = past.length;

  const next = upcoming.find((s) => RS.canApply(RS.status(s)));
  if (next) {
    const p = RS.dateParts(next);
    document.getElementById('next-slot').innerHTML = `
      <a class="lbar__next" href="#ev-${next.id}">
        <span class="lbar__lb">受付中でいちばん近い開催</span>
        <span class="lbar__date"><span class="num">${next.dateApprox ? `${p.m}月` : `${p.m}.${p.d}`}</span><small>${next.dateApprox ? '頃' : `${p.dow}曜日`}</small></span>
        ${icon.arrow}
      </a>`;
  }

  /* ---------- 1件の組み方 ---------- */
  const seatText = (s, st) => {
    if (!RS.canApply(st)) return '';
    const r = RS.remaining(s);
    return r == null ? '' : `<span class="seat${st === 'few' ? ' seat--few' : ''}">残り${r}${RS.seatWord(s)}</span>`;
  };
  const noticeOf = (s, st) => ({
    full: '定員に達したため、受付を終了しました。',
    closed: '申込期限を過ぎたため、受付を終了しました。',
    cancelled: 'この回は中止になりました。お申し込みの方には、メールでご連絡しています。',
    soon: s.tbd?.opensAt ? `受付開始は${RS.fmtDeadline(s.opensAt).replace(/（.）.*/, '')}頃を予定しています（調整中）。` : `${RS.fmtDeadline(s.opensAt)}から受付を開始します。`,
  })[st] || '';
  const dayHtml = (s) => {
    const p = RS.dateParts(s);
    if (s.dateApprox === 'month') return `<p class="ev__day is-approx"><span class="mo" aria-hidden="true">${p.y}年</span><span class="d" aria-hidden="true">${p.m}<small>月</small></span><span class="dow" aria-hidden="true">頃 開始</span><span class="time">日程は調整中</span><span class="vh">${p.y}年${p.m}月頃 開始予定</span></p>`;
    return `<p class="ev__day"><span class="mo" aria-hidden="true">${p.y}年 ${p.m}月</span><span class="d" aria-hidden="true">${p.d}</span><span class="dow" aria-hidden="true">${p.dow}曜日</span><span class="time">${RS.fmtTime(s)}</span><span class="vh">${RS.fmtDate(s)}</span></p>`;
  };
  const seriesStrip = (s) => (s.series ? `
        <div class="ev__series" aria-label="全${s.series.length}回の日程">
          <ol>${s.series.map((x) => `<li><b class="num">${x.no}</b><span>${esc(x.when.replace(/^\d{4}年/, '').replace('日程調整中', '調整中'))}</span></li>`).join('')}</ol>
          <p>${s.applyUnit === 'each' ? '回ごとにお申し込みいただけます' : `全${s.series.length}回まとめてのお申し込みを予定しています`}</p>
        </div>` : '');
  const row = (s) => {
    const st = RS.status(s), pic = RS.pic(s);
    const muted = st === 'full' || st === 'closed' || st === 'cancelled';
    const big = LARGE && !muted;
    const notice = noticeOf(s, st);
    const fee = RS.isPaid(s) ? `${s.fee > 0 ? `<b>${RS.fmtFee(s)}</b>（税込）` : '有料<small>金額は調整中</small>'}<small class="pay-m">${RS.PAY_SHORT[RS.payOf(s)]}</small>` : '無料';
    return `
    <article class="ev${muted ? ' is-muted' : ''}${big ? ' ev--lg' : ''} ev--${s.kind || 'seminar'}" id="ev-${s.id}" data-id="${s.id}" data-st="${st}" data-reveal>
      ${dayHtml(s)}
      <div class="ev__body">
        <p class="ev__kind">${RS.kindTag(s)}${RS.feeTag(s)}${s.sample ? '<span class="tag-sample">表示確認用</span>' : ''}</p>
        <p class="ev__status">${RS.statusTag(st)}${seatText(s, st)}<span class="cat">${esc(s.category)}</span></p>
        <h3 class="ev__title"><a href="detail.html?id=${s.id}${RS.sampleQs(s)}">${esc(s.title)}</a>${s.titleNote ? `<small class="ev__tn">（${esc(s.titleNote)}）</small>` : ''}</h3>
        ${s.sub && !muted ? `<p class="ev__sub">${esc(s.sub)}</p>` : ''}
        ${big ? seriesStrip(s) : ''}
        <dl class="facts">
          <div><dt>形式</dt><dd class="fmt">${RS.formatLabel(s)}</dd></div>
          <div><dt>参加費</dt><dd>${fee}</dd></div>
          <div><dt>対象</dt><dd>${esc(s.target)}</dd></div>
        </dl>
        ${notice ? `<p class="ev__notice">${notice}</p>` : ''}
        <p class="ev__more" aria-hidden="true">${big && RS.canApply(st) ? `<span class="btn btn--primary">詳細・お申し込み${icon.arrow}</span>` : `<span class="more"><span>${RS.canApply(st) ? '詳細・お申し込み' : '詳細を見る'}</span>${icon.arrow}</span>`}</p>
      </div>
      <figure class="ev__img pic" style="--pos:${pic.pos}"><img src="${pic.src}" alt="" width="${pic.w}" height="${pic.h}" loading="lazy"></figure>
    </article>`;
  };

  /* ---------- 開催予定（申し込める開催／それ以外） ---------- */
  const groups = [
    { key: 'open', label: '受付中', sub: 'お申し込みいただけます', items: upcoming.filter(canNow) },
    { key: 'other', label: '受付開始前・受付を終えた開催', sub: '受付開始前・満席・受付終了・中止', items: upcoming.filter((s) => !canNow(s)) },
  ].filter((g) => g.items.length);
  const upList = document.getElementById('up-list');
  const flt = document.querySelector('.flt');
  if (!upcoming.length) {
    upList.innerHTML = `<div class="nores"><p class="nores__t">現在、開催予定の${RS.SEC}はありません</p><p>次回の開催が決まりましたら、このページでお知らせします。</p></div>`;
  } else {
    upList.innerHTML = groups.map((g) => `
      <section class="mg" aria-labelledby="mg-${g.key}">
        <h3 class="mg__hd" id="mg-${g.key}"><span class="m">${g.label}</span><span class="y">${g.sub}</span><span class="n" data-n></span></h3>
        <div class="mg__list">${g.items.map(row).join('')}</div>
      </section>`).join('');
  }

  /* ---------- 絞り込み（4件以上のときだけ表示） ---------- */
  const F = {
    // 種別の絞り込みは、開催予定にある種別だけを出す（イベントがなければ「イベント」は出さない）
    kind: [['all', 'すべて'], ...[['seminar', 'セミナー（1回）'], ['course', '勉強会（連続講座）'], ['event', 'イベント']]
      .filter(([k]) => upcoming.some((s) => (s.kind || 'seminar') === k))],
    fee: [['all', 'すべて'], ['free', '無料'], ['paid', '有料']],
  };
  const state = { kind: 'all', fee: 'all' };
  const ok = (s, k, v) => v === 'all' || (k === 'kind' ? (s.kind || 'seminar') === v : (v === 'paid') === RS.isPaid(s));
  const chipHTML = (k, v, t) => `<button class="chip" type="button" data-k="${k}" data-v="${v}" aria-pressed="${v === 'all'}">${icon.check}<span>${esc(t)}</span><small data-c></small></button>`;
  const showFilter = upcoming.length >= 4;
  flt.hidden = !showFilter;
  document.getElementById('flt-kind').innerHTML = F.kind.map(([v, t]) => chipHTML('kind', v, t)).join('');
  document.getElementById('flt-fee').innerHTML = F.fee.map(([v, t]) => chipHTML('fee', v, t)).join('');
  const label = (k, v) => F[k].find((f) => f[0] === v)[1];
  const setChip = (k, v) => { state[k] = v; document.querySelectorAll(`.chip[data-k="${k}"]`).forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.v === v))); };
  const apply = () => {
    let n = 0;
    document.querySelectorAll('.mg').forEach((g) => {
      let shown = 0;
      g.querySelectorAll('.ev').forEach((ev) => {
        const s = RS.byId(ev.dataset.id);
        ev.hidden = !(ok(s, 'kind', state.kind) && ok(s, 'fee', state.fee));
        if (!ev.hidden) { shown++; n++; ev.classList.add('is-in'); }
      });
      g.hidden = shown === 0;
      g.querySelector('[data-n]').textContent = `${shown}件`;
    });
    document.querySelectorAll('.chip').forEach((c) => {
      const k = c.dataset.k, v = c.dataset.v, o = k === 'kind' ? 'fee' : 'kind';
      c.querySelector('[data-c]').textContent = upcoming.filter((s) => ok(s, k, v) && ok(s, o, state[o])).length;
    });
    document.getElementById('flt-n').textContent = n;
    const active = Object.entries(state).filter(([, v]) => v !== 'all');
    document.getElementById('flt-cond').innerHTML = active.length
      ? `<span class="flt__cond">（${active.map(([k, v]) => `${k === 'kind' ? '種別' : '参加費'}：${esc(label(k, v))}`).join('、')}）</span>` : '（すべて）';
    document.getElementById('flt-clear').hidden = !active.length;
    const empty = document.getElementById('up-empty');
    empty.hidden = n > 0 || !upcoming.length;
    if (!empty.hidden) {
      document.getElementById('nores-msg').textContent = '条件を1つ外すか、すべての条件を解除してください。';
      document.getElementById('nores-acts').innerHTML = active.map(([k, v]) => `<button class="btn btn--line" type="button" data-drop="${k}">「${esc(label(k, v))}」を外す</button>`).join('') +
        '<button class="btn btn--primary" type="button" data-drop="all">すべての条件を解除</button>';
    }
  };
  const reset = () => { setChip('kind', 'all'); setChip('fee', 'all'); apply(); document.querySelector('.chip')?.focus(); };
  flt.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    setChip(b.dataset.k, b.getAttribute('aria-pressed') === 'true' && b.dataset.v !== 'all' ? 'all' : b.dataset.v);
    apply();
  });
  document.getElementById('flt-clear').addEventListener('click', reset);
  document.getElementById('nores-acts').addEventListener('click', (e) => {
    const b = e.target.closest('[data-drop]'); if (!b) return;
    if (b.dataset.drop === 'all') { reset(); return; }
    setChip(b.dataset.drop, 'all'); apply();
  });
  if (F.kind.some((f) => f[0] === params.get('kind'))) setChip('kind', params.get('kind'));
  if (F.fee.some((f) => f[0] === params.get('fee'))) setChip('fee', params.get('fee'));
  if (upcoming.length) apply();

  /* ---------- 終了したセミナー・イベント ---------- */
  const pastList = document.getElementById('past-list');
  pastList.innerHTML = past.map((s) => {
    const p = RS.dateParts(s), pic = RS.pic(s);
    return `<li data-reveal>
      <figure class="pl__img pic" style="--pos:${pic.pos}"><img src="${pic.src}" alt="" width="${pic.w}" height="${pic.h}" loading="lazy"></figure>
      <p class="pl__date"><span class="num">${p.y}.${String(p.m).padStart(2, '0')}.${String(p.d).padStart(2, '0')}</span>${p.dow}曜日</p>
      <h3 class="pl__title"><a href="detail.html?id=${s.id}${RS.sampleQs(s)}">${esc(s.title)}</a><span class="pl__cat">${RS.KIND_LABEL[s.kind || 'seminar']}・${esc(s.category)}${s.sample ? '・表示確認用' : ''}</span></h3>
      <p class="pl__fmt fmt">${RS.formatLabel(s)}</p>
      <p class="pl__end">${RS.statusTag('ended')}${icon.arrow}</p>
    </li>`;
  }).join('');
  document.getElementById('past-empty').hidden = past.length > 0;
  pastList.hidden = !past.length;
  RS.reveal();
})();
