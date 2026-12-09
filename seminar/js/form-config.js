/* =========================================================
   申込フォームの入力項目（仮設定・修正版）
   ---------------------------------------------------------
   項目の追加・削除・必須の切り替えは、この配列だけを編集します。
   入力・確認・完了の各画面は、この設定から自動で作られます。
   type  : seminar | text | email | tel | textarea | attend | agree
   group : 入力画面のまとまり（GROUPS の見出しで区切ります）
   when  : 表示する条件（例：会場＋オンラインのセミナーだけ参加方法を聞く）
   修正版での変更：
   - 会社名・電話番号を「任意」に変更（個人で参加される方がいるため）
   - 会場とオンラインの両方で開催するセミナーでは「参加方法」を必須で聞く
   v4：
   - 全5回の勉強会を「回ごと」に申し込む場合だけ「受講する回」を聞く（RS.APPLY_UNIT === 'each'）
     「全5回まとめて」（基本の候補）の場合は聞かない
   - 請求書払い（検討案・?method=invoice|both）：有料の開催で「お支払い方法」と「請求書の宛名」を聞く
     宛名は、上で入力した会社名・氏名から自動で作る（別の宛名にする場合だけ入力欄を出す）
   when(s, v) : s＝申し込む開催、v＝入力中の値
   ========================================================= */
