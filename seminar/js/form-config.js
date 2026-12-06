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
   ========================================================= */
window.RS = window.RS || {};
RS.FORM_GROUPS = [
  ['course', '受講する回'],
  ['person', '参加される方の情報'],
  ['attend', '参加方法'],
  ['note', 'ご質問・連絡事項'],
  ['agree', '個人情報の取り扱い'],
];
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
  { name: 'note', type: 'textarea', group: 'note', label: 'ご質問・連絡事項', required: false, max: 500,
    help: '登壇者・講師に聞きたいこと、当日に配慮が必要なことなどがあればご記入ください。' },
  { name: 'agree', type: 'agree', group: 'agree', label: '個人情報の取り扱いに同意する', required: true },
];

/* エラーの文言（何が足りないか、どう直せばよいかを書く） */
RS.FORM_MSG = {
  required: (f) => (f.type === 'seminar' ? `申し込む${RS.SEC}を選んでください。`
    : f.type === 'sessions' ? '受講する回を1つ以上選んでください。'
    : f.type === 'attend' ? '会場とオンラインのどちらで参加するかを選んでください。'
    : `${f.label}を入力してください。`),
  email: 'メールアドレスの形式で入力してください（例：name@example.co.jp）。',
  tel: '電話番号は、0から始まる数字10桁または11桁で入力してください。',
  max: (f) => `${f.max}文字以内で入力してください。`,
  agree: 'お申し込みには、個人情報の取り扱いへの同意が必要です。',
};
