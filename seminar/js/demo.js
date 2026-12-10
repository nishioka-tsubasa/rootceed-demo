/* デモの切り替え（一覧ページの上に出す確認用の欄。実際のサイトには表示しない）
   - 有料の勉強会のお支払い方法：カードのみ／請求書払いだけ／カードと請求書から選ぶ
   - 受付状況：掲載中の2件だけ／全ての受付状況を並べる（?states）
   - 管理画面：カード決済／管理画面で請求書を作成（A案）／会計ソフト用のCSV（B案） */
(() => {
  const main = document.getElementById('main');
  if (!main) return;
  const { esc } = RS;
  const st = RS.STATES ? '&states' : '';
  const PAYS = [
    ['card', 'カードのみ', '資料の案', '確認画面のあと、決済サービス（Stripe）の画面でクレジットカードで支払います。お支払いの確認後に受講が確定します。'],
    ['invoice', '請求書払いだけ', '検討案', '申込フォームに請求書の宛名の欄が出ます（会社名・氏名から自動で作成）。請求書をメールで送り、銀行振込で支払います。'],
    ['both', 'カードと請求書から選ぶ', '検討案', '申込フォームで、クレジットカードか請求書（銀行振込）かを選びます。請求書を選んだときだけ宛名の欄が出ます。'],
  ];
  const STATES = [['open', 'ma-open'], ['few', 's-few'], ['soon', 's-soon'], ['full', 's-full'], ['closed', 's-closed'], ['cancelled', 's-cancelled'], ['ended', 's-ended']];
  const ADMIN = [
    ['admin/applicants.html?method=card', 'カード決済', 'Stripeでの入金状況を確認'],
    ['admin/applicants.html?method=both&inv=create', '請求書を作成（A案）', 'この管理画面で、まとめて／1人ずつ作成'],
    ['admin/applicants.html?method=both&inv=csv', '会計ソフト用のCSV（B案）', 'CSVを出力し、会計ソフトで作成'],
    ['admin/invoice.html?id=RC-2022&method=both&inv=create', '請求書の作成画面', '宛名・金額が自動で入った請求書'],
  ];
  const html = `
  <section class="demo" aria-labelledby="demo-h">
    <details class="wrap demo__in" open>
      <summary class="demo__sum"><span class="demo__k">デモ</span><span id="demo-h">表示の切り替え</span><small>確認用の欄です。実際のサイトには表示しません。</small></summary>
      <div class="demo__bd">
        <div class="demo__grp">
          <p class="demo__lb">有料の勉強会のお支払い方法</p>
          <ul class="demo__pays">${PAYS.map(([k, t, tag, d]) => `
            <li class="demo__pay${RS.METHOD === k ? ' is-on' : ''}">
              <p class="demo__pt">${t}<span class="demo__tag">${tag}</span>${RS.METHOD === k ? '<span class="demo__now">表示中</span>' : ''}</p>
              <p class="demo__pd">${d}</p>
              <p class="demo__acts">
                ${RS.METHOD === k ? '' : `<a class="demo__btn" href="list.html?method=${k}${st}">このパターンにする</a>`}
                <a class="demo__btn demo__btn--pri" href="apply.html?id=shigyo-ma&method=${k}">申込フォームから試す</a>
              </p>
            </li>`).join('')}
          </ul>
          <p class="demo__note">「申込フォームから試す」は、有料の勉強会（士業向けM&amp;A勉強会）の申込フォームが開きます。入力・確認のあと、カードは決済サービスの画面（見本）を経て完了画面まで、請求書は完了画面まで進めます。実際の決済・メール送信は行いません。</p>
        </div>
        <div class="demo__grp">
          <p class="demo__lb">受付状況のパターン</p>
          <p class="demo__acts">
            <a class="demo__btn${RS.STATES ? '' : ' is-on'}" href="list.html"${RS.STATES ? '' : ' aria-current="true"'}>掲載中の2件だけ</a>
            <a class="demo__btn${RS.STATES ? ' is-on' : ''}" href="list.html?states"${RS.STATES ? ' aria-current="true"' : ''}>全ての受付状況を一覧に並べる</a>
          </p>
          <ul class="demo__states">${STATES.map(([k, id]) => `<li><a href="detail.html?id=${id}${id.startsWith('s-') ? '&states' : ''}">${RS.statusTag(k)}<span>詳細ページ</span></a></li>`).join('')}</ul>
        </div>
        <div class="demo__grp">
          <p class="demo__lb">管理画面</p>
          <ul class="demo__admin">${ADMIN.map(([h, t, d]) => `<li><a href="${h}"><b>${esc(t)}</b><span>${esc(d)}</span></a></li>`).join('')}</ul>
        </div>
      </div>
    </details>
  </section>`;
  main.insertAdjacentHTML('afterbegin', html);
})();
