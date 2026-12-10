/* =========================================================
   セミナー・勉強会・イベントの開催情報（★カンプ用の仮情報です★）
   ---------------------------------------------------------
   - 初期掲載の2件は、打ち合わせ・提案資料（ROOTCEED_セミナー申込管理機能_20261204）
     に記載のある範囲だけを使い、未確定の項目は tbd に「調整中」として持たせています。
   - 開催年は提案資料に合わせて2027年としています。
   - 本番では管理画面（CMS）から、この形のデータを出力する想定です。
     セミナー・勉強会・イベントは同じ「開催情報」として管理し、kind（種別）で区別します。
       kind   : 'seminar'（単発のセミナー）｜'course'（連続講座・勉強会）｜'event'（交流会など、講演・講座以外の催し）
       series : 連続講座のときの回の一覧（各回の日程・形式・テーマ）
       applyUnit : 'bundle'（全回一括の申込）｜'each'（回ごとの申込）※未確定。初期案は bundle
   - 受付状況は DEMO_TODAY（カンプ上の「今日」）と、受付開始日・申込期限（いずれも仮）から判定します。
   ========================================================= */
window.RS = window.RS || {};

/* カンプ上の「今日」：無料セミナーの受付開始目標（2027年2月中旬）の後の時点 */
RS.DEMO_TODAY = '2027-03-01T12:00:00+09:00';

RS.KIND_LABEL = { seminar: 'セミナー', course: '勉強会', event: 'イベント' };

/* ページ名（メニュー名・ページタイトル）。正式名は未定のため、案を切り替えて確認できるようにする
   ?name=event（初期値）｜study｜all　選んだ案はブラウザに保存し、ほかのページでも同じ名前で表示する */
RS.NAMES = {
  event: ['セミナー・イベント', 'Seminar &amp; Event'],
  study: ['セミナー・勉強会', 'Seminar &amp; Study'],
  all: ['セミナー・勉強会・イベント', 'Seminar &amp; Event'],
};
(() => {
  let k = new URLSearchParams(location.search).get('name');
  try { if (!RS.NAMES[k]) k = localStorage.getItem('rs4-name'); } catch {}
  if (!RS.NAMES[k]) k = 'event';
  try { localStorage.setItem('rs4-name', k); } catch {}
  RS.nameKey = k;
  [RS.SEC, RS.SEC_EN] = RS.NAMES[k];
})();
/* 有料の開催のお支払い方法。資料の案は「カード決済（Stripe）」
   お客さまのご要望（請求書の作成と連動・宛名の自動入力）を受けた「請求書払い」は、正式な仕様ではなく検討案として切り替えて確認する
   ?method=card（初期値：資料の案）｜invoice（請求書払いのみ・検討案）｜both（申込者がどちらかを選ぶ・検討案） */
RS.METHODS = {
  card: ['カード決済', '資料の案'],
  invoice: ['請求書払い', '検討案'],
  both: ['カード・請求書から選ぶ', '検討案'],
};
(() => {
  let k = new URLSearchParams(location.search).get('method');
  try { if (!RS.METHODS[k]) k = localStorage.getItem('rs4-method'); } catch {}
  if (!RS.METHODS[k]) k = 'card';
  try { localStorage.setItem('rs4-method', k); } catch {}
  RS.METHOD = k;
})();
/* 請求書の作り方（検討案）：?inv=create（A案：この管理画面で作成）｜csv（B案：会計ソフト用のCSVを出力し、会計ソフトで作成） */
RS.INV_MODES = { create: ['管理画面で請求書を作成', 'A案'], csv: ['会計ソフト用のCSVで作成', 'B案'] };
(() => {
  let k = new URLSearchParams(location.search).get('inv');
  try { if (!RS.INV_MODES[k]) k = localStorage.getItem('rs4-inv'); } catch {}
  if (!RS.INV_MODES[k]) k = 'create';
  try { localStorage.setItem('rs4-inv', k); } catch {}
  RS.INV_MODE = k;
})();
// 詳細ページなどで使う、お支払い方法の短い説明
RS.payLine = () => ({ card: 'オンライン決済（クレジットカード）', invoice: '請求書払い（銀行振込）', both: 'クレジットカード、または請求書（銀行振込）' })[RS.METHOD];
RS.CATEGORIES = ['M&A', '事業承継', '経営改善', '手続き'];
RS.FORMAT_LABEL = { venue: '会場', online: 'オンライン', hybrid: '会場＋オンライン' };

