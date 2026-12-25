/* セミナー・イベントの一覧：受付中を先に、日付の近い順に並べる。4件以上あるときだけ絞り込みを出す */
(() => {
  const { esc, icon } = RS;
  const day = (a, b) => a.date.localeCompare(b.date);
  const can = (s) => RS.canApply(RS.status(s));
  const up = RS.all().filter(RS.isUpcoming).sort(day);
  const past = RS.all().filter((s) => !RS.isUpcoming(s)).sort((a, b) => day(b, a));
  const href = (s) => `detail.html?id=${s.id}`;

  const date = (s) => {
    const p = RS.dateParts(s);
    return s.dateApprox
      ? `<p class="ev__d"><span>${p.y}年</span><b>${p.m}<small>月頃</small></b><span>全${s.series.length}回</span></p>`
      : `<p class="ev__d"><span>${p.y}年${p.m}月</span><b>${p.d}<small>日（${p.dow}）</small></b><span>${RS.fmtTime(s)}</span></p>`;
  };
  const row = (s) => {
    const st = RS.status(s), left = can(s) ? RS.remaining(s) : null;
    return `<li class="ev${can(s) ? '' : ' ev--off'}" data-kind="${s.kind}" data-fee="${RS.isPaid(s) ? 'paid' : 'free'}"><a href="${href(s)}">
      ${date(s)}
      <div class="ev__b">
        <p class="ev__k">${RS.statusTag(st)}<span>${RS.kindLine(s)}</span></p>
        <h4 class="ev__t">${RS.titleOf(s)}</h4>
        ${can(s) && s.sub ? `<p class="ev__s">${esc(s.sub)}</p>` : ''}
        <p class="ev__m"><span>${s.format ? RS.FORMAT_LABEL[s.format] : '会場・オンラインは調整中'}</span>${s.fee > 0 ? `<span>${RS.fmtFee(s)}（税込）</span>` : ''}${left == null ? '' : `<span>残り${left}${RS.seatWord(s)}</span>`}</p>
      </div>
      <span class="ev__go">${can(s) ? '詳細・お申し込み' : '詳細'}${icon.arrow}</span></a></li>`;
  };
  const group = (t, L) => (L.length ? `<section class="evs"><h3 class="evs__h">${t}<small><b data-n>${L.length}</b>件</small></h3><ul>${L.map(row).join('')}</ul></section>` : '');
  document.getElementById('up-list').innerHTML = up.length
    ? group('受付中', up.filter(can)) + group('受付開始前・受付を終えた開催', up.filter((s) => !can(s)))
    : `<p class="body">現在、開催予定の${RS.SEC}はありません。次回の開催が決まりましたら、このページでお知らせします。</p>`;

  /* 絞り込み */
  const flt = document.getElementById('flt');
  const none = document.getElementById('up-none');
  const state = { kind: 'all', fee: 'all' };
  if (up.length >= 4) {
    const kinds = [['seminar', 'セミナー（1回）'], ['course', '勉強会（連続講座）'], ['event', 'イベント']].filter(([k]) => up.some((s) => s.kind === k));
    const chips = (key, label, L) => `<div class="flt__r"><span id="l-${key}">${label}</span><div class="chips" role="group" aria-labelledby="l-${key}">${[['all', 'すべて'], ...L].map(([v, t], i) => `<button type="button" data-k="${key}" data-v="${v}" aria-pressed="${!i}">${t}</button>`).join('')}</div></div>`;
    flt.innerHTML = chips('kind', '種別', kinds) + chips('fee', '参加費', [['free', '無料'], ['paid', '有料']]);
    flt.hidden = false;
    const apply = () => {
      let n = 0;
      document.querySelectorAll('.evs').forEach((g) => {
        let c = 0;
        g.querySelectorAll('.ev').forEach((e) => {
          e.hidden = !['kind', 'fee'].every((k) => state[k] === 'all' || e.dataset[k] === state[k]);
          if (!e.hidden) c++;
        });
        g.hidden = !c; g.querySelector('[data-n]').textContent = c; n += c;
      });
      none.hidden = n > 0;
      flt.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(state[b.dataset.k] === b.dataset.v)));
    };
    flt.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { state[b.dataset.k] = b.dataset.v; apply(); } });
    document.getElementById('up-reset').addEventListener('click', () => { state.kind = state.fee = 'all'; apply(); flt.querySelector('button').focus(); });
  }

  /* 終了した開催 */
  if (past.length) {
    document.getElementById('past-list').innerHTML = past.map((s) => `<li><a href="${href(s)}"><p>${RS.fmtDate(s)}</p><h3>${RS.titleOf(s)}</h3><p class="rows__m">${RS.kindLine(s)}</p>${icon.arrow}</a></li>`).join('');
  } else document.getElementById('past').hidden = true;
})();
