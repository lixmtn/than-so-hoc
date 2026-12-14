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
    { cells: [1, 2, 3], strong: 'Kế hoạch', weak: 'Thiếu trật tự' },
    { cells: [4, 5, 6], strong: 'Ý chí', weak: 'Uất giận' },
    { cells: [7, 8, 9], strong: 'Hoạt động', weak: 'Thụ động' },
    { cells: [3, 6, 9], strong: 'Trí tuệ', weak: 'Trí nhớ ngắn hạn' },
    { cells: [2, 5, 8], strong: 'Cân bằng cảm xúc', weak: 'Quá nhạy cảm' },
    { cells: [1, 4, 7], strong: 'Thực tế', weak: 'Thiếu thực tế' },
    { cells: [1, 5, 9], strong: 'Quyết tâm', weak: 'Trì hoãn' },
    { cells: [3, 5, 7], strong: 'Tâm linh', weak: 'Hoài nghi' },
  ];

  const digitSum = (n) => [...String(n)].reduce((a, c) => a + Number(c), 0);
  const reduce = (n) => { while (n > 9 && !MASTER.has(n)) n = digitSum(n); return n; };
  const root = (n) => (n > 9 ? digitSum(n) : n);
  const numLabel = (n) => (MASTER.has(n) ? `${n}/${root(n)}` : String(n));
  const fold = (s) => s.replace(/đ/g, 'd').replace(/Đ/g, 'D').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const titleCase = (s) => s.trim().toLocaleLowerCase('vi').split(/\s+/).filter(Boolean)
    .map((w) => w[0].toLocaleUpperCase('vi') + w.slice(1)).join(' ');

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
      { key: 'Bổ khuyết số thiếu', max: 30, v: fill * 30, note: birth.missing.length ? `${filled.length}/${birth.missing.length} số` : 'Đủ số' },
      { key: 'Số linh hồn', max: 20, v: soul.v * 20, note: soul.label },
      { key: 'Hóa giải mũi tên trống', max: 10, v: heal * 10, note: birth.arrows.weak.length ? `${healed.length}/${birth.arrows.weak.length}` : 'Không có' },
    ];
    const total = Math.round(parts.reduce((a, p) => a + p.v, 0));
    return { total, parts, exp, soul, filled, combined, after, healed };
  }

  const tier = (t) => (t >= 88 ? 'Rất hợp' : t >= 74 ? 'Hợp' : 'Khá hợp');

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
    ...ar.strong.map((a) => `<span class="chip good" title="Mũi tên ${a.cells.join('-')}">↗ ${a.strong}</span>`),
    ...ar.weak.map((a) => `<span class="chip warn" title="Mũi tên trống ${a.cells.join('-')}">↘ ${a.weak}</span>`),
  ].join('');

  function profileHTML(birth) {
    const n = NUM[birth.lp];
    const miss = birth.missing;
    return `<div class="profile card">
      <div class="lp">
        <p class="eyebrow">Số chủ đạo · ${birth.d}/${birth.m}/${birth.y}</p>
        <div class="lp-num" aria-label="Số chủ đạo ${numLabel(birth.lp)}">${numLabel(birth.lp)}</div>
        <h3>${n.title}</h3>
        <p class="keys">${n.keys}</p>
        <p>${n.text}</p>
      </div>
      <div class="lp-chart">
        <p class="eyebrow">Biểu đồ ngày sinh</p>
        ${chartHTML(birth.counts)}
        <p class="small">${miss.length
          ? `Thiếu số <b>${miss.join(', ')}</b> (${miss.map((i) => DIGIT[i]).join('; ')}). Một cái tên chứa các số này sẽ giúp bổ khuyết.`
          : 'Biểu đồ ngày sinh đã đủ cả 9 số — rất hiếm!'}</p>
        <div class="chips">${arrowChips(birth.arrows)}</div>
      </div>
    </div>`;
  }

  const ring = (t, size = '') => `<div class="ring ${size}" style="--p:${t}" aria-label="${t} điểm"><span>${t}</span></div>`;

  function cardHTML(it, i) {
    const { name, score } = it;
    const [ho, ...rest] = name.words;
    const saved = isSaved(name.full);
    return `<article class="name-card" data-i="${i}" tabindex="0" role="button" aria-label="Xem chi tiết tên ${esc(name.full)}, ${score.total} điểm">
      <div class="nc-top">
        <span class="tier t${tierLevel(score.total)}">${tier(score.total)}</span>
        <button class="heart" type="button" data-save="${i}" aria-pressed="${saved}" aria-label="${saved ? 'Bỏ lưu' : 'Lưu'} tên ${esc(name.full)}">${heart}</button>
      </div>
      <h3><span class="ho">${esc(ho)}</span> ${esc(rest.join(' '))}</h3>
      <p class="meaning"><b>${esc(it.ten)}</b> — ${esc(it.meaning)}</p>
      <div class="nc-foot">
        <dl class="nums">
          <div><dt>Sứ mệnh</dt><dd>${numLabel(name.expression)}</dd></div>
          <div><dt>Linh hồn</dt><dd>${numLabel(name.soul)}</dd></div>
          <div><dt>Bổ khuyết</dt><dd>${score.filled.length ? score.filled.join(' ') : '—'}</dd></div>
        </dl>
        ${ring(score.total)}
      </div>
    </article>`;
  }
  const tierLevel = (t) => (t >= 88 ? 1 : t >= 74 ? 2 : 3);
  const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.2C1.4 7.9 3.6 4.5 7 4.5c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.4 4.3 6.8-1.8 4.6-9.3 9.2-9.3 9.2z"/></svg>';

  function detailHTML(name, birth, score, meaning, inDialog) {
    const lettersHTML = name.words.map((w, wi) => `<div class="word">
      ${name.letters.filter((l) => l.wi === wi).map((l) => `<span class="tile ${l.vowel ? 'vowel' : ''}"><b>${esc(l.ch)}</b><i>${l.v}</i></span>`).join('')}
    </div>`).join('');
    const numCard = (label, n, c) => `<div class="num-card">
      <p class="eyebrow">${label}</p>
      <div class="num">${numLabel(n) || '—'}</div>
      <p class="nc-title">${n ? NUM[n].title : ''}</p>
      ${c ? `<span class="chip ${c.v === 1 ? 'good' : c.v > 0.5 ? 'soft' : 'warn'}">${c.label} với số ${numLabel(birth.lp)}</span>` : ''}
    </div>`;
    const ex = NUM[name.expression];
    return `<div class="detail">
      <header class="d-head">
        <div>
          <p class="eyebrow">${tier(score.total)} · Số chủ đạo ${numLabel(birth.lp)}</p>
          <h2 id="${inDialog ? 'detail-title' : 'analyze-title'}">${esc(name.full)}</h2>
          ${meaning ? `<p class="muted">${esc(meaning)}</p>` : ''}
        </div>
        ${ring(score.total, 'lg')}
      </header>

      <div class="letters-row" aria-label="Quy đổi chữ cái ra số">${lettersHTML}</div>
      <p class="small muted legend"><span class="tile mini vowel"></span> nguyên âm (tính Số linh hồn) &nbsp; <span class="tile mini"></span> phụ âm</p>

      <div class="num-cards">
        ${numCard('Số sứ mệnh', name.expression, score.exp)}
        ${numCard('Số linh hồn', name.soul, score.soul)}
        ${numCard('Số nhân cách', name.personality)}
      </div>
      <p class="d-text">Số sứ mệnh <b>${numLabel(name.expression)}</b> — ${ex ? ex.text.charAt(0).toLowerCase() + ex.text.slice(1) : ''}</p>

      <div class="d-grid">
        <div>
          <p class="eyebrow">Biểu đồ ngày sinh + tên</p>
          ${chartHTML(birth.counts, name.counts)}
          <p class="small muted legend"><span class="sw base"></span> từ ngày sinh &nbsp; <span class="sw add"></span> từ họ tên</p>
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
          ${score.healed.length ? `<p class="small">Hóa giải mũi tên trống: <b>${score.healed.map((a) => a.weak).join(', ')}</b>.</p>` : ''}
        </div>
      </div>

      <div class="d-actions">
        <button class="ghost" type="button" data-act="save" aria-pressed="${isSaved(name.full)}">${heart}<span>${isSaved(name.full) ? 'Đã lưu' : 'Lưu tên'}</span></button>
        <button class="ghost" type="button" data-act="share">Sao chép liên kết</button>
        ${inDialog ? '<button class="cta small" type="button" data-act="close">Đóng</button>' : ''}
      </div>
    </div>`;
  }

  /* ---------- Lưu tên (chỉ trong trình duyệt này) ---------- */

  const STORE = 'danhso-saved';
  let saved = [];
  try { saved = JSON.parse(localStorage.getItem(STORE)) || []; } catch { saved = []; }
  const persist = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch { /* bỏ qua */ } };
  const isSaved = (full) => saved.some((s) => s.full === full);

  function toggleSave(full, birth, meaning) {
    if (isSaved(full)) saved = saved.filter((s) => s.full !== full);
    else saved.unshift({ full, dob: `${birth.y}-${birth.m}-${birth.d}`, meaning: meaning || '' });
    persist();
    renderSaved();
    toast(isSaved(full) ? `Đã lưu “${full}”` : `Đã bỏ lưu “${full}”`);
    return isSaved(full);
  }

  function renderSaved() {
    const box = $('#saved');
    box.hidden = !saved.length;
    $('.saved-list', box).innerHTML = saved.map((s, i) =>
      `<span class="saved-item"><button type="button" class="chip soft" data-open-saved="${i}">${esc(s.full)}</button><button type="button" class="x" data-del-saved="${i}" aria-label="Xóa ${esc(s.full)}">×</button></span>`).join('');
  }

  /* ---------- Trạng thái & sự kiện ---------- */

  const state = { birth: null, list: [], shown: 0, filter: '', current: null };
  const PAGE = 12;

  function buildDob(container) {
    const now = new Date();
    const opt = (v, t, sel) => `<option value="${v}"${sel ? ' selected' : ''}>${t}</option>`;
    const range = (a, b) => Array.from({ length: Math.abs(b - a) + 1 }, (_, k) => (a < b ? a + k : a - k));
    container.innerHTML = `
      <label><span class="sr-only">Ngày</span><select name="d" required>${opt('', 'Ngày', true)}${range(1, 31).map((v) => opt(v, v)).join('')}</select></label>
      <label><span class="sr-only">Tháng</span><select name="m" required>${opt('', 'Tháng', true)}${range(1, 12).map((v) => opt(v, `Tháng ${v}`)).join('')}</select></label>
      <label><span class="sr-only">Năm</span><select name="y" required>${opt('', 'Năm', true)}${range(now.getFullYear() + 1, 1930).map((v) => opt(v, v)).join('')}</select></label>`;
  }

  function readDob(form) {
    const d = +form.d.value, m = +form.m.value, y = +form.y.value;
    if (!d || !m || !y) return { err: 'Vui lòng chọn đủ ngày, tháng, năm sinh.' };
    const dt = new Date(y, m - 1, d);
    if (dt.getMonth() !== m - 1) return { err: `Tháng ${m}/${y} không có ngày ${d}.` };
    return { d, m, y };
  }

  function setDob(form, { d, m, y }) { form.d.value = d; form.m.value = m; form.y.value = y; }

  function showError(form, msg) {
    const el = $('.error', form);
    el.textContent = msg || '';
    el.hidden = !msg;
  }

  const validName = (s) => /[a-zA-ZÀ-ỹđĐ]/.test(s) && !/[0-9]/.test(s);

  function runSuggest({ ho, dem, g, dob }) {
    const birth = birthProfile(dob);
    state.birth = birth;
    state.list = suggest(titleCase(ho), dem ? titleCase(dem) : '', g, birth);
    state.shown = PAGE;
    state.filter = '';
    $('#filter').value = '';
    $('#profile').innerHTML = profileHTML(birth);
    $('#suggest-out').hidden = false;
    $('#analyze-out').hidden = true;
    const gl = { f: 'bé gái', m: 'bé trai', u: 'bé' }[g];
    $('#names-sub').textContent = `Đã chấm ${state.list.length} cái tên cho ${gl} họ ${titleCase(ho)}${dem ? `, đệm ${titleCase(dem)}` : ''} — sắp xếp theo độ hòa hợp.`;
    renderNames();
    reveal();
    setURL({ mode: 's', ho, dem, g, dob });
  }

  function runAnalyze({ full, dob }) {
    const birth = birthProfile(dob);
    const name = analyzeName(full);
    const score = scoreName(name, birth);
    state.birth = birth;
    state.current = { name, score, meaning: '' };
    $('#profile').innerHTML = profileHTML(birth);
    $('#suggest-out').hidden = true;
    const out = $('#analyze-out');
    out.hidden = false;
    out.innerHTML = detailHTML(name, birth, score, '', false);
    reveal();
    setURL({ mode: 'a', full, dob });
  }

  function reveal() {
    const r = $('#results');
    r.hidden = false;
    requestAnimationFrame(() => r.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }));
  }

  function visibleList() {
    const q = fold(state.filter.trim());
    if (!q) return state.list;
    return state.list.filter((it) => fold(`${it.name.full} ${it.meaning}`).includes(q));
  }

  function renderNames() {
    const list = visibleList();
    const box = $('#names');
    box.innerHTML = list.slice(0, state.shown).map((it) => cardHTML(it, state.list.indexOf(it))).join('');
    $('.empty').hidden = list.length > 0;
    $('#more').hidden = state.shown >= list.length;
  }

  function openDetail(it) {
    state.current = it;
    const dlg = $('#detail');
    $('.dialog-body', dlg).innerHTML = detailHTML(it.name, state.birth, it.score, it.meaning ? `${it.ten} — ${it.meaning}` : '', true);
    if (!dlg.open) dlg.showModal();
    $('.dialog-body', dlg).scrollTop = 0;
  }

  function setURL(p) {
    const u = new URLSearchParams();
    const { d, m, y } = p.dob;
    u.set('ns', `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
    if (p.mode === 'a') u.set('ten', p.full);
    else { u.set('ho', p.ho); if (p.dem) u.set('dem', p.dem); u.set('gt', p.g); }
    history.replaceState(null, '', `?${u}`);
  }

  function parseDob(s) {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s || '');
    return m ? { y: +m[1], m: +m[2], d: +m[3] } : null;
  }

  let toastTimer;
  function toast(msg) {
    const t = $('.toast');
    t.textContent = msg;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
  }

  async function copyLink(full) {
    let url = location.href;
    if (full && state.birth) {
      const u = new URLSearchParams({ ns: `${state.birth.y}-${String(state.birth.m).padStart(2, '0')}-${String(state.birth.d).padStart(2, '0')}`, ten: full });
      url = `${location.origin}${location.pathname}?${u}`;
    }
    try { await navigator.clipboard.writeText(url); toast('Đã sao chép liên kết'); }
    catch { prompt('Sao chép liên kết:', url); }
  }

  function selectTab(which) {
    $$('[role=tab]').forEach((t) => {
      const on = t.id === `tab-${which}`;
      t.setAttribute('aria-selected', on);
      t.tabIndex = on ? 0 : -1;
    });
    $('#panel-suggest').hidden = which !== 'suggest';
    $('#panel-analyze').hidden = which !== 'analyze';
  }

  function init() {
    $$('[data-dob]').forEach(buildDob);
    $('.letters tbody').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) =>
      `<tr><th>${n}</th><td>${Object.keys(LETTER).filter((k) => LETTER[k] === n).join(' ')}</td></tr>`).join('');

    $$('[role=tab]').forEach((t) => t.addEventListener('click', () => selectTab(t.id.slice(4))));
    $('.tabs').addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const next = $('#tab-suggest').getAttribute('aria-selected') === 'true' ? 'analyze' : 'suggest';
      selectTab(next);
      $(`#tab-${next}`).focus();
    });

    $('#form-suggest').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      const dob = readDob(f);
      if (dob.err) return showError(f, dob.err);
      if (!validName(f.ho.value)) { showError(f, 'Vui lòng nhập họ của bé (chỉ gồm chữ cái).'); return f.ho.focus(); }
      if (f.dem.value.trim() && !validName(f.dem.value)) return showError(f, 'Tên đệm chỉ gồm chữ cái.');
      showError(f, '');
      runSuggest({ ho: f.ho.value.trim(), dem: f.dem.value.trim(), g: f.g.value, dob });
    });

    $('#form-analyze').addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      if (!validName(f.full.value) || f.full.value.trim().split(/\s+/).length < 2) { showError(f, 'Vui lòng nhập họ và tên đầy đủ (ít nhất 2 chữ).'); return f.full.focus(); }
      const dob = readDob(f);
      if (dob.err) return showError(f, dob.err);
      showError(f, '');
      runAnalyze({ full: f.full.value.trim(), dob });
    });

    $('#filter').addEventListener('input', (e) => { state.filter = e.target.value; state.shown = PAGE; renderNames(); });
    $('#more').addEventListener('click', () => { state.shown += PAGE; renderNames(); });

    $('#names').addEventListener('click', (e) => {
      const save = e.target.closest('[data-save]');
      if (save) {
        const it = state.list[+save.dataset.save];
        const on = toggleSave(it.name.full, state.birth, `${it.ten} — ${it.meaning}`);
        save.setAttribute('aria-pressed', on);
        save.setAttribute('aria-label', `${on ? 'Bỏ lưu' : 'Lưu'} tên ${it.name.full}`);
        return;
      }
      const card = e.target.closest('.name-card');
      if (card) openDetail(state.list[+card.dataset.i]);
    });
    $('#names').addEventListener('keydown', (e) => {
      const card = e.target.closest('.name-card');
      if (card && e.target === card && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDetail(state.list[+card.dataset.i]); }
    });

    const onDetailAction = (e) => {
      const btn = e.target.closest('[data-act]');
      if (!btn) return;
      const cur = state.current;
      if (btn.dataset.act === 'close') $('#detail').close();
      if (btn.dataset.act === 'share') copyLink(cur.name.full);
      if (btn.dataset.act === 'save') {
        const on = toggleSave(cur.name.full, state.birth, cur.meaning ? `${cur.ten} — ${cur.meaning}` : '');
        btn.setAttribute('aria-pressed', on);
        $('span', btn).textContent = on ? 'Đã lưu' : 'Lưu tên';
        renderNames();
      }
    };
    $('#detail').addEventListener('click', (e) => { if (e.target === e.currentTarget) e.currentTarget.close(); else onDetailAction(e); });
    $('#analyze-out').addEventListener('click', onDetailAction);

    $('#saved').addEventListener('click', (e) => {
      const del = e.target.closest('[data-del-saved]');
      if (del) {
        saved.splice(+del.dataset.delSaved, 1);
        persist(); renderSaved(); if (!$('#suggest-out').hidden) renderNames();
        return;
      }
      const open = e.target.closest('[data-open-saved]');
      if (open) {
        const s = saved[+open.dataset.openSaved];
        const dob = parseDob(s.dob);
        const f = $('#form-analyze');
        f.full.value = s.full; setDob(f, dob);
        selectTab('analyze');
        runAnalyze({ full: s.full, dob });
      }
    });

    renderSaved();

    // Mở lại kết quả từ liên kết chia sẻ.
    const q = new URLSearchParams(location.search);
    const dob = parseDob(q.get('ns'));
    if (dob && !readDob({ d: { value: dob.d }, m: { value: dob.m }, y: { value: dob.y } }).err) {
      if (q.get('ten') && validName(q.get('ten'))) {
        const f = $('#form-analyze');
        f.full.value = q.get('ten'); setDob(f, dob);
        selectTab('analyze');
        runAnalyze({ full: q.get('ten'), dob });
      } else if (q.get('ho') && validName(q.get('ho'))) {
        const f = $('#form-suggest');
        const g = ['f', 'm', 'u'].includes(q.get('gt')) ? q.get('gt') : 'f';
        f.ho.value = q.get('ho'); f.dem.value = q.get('dem') || ''; f.g.value = g; setDob(f, dob);
        runSuggest({ ho: q.get('ho'), dem: q.get('dem') || '', g, dob });
      }
    }
  }

  init();
})();