RS.SEMINARS = [
  {
    id: 'ma-open', kind: 'seminar',
    title: 'M&Aオープニングセミナー', titleNote: '仮称',
    sub: 'M&Aを経験した経営者と専門家によるパネルディスカッション',
    category: 'M&A',
    date: '2027-04-14', start: null, end: null,
    format: null, venue: null, online: null,
    target: 'M&Aによる事業の引き継ぎに関心のある経営者の方',
    targetList: [
      '後継者が決まっておらず、第三者への引き継ぎも選択肢として知っておきたい経営者の方',
      'M&Aを検討し始めたものの、何から始めればよいか分からない方',
      '実際にM&Aを経験した経営者の話を聞いてみたい方',
    ],
    fee: 0, capacity: null, booked: 48,
    opensAt: '2027-02-15T10:00:00+09:00', deadline: '2027-04-09T17:00:00+09:00',
    tbd: { time: true, format: true, venue: true, capacity: true, speakers: true, deadline: true, opensAt: true },
    organizer: 'ROOTCEED（ルートシード株式会社）', organizerNote: '主催者の名義は確定後に掲載します',
    partners: 'M&Aの実務に携わる専門家（調整中）',
    img: 'assets/photo/PA1-fv-workbench.jpg', imgW: 1024, imgH: 1024, imgPos: '50% 45%',
    illust: 'assets/illust/K02-consult.jpg', illustW: 1536, illustH: 1024, illustPos: '50% 50%',
    lead: 'M&Aを経験した経営者と、M&Aの実務に携わる専門家が登壇し、検討を始めたきっかけから、相手先探し、従業員や取引先への説明までを、それぞれの立場から話し合うパネルディスカッションです。',
    learnLabel: 'パネルディスカッションで取り上げる予定のテーマ',
    learnNote: 'テーマは仮のものです。登壇者の確定後に決めます。',
    learn: [
      'M&Aを考え始めたきっかけと、最初に相談した相手',
      '相手先を探し、条件をすり合わせるまでの流れ',
      '従業員・取引先・金融機関への伝え方と時期',
    ],
    body: ['後半は、会場からの質問にパネリストが答える時間を設ける予定です。個別の案件のご相談は、セミナーの後に別途お受けします。'],
    program: [],
    panel: [
      { role: 'パネリスト', who: 'M&Aを経験した経営者', note: '調整中' },
      { role: 'パネリスト', who: 'M&Aの専門家（士業・仲介会社など）', note: '調整中' },
      { role: 'モデレーター', who: 'ROOTCEED 担当者', note: '予定' },
    ],
  },
  {
    id: 'shigyo-ma', kind: 'course',
    title: '士業向けM&A勉強会', titleNote: '仮称',
    sub: '全5回で、M&Aの流れと士業が関わる場面を学ぶ連続講座',
    category: 'M&A',
    date: '2027-06-01', dateApprox: 'month', start: null, end: null,
    format: null, venue: null, online: null,
    target: 'M&Aの相談を受ける機会のある士業の方',
    targetList: [
      '顧問先からM&Aや事業承継の相談を受け始めた税理士・会計士・弁護士・司法書士・行政書士などの方',
      'M&Aの全体の流れの中で、自分の専門分野がどこで関わるかを整理したい方',
      'ほかの士業の方と、案件の進め方について情報交換をしたい方',
    ],
    fee: null, capacity: null, booked: 28,
    opensAt: '2027-02-15T10:00:00+09:00', deadline: '2027-05-31T17:00:00+09:00',
    tbd: { time: true, format: true, venue: true, capacity: true, speakers: true, fee: true, deadline: true, opensAt: true, dates: true, themes: true, unit: true },
    applyUnit: 'bundle',
    term: '第1期', termNote: '年2〜3回の開催を構想しています（回数・時期は調整中）',
    organizer: 'ROOTCEED（ルートシード株式会社）', organizerNote: '主催者の名義は確定後に掲載します',
    img: 'assets/photo/PB4-succession-prep.jpg', imgW: 1536, imgH: 1024, imgPos: '50% 55%',
    illust: 'assets/illust/K06-docs.jpg', illustW: 1024, illustH: 1024, illustPos: '50% 50%',
    lead: 'M&Aの相談を受けた士業の方が、全体の流れと、各段階で自分の専門分野がどう関わるかを整理するための連続講座です。全5回を通して受講していただく形を基本に考えています。',
    learnLabel: 'この勉強会のねらい',
    learn: [
      'M&Aの相談から引き継ぎ完了までの流れを、全5回で順に整理する',
      '各段階で、税務・法務・登記などの専門分野がどこで関わるかを確かめる',
      '参加者どうしで、相談を受けたときの進め方を共有する',
    ],
    body: [],
    series: [
      { no: 1, when: '2027年6月予定', theme: 'M&Aの全体像と、士業が関わる場面' },
      { no: 2, when: '日程調整中', theme: '企業価値の考え方と、資料の整え方' },
      { no: 3, when: '日程調整中', theme: '調査（デューデリジェンス）で確認すること' },
      { no: 4, when: '日程調整中', theme: '契約・手続きと、税務・登記の論点' },
      { no: 5, when: '日程調整中', theme: '引き継ぎ後の統合と、事例の振り返り' },
    ],
    notes: [
      '受講料のお支払いは、オンライン決済（クレジットカード）を予定しています。お支払いが確認できた時点で、受講の申込が確定します。',
      '全5回を通して受講していただく形を基本に考えています。回ごとの受講に対応するかは調整中です。',
      'キャンセル・返金の条件は、受付開始までにこのページでお知らせします。',
    ],
  },
];

