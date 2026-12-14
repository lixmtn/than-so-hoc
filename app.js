(() => {
  const { given: GIVEN, middle: MIDDLE, numbers: NUM, digits: DIGIT } = window.DATA;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Thần số học ---------- */

  const LETTER = { A: 1, J: 1, S: 1, B: 2, K: 2, T: 2, C: 3, L: 3, U: 3, D: 4, M: 4, V: 4, E: 5, N: 5, W: 5,
    F: 6, O: 6, X: 6, G: 7, P: 7, Y: 7, H: 8, Q: 8, Z: 8, I: 9, R: 9 };
  const VOWELS = new Set(['A', 'E', 'I', 'O', 'U', 'Y']);
  const MASTER = new Set([11, 22, 33]);
  const FAMILY = { 1: 'a', 5: 'a', 7: 'a', 2: 'b', 4: 'b', 8: 'b', 3: 'c', 6: 'c', 9: 'c' };
  const GRID = [3, 6, 9, 2, 5, 8, 1, 4, 7]; // bố cục biểu đồ Pythagoras, đọc từ trên xuống
  const ARROWS = [
    { cells: [1, 2, 3], name: 'Kế hoạch' },
    { cells: [4, 5, 6], name: 'Ý chí' },
    { cells: [7, 8, 9], name: 'Hành động' },
    { cells: [3, 6, 9], name: 'Trí tuệ' },
    { cells: [2, 5, 8], name: 'Cân bằng cảm xúc' },
    { cells: [1, 4, 7], name: 'Thực tế' },
    { cells: [1, 5, 9], name: 'Quyết tâm' },
    { cells: [3, 5, 7], name: 'Tâm linh' },
  ];

  const digitSum = (n) => [...String(n)].reduce((a, c) => a + Number(c), 0);
  const reduce = (n) => { while (n > 9 && !MASTER.has(n)) n = digitSum(n); return n; };
  const root = (n) => (n > 9 ? digitSum(n) : n);
  const numLabel = (n) => (MASTER.has(n) ? `${n}/${root(n)}` : String(n));
  const fold = (s) => s.replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const titleCase = (s) => s.trim().toLocaleLowerCase('vi').split(/\s+/).filter(Boolean)
    .map((w) => w[0].toLocaleUpperCase('vi') + w.slice(1)).join(' ');
  const dobStr = ({ d, m, y }) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

  function birthProfile({ d, m, y }) {
    const str = `${d}${m}${y}`;
    const counts = Array(10).fill(0);
    for (const ch of str) counts[+ch]++;
    const lp = reduce(digitSum(str));
    return { d, m, y, lp, counts, missing: GRID.filter((i) => !counts[i]).sort(), arrows: arrowsOf(counts) };
  }

  function arrowsOf(c) {
    return {
      strong: ARROWS.filter((a) => a.cells.every((i) => c[i] > 0)),
      weak: ARROWS.filter((a) => a.cells.every((i) => !c[i])),
    };
  }

  function analyzeName(full) {
    const words = titleCase(full).split(' ');
    const letters = [];
    words.forEach((w, wi) => {
      for (const ch of w) {
        const L = fold(ch);
        if (LETTER[L]) letters.push({ ch, v: LETTER[L], vowel: VOWELS.has(L), wi });
      }
    });
    const sum = (f) => letters.filter(f).reduce((a, l) => a + l.v, 0);
    const counts = Array(10).fill(0);
    letters.forEach((l) => counts[l.v]++);
    return {
      full: words.join(' '), words, letters, counts,
      expression: reduce(sum(() => true)),
      soul: reduce(sum((l) => l.vowel)),
      personality: reduce(sum((l) => !l.vowel)),
    };
  }

  function compat(n, lp) {
    if (!n) return { v: 0, label: 'Không xác định' };
    if (n === lp || root(n) === root(lp)) return { v: 1, label: 'Cộng hưởng' };
    if (FAMILY[root(n)] === FAMILY[root(lp)]) return { v: 0.82, label: 'Cùng nhóm' };
    return { v: 0.42, label: 'Khác nhóm' };
  }

  function scoreName(name, birth) {
    const exp = compat(name.expression, birth.lp);
    const soul = compat(name.soul, birth.lp);
    const filled = birth.missing.filter((i) => name.counts[i] > 0);
    const combined = birth.counts.map((v, i) => v + name.counts[i]);
    const after = arrowsOf(combined);
    const healed = birth.arrows.weak.filter((a) => !after.weak.includes(a));
    const fill = birth.missing.length ? filled.length / birth.missing.length : 1;
    const heal = birth.arrows.weak.length ? healed.length / birth.arrows.weak.length : 1;
    const parts = [
      { key: 'Số sứ mệnh', max: 40, v: exp.v * 40, note: exp.label },
      { key: 'Bổ khuyết số thiếu', max: 30, v: fill * 30, note: birth.missing.length ? `Bù ${filled.length}/${birth.missing.length} số còn thiếu` : 'Ngày sinh đã đủ số' },
      { key: 'Số linh hồn', max: 20, v: soul.v * 20, note: soul.label },
      { key: 'Lấp mũi tên trống', max: 10, v: heal * 10, note: birth.arrows.weak.length ? `Lấp ${healed.length}/${birth.arrows.weak.length} mũi tên` : 'Không có mũi tên trống' },
    ];
    const total = Math.round(parts.reduce((a, p) => a + p.v, 0));
    return { total, parts, exp, soul, filled, combined, after, healed };
  }

  const tier = (t) => (t === 100 ? 'Hoàn hảo' : t >= 88 ? 'Rất hợp' : t >= 74 ? 'Hợp' : 'Khá hợp');

  function suggest(ho, dem, g, birth) {
    const fits = (x) => g === 'u' || x === 'u' || x === g;
    const givens = GIVEN.filter(([, gg]) => fits(gg));
    const middles = dem ? [[dem, 'u']] : MIDDLE.filter(([, gg]) => fits(gg));
    const list = [];
    for (const [mid] of middles) {
      for (const [ten, , meaning] of givens) {
        if (fold(mid) === fold(ten)) continue;
        const name = analyzeName(`${ho} ${mid} ${ten}`);
        list.push({ name, ten, meaning, score: scoreName(name, birth) });
      }
    }
    list.sort((a, b) => b.score.total - a.score.total || a.name.full.localeCompare(b.name.full, 'vi'));
    // Mỗi tên chính chỉ xuất hiện tối đa 2 lần để danh sách đa dạng.
    const seen = {};
    return list.filter((it) => (seen[it.ten] = (seen[it.ten] || 0) + 1) <= 2);
  }

  /* ---------- Render ---------- */

  function chartHTML(base, extra) {
    return `<div class="chart" role="img" aria-label="Biểu đồ: ${GRID.map((i) => `số ${i}: ${base[i] + (extra ? extra[i] : 0)} lần`).join(', ')}">
      ${GRID.map((i) => {
        const b = base[i], e = extra ? extra[i] : 0;
        const cls = b || e ? (b ? '' : 'filled') : 'empty';
        return `<div class="cell ${cls}"><span class="ghost-digit">${i}</span>
          <span class="digits">${String(i).repeat(b)}${e ? `<b>${String(i).repeat(Math.min(e, 4))}${e > 4 ? '+' : ''}</b>` : ''}</span></div>`;
      }).join('')}
    </div>`;
  }

  const arrowChips = (ar) => [
    ...ar.strong.map((a) => `<span class="chip good" title="Mũi tên ${a.cells.join('-')}">✦ ${a.name}</span>`),
    ...ar.weak.map((a) => `<span class="chip soft" title="Mũi tên trống ${a.cells.join('-')}">◌ Cần bồi đắp: ${a.name}</span>`),
  ].join('');

  function profileHTML(birth, mode, count) {
    const n = NUM[birth.lp];
    const miss = birth.missing;
    return `<div class="profile card">
      <div class="lp">
        <p class="eyebrow">Ngày sinh ${birth.d}/${birth.m}/${birth.y}</p>
        <div class="lp-num" aria-hidden="true">${numLabel(birth.lp)}</div>
        <h3>Số chủ đạo ${numLabel(birth.lp)} · ${n.title}</h3>
        <p class="keys">${n.keys}</p>
        <p class="muted">${n.text}</p>
      </div>
      <div class="lp-chart">
        <p class="eyebrow">Biểu đồ ngày sinh</p>
        ${chartHTML(birth.counts)}
        <p class="small">${miss.length
          ? `Còn thiếu số <b>${miss.join(', ')}</b> — ${miss.map((i) => DIGIT[i]).join('; ')}. Tên chứa các số này sẽ giúp bổ khuyết.`
          : 'Biểu đồ ngày sinh đã đủ cả 9 số — rất hiếm!'}</p>
        <div class="chips">${arrowChips(birth.arrows)}</div>
        ${mode === 'suggest' ? `<a class="cta small jump" href="#suggest-out">Xem ${count} tên hợp với bé ↓</a>` : ''}
      </div>
    </div>`;
  }

  const ring = (t, size = '') => `<div class="ring ${size}" style="--p:${t}" role="img" aria-label="${t} điểm"><span>${t}</span></div>`;
  const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';
  const meaningOf = (it) => (it.ten ? `${it.ten} — ${it.meaning}` : it.meaning || '');

  function cardHTML(it, i) {
    const { name, score } = it;
    const [ho, ...rest] = name.words;
    const saved = isSaved(name.full);
    const badge = score.total === 100 ? '<span class="tier t1">✦ Hoàn hảo</span>' : `<span class="tier">Sứ mệnh · ${score.exp.label}</span>`;
    return `<article class="name-card" data-i="${i}">
      <div class="nc-top">
        ${badge}
        <button class="heart" type="button" data-save="${i}" aria-pressed="${saved}" aria-label="Lưu tên ${esc(name.full)}">${heart}</button>
      </div>
      <h3><button class="nc-open" type="button" data-open="${i}"><span class="ho">${esc(ho)}</span> ${esc(rest.join(' '))}</button></h3>
      <p class="meaning"><b>${esc(it.ten)}</b> — ${esc(it.meaning)}</p>
      <div class="nc-foot">
        <dl class="nums">
          <div><dt>Sứ mệnh</dt><dd>${numLabel(name.expression)}</dd></div>
          <div><dt>Linh hồn</dt><dd>${numLabel(name.soul)}</dd></div>
          <div><dt>Bổ khuyết</dt><dd>${state.s.birth.missing.length ? `${score.filled.length}/${state.s.birth.missing.length}` : '—'}</dd></div>
        </dl>
        ${ring(score.total)}
      </div>
    </article>`;
  }

  function detailHTML(it, birth, inDialog) {
    const { name, score } = it;
    const meaning = meaningOf(it);
    const lettersHTML = name.words.map((w, wi) => `<div class="word">
      ${name.letters.filter((l) => l.wi === wi).map((l) => `<span class="tile ${l.vowel ? 'vowel' : ''}"><b>${esc(l.ch)}</b><i>${l.v}</i></span>`).join('')}
    </div>`).join('');
    const numCard = (label, n, c) => `<div class="num-card">
      <p class="eyebrow">${label}</p>
      <div class="num">${n ? numLabel(n) : '—'}</div>
      <p class="nc-title">${n ? NUM[n].title : ''}</p>
      ${c ? `<span class="chip ${c.v === 1 ? 'good' : c.v > 0.5 ? 'soft' : ''}">${c.label}</span>` : ''}
    </div>`;
    const ex = NUM[name.expression];
    const saved = isSaved(name.full);
    return `<div class="detail">
      <header class="d-head">
        <div>
          <p class="eyebrow">${tier(score.total)} · Số chủ đạo ${numLabel(birth.lp)} · ${birth.d}/${birth.m}/${birth.y}</p>
          <h2 id="${inDialog ? 'detail-title' : 'analyze-title'}">${esc(name.full)}</h2>
          ${meaning ? `<p class="muted">${esc(meaning)}</p>` : ''}
        </div>
        <div class="d-head-side">
          ${inDialog ? '<button class="close" type="button" data-act="close" aria-label="Đóng">×</button>' : ''}
          ${ring(score.total, 'lg')}
        </div>
      </header>

      <div>
        <div class="letters-row" aria-label="Quy đổi chữ cái ra số">${lettersHTML}</div>
        <p class="small muted legend"><span class="tile mini vowel"></span> nguyên âm (tính Số linh hồn) <span class="tile mini"></span> phụ âm</p>
      </div>

      <div class="num-cards">
        ${numCard('Số sứ mệnh', name.expression, score.exp)}
        ${numCard('Số linh hồn', name.soul, score.soul)}
        ${numCard('Số nhân cách', name.personality)}
      </div>
      ${ex ? `<p class="d-text">Số sứ mệnh <b>${numLabel(name.expression)}</b> — ${ex.text.charAt(0).toLowerCase() + ex.text.slice(1)}</p>` : ''}

      <div class="d-grid">
        <div>
          <p class="eyebrow">Biểu đồ ngày sinh + tên</p>
          ${chartHTML(birth.counts, name.counts)}
          <p class="small muted legend"><span class="sw base"></span> từ ngày sinh <span class="sw add"></span> từ họ tên</p>
          <div class="chips">${arrowChips(score.after)}</div>
        </div>
        <div>
          <p class="eyebrow">Điểm hòa hợp</p>
          <ul class="bars">
            ${score.parts.map((p) => `<li>
              <div class="bar-label"><span>${p.key}</span><span>${Math.round(p.v)}/${p.max}</span></div>
              <div class="bar"><span style="width:${(p.v / p.max) * 100}%"></span></div>
              <p class="small muted">${p.note}</p>
            </li>`).join('')}
          </ul>
          ${score.filled.length ? `<p class="small">Tên bổ khuyết số <b>${score.filled.join(', ')}</b>: ${score.filled.map((i) => DIGIT[i]).join('; ')}.</p>` : ''}
          ${score.healed.map((a) => `<p class="small">Tên giúp lấp mũi tên trống ${a.cells.join('-')} (<b>${a.name}</b>).</p>`).join('')}
        </div>
      </div>

      <div class="d-actions">
        <button class="ghost" type="button" data-act="save" aria-pressed="${saved}">${heart}<span>${saved ? 'Đã lưu' : 'Lưu'}</span></button>
        <button class="ghost" type="button" data-act="share">Chia sẻ</button>
      </div>
    </div>`;
  }

  /* ---------- Lưu tên (chỉ trong trình duyệt này) ---------- */

  const STORE = 'danhso-saved';
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(STORE)) || []; } catch { saved = []; }
  const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch { /* bỏ qua */ } };
  const isSaved = (full) => saved.some((s) => s.full === full);

  function toggleSave(it, birth) {
    const full = it.name.full;
    if (isSaved(full)) saved = saved.filter((s) => s.full !== full);
    else saved.unshift({ full, dob: dobStr(birth), meaning: meaningOf(it) });
    persist();
    renderSaved();
    // Đồng bộ trái tim trên thẻ tên tương ứng (không vẽ lại cả lưới để giữ focus).
    const on = isSaved(full);
    $$('#names .heart').forEach((h) => {
      if (state.s && state.s.list[+h.dataset.save].name.full === full) h.setAttribute('aria-pressed', on);
    });
    toast(on ? `Đã lưu “${full}”` : `Đã bỏ lưu “${full}”`);
    return on;
  }

  function renderSaved() {
    const box = $('#saved');
    box.hidden = !saved.length;
    $('.saved-list', box).innerHTML = saved.map((s, i) =>
      `<span class="saved-item"><button type="button" class="chip soft" data-open-saved="${i}">${esc(s.full)}</button><button type="button" class="x" data-del-saved="${i}" aria-label="Xóa ${esc(s.full)}">×</button></span>`).join('');
    const pill = $('#saved-pill');
    pill.hidden = !saved.length;
    pill.innerHTML = `${heart}<span>${saved.length} đã lưu</span>`;
  }

  /* ---------- Trạng thái & sự kiện ---------- */

  // s: kết quả tab Gợi ý; a: kết quả tab Phân tích; current: tên đang mở trong hộp thoại.
  const state = { mode: 'suggest', s: null, a: null, current: null };
  const PAGE = 12;

  function buildDob(container) {
    const now = new Date();
    const opt = (v, t, sel) => `<option value="${v}"${sel ? ' selected' : ''}>${t}</option>`;
    const range = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, k) => (a < b ? a + k : a - k));
    container.innerHTML = `
      <label><span class="sr-only">Ngày</span><select name="d" required>${opt('', 'Ngày', true)}${range(1, 31).map((v) => opt(v, v)).join('')}</select></label>
      <label><span class="sr-only">Tháng</span><select name="m" required>${opt('', 'Tháng', true)}${range(1, 12).map((v) => opt(v, `Th ${v}`)).join('')}</select></label>
      <label><span class="sr-only">Năm</span><select name="y" required>${opt('', 'Năm', true)}${range(now.getFullYear() + 1, 1930).map((v) => opt(v, v)).join('')}</select></label>`;
  }

  function setDob(form, { d, m, y }) { form.d.value = d; form.m.value = m; form.y.value = y; }

  const validName = (s) => /[a-zA-ZÀ-ỹđĐ]/.test(s) && !/[0-9]/.test(s);
  const validDob = ({ d, m, y }) => d && m && y && new Date(y, m - 1, d).getMonth() === m - 1;

  // Kiểm tra form: trả về các lỗi gắn với từng ô, hiển thị tất cả cùng lúc.
  function validate(form, checks) {
    const errs = checks.filter((c) => c.bad);
    $$('[aria-invalid]', form).forEach((el) => el.removeAttribute('aria-invalid'));
    const box = $('.error', form);
    errs.forEach((c) => c.fields.forEach((el) => { el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', box.id); }));
    box.textContent = errs.length ? errs.map((c) => c.msg).join(' ') : '';
    box.hidden = !errs.length;
    if (errs.length) errs[0].fields[0].focus();
    return !errs.length;
  }

  function dobCheck(form) {
    const d = +form.d.value, m = +form.m.value, y = +form.y.value;
    const empty = [form.d, form.m, form.y].filter((el) => !el.value);
    if (empty.length) return { bad: true, fields: empty, msg: 'Chọn đủ ngày, tháng, năm sinh.' };
    if (!validDob({ d, m, y })) return { bad: true, fields: [form.d], msg: `Tháng ${m}/${y} không có ngày ${d}.` };
    return { bad: false, dob: { d, m, y } };
  }

  function runSuggest({ ho, dem, g, dob }, scroll = true) {
    const birth = birthProfile(dob);
    const H = titleCase(ho), D = dem ? titleCase(dem) : '';
    const gl = { f: 'bé gái', m: 'bé trai', u: 'bé' }[g];
    state.s = {
      birth, list: suggest(H, D, g, birth), shown: PAGE, filter: '',
      sub: `cho ${gl} họ ${H}${D ? `, đệm ${D}` : ''} — xếp theo độ hòa hợp`,
    };
    $('#filter').value = '';
    showMode('suggest', scroll ? '#results' : null);
    setURL({ mode: 's', ho, dem, g, dob });
  }

  function runAnalyze({ full, dob }, scroll = true) {
    const birth = birthProfile(dob);
    const name = analyzeName(full);
    state.a = { birth, it: { name, score: scoreName(name, birth) } };
    showMode('analyze', scroll ? '#analyze-out' : null);
    setURL({ mode: 'a', full, dob });
  }

  // Hiển thị kết quả tương ứng với tab đang chọn.
  function showMode(mode, scrollTo) {
    state.mode = mode;
    $$('[role=tab]').forEach((t) => {
      const on = t.id === `tab-${mode}`;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    $('#panel-suggest').hidden = mode !== 'suggest';
    $('#panel-analyze').hidden = mode !== 'analyze';

    const data = mode === 'suggest' ? state.s : state.a;
    const r = $('#results');
    r.hidden = !data;
    r.classList.toggle('analyze', mode === 'analyze');
    if (!data) return;
    $('#profile').innerHTML = profileHTML(data.birth, mode, data.list && data.list.length);
    $('#suggest-out').hidden = mode !== 'suggest';
    $('#analyze-out').hidden = mode !== 'analyze';
    if (mode === 'suggest') {
      $('#names-sub').textContent = `${data.list.length} tên ${data.sub}.`;
      renderNames();
    } else {
      $('#analyze-out').innerHTML = detailHTML(data.it, data.birth, false);
    }
    if (scrollTo) {
      const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
      requestAnimationFrame(() => $(scrollTo).scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' }));
    }
  }

  function visibleList() {
    const q = fold(state.s.filter.trim());
    if (!q) return state.s.list;
    return state.s.list.filter((it) => fold(`${it.name.full} ${it.meaning}`).includes(q));
  }

  function renderNames() {
    const s = state.s;
    const list = visibleList();
    $('#names').innerHTML = list.slice(0, s.shown).map((it) => cardHTML(it, s.list.indexOf(it))).join('');
    $('.no-match').hidden = list.length > 0;
    const left = list.length - s.shown;
    $('#more').hidden = left <= 0;
    $('#more').textContent = `Xem thêm ${Math.min(PAGE, left)} tên · còn ${left}`;
  }

  function openDetail(it, birth, returnFocus) {
    state.current = { it, birth, returnFocus };
    const dlg = $('#detail');
    $('.dialog-body', dlg).innerHTML = detailHTML(it, birth, true);
    if (!dlg.open) dlg.showModal();
    $('.dialog-body', dlg).scrollTop = 0;
  }

  function setURL(p) {
    const u = new URLSearchParams();
    u.set('ns', dobStr(p.dob));
    if (p.mode === 'a') u.set('ten', p.full);
    else { u.set('ho', p.ho); if (p.dem) u.set('dem', p.dem); u.set('gt', p.g); }
    history.replaceState(null, '', `?${u}`);
  }

  function parseDob(s) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s || '');
    const dob = m && { y: +m[1], m: +m[2], d: +m[3] };
    return dob && validDob(dob) ? dob : null;
  }

  let toastTimer;
  function toast(msg) {
    const t = $('.toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
  }

  async function copyLink(full, birth) {
    const u = new URLSearchParams({ ns: dobStr(birth), ten: full });
    const url = `${location.origin}${location.pathname}?${u}`;
    try { await navigator.clipboard.writeText(url); toast('Đã sao chép liên kết'); }
    catch { prompt('Sao chép liên kết:', url); }
  }

  function init() {
    $$('[data-dob]').forEach(buildDob);
    $('.letters tbody').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) =>
      `<tr><th>${n}</th><td>${Object.keys(LETTER).filter((k) => LETTER[k] === n).join(' ')}</td></tr>`).join('');

    $$('[role=tab]').forEach((t) => t.addEventListener('click', () => showMode(t.id.slice(4))));
    $('.tabs').addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const next = state.mode === 'suggest' ? 'analyze' : 'suggest';
      showMode(next);
      $(`#tab-${next}`).focus();
    });

    $('#form-suggest').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      const dc = dobCheck(f);
      const ok = validate(f, [
        dc,
        { bad: !validName(f.ho.value), fields: [f.ho], msg: 'Nhập họ của bé (chỉ gồm chữ cái).' },
        { bad: !!f.dem.value.trim() && !validName(f.dem.value), fields: [f.dem], msg: 'Tên đệm chỉ gồm chữ cái.' },
      ]);
      if (ok) runSuggest({ ho: f.ho.value.trim(), dem: f.dem.value.trim(), g: f.g.value, dob: dc.dob });
    });

    $('#form-analyze').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      const dc = dobCheck(f);
      const ok = validate(f, [
        dc,
        { bad: !validName(f.full.value) || f.full.value.trim().split(/\s+/).length < 2, fields: [f.full], msg: 'Nhập họ và tên đầy đủ (ít nhất 2 chữ).' },
      ]);
      if (ok) runAnalyze({ full: f.full.value.trim(), dob: dc.dob });
    });

    $('#filter').addEventListener('input', (e) => { state.s.filter = e.target.value; state.s.shown = PAGE; renderNames(); });
    $('#more').addEventListener('click', () => { state.s.shown += PAGE; renderNames(); });
    $('#saved-pill').addEventListener('click', () => $('#saved').scrollIntoView({ behavior: 'smooth', block: 'center' }));

    $('#names').addEventListener('click', (e) => {
      const save = e.target.closest('[data-save]');
      if (save) return toggleSave(state.s.list[+save.dataset.save], state.s.birth);
      const card = e.target.closest('.name-card');
      if (card) openDetail(state.s.list[+card.dataset.i], state.s.birth, $('.nc-open', card));
    });

    const onDetailAction = (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const { it, birth } = btn.closest('dialog') ? state.current : { it: state.a.it, birth: state.a.birth };
      if (btn.dataset.act === 'close') $('#detail').close();
      if (btn.dataset.act === 'share') copyLink(it.name.full, birth);
      if (btn.dataset.act === 'save') {
        const on = toggleSave(it, birth);
        btn.setAttribute('aria-pressed', on);
        $('span', btn).textContent = on ? 'Đã lưu' : 'Lưu';
      }
    };
    const dlg = $('#detail');
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); else onDetailAction(e); });
    dlg.addEventListener('close', () => {
      const back = state.current && state.current.returnFocus;
      if (back && back.isConnected) back.focus();
    });
    $('#analyze-out').addEventListener('click', onDetailAction);

    $('#saved').addEventListener('click', (e) => {
      const del = e.target.closest('[data-del-saved]');
      if (del) {
        const [s] = saved.splice(+del.dataset.delSaved, 1);
        persist(); renderSaved();
        $$('#names .heart').forEach((h) => { if (state.s.list[+h.dataset.save].name.full === s.full) h.setAttribute('aria-pressed', false); });
        const nextDel = $$('#saved [data-del-saved]')[Math.min(+del.dataset.delSaved, saved.length - 1)];
        if (nextDel) nextDel.focus();
        return;
      }
      const open = e.target.closest('[data-open-saved]');
      if (open) {
        const s = saved[+open.dataset.openSaved];
        const birth = birthProfile(parseDob(s.dob));
        const name = analyzeName(s.full);
        openDetail({ name, score: scoreName(name, birth), meaning: s.meaning }, birth, open);
      }
    });

    renderSaved();

    // Mở lại kết quả từ liên kết chia sẻ (không tự cuộn để người xem thấy phần giới thiệu).
    const q = new URLSearchParams(location.search);
    const dob = parseDob(q.get('ns'));
    if (!dob) return;
    if (q.get('ten') && validName(q.get('ten'))) {
      const f = $('#form-analyze');
      f.full.value = q.get('ten'); setDob(f, dob);
      runAnalyze({ full: q.get('ten'), dob }, false);
    } else if (q.get('ho') && validName(q.get('ho'))) {
      const f = $('#form-suggest');
      const g = ['f', 'm', 'u'].includes(q.get('gt')) ? q.get('gt') : 'f';
      f.ho.value = q.get('ho'); f.dem.value = q.get('dem') || ''; f.g.value = g; setDob(f, dob);
      runSuggest({ ho: q.get('ho'), dem: q.get('dem') || '', g, dob }, false);
    }
  }

  init();
})();
