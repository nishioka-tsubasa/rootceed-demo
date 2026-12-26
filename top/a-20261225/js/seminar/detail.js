/* セミナー・イベントの詳細（detail.html?id=…）。同じ情報は、申込の欄と開催概要の2か所だけに出す */
(() => {
  const { esc, icon } = RS;
  const s = RS.byId(new URLSearchParams(location.search).get('id') || RS.LIST[0].id);
  const $ = (id) => document.getElementById(id);
  if (!s) {
    $('sd-h').textContent = 'お探しのページは見つかりませんでした';
    $('sd').innerHTML = `<div><p class="body">掲載が終了したか、アドレスが変わった可能性があります。</p><p class="ps__go"><a class="link" href="index.html">${RS.SEC}の一覧へ${icon.arrow}</a></p></div>`;
    return;
  }
  const st = RS.status(s), can = RS.canApply(st), course = s.kind === 'course', paid = RS.isPaid(s), left = RS.remaining(s);
  const tbd = '調整中';
  const when = course ? `${RS.fmtDate(s)}開始（全${s.series.length}回）` : RS.fmtDate(s);
  const fee = !paid ? '無料' : s.fee > 0 ? `${RS.fmtFee(s)}（税込）` : `有料（金額は${tbd}）`;
  const feeL = course ? '受講料' : '参加費';
  const until = (iso) => RS.fmtDeadline(iso);
  const seat = st === 'full' ? '満席' : s.capacity == null ? tbd : `${s.capacity}${RS.unit(s)}${can ? `（残り${left}${RS.seatWord(s)}）` : ''}`;
  const dl = (L, c = '') => `<dl class="tbl ${c}">${L.filter(Boolean).map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const sec = (t, b) => `<h2 class="ps__h">${t}</h2>${b}`;
  const marks = (L) => `<ul class="sdl">${L.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`;

  document.title = `${s.title}｜${RS.SEC}｜ルートシード株式会社`;
  $('sd-h').innerHTML = RS.titleOf(s);
  $('sd-k').innerHTML = `${RS.statusTag(st)}<span>${RS.kindLine(s)}</span>`;
  $('sd-l').textContent = s.sub || '';
  document.querySelector('.crumb [aria-current]').textContent = s.title;

  const closed = {
    full: '定員に達したため、受付を終了しました。', closed: '申込期限を過ぎたため、受付を終了しました。',
    ended: `この${RS.kindWord(s)}は終了しました。`, soon: s.opensAt ? `${until(s.opensAt)}から受付を開始します。` : '受付開始前です。',
    cancelled: 'この回は中止になりました。お申し込みの方には、メールでご連絡しています。',
  }[st];
  const pay = paid ? `<p class="body">お支払い方法は、${RS.payLine()}です。${{ card: '確認画面の後、決済サービス（Stripe）の画面でお支払いいただきます。', invoice: 'お申し込みの後、請求書をメールでお送りします。宛名は、ご入力の会社名・氏名から自動で入ります。', both: 'お申し込みの画面でお選びください。' }[RS.METHOD]}お支払いの確認後に、参加が確定します。</p>` : '';

  $('sd').innerHTML = `<div class="semd__m">
    ${sec('内容', `<p class="body">${esc(s.lead)}</p>${(s.body || []).map((t) => `<p class="body">${esc(t)}</p>`).join('')}`)}
    ${s.learn ? sec(esc((s.learnLabel || 'このセミナーで分かること').replace('パネルディスカッションで取り上げる予定のテーマ', '取り上げる予定のテーマ')), marks(s.learn)) : ''}
    ${s.series ? sec(`全${s.series.length}回の予定`, `<p class="body">日程とテーマは予定です。決まり次第、このページでお知らせします。</p><ol class="prog">${s.series.map((x) => `<li><b>第${x.no}回</b><div>${esc(x.theme)}<small>${esc(x.when)}</small></div></li>`).join('')}</ol>`) : ''}
    ${s.targetList ? sec('このような方におすすめ', `<ul class="worry">${s.targetList.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>`) : ''}
    ${s.panel ? sec('登壇者', `<ul class="sdp">${s.panel.map((x) => `<li><div class="fr" style="--r:1/1"><p><b>写真</b>${esc(x.role)}</p></div><p class="sdp__r">${esc(x.role)}</p><p class="sdp__n"><span class="oo" aria-label="氏名は調整中">○○　○○</span></p><p>${esc(x.who.replace('ROOTCEED', 'ルートシード'))}</p></li>`).join('')}</ul>`) : ''}
    ${paid ? sec('お支払い', pay) : ''}
    ${sec('開催概要', dl([[course ? '開催時期' : '開催日時', `${when}${course ? '' : `　${RS.fmtTime(s)}`}`], ['形式', RS.formatText(s)], s.format !== 'online' && ['会場', s.venue ? `<span class="oo">${esc(s.venue)}</span>` : tbd], ['対象', esc(s.target)], [feeL, fee], ['定員', seat], ['申込期限', `${until(s.deadline)}${RS.isTbd(s, 'deadline') ? '（予定）' : ''}`], course && ['申込方法', `全${s.series.length}回まとめてのお申し込み（予定）`], ['主催', esc(s.organizer)], s.partners && ['協力', esc(s.partners)]]))}
    ${sec('主催について', `<p class="body">ルートシード株式会社は、経営コンサルティング、事業承継・M&amp;A支援、農業支援・地域活性化に取り組んでいます。</p><p class="semd__co"><a class="link" href="../about/rootceed.html">ルートシードとは${icon.arrow}</a><a class="link" href="../about/company.html">会社概要${icon.arrow}</a><a class="link" href="../about/representative.html">代表あいさつ${icon.arrow}</a></p>`)}
    ${sec('ご参加にあたって', marks(RS.NOTES.filter((t) => !(course && /キャンセル/.test(t))).concat(course ? ['キャンセル・返金の条件は、受付開始までにこのページでお知らせします。'] : [])))}
  </div>
  <aside class="semd__a" aria-label="お申し込み">
    ${dl([[course ? '時期' : '日時', `${when}${course ? '' : `<br>${RS.fmtTime(s)}`}`], [feeL, fee], ['定員', seat], can && ['期限', `${until(s.deadline)}${RS.isTbd(s, 'deadline') ? '（予定）' : ''}`]])}
    ${can ? `<a class="btn" href="apply.html?id=${s.id}">お申し込み${icon.arrow}</a>` : `<p class="semd__x">${closed}</p>`}
    <a class="link" href="../contact/index.html?desk=seminar">内容についてのお問い合わせ</a>
  </aside>`;

  const rel = RS.all().filter((x) => x.id !== s.id && RS.canApply(RS.status(x))).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 3);
  $('sd-rel').innerHTML = rel.map((r) => `<li><a href="detail.html?id=${r.id}"><p>${RS.fmtDate(r)}</p><h3>${RS.titleOf(r)}</h3><p class="rows__m">${RS.kindLine(r)}</p>${icon.arrow}</a></li>`).join('');
  $('sd-rel').closest('section').hidden = !rel.length;
})();
