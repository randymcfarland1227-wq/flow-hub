// Flow › Logs: reflections that come round on their own rhythm (weekly "Next Step Awareness", …).
// Moved here from Life Hub › Why › Being (Dec 2026). The data stays where it always was: the
// `lifehub-being` map in this browser's storage, which Flow shares with Life Hub (same site address).
// Life Hub backs it up to the cloud, so a log written here reaches Randy's other devices through Life Hub.
//
// Map format (same as Life Hub lib/being.ts — keep the two in step):
//   item:<id>   { kind:'item', id, title, every, questions[], note?, created, at, gone? }
//   entry:<id>  { kind:'entry', id, item, date, questions[], answers[], at, gone? }
// Other kinds in the same map (Life Hub's freeform reflections) are left untouched.
(function () {
  const KEY = 'lifehub-being';
  const OPEN = 'flowHub.logsOpen';
  const EVERY = { daily: 'Daily', weekly: 'Weekly', biweekly: 'Every 2 weeks', monthly: 'Monthly', quarterly: 'Quarterly', yearly: 'Yearly', any: 'Whenever' };
  const DAYS = { daily: 1, weekly: 7, biweekly: 14, monthly: 30, quarterly: 91, yearly: 365, any: 0 };
  const H = '## ';
  const isHead = q => q.startsWith(H);
  const headText = q => q.slice(H.length);
  const qCount = qs => qs.filter(q => !isHead(q)).length;
  const STARTERS = [
    { title: 'Next Step Awareness', every: 'weekly', note: 'Open the next-step guide, choose one active outcome, and identify one concrete physical move.',
      questions: ['Which active outcome am I choosing this week?', 'What is one concrete physical move toward it?', 'Is that move (and only that move) in Next Step Actions? What got in the way, if anything?'] },
    { title: 'Life Path & Active Project Direction', every: 'weekly', note: 'Keep outcomes here or in Routine Hub. Schedule only the next physical action.',
      questions: ['## Short term', 'What do I want?', 'What immediate problem does it solve?', 'What method or milestone gets me there?', 'Why am I doing it?',
        '## Growth strategy', 'Choose one pattern or habit to change.', 'Identify its trigger.', 'Define one replacement response and its next physical action.',
        '## Long term', 'Spiritual fulfillment and alignment through concrete actions', 'Move beyond stabilization toward fulfillment-based actions', 'Define what lasting stability looks like and choose the next milestone'] },
  ];

  const load = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && typeof v === 'object' ? v : {}; } catch { return {}; } };
  // Always re-read before writing so a change made in Life Hub (or another tab) a moment ago isn't lost.
  function put(key, value) {
    const s = load();
    s[key] = { ...value, at: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const dayIso = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const pretty = iso => { const d = new Date(iso + 'T12:00:00'); return isNaN(d) ? iso : d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }); };
  function data() {
    const all = Object.values(load()).filter(v => v && !v.gone);
    return {
      items: all.filter(v => v.kind === 'item').sort((a, b) => String(a.created).localeCompare(String(b.created))),
      entries: all.filter(v => v.kind === 'entry').sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)),
    };
  }
  function due(item, last) {
    const n = DAYS[item.every];
    if (!n) return 'free';
    if (!last) return 'due';
    return (Date.parse(dayIso()) - Date.parse(last.date)) / 86400000 >= n ? 'due' : 'done';
  }
  function saveItem(it) {
    const id = it.id || newId();
    put('item:' + id, { kind: 'item', id, title: it.title, every: it.every, note: it.note || undefined, questions: it.questions, created: it.created || new Date().toISOString() });
    return id;
  }
  function startEntry(item) {
    const id = newId();
    put('entry:' + id, { kind: 'entry', id, item: item.id, date: dayIso(), questions: [...item.questions], answers: item.questions.map(() => '') });
    return id;
  }

  let open = (() => { try { return JSON.parse(localStorage.getItem(OPEN)) || {}; } catch { return {}; } })();
  let editing = false;
  const setOpen = o => { open = o; editing = false; try { localStorage.setItem(OPEN, JSON.stringify(o)); } catch {} paint(); window.scrollTo({ top: 0 }); };

  // -------------------------------------------------------------------
  // Views
  // -------------------------------------------------------------------
  function head(title, sub, aside = '') {
    return masthead({ tone: 'review', kicker: 'Logs · on their own rhythm', title: esc(title), sub, aside });
  }

  function listView() {
    const { items, entries } = data();
    const starters = STARTERS.filter(st => !items.some(i => i.title.toLowerCase() === st.title.toLowerCase()));
    const dueN = items.filter(i => due(i, entries.find(e => e.item === i.id)) === 'due').length;
    const cards = items.map(i => {
      const mine = entries.filter(e => e.item === i.id), last = mine[0], st = due(i, last);
      return `<article class="lg-card is-${st}">
        <button type="button" class="lg-card-main" data-open-item="${esc(i.id)}">
          <span class="lg-card-title">${esc(i.title)}</span>
          <span class="lg-meta">${EVERY[i.every] || ''} · ${plural(mine.length, 'entry', 'entries')}${last ? ' · last ' + esc(pretty(last.date)) : ''}</span>
          ${st === 'due' ? '<span class="lg-pill">Due</span>' : st === 'done' ? '<span class="lg-pill ok">Done this round</span>' : ''}
        </button>
        <button type="button" class="btn" data-start="${esc(i.id)}">Write today’s</button>
      </article>`;
    }).join('');
    return `${head('Logs', 'Your prompted reflections — the weekly check-ins from your TickTick review. Open one to write today’s, or read back through the past ones.',
      `<div class="mh-stats">${stat(items.length, items.length === 1 ? 'log' : 'logs')}${stat(dueN, 'due now')}</div>`)}
    <div class="page lg-page">
      <div class="lg-bar"><button type="button" class="btn" id="lgNew">+ New log</button><span class="muted">Backed up through Life Hub. Freeform reflecting lives in Life Hub › Why › Being.</span></div>
      ${editing ? formHTML() : ''}
      ${starters.map((st, n) => `<button type="button" class="lg-starter" data-starter="${n}"><b>+ Start with “${esc(st.title)}”</b><span>${EVERY[st.every]} · ${qCount(st.questions)} questions from your TickTick review</span></button>`).join('')}
      ${items.length ? `<div class="lg-grid">${cards}</div>` : starters.length ? '' : '<p class="muted">No logs yet.</p>'}
    </div>`;
  }

  function formHTML(item) {
    const qs = item ? item.questions : [''];
    return `<form class="lg-form" id="lgForm">
      <label>Name<input name="title" value="${esc(item ? item.title : '')}" placeholder="Next Step Awareness" required></label>
      <label>How often<select name="every">${Object.entries(EVERY).map(([k, v]) => `<option value="${k}"${(item ? item.every : 'weekly') === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="wide">What it’s for (optional)<input name="note" value="${esc(item && item.note || '')}" placeholder="A line to read before you start"></label>
      <label class="wide">Questions — one per line. Start a line with ## for a section title.
        <textarea name="questions" rows="${Math.max(5, qs.length + 1)}" placeholder="Which active outcome am I choosing this week?">${esc(qs.join('\n'))}</textarea></label>
      ${item ? '<p class="muted wide">Changing questions only affects new entries. Past ones keep the questions they were written with.</p>' : ''}
      <div class="wide lg-actions"><button class="btn" type="submit">Save</button><button class="btn ghost" type="button" id="lgCancel">Cancel</button>
      ${item ? '<button class="btn ghost lg-danger" type="button" id="lgRemove">Remove this log</button>' : ''}</div>
    </form>`;
  }

  function itemView(item) {
    const entries = data().entries.filter(e => e.item === item.id);
    return `${head(item.title, `${EVERY[item.every] || ''} · ${plural(entries.length, 'entry', 'entries')}${due(item, entries[0]) === 'due' ? ' · due now' : ''}${item.note ? '<br>' + esc(item.note) : ''}`)}
    <div class="page lg-page">
      <div class="lg-bar"><button type="button" class="btn ghost" data-back>‹ All logs</button><button type="button" class="btn" data-start="${esc(item.id)}">+ Write today’s</button><button type="button" class="btn ghost" id="lgEdit">${editing ? 'Close' : 'Edit'}</button></div>
      ${editing ? formHTML(item) : `<div class="lg-qs">${item.questions.map(q => isHead(q) ? `<b>${esc(headText(q))}</b>` : `<span>${esc(q)}</span>`).join('')}</div>`}
      <section class="block"><div class="block-head"><div><p class="kicker">History</p><h2>Past entries</h2></div></div>
        ${entries.length ? '' : '<p class="muted">Nothing written yet. “Write today’s” starts the first one.</p>'}
        <div class="lg-list">${entries.map(e => {
          const first = e.answers.find(a => a.trim()) || '';
          return `<button type="button" class="lg-row" data-open-entry="${esc(e.id)}"><span class="lg-date">${esc(pretty(e.date))}</span><span class="lg-text">${first ? esc(first) : '<i>Empty</i>'}</span><span class="lg-count">${e.answers.filter(a => a.trim()).length}/${qCount(e.questions)}</span></button>`;
        }).join('')}</div>
      </section>
    </div>`;
  }

  function entryView(item, entry) {
    let n = 0;
    const blocks = [];
    entry.questions.forEach((q, i) => {
      if (isHead(q)) blocks.push(`<h3 class="lg-sec">${esc(headText(q))}</h3>`);
      else blocks.push(`<label class="lg-answer"><span><b>${++n}</b>${esc(q)}</span><textarea rows="2" data-answer="${i}" placeholder="Your answer…">${esc(entry.answers[i] || '')}</textarea></label>`);
    });
    return `${head(item.title, item.note ? esc(item.note) : '')}
    <div class="page lg-page">
      <div class="lg-bar"><button type="button" class="btn ghost" data-back-item>‹ ${esc(item.title)}</button>
        <input type="date" class="lg-dateinput" id="lgDate" value="${esc(entry.date)}" max="${dayIso()}"><span class="muted" id="lgSaved">Saved</span>
        <button type="button" class="btn ghost lg-danger" id="lgDelete">Delete entry</button></div>
      <div class="lg-answers">${blocks.join('')}</div>
    </div>`;
  }

  // -------------------------------------------------------------------
  // Paint + wire
  // -------------------------------------------------------------------
  function paint() {
    if (route().view !== 'logs') return;
    document.querySelectorAll('[data-view]').forEach(el => el.classList.toggle('active', el.dataset.view === 'logs'));
    const { items, entries } = data();
    const item = items.find(i => i.id === open.item);
    const entry = item && entries.find(e => e.id === open.entry);
    const app = $('app');
    app.innerHTML = item && entry ? entryView(item, entry) : item ? itemView(item) : listView();
    const on = (sel, fn) => app.querySelectorAll(sel).forEach(el => el.addEventListener('click', () => fn(el)));
    on('[data-open-item]', el => setOpen({ item: el.dataset.openItem }));
    on('[data-start]', el => { const it = items.find(i => i.id === el.dataset.start); if (it) setOpen({ item: it.id, entry: startEntry(it) }); });
    on('[data-starter]', el => { const st = STARTERS[+el.dataset.starter]; setOpen({ item: saveItem({ ...st, questions: [...st.questions] }) }); });
    on('[data-open-entry]', el => setOpen({ item: item.id, entry: el.dataset.openEntry }));
    on('[data-back]', () => setOpen({}));
    on('[data-back-item]', () => { flush(); setOpen({ item: item.id }); });
    const nw = $('lgNew'); if (nw) nw.onclick = () => { editing = true; paint(); };
    const ed = $('lgEdit'); if (ed) ed.onclick = () => { editing = !editing; paint(); };
    const form = $('lgForm');
    if (form) {
      $('lgCancel').onclick = () => { editing = false; paint(); };
      form.onsubmit = ev => {
        ev.preventDefault();
        const f = new FormData(form);
        const title = String(f.get('title') || '').trim();
        const questions = String(f.get('questions') || '').split(/\r?\n/).map(l => l.replace(/^\s*[•\-*·]\s*/, '').trim()).filter(Boolean)
          .map(l => isHead(l) ? (headText(l).trim() ? H + headText(l).trim() : '') : l).filter(Boolean);
        if (!title || !qCount(questions)) return;
        const id = saveItem({ id: item && item.id, created: item && item.created, title, every: String(f.get('every')), note: String(f.get('note') || '').trim(), questions });
        setOpen({ item: id });
      };
      const rm = $('lgRemove');
      if (rm) rm.onclick = () => {
        const mine = entries.filter(e => e.item === item.id);
        if (!confirm(`Remove “${item.title}” and its ${mine.length} entries?`)) return;
        for (const e of mine) put('entry:' + e.id, { ...e, gone: true });
        put('item:' + item.id, { ...item, gone: true });
        setOpen({});
      };
    }
    if (entry) wireEntry(entry);
  }

  let draft = null, timer = null;
  function flush() {
    if (!draft) return;
    clearTimeout(timer); timer = null;
    put('entry:' + draft.id, draft);
    const s = $('lgSaved'); if (s) s.textContent = 'Saved';
  }
  function wireEntry(entry) {
    draft = { ...entry, answers: [...entry.answers] };
    const later = () => { const s = $('lgSaved'); if (s) s.textContent = 'Saving…'; clearTimeout(timer); timer = setTimeout(flush, 700); };
    const grow = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; };
    $('app').querySelectorAll('[data-answer]').forEach(t => {
      grow(t);
      t.addEventListener('input', () => { grow(t); draft.answers[+t.dataset.answer] = t.value; later(); });
      t.addEventListener('blur', () => timer && flush());
    });
    $('lgDate').addEventListener('change', e => { if (e.target.value) { draft.date = e.target.value; later(); } });
    $('lgDelete').onclick = () => {
      if (!confirm(`Delete the ${pretty(draft.date)} entry?`)) return;
      clearTimeout(timer); timer = null;
      put('entry:' + draft.id, { ...draft, gone: true });
      draft = null;
      setOpen({ item: entry.item });
    };
  }
  window.addEventListener('pagehide', flush);

  const before = render;
  render = function () {
    if (route().view !== 'logs') { flush(); draft = null; }
    before();
    paint();
  };
  // A change from Life Hub or another tab: repaint, unless an entry is open (don't wipe what's being typed).
  window.addEventListener('storage', e => { if (e.key === KEY && route().view === 'logs' && !draft && !editing) paint(); });
  if (route().view === 'logs') render();
})();