window.RS = window.RS || {};
RS.FORM_GROUPS = [
  ['course', '受講する回'],
  ['person', '参加される方の情報'],
  ['attend', '参加方法'],
  ['billing', 'お支払い方法・請求書の宛名'],
  ['note', 'ご質問・連絡事項'],
  ['agree', '個人情報の取り扱い'],
];
// 請求書払いになるか：「請求書払いのみ」、または「選べる」で請求書を選んだ場合
RS.byInvoice = (s, v = {}) => !!s && RS.isPaid(s) && (RS.METHOD === 'invoice' || (RS.METHOD === 'both' && v.paymethod === 'invoice'));
// 請求書の宛名：申込フォームの会社名・氏名から自動で作る（会社名があれば「会社名」＋「氏名 様」、なければ「氏名 様」）
RS.billAddr = (v = {}) => {
  // 入力の最後に「様」「御中」が付いていても二重にならないように外す
  const t = (x) => (x ?? '').toString().trim().replace(/[\s　]*(様|御中|殿)(宛)?$/, '').trim();
  if (v.billsame === 'other') return { to: t(v.billto), sub: t(v.billdept), hon: t(v.billdept) ? '様' : '御中', auto: false };
  return t(v.company) ? { to: t(v.company), sub: t(v.name), hon: '様', auto: true } : { to: t(v.name), sub: '', hon: '様', auto: true };
};
RS.billText = (v) => { const a = RS.billAddr(v); if (!a.to) return ''; return a.sub ? `${a.to}\n${a.sub} 様` : `${a.to} ${a.hon}`; };
RS.FORM_FIELDS = [
  { name: 'seminar', type: 'seminar', group: 'seminar', label: `申し込む${RS.SEC}`, required: true },
  { name: 'sessions', type: 'sessions', group: 'course', label: '受講する回', question: '受講する回を選んでください（複数選べます）', required: true,
    when: (s) => s && s.kind === 'course' && RS.APPLY_UNIT === 'each' },
  { name: 'name', type: 'text', group: 'person', label: '氏名', required: true, autocomplete: 'name',
    placeholder: '例）山田 太郎', max: 50 },
  { name: 'company', type: 'text', group: 'person', label: '会社名・団体名', required: false, autocomplete: 'organization',
    placeholder: '例）株式会社〇〇', help: '個人でご参加の場合は、空欄のままで構いません。', max: 100 },
  { name: 'email', type: 'email', group: 'person', label: 'メールアドレス', required: true, autocomplete: 'email', inputmode: 'email',
    placeholder: '例）name@example.co.jp', help: '受付完了のメールと、開催前のご案内をお送りします。' },
  { name: 'tel', type: 'tel', group: 'person', label: '電話番号', required: false, autocomplete: 'tel', inputmode: 'tel',
    placeholder: '例）090-1234-5678', help: 'メールが届かない場合や、当日に急ぎのご連絡が必要な場合に使います。ハイフンはあってもなくても構いません。' },
  { name: 'attend', type: 'attend', group: 'attend', label: '参加方法', question: '会場とオンラインのどちらで参加しますか', required: true,
    when: (s) => s && s.format === 'hybrid',
    options: [['venue', '会場で参加', '当日は受付でお名前をお伝えください。'], ['online', 'オンラインで参加', '前日までに参加URLをメールでお送りします。']] },
  // ---- 請求書払い（検討案）。カード決済だけの場合（資料の案）は表示しない ----
  { name: 'paymethod', type: 'paymethod', group: 'billing', label: 'お支払い方法', question: 'お支払い方法を選んでください', required: true,
    when: (s) => RS.isPaid(s || {}) && RS.METHOD === 'both',
    options: [['card', 'クレジットカード', 'お申し込みの後、決済サービス（Stripe）の画面でお支払いいただきます。お支払いの確認後に受講が確定します。'],
      ['invoice', '請求書（銀行振込）', 'お申し込みの後、請求書をメールでお送りします。お振り込みの確認後に受講が確定します。']] },
  { name: 'billsame', type: 'billsame', group: 'billing', label: '請求書の宛名', question: '請求書の宛名', required: true,
    when: (s, v) => RS.byInvoice(s, v),
    options: [['same', '上で入力した会社名・氏名を宛名にする'], ['other', '別の宛名にする']] },
  { name: 'billto', type: 'text', group: 'billing', label: '宛名（会社名・団体名、または個人名）', required: true, autocomplete: 'organization',
    placeholder: '例）株式会社〇〇', max: 100, hideInConfirm: true,
    when: (s, v) => RS.byInvoice(s, v) && v.billsame === 'other' },
  { name: 'billdept', type: 'text', group: 'billing', label: '部署名・ご担当者名', required: false,
    placeholder: '例）経理部 〇〇 〇〇', help: '宛名の2行目に入り、「様」を付けます。空欄の場合は、宛名に「御中」を付けます。', max: 60, hideInConfirm: true,
    when: (s, v) => RS.byInvoice(s, v) && v.billsame === 'other' },
  { name: 'billmail', type: 'email', group: 'billing', label: '請求書の送付先メールアドレス', required: false, autocomplete: 'email', inputmode: 'email',
    placeholder: '例）keiri@example.co.jp', help: '経理のご担当者などに送る場合だけ入力してください。空欄の場合は、上のメールアドレスにお送りします。',
    when: (s, v) => RS.byInvoice(s, v) },
  { name: 'note', type: 'textarea', group: 'note', label: 'ご質問・連絡事項', required: false, max: 500,
    help: '登壇者・講師に聞きたいこと、当日に配慮が必要なことなどがあればご記入ください。' },
  { name: 'agree', type: 'agree', group: 'agree', label: '個人情報の取り扱いに同意する', required: true },
];

/* エラーの文言（何が足りないか、どう直せばよいかを書く） */
RS.FORM_MSG = {
  required: (f) => (f.type === 'seminar' ? `申し込む${RS.SEC}を選んでください。`
    : f.type === 'sessions' ? '受講する回を1つ以上選んでください。'
    : f.type === 'attend' ? '会場とオンラインのどちらで参加するかを選んでください。'
    : f.type === 'paymethod' ? 'お支払い方法を選んでください。'
    : f.type === 'billsame' ? '請求書の宛名を選んでください。'
    : `${f.label}を入力してください。`),
  email: 'メールアドレスの形式で入力してください（例：name@example.co.jp）。',
  tel: '電話番号は、0から始まる数字10桁または11桁で入力してください。',
  max: (f) => `${f.max}文字以内で入力してください。`,
  agree: 'お申し込みには、個人情報の取り扱いへの同意が必要です。',
};