RS.SAMPLES = [
  {
    sample: true, kind: 'event', id: 'x11', dummy: true,
    title: '事業承継を考える経営者の交流会',
    sub: '同じ悩みを持つ経営者どうしで話す、少人数の会',
    learnLabel: 'このイベントの内容',
    learn: ['参加者の自己紹介と、いま考えていること', 'テーマごとに分かれての意見交換', '個別のご相談の受付（希望される方のみ）'],
    category: '事業承継',
    date: '2027-05-20', start: '18:30', end: '20:30',
    format: 'venue',
    venue: '（仮）ルートシード株式会社 セミナールーム', online: '',
    target: '事業承継やM&Aを考えている経営者の方', targetList: [],
    fee: 0, capacity: 20, booked: 9,
    deadline: '2027-05-17T17:00:00+09:00',
    img: 'assets/photo/E03-workshop-two.jpg', imgW: 1024, imgH: 1536,
    imgPos: '50% 40%', illust: 'assets/illust/K02-consult.jpg', illustW: 1536, illustH: 1024, illustPos: '50% 50%',
    lead: '講演の形はとらず、参加者どうしで話す時間を中心にした会です。（表示確認用の仮の内容です。開催は決まっていません）',
    body: [], program: [], speakers: [],
  },
  {
    sample: true, kind: 'seminar', id: 'x01', dummy: true,
    title: '後継者が決まる前に始める、事業承継の準備',
    sub: '何から、いつまでに進めるかを整理する入門講座',
    learnLabel: 'このセミナーで分かること',
    learn: [
      '親族内・従業員・第三者への引き継ぎ（M&A）の違いと、それぞれで準備にかかる期間',
      '株式・資産、後継者、取引先・金融機関の3つの観点で、いまの準備状況を確かめる方法',
      '準備の全体像と、最初の1年で取り組むことの順番',
    ],
    category: '事業承継',
    date: '2027-01-21', start: '14:00', end: '16:00',
    format: 'hybrid',
    venue: '（仮）ルートシード株式会社 セミナールーム',
    online: 'Zoom（お申し込みの方に参加URLをお送りします）',
    target: '事業承継を考え始めた経営者・後継候補の方',
    targetList: [
      '後継者をまだ決めていない、または候補者と話を始めたばかりの経営者の方',
      '親族や従業員への引き継ぎを、何年後に、どの順番で進めるか整理したい方',
      '後継候補として、会社の数字や引き継ぐ内容を把握しておきたい方',
    ],
    fee: 0, capacity: 30, booked: 18,
    deadline: '2027-01-18T17:00:00+09:00',
    img: 'assets/photo/P05-succession-desk.jpg', imgW: 1536, imgH: 1024,
    imgPos: '50% 45%', illust: 'assets/illust/K03-succession.jpg', illustW: 1536, illustH: 1024, illustPos: '50% 35%',
    lead: '事業承継は、後継者が決まってから考えるものではありません。株式や資産の整理、取引先や金融機関への説明、後継者の育成には、それぞれ時間がかかります。この講座では、準備の全体像と、最初の1年で取り組むことを順に説明します。',
    body: [
      '後半は、ご自身の会社に当てはめて考えられるよう、準備状況を確認するチェックシートを使って進めます。チェックシートは当日お配りします（オンラインの方はデータでお送りします）。',
    ],
    program: [
      { time: '14:00', title: '開会・本日の進め方', text: '' },
      { time: '14:05', title: '第1部　事業承継の3つの形と、準備にかかる期間', text: '親族内・従業員・第三者への引き継ぎの違いと、それぞれで時間がかかる手続き。' },
      { time: '14:50', title: '休憩', text: '' },
      { time: '15:00', title: '第2部　チェックシートで準備状況を確認する', text: '株式・資産、後継者、取引先・金融機関の3つの観点で、いまの状況を書き出します。' },
      { time: '15:40', title: '質疑応答', text: '会場・オンラインのどちらからもご質問いただけます。' },
      { time: '16:00', title: '終了', text: '' },
    ],
    speakers: [{ role: 'ルートシード株式会社　経営コンサルタント' }],
  },
  {
    sample: true, kind: 'seminar', id: 'x02', dummy: true,
    title: 'M&Aの基礎　売却・譲り受けの流れと準備',
    sub: 'はじめて検討する方に向けて、全体の流れと用語を解説します',
    learnLabel: 'このセミナーで分かること',
    learn: [
      '相談から引き継ぎ完了までの流れと、各段階にかかる期間の目安',
      '決算書・契約書など、早めにそろえておく書類',
      '費用の考え方と、売り手・買い手それぞれが検討の初期に確認すること',
    ],
    category: 'M&A',
    date: '2027-02-04', start: '15:00', end: '16:30',
    format: 'online',
    venue: '',
    online: 'Zoom（お申し込みの方に参加URLをお送りします）',
    target: 'M&Aによる事業の引き継ぎを検討し始めた経営者の方',
    targetList: [
      '後継者がいないため、第三者への引き継ぎも選択肢として知っておきたい方',
      '事業の一部の譲り受けや、他社との統合を考え始めた方',
      '相談先を選ぶ前に、M&Aの流れと必要な書類を把握しておきたい方',
    ],
    fee: 0, capacity: 50, booked: 21,
    deadline: '2027-02-02T17:00:00+09:00',
    img: 'assets/photo/PB4-succession-prep.jpg', imgW: 1536, imgH: 1024,
    imgPos: '55% 55%', illust: 'assets/illust/K02-consult.jpg', illustW: 1536, illustH: 1024, illustPos: '50% 50%',
    lead: 'M&Aは大企業だけのものではなく、中小企業の事業を引き継ぐ方法の一つになっています。この講座では、相談から引き継ぎ完了までの流れ、各段階で必要になる書類、費用の考え方を、専門用語を説明しながら順に解説します。',
    body: [
      '売り手・買い手それぞれの立場で、検討の初期に確認しておくことを整理します。個別の案件のご相談は、講座の後に別途お受けします。',
    ],
    program: [
      { time: '15:00', title: '開会', text: '' },
      { time: '15:05', title: 'M&Aの流れ　相談から引き継ぎ完了まで', text: '各段階の期間の目安と、経営者が判断すること。' },
      { time: '15:45', title: '準備する書類と、費用の考え方', text: '決算書・契約書など、早めにそろえておく書類。' },
      { time: '16:10', title: '質疑応答', text: 'チャットでご質問をお受けします。' },
      { time: '16:30', title: '終了', text: '' },
    ],
    speakers: [{ role: 'ルートシード株式会社　M&A担当コンサルタント' }],
  },
  {
    sample: true, kind: 'seminar', id: 'x03', dummy: true,
    title: '数字から見直す経営改善　試算表と資金繰り表の読み方',
    sub: '毎月の数字から、手を打つべきところを見つける実践講座',
    learnLabel: 'このセミナーで分かること',
    learn: [
      '試算表を読む順番（売上・粗利・固定費）と、前月・前年との比べ方',
      'サンプルの数字を使った、3か月分の資金繰り表のつくり方',
      '自社の試算表に当てはめて確認する手順（試算表のお持ち込みは任意です）',
    ],
    category: '経営改善',
    date: '2027-02-18', start: '13:30', end: '16:30',
    format: 'venue',
    venue: '（仮）ルートシード株式会社 セミナールーム',
    online: '',
    target: '自社の試算表を使って、経営の改善点を確認したい経営者・経理担当の方',
    targetList: [
      '試算表は受け取っているが、どこを見ればよいか分からない方',
      '資金繰り表を作ったことがない、または続かなかった方',
      '金融機関との面談の前に、自社の数字を説明できるようにしておきたい方',
    ],
    fee: 3000, feeNote: '税込・当日のテキスト代を含みます',
    capacity: 20, booked: 0,
    opensAt: '2027-01-05T10:00:00+09:00',
    deadline: '2027-02-12T17:00:00+09:00',
    img: 'assets/photo/PB3-ledger-hands.jpg', imgW: 1536, imgH: 1024,
    imgPos: '50% 55%', illust: 'assets/illust/K09-words.jpg', illustW: 1536, illustH: 1024, illustPos: '15% 50%',
    lead: '毎月の試算表と資金繰り表は、経営の状態を早く知るための資料です。この講座では、見る順番と、前月・前年と比べるときのポイントを、サンプルの数字を使って実際に手を動かしながら確認します。',
    body: [
      '電卓をお持ちください。自社の試算表をお持ちいただくと、講座の後半でご自身の数字に当てはめて確認できます（任意です。資料を回収することはありません）。',
    ],
    program: [
      { time: '13:30', title: '開会', text: '' },
      { time: '13:35', title: '第1部　試算表を読む順番', text: '売上・粗利・固定費の見方と、前月・前年との比べ方。' },
      { time: '14:40', title: '休憩', text: '' },
      { time: '14:50', title: '第2部　資金繰り表をつくる', text: 'サンプルの数字で3か月分の資金繰り表を作成します。' },
      { time: '16:00', title: '質疑応答', text: '' },
      { time: '16:30', title: '終了', text: '' },
    ],
    speakers: [{ role: 'ルートシード株式会社　経営コンサルタント' }],
  },
  {
    sample: true, kind: 'seminar', id: 'x04', dummy: true,
    title: '農業法人の経営と承継　個別相談会',
    sub: '1組50分。経営や引き継ぎについて、担当者が個別にお話を伺います',
    learnLabel: 'ご相談いただける内容',
    learn: [
      '法人化や、家族以外への引き継ぎについて',
      '設備投資や販路など、経営の方向性について',
    ],
    category: '農業・地域',
    date: '2027-01-28', start: '10:00', end: '17:00',
    format: 'venue',
    venue: '（仮）ルートシード株式会社 相談室',
    online: '',
    target: '農業法人・農家の経営者、後継者の方',
    targetList: [
      '法人化や、家族以外への引き継ぎを考えている方',
      '設備投資や販路など、経営の方向性を相談したい方',
    ],
    fee: 0, capacity: 6, capacityUnit: '組', booked: 6,
    deadline: '2027-01-25T17:00:00+09:00',
    img: 'assets/photo/E07-greenhouse-talk.jpg', imgW: 1536, imgH: 1024,
    imgPos: '40% 45%', illust: 'assets/illust/K05-region.jpg', illustW: 1024, illustH: 1024, illustPos: '45% 45%',
    lead: '農業法人の経営や引き継ぎについて、担当者が1組ずつお話を伺う相談会です。相談の時間はお申し込み後に調整してご連絡します。',
    body: [],
    program: [
      { time: '10:00', title: '1組目〜6組目（各50分）', text: 'ご相談時間は、お申し込みの順に調整してご案内します。' },
    ],
    speakers: [{ role: 'ルートシード株式会社　担当コンサルタント' }],
  },
  {
    sample: true, kind: 'seminar', id: 'x05', dummy: true,
    title: '補助金・許認可の手続き　基礎講座',
    sub: '事業に関わる手続きの流れと、相談の前に準備するもの',
    learnLabel: 'このセミナーで分かること',
    learn: [
      '補助金の申請から受け取りまでの一般的な流れ',
      '事業に関わる主な許認可と、確認の手順',
      '専門家に相談する前に準備しておく書類',
    ],
    category: '手続き',
    date: '2027-03-05', start: '14:00', end: '15:30',
    format: 'online',
    venue: '',
    online: 'Zoom（お申し込みの方に参加URLをお送りします）',
    target: '新しい事業や設備投資で、補助金や許認可の手続きを検討している方',
    targetList: [
      '補助金の申請をはじめて検討している方',
      '事業の追加や変更で、どの許認可が必要か確認したい方',
    ],
    fee: 0, capacity: 40, booked: 37,
    deadline: '2027-03-03T17:00:00+09:00',
    img: 'assets/photo/E08-docs-seal.jpg', imgW: 1536, imgH: 1024,
    imgPos: '55% 50%', illust: 'assets/illust/K06-docs.jpg', illustW: 1024, illustH: 1024, illustPos: '50% 50%',
    lead: '補助金や許認可の手続きは、準備を始める時期によって結果が変わることがあります。この講座では、手続きの一般的な流れと、専門家に相談する前に準備しておく書類を説明します。',
    body: [
      '個別の補助金の採択や、許認可の取得をお約束するものではありません。制度の内容は開催時点のものをご案内します。',
    ],
    program: [
      { time: '14:00', title: '開会', text: '' },
      { time: '14:05', title: '補助金の申請から受け取りまでの流れ', text: '' },
      { time: '14:40', title: '事業に関わる主な許認可と、確認の手順', text: '' },
      { time: '15:10', title: '質疑応答', text: '' },
      { time: '15:30', title: '終了', text: '' },
    ],
    speakers: [{ role: '併設の行政書士事務所　担当者' }],
  },
  {
    sample: true, kind: 'seminar', id: 'x06', dummy: true,
    title: '年末の資金繰り点検セミナー',
    sub: '年末・年度末に向けて、手元資金の見通しを確認します',
    learnLabel: 'このセミナーで分かること',
    learn: [
      '年末の支払いと入金の時期を、一覧にして確認する方法',
      '資金が不足しやすい時期に向けて、早めに打てる手',
    ],
    category: '経営改善',
    date: '2026-12-10', start: '14:00', end: '15:30',
    format: 'venue',
    venue: '（仮）ルートシード株式会社 セミナールーム',
    online: '',
    target: '年末・年度末の資金繰りを見直したい経営者・経理担当の方',
    targetList: ['年末の支払いと入金の時期を一覧にして確認したい方'],
    fee: 0, capacity: 20, booked: 14,
    deadline: '2026-12-03T17:00:00+09:00',
    img: 'assets/photo/E02-consult-hands.jpg', imgW: 1536, imgH: 1024,
    imgPos: '50% 50%', illust: 'assets/illust/K04-steps.jpg', illustW: 1536, illustH: 1024, illustPos: '25% 25%',
    lead: '年末は賞与や仕入れの支払いが重なり、資金が不足しやすい時期です。入金と支払いの時期を一覧にし、早めに打てる手を確認します。',
    body: [],
    program: [
      { time: '14:00', title: '開会', text: '' },
      { time: '14:05', title: '年末の支払いと入金を一覧にする', text: '' },
      { time: '15:00', title: '質疑応答', text: '' },
      { time: '15:30', title: '終了', text: '' },
    ],
    speakers: [{ role: 'ルートシード株式会社　経営コンサルタント' }],
  },
  {
    sample: true, kind: 'seminar', id: 'x10', dummy: true,
    title: '事業承継とM&Aを同時に考える経営者のための、株式・不動産・借入金の整理と後継者への説明の進め方',
    sub: '長いタイトル・長い会場名でもレイアウトが崩れないかを確認するための仮のセミナーです',
    learnLabel: 'このセミナーで分かること',
    learn: [
      '株式・事業用の不動産・借入金を、1つの一覧にまとめる方法',
      '後継者や家族に説明する相手と、説明の順番',
      '金融機関に相談する時期',
    ],
    category: '事業承継',
    date: '2027-03-18', start: '13:00', end: '17:00',
    format: 'hybrid',
    venue: '（仮）ルートシード株式会社 本社ビル3階 大会議室（エレベーターをご利用ください。受付は1階の総合案内です）',
    online: 'Zoom（お申し込みの方に参加URLをお送りします）',
    target: '株式や事業用の不動産、金融機関からの借入金の引き継ぎ方を、後継者や家族と一緒に整理したい経営者・後継候補の方',
    targetList: [
      '株式や事業用の不動産を、誰に、どの順番で引き継ぐかを整理したい方',
      '金融機関からの借入金や個人保証の扱いを、後継者に説明する準備をしたい方',
    ],
    fee: 0, capacity: 24, booked: 9,
    deadline: '2027-03-15T17:00:00+09:00',
    img: 'assets/photo/PB5-after-handover.jpg', imgW: 1536, imgH: 1024,
    imgPos: '50% 50%', illust: 'assets/illust/K03-succession.jpg', illustW: 1536, illustH: 1024, illustPos: '50% 35%',
    lead: '事業承継とM&Aのどちらを選ぶ場合でも、株式・事業用の不動産・借入金の整理は避けて通れません。この講座では、3つを一覧にまとめる方法と、後継者や家族に説明する順番を解説します。',
    body: ['後半は、一覧表の見本を使って、ご自身の会社に当てはめて書き出します。'],
    program: [
      { time: '13:00', title: '開会', text: '' },
      { time: '13:05', title: '第1部　株式・不動産・借入金を一覧にする', text: '誰が持っているか、いくらか、引き継ぐときに必要な手続きは何かを書き出します。' },
      { time: '14:30', title: '休憩', text: '' },
      { time: '14:45', title: '第2部　後継者・家族への説明の順番', text: '説明する相手と順番、金融機関への相談の時期を整理します。' },
      { time: '16:30', title: '質疑応答', text: '' },
      { time: '17:00', title: '終了', text: '' },
    ],
    speakers: [{ role: 'ルートシード株式会社　経営コンサルタント' }],
  },

  /* ---- 開催終了 ---- */
  {
    sample: true, kind: 'seminar', id: 'x07', dummy: true,
    title: '事業承継の進め方　親族内承継と従業員承継の違い',
    sub: '', category: '事業承継',
    date: '2026-11-12', start: '14:00', end: '16:00', format: 'venue',
    venue: '（仮）ルートシード株式会社 セミナールーム', online: '',
    target: '事業承継を検討している経営者の方', targetList: [],
    fee: 0, capacity: 30, booked: 26,
    deadline: '2026-11-09T17:00:00+09:00',
    img: 'assets/photo/E03-workshop-two.jpg', imgW: 1024, imgH: 1536,
    imgPos: '50% 40%', illust: 'assets/illust/K07-seminar.jpg', illustW: 1536, illustH: 1024, illustPos: '50% 80%',
    lead: '親族内承継と従業員承継で、準備の順番や必要な手続きがどう変わるかを説明しました。',
    body: [], program: [], speakers: [{ role: 'ルートシード株式会社　経営コンサルタント' }],
  },
  {
    sample: true, kind: 'seminar', id: 'x08', dummy: true,
    title: '経営計画のつくり方　3年後の姿から逆算する',
    sub: '', category: '経営改善',
    date: '2026-10-22', start: '15:00', end: '16:30', format: 'online',
    venue: '', online: 'Zoom',
    target: '経営計画を見直したい経営者の方', targetList: [],
    fee: 0, capacity: 50, booked: 33,
    deadline: '2026-10-20T17:00:00+09:00',
    img: 'assets/photo/PB7-plan-wall.jpg', imgW: 1024, imgH: 1536,
    imgPos: '50% 35%', illust: 'assets/illust/K09-words.jpg', illustW: 1536, illustH: 1024, illustPos: '50% 50%',
    lead: '3年後の売上と体制を先に決め、そこから今年取り組むことを決める手順を説明しました。',
    body: [], program: [], speakers: [{ role: 'ルートシード株式会社　経営コンサルタント' }],
  },
  {
    sample: true, kind: 'seminar', id: 'x09', dummy: true,
    title: 'M&A 個別相談会',
    sub: '', category: 'M&A',
    date: '2026-09-17', start: '10:00', end: '17:00', format: 'venue',
    venue: '（仮）ルートシード株式会社 相談室', online: '',
    target: 'M&Aを検討している経営者の方', targetList: [],
    fee: 0, capacity: 6, capacityUnit: '組', booked: 6,
    deadline: '2026-09-14T17:00:00+09:00',
    img: 'assets/photo/PB2-consult-hardware.jpg', imgW: 1024, imgH: 1536,
    imgPos: '50% 45%', illust: 'assets/illust/K02-consult.jpg', illustW: 1536, illustH: 1024, illustPos: '50% 50%',
    lead: '1組50分で、M&Aの検討状況に合わせて個別にお話を伺いました。',
    body: [], program: [], speakers: [{ role: 'ルートシード株式会社　M&A担当コンサルタント' }],
  },
];

