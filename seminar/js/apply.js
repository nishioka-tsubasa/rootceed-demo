/* =========================================================
   セミナー・イベントの申込：入力 → 確認 →（有料）お支払い → 完了
   カンプ：送信・メール配信・決済は行いません。カード情報を入力・保存する画面も作りません。
   apply.html?id=ma-open                 … 無料セミナー：入力
   apply.html?id=shigyo-ma&state=open    … 全5回の勉強会：入力（全5回まとめて）
     &unit=each                          … 回ごとに申し込む場合（受講する回を選ぶ）
   &step=confirm|done                    … 確認・完了画面を直接表示（見本の値を入れて表示）
   &demo=error / &demo=race              … エラー表示／送信時に満席
   &pay=redirect|stripe|processing|success|failed|canceled|retry … お支払いの各状態（有料のみ）
   &method=invoice|both                  … 請求書払い（検討案）。宛名は会社名・氏名から自動で作る（js/form-config.js）
   「申込の受付」と「入金の確認」は別の状態として表示する
   ========================================================= */
(() => {
  const { esc, icon } = RS;
  const M = RS.FORM_MSG;
  const qs = new URLSearchParams(location.search);
  const DEMO = qs.get('demo');
  const main = document.getElementById('fl-main');
  const selWrap = document.getElementById('sel-wrap');
  const KEY = 'rs4-apply';
  const SAMPLE = { name: '見本 花子', company: RS.METHOD === 'card' ? '' : '〇〇会計事務所', email: 'sample@example.com', tel: '', attend: 'venue', note: '', agree: true,
    paymethod: qs.get('paymethod') || (RS.METHOD === 'invoice' ? 'invoice' : 'card'), billsame: 'same' };
  const PAYS = ['redirect', 'stripe', 'processing', 'success', 'failed', 'canceled', 'retry'];

  const applicable = (s) => !!s && RS.canApply(RS.status(s));
  const options = RS.all().filter(applicable).sort((a, b) => a.date.localeCompare(b.date));
  const reqId = qs.get('id') || '';
  const reqSem = RS.byId(reqId);

  let values = {};
  try { values = JSON.parse(sessionStorage.getItem(KEY) || '{}'); } catch {}
  if (applicable(reqSem)) values.seminar = reqId;
  else if (!applicable(RS.byId(values.seminar))) values.seminar = '';
  if (!values.billsame) values.billsame = 'same';   // 請求書の宛名は、申込の会社名・氏名を使うのが初期値
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(values)); } catch {} };
  const errors = {};
  const sem = () => RS.byId(values.seminar);
  const isCourse = () => sem()?.kind === 'course';
  const setUnit = () => { const s = sem(); RS.APPLY_UNIT = qs.get('unit') === 'each' ? 'each' : (s?.applyUnit || 'bundle'); };
  setUnit();
  const each = () => isCourse() && RS.APPLY_UNIT === 'each';
  if (qs.get('session') && !(values.sessions || []).length) values.sessions = [Number(qs.get('session'))];
  const fields = () => RS.FORM_FIELDS.filter((f) => !f.when || f.when(sem(), values));
  const paidNow = () => !!sem() && RS.isPaid(sem());
  const invoice = () => paidNow() && RS.byInvoice(sem(), values);   // 請求書払い（検討案）
  const cardPay = () => paidNow() && !invoice();

  const nSess = () => (each() ? (values.sessions || []).length : (sem()?.series?.length || 1));
  const amount = () => {
    const s = sem(); if (!s || !RS.isPaid(s)) return null;
    if (s.fee > 0) return { text: (s.fee * (each() ? nSess() : 1)).toLocaleString('ja-JP'), tbd: false };
    return { text: 'XX,XXX', tbd: true };
  };
  const amountNote = () => {
    const a = amount(); if (!a) return '';
    return a.tbd ? `受講料は調整中のため、仮の表示です（${each() ? `選んだ${nSess()}回分` : `全${sem().series.length}回分をまとめて`}お支払いいただく形）。` : '税込';
  };
  const unitText = () => (each() ? `回ごとのお申し込み（${(values.sessions || []).slice().sort((a, b) => a - b).map((n) => `第${n}回`).join('・') || '未選択'}）` : `全${sem().series.length}回まとめてのお申し込み`);

  const validate = (f) => {
    const v = values[f.name];
    if (f.type === 'agree') return f.required && !v ? M.agree : '';
    if (f.type === 'sessions') return f.required && !(v && v.length) ? M.required(f) : '';
    const s = (v ?? '').toString().trim();
    if (!s) return f.required ? M.required(f) : '';
    if (f.max && [...s].length > f.max) return M.max(f);
    if (f.type === 'email' && !/^[^\s@＠]+@[^\s@＠]+\.[^\s@＠]+$/.test(s)) return M.email;
    if (f.type === 'tel') { const d = s.replace(/[\s\-‐－ー()（）]/g, '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0)); if (!/^0\d{9,10}$/.test(d)) return M.tel; }
    if (f.type === 'seminar' && !options.some((o) => o.id === s)) return M.required(f);
    if ((f.type === 'attend' || f.type === 'paymethod' || f.type === 'billsame') && !f.options.some(([k]) => k === s)) return M.required(f);
    return '';
  };

  const steps = () => (cardPay()
    ? [['input', '入力'], ['confirm', '確認'], ['pay', 'お支払い'], ['done', '完了']]
    : [['input', '入力'], ['confirm', '確認'], ['done', '完了']]);
  const renderSteps = (cur) => {
    const st = steps();
    const ci = st.findIndex(([k]) => k === cur);
    document.getElementById('stp').innerHTML = st.map(([k, t], i) => `<li class="${i < ci ? 'is-done' : ''}"${i === ci ? ' aria-current="step"' : ''}><span>${t}</span><span class="vh">${i < ci ? '（済み）' : i === ci ? '（現在の手順）' : ''}</span></li>`).join('');
  };

  const eIco = '<svg class="e-ico" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor"/><path d="M10 5.2v6.2" stroke="#fff" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="14.6" r="1.2" fill="#fff"/></svg>';
  const fSem = RS.FORM_FIELDS.find((f) => f.type === 'seminar');
  const mqWide = matchMedia('(min-width: 768px)');
  mqWide.addEventListener('change', () => { const m = document.getElementById('sel-more'); if (m && mqWide.matches) m.open = true; });
  const optLabel = (o) => { const p = RS.dateParts(o); return o.dateApprox ? `${p.m}月頃開始　${o.title}（${RS.kindLabel(o)}）` : `${p.m}/${p.d}（${p.dow}）${o.title}（${RS.kindLabel(o)}）`; };
  const renderSel = (step) => {
    const s = sem();
    const pickOpen = !s || errors.seminar;
    const select = `<label class="fld__lb" for="f-seminar">${s ? `別の${RS.SEC}に変更する` : `申し込む${RS.SEC}を選んでください`} <span class="badge badge--req">必須</span></label>
      <div class="fld__ctl"><select class="inp" id="f-seminar" name="seminar" required aria-required="true"${errors.seminar ? ' aria-invalid="true"' : ''} aria-describedby="err-seminar">
        <option value="">選んでください</option>
        ${options.map((o) => `<option value="${o.id}"${o.id === values.seminar ? ' selected' : ''}>${esc(optLabel(o))}</option>`).join('')}
      </select></div>
      ${options.length ? '' : `<p class="fld__help">現在、受付中の${RS.SEC}はありません。</p>`}
      <p class="fld__err" id="err-seminar"${errors.seminar ? '' : ' hidden'}>${eIco}<span>${esc(errors.seminar || '')}</span></p>`;
    if (!s) {
      selWrap.innerHTML = `<h2 class="vh" id="sel-h">お申し込みの${RS.SEC}</h2><div class="sel sel--empty"><div class="sel__pick">${select}</div></div>`;
    } else {
      const p = RS.dateParts(s), pic = RS.pic(s);
      const a = amount();
      selWrap.innerHTML = `
      <div class="sel" data-step="${step}">
        <figure class="sel__img pic" style="--pos:${pic.pos}"><img src="${pic.src}" alt="" width="${pic.w}" height="${pic.h}"></figure>
        <div class="sel__body">
          <div class="sel__lb"><h2 id="sel-h">お申し込みの${RS.kindWord(s)}</h2>
            ${step === 'input' ? `<button class="sel__change" type="button" id="sel-change" aria-expanded="${pickOpen ? 'true' : 'false'}" aria-controls="sel-pick">変更する</button>` : ''}</div>
          <p class="sel__t">${esc(s.title)}${s.titleNote ? `<small class="ev__tn">（${esc(s.titleNote)}）</small>` : ''}</p>
          <p class="sel__kind">${RS.kindTag(s)}${RS.feeTag(s)}</p>
        </div>
        <div class="sel__row">
          <dl class="sel__facts">
            ${s.kind === 'course'
              ? `<div><dt>日程</dt><dd><span class="big num">${p.m}月</span>頃 開始・全${s.series.length}回</dd></div>`
              : `<div><dt>日時</dt><dd><span class="big num">${p.m}.${p.d}</span>（${p.dow}）${RS.fmtTime(s)}</dd></div>`}
            <div><dt>${s.kind === 'course' ? '受講料' : '参加費'}</dt><dd>${a ? `<b>${a.text}円</b>${a.tbd ? '<span class="tbd">金額は調整中</span>' : '（税込）'}` : `<b>${RS.fmtFee(s)}</b>`}</dd></div>
          </dl>
          <details class="sel__more" id="sel-more"${step !== 'input' ? ' data-keep-open' : ''}>
            <summary><span>${s.kind === 'course' ? '申込方法・形式・申込期限を見る' : '形式・申込期限を見る'}</span></summary>
            <dl class="sel__facts">
              ${s.kind === 'course' ? `<div><dt>申込方法</dt><dd>${esc(unitText())}</dd></div>` : ''}
              <div><dt>形式</dt><dd>${RS.formatText(s)}</dd></div>
              <div><dt>申込期限</dt><dd>${RS.fmtDeadline(s.deadline)}${RS.isTbd(s, 'deadline') ? '（予定）' : ''}</dd></div>
            </dl>
          </details>
        </div>
        ${step === 'input' ? `<div class="sel__pick" id="sel-pick"${pickOpen ? '' : ' hidden'}>${select}</div>` : ''}
      </div>`;
      const more = document.getElementById('sel-more');
      if (mqWide.matches || more.hasAttribute('data-keep-open')) more.open = true;
    }
    const sel = document.getElementById('f-seminar');
    sel?.addEventListener('change', () => {
      values.seminar = sel.value; save(); setUnit();
      errors.seminar = validate(fSem);
      collect(); render('input', false); document.getElementById('f-seminar')?.focus();
    });
    document.getElementById('sel-change')?.addEventListener('click', (e) => {
      const pick = document.getElementById('sel-pick');
      const open = pick.hidden; pick.hidden = !open; e.currentTarget.setAttribute('aria-expanded', String(open));
      if (open) document.getElementById('f-seminar').focus();
    });
  };

  const badge = (f) => (f.required ? '<span class="badge badge--req">必須</span>' : '<span class="badge badge--opt">任意</span>');
  const errHtml = (f) => `<p class="fld__err" id="err-${f.name}"${errors[f.name] ? '' : ' hidden'}>${eIco}<span>${esc(errors[f.name] || '')}</span></p>`;
  const desc = (f) => [f.help ? `help-${f.name}` : '', `err-${f.name}`].filter(Boolean).join(' ');
  const radio = (f) => ['attend', 'paymethod', 'billsame'].includes(f.type);
  const firstId = (f) => (radio(f) ? `f-${f.name}-${f.options[0][0]}` : f.type === 'sessions' ? `f-${f.name}-1` : `f-${f.name}`);

  // 請求書の宛名のプレビュー（入力に合わせて自動で変わる）
  const billPv = () => {
    const a = RS.billAddr(values);
    return `<p class="bill__lb">請求書に入る宛名${a.auto ? '<span class="bill__auto">申込の内容から自動で入ります</span>' : ''}</p>
      ${a.to ? `<p class="bill__to">${esc(a.to)}${a.sub ? '' : ` <span>${a.hon}</span>`}</p>${a.sub ? `<p class="bill__sub">${esc(a.sub)} <span>様</span></p>` : ''}`
        : `<p class="bill__empty">${values.billsame === 'other' ? '下の「宛名」を入力すると、ここに表示されます。' : '上の「氏名」「会社名・団体名」を入力すると、ここに表示されます。'}</p>`}`;
  };
  const fieldHtml = (f) => {
    const v = values[f.name] ?? '';
    const inv = errors[f.name] ? ' aria-invalid="true"' : '';
    const req = f.required ? ' required aria-required="true"' : '';
    if (f.type === 'sessions') {
      const s = sem(); const picked = values.sessions || [];
      return `
      <fieldset class="fld" data-f="${f.name}" aria-describedby="help-${f.name} err-${f.name}">
        <legend class="fld__lb">${esc(f.question)} ${badge(f)}</legend>
        <p class="fld__help" id="help-${f.name}">回ごとのお申し込みに対応するかは調整中です。ここでは「回ごと」にした場合の画面を表示しています。</p>
        <div class="fld__ctl sess${errors[f.name] ? ' is-invalid' : ''}">${s.series.map((x) => `
          <label class="sess__o"><input type="checkbox" id="f-${f.name}-${x.no}" name="${f.name}" value="${x.no}"${picked.includes(x.no) ? ' checked' : ''}${inv}><span><b>第<span class="num">${x.no}</span>回</b><small>${esc(x.when)}</small><em>${esc(x.theme)}（テーマ案）</em></span></label>`).join('')}
        </div>
        ${errHtml(f)}
      </fieldset>`;
    }
    if (f.type === 'agree') return `
      <div class="fld" data-f="${f.name}">
        <p class="fld__lb" id="lb-agree">内容をご確認のうえ、同意してください ${badge(f)}</p>
        <div class="privacy" tabindex="0" role="region" aria-label="個人情報の取り扱い（要約）">
          <h3>利用の目的</h3><p>お預かりした個人情報は、セミナー・イベントの受付、開催に関するご連絡、当日の受付${paidNow() ? '、受講料のお支払いの確認' : ''}${invoice() ? '、請求書の作成・送付' : ''}、今後の開催のご案内に利用します。</p>
          <h3>第三者への提供</h3><p>法令に基づく場合を除き、ご本人の同意なく第三者に提供することはありません。${invoice() ? '請求書の作成に外部のサービス（会計ソフトなど）を使う場合は、宛名・メールアドレス・金額をそのサービスに送ります（使うかどうかは検討中です）。' : ''}${cardPay() ? 'お支払いの手続きのため、決済サービス（Stripe）にお名前・メールアドレス・金額を送ります。カード番号は決済サービスの画面で入力していただき、当社では受け取りません。' : ''}</p>
          <h3>保存の期間・お問い合わせ</h3><p>保存の期間と、開示・訂正・削除のご依頼の方法は、個人情報の取り扱いの全文に記載します。</p>
        </div>
        <p class="privacy-link"><a class="txtlink" href="privacy.html" target="_blank" rel="noopener"><span>個人情報の取り扱い（全文）</span>${icon.ext}<span class="vh">別のタブで開きます</span></a></p>
        <label class="cbx"><input type="checkbox" id="f-agree" name="agree"${req}${inv} aria-describedby="err-agree"${v ? ' checked' : ''}><span>${esc(f.label)}</span></label>
        ${errHtml(f)}
      </div>`;
    if (f.type === 'paymethod') return `
      <fieldset class="fld" data-f="${f.name}" aria-describedby="err-${f.name}">
        <legend class="fld__lb">${esc(f.question)} ${badge(f)}</legend>
        <div class="fld__ctl opts${errors[f.name] ? ' is-invalid' : ''}">${f.options.map(([k, t, d]) => `
          <label class="opt"><input type="radio" id="f-${f.name}-${k}" name="${f.name}" value="${k}"${v === k ? ' checked' : ''}${req}${inv}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}
        </div>
        ${errHtml(f)}
      </fieldset>`;
    if (f.type === 'billsame') return `
      <fieldset class="fld" data-f="${f.name}" aria-describedby="help-${f.name} err-${f.name}">
        <legend class="fld__lb">${esc(f.question)} ${badge(f)}</legend>
        <p class="fld__help" id="help-${f.name}">請求書はメールでお送りします（PDF）。宛名は、上で入力した会社名・氏名から自動で入ります。</p>
        <div class="fld__ctl bsame${errors[f.name] ? ' is-invalid' : ''}">${f.options.map(([k, t]) => `
          <label class="cbx cbx--r"><input type="radio" id="f-${f.name}-${k}" name="${f.name}" value="${k}"${v === k ? ' checked' : ''}${req}${inv}><span>${t}</span></label>`).join('')}
        </div>
        ${errHtml(f)}
        <div class="bill" id="bill-pv" aria-live="polite">${billPv()}</div>
      </fieldset>`;
    if (f.type === 'attend') return `
      <fieldset class="fld" data-f="${f.name}" aria-describedby="err-${f.name}">
        <legend class="fld__lb">${esc(f.question || f.label)} ${badge(f)}</legend>
        <p class="fld__help">会場とオンラインの両方で開催します。どちらで参加するかを選んでください。</p>
        <div class="fld__ctl opts${errors[f.name] ? ' is-invalid' : ''}">${f.options.map(([k, t, d]) => `
          <label class="opt"><input type="radio" id="f-${f.name}-${k}" name="${f.name}" value="${k}"${v === k ? ' checked' : ''}${req}${inv}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}
        </div>
        ${errHtml(f)}
      </fieldset>`;
    const common = `id="f-${f.name}" name="${f.name}"${req}${inv} aria-describedby="${desc(f)}"`;
    let ctl;
    if (f.type === 'textarea') {
      const n = [...v].length;
      ctl = `<textarea class="inp" ${common} rows="6">${esc(v)}</textarea><p class="fld__count${n > f.max ? ' is-over' : ''}" id="cnt-${f.name}"><span>${n}</span>／${f.max}文字</p>`;
    } else {
      const t = f.type === 'email' ? 'email' : f.type === 'tel' ? 'tel' : 'text';
      ctl = `<input class="inp" type="${t}" ${common} value="${esc(v)}"${f.autocomplete ? ` autocomplete="${f.autocomplete}"` : ''}${f.inputmode ? ` inputmode="${f.inputmode}"` : ''}${f.placeholder ? ` placeholder="${esc(f.placeholder)}"` : ''}${f.type === 'email' ? ' autocapitalize="off" spellcheck="false"' : ''}>`;
    }
    return `
      <div class="fld${f.type === 'tel' ? ' fld--half' : ''}" data-f="${f.name}">
        <label class="fld__lb" for="f-${f.name}">${esc(f.label)} ${badge(f)}</label>
        ${f.help ? `<p class="fld__help" id="help-${f.name}">${esc(f.help)}</p>` : ''}
        <div class="fld__ctl">${ctl}</div>
        ${errHtml(f)}
      </div>`;
  };

  const showErr = (f) => {
    const msg = errors[f.name];
    const el = document.getElementById(`err-${f.name}`);
    if (!el) return;
    el.hidden = !msg; el.querySelector('span').textContent = msg || '';
    const inputs = radio(f) || f.type === 'sessions' ? document.querySelectorAll(`[name="${f.name}"]`) : [document.getElementById(`f-${f.name}`)];
    inputs.forEach((inp) => { if (!inp) return; if (msg) inp.setAttribute('aria-invalid', 'true'); else inp.removeAttribute('aria-invalid'); });
    if (radio(f)) document.querySelector(`[data-f="${f.name}"] .fld__ctl`)?.classList.toggle('is-invalid', !!msg);
    if (f.type === 'sessions') document.querySelector('.sess')?.classList.toggle('is-invalid', !!msg);
  };
  const renderSummary = () => {
    const list = fields().filter((f) => errors[f.name]);
    const box = document.getElementById('esum');
    if (!box) return;
    if (!list.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.hidden = false;
    box.innerHTML = `<h2 id="esum-t">${eIco}入力内容をご確認ください（${list.length}件）</h2>
      <ul>${list.map((f) => `<li><a href="#${firstId(f)}">${errors[f.name].includes(f.label) || ['agree', 'attend', 'seminar', 'sessions', 'paymethod', 'billsame'].includes(f.type) ? '' : esc(f.label) + '：'}${esc(errors[f.name])}</a></li>`).join('')}</ul>`;
  };
  const collect = () => {
    fields().forEach((f) => {
      if (f.type === 'seminar') return;
      if (radio(f)) { const c = document.querySelector(`[name="${f.name}"]:checked`); if (c) values[f.name] = c.value; return; }
      if (f.type === 'sessions') { const cs = document.querySelectorAll(`[name="${f.name}"]`); if (cs.length) values[f.name] = [...cs].filter((c) => c.checked).map((c) => Number(c.value)); return; }
      const el = document.getElementById(`f-${f.name}`); if (!el) return;
      values[f.name] = f.type === 'agree' ? el.checked : el.value;
    });
    save();
  };

  let pendingFocus = null;
  const renderInput = () => {
    const reqBlocked = reqSem && !applicable(reqSem) && !values.seminar;
    const s = sem();
    const groups = RS.FORM_GROUPS.map(([g, t]) => [g, t, fields().filter((f) => f.group === g)]).filter(([, , fs]) => fs.length);
    const rs = reqSem ? RS.status(reqSem) : null;
    main.innerHTML = `
      ${reqBlocked ? `<div class="closed-box" role="status" style="margin-top:2.4rem"><b>${RS.statusTag(rs)}</b><p><strong>「${esc(reqSem.title)}」は、${RS.STATUS_LABEL[rs]}のためお申し込みいただけません。</strong><br>${rs === 'soon' ? `受付開始は${RS.fmtDeadline(reqSem.opensAt).replace(/（.）.*/, '')}頃の予定です。` : ''}${options.length ? `受付中の${RS.SEC}から選んでください。` : ''}</p></div>` : ''}
      ${s && paidNow() ? `<div class="pay-pre"><p class="pay-pre__t">${icon.yen}この${RS.kindWord(s)}は有料です</p><p>${RS.METHOD === 'card' ? '確認画面の後、決済サービス（Stripe）の画面でカード払いをします。<b>お支払いの確認後に受講が確定します。</b>'
        : RS.METHOD === 'invoice' ? 'お申し込みの後、請求書をメールでお送りします（宛名は、入力した会社名・氏名から自動で入ります）。<b>お振り込みの確認後に受講が確定します。</b>'
        : 'お支払い方法は、クレジットカードと請求書（銀行振込）から選べます。<b>どちらも、お支払いの確認後に受講が確定します。</b>'}</p>${RS.METHOD === 'card' ? '' : '<p class="pay-pre__k">請求書払いは、ご要望をもとにした検討案の画面です。</p>'}</div>` : ''}
      <div class="esum" id="esum" tabindex="-1" role="alert" aria-labelledby="esum-t" hidden></div>
      <form id="form" novalidate aria-labelledby="fh-title">
        <h2 class="vh" id="step-h" tabindex="-1">お申し込み内容の入力</h2>
        ${groups.map(([g, t, fs], i) => `
        <section class="fs" aria-labelledby="fs-${g}">
          <h3 class="fs__h" id="fs-${g}"><span class="num">${String(i + 1).padStart(2, '0')}</span>${g === 'person' && s?.kind === 'course' ? '受講される方の情報' : t}</h3>
          ${g === 'person' ? '<p class="fs__desc"><span class="badge badge--req">必須</span> は必ずご入力ください。<span class="badge badge--opt">任意</span> は空欄でも構いません。</p>' : ''}
          ${fs.map(fieldHtml).join('')}
        </section>`).join('')}
        <div class="fact">
          <button class="btn btn--primary btn--lg" type="submit" aria-describedby="nosel">入力内容を確認する${icon.arrow}</button>
          <a class="btn btn--ghost" href="${s ? `detail.html?id=${s.id}${keepQs()}` : 'list.html'}">${s ? `${RS.kindWord(s)}の詳細に戻る` : `${RS.SEC}一覧に戻る`}</a>
          <p class="fact__note" id="nosel">まだ申し込みは確定しません。次の画面で内容を確認してから${cardPay() ? 'お支払いに進みます' : '確定します'}。</p>
        </div>
      </form>`;
    renderSummary();
    const form = document.getElementById('form');
    const touched = new Set();
    const fieldOf = (el) => fields().find((f) => f.name === el.name);
    const recheck = (f) => { errors[f.name] = validate(f); showErr(f); renderSummary(); };
    form.addEventListener('input', (e) => {
      const f = fieldOf(e.target); if (!f) return;
      if (f.type === 'sessions') { collect(); recheck(f); return; }
      values[f.name] = f.type === 'agree' ? e.target.checked : e.target.value; save();
      if (f.type === 'textarea') {
        const c = document.getElementById(`cnt-${f.name}`); const n = [...e.target.value].length;
        c.querySelector('span').textContent = n; c.classList.toggle('is-over', n > f.max);
      }
      if (errors[f.name] || f.type === 'agree' || f.type === 'attend') recheck(f);
      if (['name', 'company', 'billto', 'billdept'].includes(f.name)) { const b = document.getElementById('bill-pv'); if (b) b.innerHTML = billPv(); }
    });
    form.addEventListener('change', (e) => {
      const f = fieldOf(e.target); if (!f) return;
      if (f.type === 'paymethod' || f.type === 'billsame') {
        // 表示する項目が変わるため、入力中の値を残したまま描き直す
        collect(); errors[f.name] = ''; pendingFocus = e.target.id; render('input', false); return;
      }
      if (f.type === 'agree' || f.type === 'attend') recheck(f);
    });
    form.addEventListener('focusout', (e) => {
      const f = fieldOf(e.target); if (!f || ['agree', 'attend', 'sessions', 'paymethod', 'billsame'].includes(f.type)) return;
      if ((values[f.name] ?? '') !== '' || touched.has(f.name)) { touched.add(f.name); recheck(f); }
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      collect();
      const all = [fSem, ...fields().filter((f) => f.type !== 'seminar')];
      all.forEach((f) => { errors[f.name] = validate(f); touched.add(f.name); });
      if (errors.seminar) renderSel('input');
      fields().forEach(showErr);
      renderSummary();
      if (all.some((f) => errors[f.name])) { const b = document.getElementById('esum'); b.focus(); b.scrollIntoView({ block: 'start', behavior: RS.reduced ? 'auto' : 'smooth' }); return; }
      go('confirm');
    });
    document.getElementById('esum').addEventListener('click', (e) => {
      const a = e.target.closest('a'); if (!a) return;
      e.preventDefault();
      const t = document.getElementById(a.getAttribute('href').slice(1));
      t?.focus({ preventScroll: true }); t?.scrollIntoView({ block: 'center', behavior: RS.reduced ? 'auto' : 'smooth' });
    });
    if (pendingFocus) {
      const t = document.getElementById(pendingFocus); pendingFocus = null;
      if (t) { t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'center' }); return true; }
    }
    return false;
  };

  const display = (f) => {
    const v = values[f.name];
    if (f.type === 'agree') return v ? '同意する' : '';
    if (f.type === 'attend' || f.type === 'paymethod') return (f.options.find(([k]) => k === v) || [])[1] || '';
    if (f.type === 'billsame') return RS.billText(values);
    if (f.name === 'billmail') return (v ?? '').toString().trim() || `（空欄のため、${(values.email || '').trim() || '上のメールアドレス'} にお送りします）`;
    if (f.type === 'sessions') return (v || []).slice().sort((a, b) => a - b).map((n) => `第${n}回`).join('・');
    return (v ?? '').toString().trim();
  };
  const amountRow = () => {
    const a = amount(); if (!a) return '';
    return `<p class="pay__fee"><span>お支払い金額${a.tbd ? '' : '（税込）'}<small>${esc(amountNote())}</small></span><span><span class="num">${a.text}</span>円</span></p>`;
  };
  let submitting = false;
  const renderConfirm = () => {
    const s = sem();
    const paid = cardPay();
    const inv = invoice();
    const all = RS.FORM_GROUPS.map(([g, t]) => [t, fields().filter((f) => f.group === g && !f.hideInConfirm)]).filter(([, fs]) => fs.length);
    const singles = all.filter(([, fs]) => fs.length === 1 && fs[0].type !== 'sessions').flatMap(([, fs]) => fs);
    const groups = [...all.filter(([, fs]) => fs.length > 1 || fs[0].type === 'sessions'), ...(singles.length ? [['そのほかの項目', singles]] : [])];
    main.innerHTML = `
      <h2 class="vh" tabindex="-1" id="step-h">入力内容の確認</h2>
      <p class="cf-lead">上の${RS.kindWord(s)}と、入力した内容に誤りがないかご確認ください。「修正」を押すと、その項目の入力欄に戻ります（入力した内容は残ります）。</p>
      <div class="esum" id="race" tabindex="-1" role="alert" hidden></div>
      ${s.kind === 'course' && !each() ? `<section class="cfl-sec"><h3>申込方法</h3><dl class="cfl"><div><dt>申込方法</dt><dd>全${s.series.length}回まとめてのお申し込み（第1回〜第${s.series.length}回）</dd></div></dl></section>` : ''}
      ${groups.map(([t, fs]) => `
      <section class="cfl-sec">
        <h3>${t}</h3>
        <dl class="cfl">${fs.map((f) => { const d = display(f); return `<div><dt>${esc(f.type === 'agree' ? '個人情報の取り扱い' : f.type === 'billsame' ? '請求書の宛名' : f.label)}</dt><dd${d ? '' : ' class="is-empty"'}>${d ? esc(d) : '（未入力）'}</dd><button class="edit" type="button" data-edit="${firstId(f)}">修正<span class="vh">：${esc(f.label)}</span></button></div>`; }).join('')}</dl>
      </section>`).join('')}
      ${paid ? `
      <section class="payx" aria-labelledby="payx-h">
        <h3 id="payx-h">お支払いについて</h3>
        ${amountRow()}
        <ol class="payx__flow">
          <li><b>決済サービス（Stripe）の画面に移動</b>「お支払いに進む」を押すと、決済サービスの画面に移動します。</li>
          <li><b>クレジットカードでお支払い</b>カード番号は決済サービスの画面で入力します。当サイトでは受け取らず、保存もしません。</li>
          <li><b>当サイトに戻り、受講が確定</b>お支払いを確認した時点で受講が確定し、確認のメールをお送りします。</li>
        </ol>
        <p class="payx__sm">お支払いを完了しなかった場合、お申し込みは「お支払い待ち」になり、受講は確定しません。お支払い待ちの席をいつまで確保するかは調整中です。</p>
      </section>` : ''}
      ${inv ? `
      <section class="payx" aria-labelledby="payx-h">
        <h3 id="payx-h">お支払いについて（請求書払い）</h3>
        ${amountRow()}
        <ol class="payx__flow">
          <li><b>請求書をメールでお送りします</b>宛名は「${esc(RS.billText(values).replace('\n', '　'))}」です。お送りする時期は調整中です。</li>
          <li><b>銀行振込でお支払い</b>振込先とお支払いの期限は、請求書に記載します。</li>
          <li><b>入金を確認し、受講が確定</b>お振り込みを確認した時点で受講が確定し、確認のメールをお送りします。</li>
        </ol>
        <p class="payx__sm">お振り込みを確認するまで、受講は確定しません。振込手数料のご負担、期限までにお振り込みがない場合の扱いは調整中です。</p>
      </section>` : ''}
      <p class="cf-note">${paid ? '「お支払いに進む」を押した時点で、お申し込みを受け付けます（受講の確定は、お支払いの確認後です）。' : inv ? '「この内容で申し込む」を押すと、お申し込みを受け付けます（受講の確定は、お振り込みの確認後です）。' : '「この内容で申し込む」を押すと、お申し込みが確定します。'}</p>
      <div class="fact">
        <button class="btn btn--primary btn--lg" type="button" id="submit">${paid ? 'お支払いに進む' : 'この内容で申し込む'}${icon.arrow}</button>
        <button class="btn btn--line" type="button" id="back">入力画面に戻る</button>
      </div>`;
    document.getElementById('back').addEventListener('click', () => go('input'));
    main.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => { pendingFocus = b.dataset.edit; go('input'); }));
    document.getElementById('submit').addEventListener('click', (e) => {
      if (submitting) return;
      submitting = true;
      const b = e.currentTarget;
      b.disabled = true; b.classList.add('is-busy'); b.setAttribute('aria-busy', 'true');
      b.firstChild.textContent = paid ? 'お申し込みを受け付けています' : '送信しています';
      setTimeout(() => {
        if (DEMO === 'race' || !applicable(s)) {
          submitting = false;
          const r = document.getElementById('race');
          r.hidden = false;
          r.innerHTML = `<h2>${eIco}お申し込みを受け付けられませんでした</h2><p style="margin-top:.8rem;font-size:1.45rem;line-height:1.9">入力の間に定員に達したため、「${esc(s.title)}」の受付を終了しました。入力した内容は保存されていません${paid ? '。お支払いの手続きにも進んでいません' : ''}。ほかの開催予定は、${RS.SEC}一覧からご覧いただけます。</p><p style="margin-top:1.2rem"><a href="list.html" style="color:inherit;font-weight:700">${RS.SEC}一覧へ</a></p>`;
          b.disabled = false; b.classList.remove('is-busy'); b.removeAttribute('aria-busy'); b.firstChild.textContent = paid ? 'お支払いに進む' : 'この内容で申し込む';
          r.focus();
          return;
        }
        if (paid) goPay('redirect', true); else go('done', true);   // 請求書払い・無料は、そのまま完了へ
      }, RS.reduced ? 200 : 900);
    });
  };

  /* ---------- お支払いの状態：申込状況と入金状況を分けて表示 ---------- */
  const stRows = (apply, pay, seat) => `
      <dl class="pst">
        <div class="pst__r pst__r--${apply[0]}"><dt>お申し込み</dt><dd><b>${apply[1]}</b>${apply[2] ? `<small>${apply[2]}</small>` : ''}</dd></div>
        <div class="pst__r pst__r--${pay[0]}"><dt>お支払い（入金）</dt><dd><b>${pay[1]}</b>${pay[2] ? `<small>${pay[2]}</small>` : ''}</dd></div>
        <div class="pst__r pst__r--${seat[0]}"><dt>受講</dt><dd><b>${seat[1]}</b>${seat[2] ? `<small>${seat[2]}</small>` : ''}</dd></div>
      </dl>`;
  const recapCard = () => {
    const s = sem(); const a = amount();
    return `<dl class="done__card">
          <div><dt>申込番号</dt><dd><span class="num">RC-XXXX</span><small>お問い合わせの際にお伝えいただく番号です</small></dd></div>
          <div><dt>${RS.kindWord(s)}</dt><dd>${esc(s.title)}</dd></div>
          ${s.kind === 'course' ? `<div><dt>申込方法</dt><dd>${esc(unitText())}</dd></div><div><dt>日程</dt><dd>${RS.fmtDate(s)} 開始<small>各回の日程は、確定後にメールでお知らせします</small></dd></div>` : `<div><dt>日時</dt><dd>${RS.fmtDate(s)}　${RS.fmtTime(s)}</dd></div>`}
          ${a ? `<div><dt>お支払い金額</dt><dd>${a.text}円${a.tbd ? '<small>金額は調整中のため仮の表示です</small>' : '（税込）'}</dd></div>` : ''}
        </dl>`;
  };
  const PAY = {
    redirect: () => `
      <div class="frame pmv">
        <span class="pmv__spin" aria-hidden="true"></span>
        <h2 class="done__h" tabindex="-1" id="step-h">お支払いの画面に移動します</h2>
        <p class="done__lead">お申し込みを受け付けました。続けて、決済サービス（Stripe）の画面でお支払いください。<br>自動で切り替わらない場合は、下のボタンを押してください。</p>
        ${stRows(['ok', '受付済み', ''], ['wait', 'お支払い待ち', 'これから決済サービスの画面でお支払いいただきます'], ['wait', '未確定', 'お支払いの確認後に確定します'])}
        <div class="pmv__acts"><button class="btn btn--primary btn--lg" type="button" data-pay="stripe">決済サービスの画面へ進む${icon.arrow}</button></div>
        <p class="pmv__sm">移動先のアドレスは checkout.stripe.com で始まります。カード番号は移動先の画面で入力します。</p>
      </div>`,
    stripe: () => `
      <div class="xsite">
        <p class="xsite__bar"><span class="xsite__dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="xsite__url">checkout.stripe.com/…</span><span class="xsite__tag">当サイトの外</span></p>
        <div class="xsite__in">
          <h2 class="xsite__h" tabindex="-1" id="step-h">決済サービス（Stripe）の画面</h2>
          <p class="xsite__lead">Stripe が用意するお支払い画面が表示されます。当サイトではこの画面を作らず、カード番号の入力欄も持ちません。</p>
          <div class="xsite__mock" aria-hidden="true">
            <p><span>お支払い先</span><b>ROOTCEED（ルートシード株式会社）</b></p>
            <p><span>内容</span><b>${esc(sem().title)}</b></p>
            <p><span>金額</span><b>${amount().text}円</b></p>
            <i class="xsite__ph">カード情報の入力欄（Stripeの画面）</i>
          </div>
          <div class="xsite__demo">
            <p class="xsite__dt">確認用：このあとの結果を選んでください</p>
            <div class="xsite__btns">
              <button class="btn btn--primary" type="button" data-pay="processing">お支払いが完了した場合</button>
              <button class="btn btn--line" type="button" data-pay="failed">お支払いに失敗した場合</button>
              <button class="btn btn--line" type="button" data-pay="canceled">お支払いをやめて戻った場合</button>
            </div>
          </div>
        </div>
      </div>`,
    processing: () => `
      <div class="frame pmv">
        <span class="pmv__spin" aria-hidden="true"></span>
        <h2 class="done__h" tabindex="-1" id="step-h">お支払いを確認しています</h2>
        <p class="done__lead">決済サービスからの結果を確認しています。このまま、しばらくお待ちください。<br><b>画面を閉じたり、もう一度お支払いの操作をしたりしないでください。</b></p>
        ${stRows(['ok', '受付済み', ''], ['wait', '確認中', '決済サービスからの結果を待っています'], ['wait', '未確定', ''])}
        <p class="pmv__sm">確認に時間がかかる場合は、結果をメールでお知らせします。同じ申込番号で二重にお支払いいただくことはありません。</p>
      </div>`,
    success: () => `
      <div class="frame">
        <div class="done__mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M7 16.5l6 6L25 10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <h2 class="done__h" tabindex="-1" id="step-h">お支払いを確認し、受講が確定しました</h2>
        <p class="done__lead">お申し込みとお支払い、ありがとうございます。<br>ご入力のメールアドレスに、受講確定のメールをお送りします。</p>
        ${stRows(['ok', '受付済み', ''], ['ok', '入金確認済み', 'クレジットカード（Stripe）'], ['ok', '確定', ''])}
        ${recapCard()}
        <section class="flow" aria-labelledby="flow-h">
          <h3 id="flow-h">受講までの流れ</h3>
          <ol>
            <li><b>受講確定のメール<span>お支払いの直後</span></b><p>申込番号・お支払い金額・お申し込みの内容をお知らせします。</p></li>
            <li><b>各回の日程・会場のご案内<span>確定後</span></b><p>各回の日程と、会場またはオンラインの参加方法をメールでお送りします。</p></li>
            <li><b>開催前のご案内<span>各回の前</span></b><p>リマインドのメールをお送りします（送る時期は調整中です）。</p></li>
          </ol>
        </section>
        <section class="mailbox" aria-labelledby="mail-h">
          <svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="9" width="32" height="22" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 10.5l15 11 15-11" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
          <div>
            <h3 id="mail-h">領収書・キャンセルについて</h3>
            <ul>
              <li>領収書（インボイス制度に対応したもの）の発行方法は調整中です。受付開始までにお知らせします。</li>
              <li>キャンセル・返金の条件は、受付開始までにこのページと詳細ページでお知らせします。</li>
            </ul>
          </div>
        </section>
      </div>`,
    failed: () => `
      <div class="frame pmv pmv--ng">
        <h2 class="done__h" tabindex="-1" id="step-h">お支払いが完了しませんでした</h2>
        <p class="done__lead">カード会社の承認が得られなかったため、お支払いが完了していません。<b>受講はまだ確定していません。</b><br>カードの番号・有効期限・利用限度額をご確認のうえ、もう一度お支払いの手続きをしてください。</p>
        ${stRows(['ok', '受付済み', 'お申し込みの内容は保存されています'], ['ng', '未入金（決済失敗）', '料金は請求されていません'], ['wait', '未確定', ''])}
        <div class="pmv__acts">
          <button class="btn btn--primary btn--lg" type="button" data-pay="stripe">もう一度お支払いの手続きをする${icon.arrow}</button>
          <a class="btn btn--line" href="#" data-dummy="お問い合わせ">お問い合わせ</a>
        </div>
        <p class="pmv__sm">別のカードでもお支払いいただけます。お支払いの期限と、期限を過ぎた場合の扱い（お申し込みを取り消すか）は調整中です。</p>
      </div>`,
    canceled: () => `
      <div class="frame pmv pmv--hold">
        <h2 class="done__h" tabindex="-1" id="step-h">お支払いが中断されました</h2>
        <p class="done__lead">決済サービスの画面から、お支払いをせずに戻りました。<b>受講はまだ確定していません。</b><br>お支払いを続ける場合は、下のボタンから手続きをしてください。</p>
        ${stRows(['ok', '受付済み', 'お申し込みの内容は保存されています'], ['wait', 'お支払い待ち', '料金は請求されていません'], ['wait', '未確定', ''])}
        <div class="pmv__acts">
          <button class="btn btn--primary btn--lg" type="button" data-pay="stripe">お支払いの手続きに戻る${icon.arrow}</button>
        </div>
        <p class="pmv__sm">あとでお支払いいただく場合は、受付のメールにあるリンクから手続きできます。お申し込みを取り消す場合は、お問い合わせフォームからご連絡ください。</p>
      </div>`,
    retry: () => `
      <div class="frame pmv">
        <h2 class="done__h" tabindex="-1" id="step-h">お支払いの手続き</h2>
        <p class="done__lead">次のお申し込みは、まだお支払いが完了していません。内容をご確認のうえ、お支払いの手続きに進んでください。</p>
        ${stRows(['ok', '受付済み', ''], ['wait', 'お支払い待ち', 'お支払いの期限：調整中'], ['wait', '未確定', ''])}
        ${recapCard()}
        <div class="pmv__acts"><button class="btn btn--primary btn--lg" type="button" data-pay="stripe">お支払いの手続きに進む${icon.arrow}</button></div>
        <p class="pmv__sm">メールのリンクに本人確認用の情報を含め、お名前・連絡先の一部を伏せて表示します。期限を過ぎたリンクの扱いは調整中です。</p>
      </div>`,
  };
  let payTimer;
  const renderPay = (k) => {
    main.innerHTML = `<div class="pay-state" data-pay-state="${k}">${PAY[k]()}</div>
      ${k === 'stripe' ? '' : `<p class="pay-demo">確認用：<a href="#" data-pay="redirect">移動</a> / <a href="#" data-pay="stripe">決済画面</a> / <a href="#" data-pay="processing">確認中</a> / <a href="#" data-pay="success">完了</a> / <a href="#" data-pay="failed">失敗</a> / <a href="#" data-pay="canceled">中断</a> / <a href="#" data-pay="retry">やり直し</a></p>`}`;
    main.querySelectorAll('[data-pay]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); goPay(b.dataset.pay); }));
    clearTimeout(payTimer);
    if (k === 'processing' && !qs.has('pay')) payTimer = setTimeout(() => goPay('success', true), RS.reduced ? 300 : 1800);
    if (k === 'success') { completed = true; try { sessionStorage.removeItem(KEY); } catch {} }
  };

  /* ---------- 完了画面（請求書払い：検討案） ---------- */
  const renderInvoiceDone = (s) => {
    const to = RS.billText(values);
    const mailTo = (values.billmail || '').trim();
    main.innerHTML = `
      <div class="frame">
        <div class="done__mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M7 16.5l6 6L25 10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <h2 class="done__h" tabindex="-1" id="step-h">お申し込みを受け付けました</h2>
        <p class="done__lead">お申し込みいただき、ありがとうございます。<br>請求書をメールでお送りします。<b>お振り込みを確認した時点で、受講が確定します。</b></p>
        ${stRows(['ok', '受付済み', ''], ['wait', '請求書の送付待ち', '請求書はメールでお送りします（PDF）'], ['wait', '未確定', 'お振り込みの確認後に確定します'])}
        ${recapCard()}
        <dl class="done__card done__card--bill">
          <div><dt>お支払い方法</dt><dd>請求書（銀行振込）</dd></div>
          <div><dt>請求書の宛名</dt><dd class="pre">${esc(to)}<small>${RS.billAddr(values).auto ? 'お申し込みの会社名・氏名から自動で入れています' : 'ご入力の宛名です'}</small></dd></div>
          <div><dt>請求書の送付先</dt><dd>${esc(mailTo || values.email || '')}${mailTo ? '' : '<small>お申し込みのメールアドレスにお送りします</small>'}</dd></div>
        </dl>
        <section class="flow" aria-labelledby="flow-h">
          <h3 id="flow-h">受講までの流れ</h3>
          <ol>
            <li><b>受付完了のメール<span>お申し込みの直後</span></b><p>申込番号とお申し込みの内容をお知らせします。</p></li>
            <li><b>請求書のメール<span>時期は調整中</span></b><p>請求書（PDF）をお送りします。振込先とお支払いの期限は請求書に記載します。</p></li>
            <li><b>お振り込み・受講確定のメール<span>入金の確認後</span></b><p>お振り込みを確認した時点で受講が確定し、各回の日程・会場をお知らせします。</p></li>
          </ol>
        </section>
        <section class="mailbox" aria-labelledby="mail-h">
          <svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="9" width="32" height="22" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 10.5l15 11 15-11" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
          <div>
            <h3 id="mail-h">宛名の訂正・領収書・キャンセルについて</h3>
            <ul>
              <li>宛名に誤りがある場合は、請求書が届く前にお問い合わせフォームからご連絡ください。</li>
              <li>請求書は、インボイス制度に対応した形式（登録番号の記載など）で発行する想定です。領収書の扱いは調整中です。</li>
              <li>キャンセル・返金の条件は、受付開始までにこのページと詳細ページでお知らせします。</li>
            </ul>
          </div>
        </section>
      </div>`;
    try { sessionStorage.removeItem(KEY); } catch {}
  };

  /* ---------- 完了画面（無料：申込完了のイメージ） ---------- */
  const renderDone = () => {
    const s = sem() || options[0];
    if (s && RS.isPaid(s)) { if (invoice()) renderInvoiceDone(s); else renderPay('success'); return; }
    const p = s ? RS.dateParts(s) : null;
    const attend = values.attend === 'online' ? 'online' : values.attend === 'venue' ? 'venue' : s?.format;
    main.innerHTML = `
      <div class="frame">
        <div class="done__mark" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M7 16.5l6 6L25 10" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div>
        <h2 class="done__h" tabindex="-1" id="step-h">お申し込みを受け付けました</h2>
        <p class="done__lead">お申し込みいただき、ありがとうございます。<br>ご入力のメールアドレスに、受付完了のメールをお送りします。</p>
        ${s ? `<dl class="done__card">
          <div><dt>申込番号</dt><dd><span class="num">RC-XXXX</span><small>お問い合わせの際にお伝えいただく番号です</small></dd></div>
          <div><dt>${RS.kindWord(s)}</dt><dd>${esc(s.title)}</dd></div>
          <div><dt>日時</dt><dd>${RS.fmtDate(s)}　${RS.fmtTime(s)}</dd></div>
          <div><dt>参加方法</dt><dd>${!s.format ? '会場・形式は調整中です<small>確定後にメールでお知らせします</small>' : attend === 'online' ? 'オンライン（Zoom）' : `会場<small>${esc(s.venue)}</small>`}</dd></div>
          <div><dt>参加費</dt><dd>${RS.fmtFee(s)}</dd></div>
        </dl>` : ''}
        <section class="flow" aria-labelledby="flow-h">
          <h3 id="flow-h">開催までの流れ</h3>
          <ol>
            <li><b>受付完了メール<span>お申し込みの直後</span></b><p>申込番号と開催日をお知らせします。</p></li>
            <li><b>参加のご案内<span>開催前</span></b><p>${!s?.format ? '会場の地図、またはオンラインの参加URL' : attend === 'online' ? 'オンラインの参加URLと、当日の進め方' : '会場の地図と、当日の持ち物'}をメールでお送りします（送る時期は調整中です）。</p></li>
            <li><b>当日<span>${s ? `${p.m}月${p.d}日（${p.dow}）` : '開催日'}</span></b><p>${attend === 'online' ? '開始時刻の5分前から入室できます。' : '受付で、お名前または申込番号をお伝えください。'}</p></li>
          </ol>
        </section>
        <section class="mailbox" aria-labelledby="mail-h">
          <svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="9" width="32" height="22" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 10.5l15 11 15-11" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>
          <div>
            <h3 id="mail-h">メールが届かないとき・予定が変わったとき</h3>
            <ul>
              <li>10分ほど経ってもメールが届かない場合は、迷惑メールのフォルダをご確認ください。見つからない場合は、メールアドレスの誤りが考えられますので、お問い合わせフォームからご連絡ください。</li>
              <li>キャンセル・参加方法の変更は、開催日の前日までにお問い合わせフォームからご連絡ください。</li>
            </ul>
          </div>
        </section>
      </div>`;
    try { sessionStorage.removeItem(KEY); } catch {}
  };

  /* ---------- 画面の切り替え ---------- */
  const keepQs = () => ['many', 'states', 'state', 'unit'].map((k) => (qs.has(k) ? `&${k}${qs.get(k) ? `=${qs.get(k)}` : ''}` : '')).join('');
  let completed = false;
  let curPay = null;
  const TITLES = { input: '入力', confirm: '入力内容の確認', pay: 'お支払い', done: 'お申し込み完了' };
  const PTITLES = { redirect: 'お支払いの画面へ移動', stripe: '決済サービスの画面', processing: 'お支払いの確認中', success: 'お支払い完了', failed: 'お支払いが完了しませんでした', canceled: 'お支払いの中断', retry: 'お支払いの手続き' };
  const render = (step, focus, pay) => {
    // 完了した後は、ブラウザの「戻る」でも入力・決済の画面に戻さない（二重の申込・支払いを防ぐ。本番はサーバー側でも防ぐ）
    if (completed && step !== 'done' && pay !== 'success') { if (cardPay()) { step = 'pay'; pay = 'success'; } else { step = 'done'; pay = null; } }
    curPay = pay || null;
    document.getElementById('fl').dataset.step = pay ? `pay-${pay}` : step;
    renderSteps(pay === 'success' ? 'done' : pay ? 'pay' : step);
    selWrap.hidden = step === 'done' || pay === 'stripe' || pay === 'success';
    renderSel(step);
    let focused = false;
    if (pay) renderPay(pay);
    else if (step === 'confirm') renderConfirm();
    else if (step === 'done') renderDone();
    else focused = renderInput();
    if (step === 'done' || pay === 'success') main.insertAdjacentHTML('beforeend', `<div class="done__acts"><a class="btn btn--primary" href="list.html">${RS.SEC}一覧へ${icon.arrow}</a><a class="btn btn--line" href="#" data-dummy="トップページ">トップページへ</a></div>`);
    document.title = `${pay ? PTITLES[pay] : TITLES[step]}｜お申し込み｜ROOTCEED`;
    RS.reveal();
    if (focus && !focused) {
      scrollTo({ top: 0, behavior: 'auto' });
      document.getElementById('step-h')?.focus({ preventScroll: true });
    }
  };
  const go = (step, replace) => {
    if (step !== 'confirm') submitting = false;
    const u = new URL(location.href); u.searchParams.set('step', step); u.searchParams.delete('demo'); u.searchParams.delete('pay');
    try { if (replace) history.replaceState({ step }, '', u); else history.pushState({ step }, '', u); } catch {}
    if (step === 'done') completed = true;
    render(step, true);
  };
  const goPay = (k, replace) => {
    submitting = false;
    const u = new URL(location.href); u.searchParams.set('step', 'pay'); u.searchParams.set('pay', k); u.searchParams.delete('demo');
    try { if (replace) history.replaceState({ step: 'pay', pay: k }, '', u); else history.pushState({ step: 'pay', pay: k }, '', u); } catch {}
    render('pay', true, k);
    if (k === 'redirect') { clearTimeout(payTimer); payTimer = setTimeout(() => { if (curPay === 'redirect') goPay('stripe', true); }, RS.reduced ? 600 : 2600); }
  };
  addEventListener('popstate', (e) => {
    submitting = false; clearTimeout(payTimer);
    const sp = new URLSearchParams(location.search);
    const st = e.state?.step || sp.get('step') || 'input';
    const pk = e.state?.pay || sp.get('pay');
    render(st, true, st === 'pay' && PAYS.includes(pk) ? pk : null);
  });

  let step = qs.get('step') || 'input';
  const pk = qs.get('pay');
  const payState = PAYS.includes(pk) ? pk : null;
  if (payState) step = 'pay';
  if (!['input', 'confirm', 'pay', 'done'].includes(step)) step = 'input';
  if (step !== 'input' || DEMO === 'fill') {
    Object.entries(SAMPLE).forEach(([k, v]) => { if (values[k] == null || values[k] === '') values[k] = v; });
    if (!values.seminar) values.seminar = options[0]?.id;
    setUnit();
    if (each() && !(values.sessions || []).length) values.sessions = [1, 2];
  }
  if (step === 'pay' && (!payState || !cardPay())) step = 'confirm';
  if ((step === 'confirm' || step === 'pay') && fields().some((f) => validate(f))) step = 'input';
  if (DEMO === 'error') {
    values = { seminar: values.seminar, name: '見本 花子', email: 'sample@example', tel: '0900000', company: '' };
    fields().forEach((f) => { errors[f.name] = validate(f); });
  }
  try { history.replaceState({ step, pay: step === 'pay' ? payState : undefined }, '', location.href); } catch {}
  render(step, false, step === 'pay' ? payState : null);
})();