/* 全セミナー共通の注意事項（個別に notes を書いた場合は追加で表示） */
RS.COMMON_NOTES = [
  '同業の方、営業を目的とした方のご参加はお断りする場合があります。',
  '定員を超えた場合は、先着順で受付を終了します。',
  'お申し込み後のキャンセルは、開催日の前日までにお問い合わせフォームからご連絡ください。',
  'オンラインで参加される方には、開催日の前日までに参加URLをメールでお送りします。',
  '天候や講師の都合により、開催を中止・延期する場合があります。その際はメールでご連絡します。',
  '講座の内容は一般的な情報の提供を目的としたもので、個別の案件への助言ではありません。',
];

/* お支払い方法・受付状況のパターンを、それぞれ1つの開催として一覧に並べる（内容は仮）
   - payMethod：その開催のお支払い方法（card＝カードのみ・資料の案／invoice＝請求書払いだけ・検討案／both＝カードと請求書から選ぶ・検討案）
   - status：受付状況を日付に関係なく固定する（受付開始前・満席・受付終了・中止・開催終了の見本）
   管理画面（RS.SEMINARS を使う）には出さない */
RS.PATTERNS = (() => {
  const src = (id) => RS.SAMPLES.find((x) => x.id === id) || RS.SAMPLES[0];
  const mk = (from, o) => { const b = { ...src(from) }; delete b.sample; delete b.dummy; return Object.assign(b, { pattern: true, titleNote: '仮', opensAt: null, tbd: {} }, o); };
  return [
    mk('x03', { id: 'p-invoice', payMethod: 'invoice', date: '2027-04-22', deadline: '2027-04-19T17:00:00+09:00', booked: 8, fee: 3000 }),
    mk('x01', { id: 'p-both', payMethod: 'both', date: '2027-05-12', deadline: '2027-05-10T17:00:00+09:00', booked: 12, fee: 5000, feeNote: '税込' }),
    mk('x05', { id: 's-few', status: 'few', date: '2027-04-21', deadline: '2027-04-19T17:00:00+09:00', capacity: 40, booked: 37 }),
    mk('x10', { id: 's-soon', status: 'soon', date: '2027-05-26', opensAt: '2027-03-15T10:00:00+09:00', deadline: '2027-05-24T17:00:00+09:00', booked: 0 }),
    mk('x04', { id: 's-full', status: 'full', date: '2027-03-25', deadline: '2027-03-22T17:00:00+09:00', capacity: 6, booked: 6 }),
    mk('x02', { id: 's-closed', status: 'closed', date: '2027-03-04', deadline: '2027-02-26T17:00:00+09:00' }),
    mk('x11', { id: 's-cancelled', status: 'cancelled', date: '2027-03-26', deadline: '2027-03-23T17:00:00+09:00' }),
    mk('x07', { id: 's-ended', status: 'ended' }),
  ];
})();
RS.PAY_SHORT = { card: 'カード決済', invoice: '請求書払い（銀行振込）', both: 'カード・請求書から選べます' };
RS.payOf = (s) => s.payMethod || 'card';
/* 詳細・申込のページでは、開いている開催のお支払い方法で表示する（?method= を付けた場合はそちらを優先） */
(() => {
  const q = new URLSearchParams(location.search);
  const s = [...RS.SEMINARS, ...RS.PATTERNS].find((x) => x.id === q.get('id'));
  if (s && !RS.METHODS[q.get('method')]) RS.METHOD = RS.payOf(s);
})();
