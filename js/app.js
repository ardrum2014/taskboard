/* 生輔組公布欄：主程式（純前端，資料存在 localStorage） */
(() => {
  'use strict';
  const CFG = window.BOARD_CONFIG;
  const KEY = 'sbBoard.v1';
  const LANES = [
    { id: 'remind', label: '任務提醒', color: 'var(--remind)' },
    { id: 'admin', label: '行政事務', color: 'var(--admin)' },
    { id: 'teach', label: '教學工作', color: 'var(--teach)' },
    { id: 'plan', label: '計畫案', color: 'var(--plan)' }
  ];
  const STEP_NAMES = ['申請', '期中', '結案'];
  const STEP_MAX = 4;
  const $ = (s) => document.querySelector(s);

  /* ---------- 小工具 ---------- */
  const el = (tag, props = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v);
    }
    for (const c of kids) if (c) n.append(c);
    return n;
  };
  const ICONS = {
    doc: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 12h7M9 16h7"/>',
    check: '<path d="M5 4h14v16H5z"/><path d="M9 9l2 2 4-4M9 15h6"/>',
    folder: '<path d="M3 7h7l2 2h9v10H3z"/>',
    coin: '<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
    box: '<path d="M3 8l9-4 9 4v9l-9 4-9-4z"/><path d="M3 8l9 4 9-4M12 12v9"/>',
    cup: '<path d="M4 8h13v6a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M17 10h2a2 2 0 0 1 0 4h-2"/>',
    book: '<path d="M4 5h7v14H4zM13 5h7v14h-7z"/>',
    calc: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 12h2M14 12h2M8 16h2M14 16h2"/>',
    seats: '<circle cx="7" cy="7" r="2.5"/><circle cx="17" cy="7" r="2.5"/><circle cx="7" cy="17" r="2.5"/><circle cx="17" cy="17" r="2.5"/>',
    link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1"/><path d="M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>'
  };
  const svg = (name, stroke, size = 24) => {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('width', size); s.setAttribute('height', size); s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', stroke); s.setAttribute('stroke-width', '2');
    s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICONS[name] || ICONS.link; // 固定圖示，非使用者資料
    return s;
  };
  let toastTimer;
  const toast = (msg, ms = 2400) => {
    const t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  };

  /* ---------- 日期 ---------- */
  const pad = (n) => String(n).padStart(2, '0');
  const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const addDays = (n) => { const d = today(); d.setDate(d.getDate() + n); return ymd(d); };
  const WD = '日一二三四五六';
  const dayDiff = (s) => Math.round((parse(s) - today()) / 86400000);
  const dueLabel = (s) => {
    if (!s) return { text: '', hot: false };
    const n = dayDiff(s), d = parse(s);
    if (n < 0) return { text: `逾期 ${-n} 天`, hot: true };
    if (n === 0) return { text: '今天', hot: true };
    if (n === 1) return { text: '明天', hot: true };
    if (n < 7) return { text: `週${WD[d.getDay()]}・${n} 天後`, hot: n <= 2 };
    return { text: `${d.getMonth() + 1}/${d.getDate()}`, hot: false };
  };
  const weekText = () => {
    const t = today(), d = `${t.getMonth() + 1}/${t.getDate()}（${WD[t.getDay()]}）`;
    const sem = CFG.semester;
    if (!sem || !sem.start) return d;
    const s = parse(sem.start), e = parse(sem.end);
    if (t < s || t > e) return d;
    return `${d} 第 ${Math.floor((t - s) / 604800000) + 1} 週`;
  };

  /* ---------- 資料 ---------- */
  let state = { tasks: [], showDone: false, seeded: false };
  const load = () => {
    try { const raw = localStorage.getItem(KEY); if (raw) state = Object.assign(state, JSON.parse(raw)); } catch (e) { /* 無法讀取時用空白看板 */ }
    if (!Array.isArray(state.tasks)) state.tasks = [];
  };
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (e) { toast('瀏覽器無法儲存，請檢查是否為無痕模式'); }
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v || '');
  // 計畫案的階段：[{ name, due, done }]，期限欄位自動等於「下一個沒做完的階段」
  const cleanSteps = (list) => (Array.isArray(list) ? list : [])
    .map((x) => ({ name: String((x && x.name) || '').trim().slice(0, 8), due: isDate(x && x.due) ? x.due : '', done: !!(x && x.done) }))
    .filter((x) => x.name).slice(0, STEP_MAX);
  const nextStep = (steps) => steps.filter((x) => !x.done)
    .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'))[0] || null;
  const clean = (t) => {
    const o = {
      id: String(t.id || uid()),
      cat: LANES.some((l) => l.id === t.cat) ? t.cat : 'remind',
      title: String(t.title || '').slice(0, 40),
      note: String(t.note || '').slice(0, 60),
      due: isDate(t.due) ? t.due : '',
      link: /^https?:\/\//.test(t.link || '') ? String(t.link) : '',
      done: !!t.done,
      created: Number(t.created) || Date.now()
    };
    if (o.cat === 'plan') {
      o.steps = cleanSteps(t.steps);
      if (o.steps.length) { const nx = nextStep(o.steps); o.due = nx ? nx.due : ''; }
    }
    return o;
  };
  const seed = () => {
    const nb = CFG.tools.find((t) => t.icon === 'doc');
    const ta = CFG.tools.find((t) => t.icon === 'cup');
    state.tasks = [
      { cat: 'remind', title: '點我編輯這張便利貼', note: '範例：滑過右上角可以打勾完成', due: addDays(0) },
      { cat: 'remind', title: '導師會議資料上傳', note: '範例', due: addDays(2) },
      { cat: 'admin', title: '受理通知函', note: '範例：點「開啟」直接到表件產生器', due: addDays(1), link: nb && nb.url },
      { cat: 'teach', title: '期末作業收齊', note: '範例', due: addDays(3), link: ta && ta.url },
      { cat: 'plan', title: '範例：校園安全補助計畫', note: '點階段可以打勾', steps: [
        { name: '申請', due: addDays(-20), done: true }, { name: '期中', due: addDays(10) }, { name: '結案', due: addDays(60) }] }
    ].map(clean);
    state.seeded = true; save();
  };

  /* ---------- 還沒上線的工具：點下去只跳提示，不打開 ---------- */
  const isReady = (t) => !!t.url && !t.soon;
  const soonToast = (name) => toast(`「${name}」還沒上線，上線後就能從這裡打開`, 3600);
  const coursesToast = () => toast('「我的課程」還在整理，完成後會放在這裡', 3600);
  const soonByUrl = (url) => [...CFG.tools, ...(CFG.courses || [])].find((t) => t.soon && t.url && t.url === url);

  /* ---------- 下拉選單 ---------- */
  const allLinks = () => [
    ...CFG.tools.filter((t) => t.url).map((t) => ({ name: t.name, url: t.url })),
    ...(CFG.courses || []).filter((c) => c.url).map((c) => ({ name: '課程：' + c.name, url: c.url }))
  ];
  const menuItem = (t, color, ink, icon) => {
    const sw = el('span', { class: 'sw' + (isReady(t) ? '' : ' empty'), style: isReady(t) ? `background:${color}` : '' }, svg(icon, isReady(t) ? ink : '#8a7f66', 20));
    const txt = el('span', {}, el('b', { text: t.name }), el('small', { text: isReady(t) ? (t.desc || '') : '還沒上線' }));
    return isReady(t)
      ? el('a', { href: t.url, target: '_blank', rel: 'noopener', 'data-name': t.name }, sw, txt)
      : el('button', { type: 'button', class: 'panel-row off', onclick: () => soonToast(t.name) }, sw, txt);
  };
  const dropdown = (id, label, items) => el('div', { class: 'dd', id: 'dd-' + id },
    el('button', { type: 'button', class: 'ddbtn', 'aria-haspopup': 'true', 'aria-expanded': 'false' }, label + ' ', el('span', { 'aria-hidden': 'true', text: '▾' })),
    el('div', { class: 'panel' }, ...items));
  const renderMenus = () => {
    const m = $('#menus'); m.replaceChildren();
    for (const g of CFG.groups) {
      const items = CFG.tools.filter((t) => t.group === g.id).map((t) => menuItem(t, g.color, g.ink, t.icon));
      m.append(dropdown(g.id, g.label, items));
    }
    const cs = CFG.courses || [];
    const items = cs.length
      ? cs.map((c) => menuItem(c, '#ffc08a', '#4a2300', 'book'))
      : [el('button', { type: 'button', class: 'panel-row off', onclick: coursesToast }, el('span', { class: 'sw empty' }, svg('book', '#8a7f66', 20)),
          el('span', {}, el('b', { text: '課程整理中' }), el('small', { text: '還沒上線' })))];
    m.append(dropdown('courses', '我的課程', items));
  };
  // 點按開合（觸控裝置用），點外面或按 Esc 關閉
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.ddbtn');
    document.querySelectorAll('.dd.open').forEach((d) => { if (!btn || d !== btn.parentElement) setOpen(d, false); });
    if (btn) setOpen(btn.parentElement, !btn.parentElement.classList.contains('open'));
  });
  const setOpen = (dd, on) => { dd.classList.toggle('open', on); dd.querySelector('.ddbtn').setAttribute('aria-expanded', String(on)); };
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const opened = document.querySelectorAll('.dd.open');
    if (!opened.length && wsIsOpen() && !document.querySelector('dialog[open]')) { wsBack(); return; }
    opened.forEach((d) => setOpen(d, false));
    if (document.activeElement && document.activeElement.closest('.dd')) document.activeElement.blur();
  });

  /* ---------- 懸浮工具列 ---------- */
  const renderDock = () => {
    const d = $('#dock'); d.replaceChildren();
    const color = (t) => (CFG.groups.find((g) => g.id === t.group) || {});
    for (const t of CFG.tools.filter((x) => x.dock)) {
      const g = color(t);
      const ic = el('span', { class: 'ic' + (isReady(t) ? '' : ' empty'), style: isReady(t) ? `background:${g.color}` : '' }, svg(t.icon, isReady(t) ? g.ink : '#8a7f66', 26));
      const lb = el('span', { class: 'lb', text: t.short || t.name });
      d.append(isReady(t)
        ? el('a', { class: 'dk', href: t.url, target: '_blank', rel: 'noopener', title: t.name, 'data-name': t.name }, ic, lb)
        : el('button', { type: 'button', class: 'dk', title: t.name, onclick: () => soonToast(t.name) }, ic, lb));
    }
    // 我的課程：打開上方的課程選單
    const cs = CFG.courses || [];
    d.insertBefore(el('button', {
      type: 'button', class: 'dk', title: '我的課程',
      onclick: (e) => {
        if (!cs.length) { coursesToast(); return; }
        e.stopPropagation();
        const dd = $('#dd-courses'); setOpen(dd, true);
        window.scrollTo({ top: 0 }); dd.querySelector('.ddbtn').focus();
      }
    }, el('span', { class: 'ic' + (cs.length ? '' : ' empty'), style: cs.length ? 'background:#ffc08a' : '' }, svg('book', cs.length ? '#4a2300' : '#8a7f66', 26)),
       el('span', { class: 'lb', text: '我的課程' })), d.children[CFG.tools.filter((x) => x.dock && x.group !== 'life').length] || null);
  };

  const linkName = (url) => { const l = allLinks().find((x) => x.url === url); return l ? l.name.replace(/^課程：/, '') : '連結'; };

  /* ---------- 工作區：工具在頁面裡開啟 ---------- */
  const WS_MAX = 8;
  const ws = { tabs: [], active: null };
  const toolInfo = (url) => {
    const t = CFG.tools.find((x) => x.url === url);
    if (t) { const g = CFG.groups.find((x) => x.id === t.group) || {}; return { color: g.color || '#ccc', embed: t.embed !== false }; }
    const c = (CFG.courses || []).find((x) => x.url === url);
    return { color: '#ffc08a', embed: !c || c.embed !== false };
  };
  const wsIsOpen = () => document.body.classList.contains('ws-open');
  const wsShow = () => {
    if (wsIsOpen()) return;
    document.body.classList.add('ws-open');
    $('#ws').hidden = false;
    try { history.pushState({ ws: true }, '', '#tool'); } catch (e) { /* file:// 時可能不支援 */ }
  };
  const wsHide = () => {
    document.body.classList.remove('ws-open');
    $('#ws').hidden = true;
    markDock(null);
  };
  const wsBack = () => { if (history.state && history.state.ws) history.back(); else wsHide(); };
  const markDock = (url) => document.querySelectorAll('#dock .dk').forEach((d) => d.classList.toggle('on', !!url && d.getAttribute('href') === url));
  const wsRender = () => {
    const bar = $('#wsTabs'); bar.replaceChildren();
    let activeTab = null;
    for (const tab of ws.tabs) {
      const on = tab.url === ws.active;
      tab.frame.classList.toggle('on', on);
      tab.cover.hidden = !on;
      const b = el('button', { type: 'button', class: 'ws-tab', role: 'tab', 'aria-selected': String(on), title: tab.name, onclick: () => wsActivate(tab.url) },
        el('span', { class: 'sw', style: `background:${tab.color}` }),
        el('span', { class: 'nm', text: tab.name }),
        el('span', { class: 'x', role: 'button', 'aria-label': '關閉 ' + tab.name, title: '關閉', text: '×',
          onclick: (e) => { e.stopPropagation(); wsClose(tab.url); } }));
      bar.append(b);
      if (on) activeTab = b;
    }
    if (activeTab) { const b = activeTab; if (b.offsetLeft < bar.scrollLeft || b.offsetLeft + b.offsetWidth > bar.scrollLeft + bar.clientWidth) bar.scrollLeft = b.offsetLeft - Math.max(0, Math.min(8, bar.clientWidth - b.offsetWidth)); }
    $('#wsPop').href = ws.active || '#';
    markDock(ws.active);
  };
  const wsActivate = (url) => { ws.active = url; wsRender(); };
  const openTool = (url, name) => {
    let tab = ws.tabs.find((t) => t.url === url);
    if (!tab) {
      if (ws.tabs.length >= WS_MAX) wsClose(ws.tabs.find((t) => t.url !== ws.active).url, true);
      const frame = el('iframe', { src: url, title: name, allow: 'clipboard-read; clipboard-write; fullscreen', referrerpolicy: 'strict-origin-when-cross-origin' });
      const cover = el('div', { class: 'ws-loading', text: `正在打開「${name}」…` });
      frame.addEventListener('load', () => cover.classList.add('gone'));
      $('#wsFrames').append(frame, cover);
      tab = { url, name, color: toolInfo(url).color, frame, cover };
      ws.tabs.push(tab);
    }
    wsShow();
    wsActivate(url);
  };
  const wsClose = (url, silent) => {
    const i = ws.tabs.findIndex((t) => t.url === url);
    if (i < 0) return;
    const [tab] = ws.tabs.splice(i, 1);
    tab.frame.remove(); tab.cover.remove();
    if (ws.active === url) ws.active = ws.tabs.length ? ws.tabs[Math.max(0, i - 1)].url : null;
    if (silent) return;
    if (!ws.tabs.length) wsBack(); else wsRender();
  };
  // 便利貼連到還沒上線的工具：跳提示，用 Ctrl 或滑鼠中鍵也一樣
  const stopSoon = (e) => {
    const a = e.target.closest('a[data-name]'), t = a && soonByUrl(a.getAttribute('href'));
    if (t && e.button < 2) { e.preventDefault(); soonToast(t.name); }
  };
  document.addEventListener('click', stopSoon);
  document.addEventListener('auxclick', stopSoon);
  // 所有工具連結都改在工作區開啟；按住 Ctrl／Shift 或用滑鼠中鍵仍可開新分頁
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-name]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const url = a.getAttribute('href');
    if (!/^https?:\/\//.test(url) || !toolInfo(url).embed) return;
    e.preventDefault();
    const dd = a.closest('.dd'); if (dd) { setOpen(dd, false); a.blur(); }
    openTool(url, a.dataset.name);
  });
  $('#wsBack').addEventListener('click', wsBack);
  $('#wsReload').addEventListener('click', () => {
    const tab = ws.tabs.find((t) => t.url === ws.active); if (!tab) return;
    tab.cover.classList.remove('gone'); tab.frame.src = tab.url;
  });
  window.addEventListener('popstate', () => { if (wsIsOpen() && !(history.state && history.state.ws)) wsHide(); else if (!wsIsOpen() && history.state && history.state.ws && ws.tabs.length) { document.body.classList.add('ws-open'); $('#ws').hidden = false; wsRender(); } });

  /* ---------- 公布欄 ---------- */
  const sorted = (list) => list.slice().sort((a, b) =>
    (a.done - b.done) || ((a.due || '9999') < (b.due || '9999') ? -1 : (a.due || '9999') > (b.due || '9999') ? 1 : a.created - b.created));
  const noteEl = (t) => {
    const due = dueLabel(t.due);
    const n = el('div', { class: `note c-${t.cat}${t.done ? ' done' : ''}` },
      el('span', { class: 'pin' }),
      el('button', { type: 'button', class: 'hit', 'aria-label': '編輯：' + t.title, onclick: () => openEditor(t) }),
      el('button', {
        type: 'button', class: 'tick', 'aria-label': t.done ? '改回未完成' : '標為完成', text: t.done ? '✓' : '',
        onclick: () => { t.done = !t.done; save(); render(); toast(t.done ? '完成一件！' : '已改回未完成'); }
      }),
      el('p', { class: 't', text: t.title }),
      t.note ? el('p', { class: 'n', text: t.note }) : null,
      t.steps && t.steps.length ? stepsEl(t) : null,
      el('div', { class: 'meta' },
        el('span', { class: 'due' + (due.hot && !t.done ? ' hot' : ''), text: planDueText(t, due) }),
        t.link ? el('a', { class: 'go', href: t.link, target: '_blank', rel: 'noopener', text: '開啟 →', 'data-name': linkName(t.link) }) : null));
    return n;
  };
  // 計畫案：每個階段一行，點一下打勾；全部打勾就整張完成
  const planDueText = (t, due) => {
    if (!t.steps || !t.steps.length) return due.text;
    const nx = nextStep(t.steps);
    if (!nx) return '各階段都完成了';
    return `下一步：${nx.name}` + (due.text ? `・${due.text}` : '');
  };
  const stepsEl = (t) => el('ol', { class: 'steps-list' }, ...t.steps.map((s) => {
    const d = s.due ? parse(s.due) : null;
    const lb = dueLabel(s.due);
    return el('li', {}, el('button', {
      type: 'button', class: 'step' + (s.done ? ' ok' : '') + (!s.done && lb.hot ? ' hot' : ''),
      'aria-pressed': String(s.done), 'aria-label': `${s.name}${s.due ? ' ' + s.due : ''}：${s.done ? '改回未完成' : '標為完成'}`,
      onclick: () => {
        s.done = !s.done;
        const allDone = t.steps.every((x) => x.done);
        t.done = allDone;
        Object.assign(t, clean(t)); save(); render();
        toast(allDone ? '計畫案各階段都完成了！' : s.done ? `「${s.name}」完成` : `「${s.name}」改回未完成`);
      }
    }, el('span', { class: 'box', text: s.done ? '✓' : '' }), el('span', { class: 'nm', text: s.name }),
       el('span', { class: 'dt', text: d ? `${d.getMonth() + 1}/${d.getDate()}` : '未定' })));
  }));
  // 從其他工具自動帶進來的提醒（只讀）：點了在工作區開啟該工具
  const autoNoteEl = (x, src) => el('div', { class: `note auto c-${src.lane}${x.done ? ' done' : ''}` },
    el('span', { class: 'pin' }),
    el('button', { type: 'button', class: 'hit', 'aria-label': `在工作區開啟${src.name}：${x.title}`, onclick: () => openTool(src.tool, src.name) }),
    el('span', { class: 'src', text: src.tag }),
    el('p', { class: 't', text: x.title }),
    x.note ? el('p', { class: 'n', text: x.note }) : null,
    el('div', { class: 'meta' }, el('span', { class: 'due' + (x.level === 'bad' ? ' hot' : x.level === 'warn' ? ' warm' : ''), text: x.dueText })));
  const autoItems = (laneId) => {
    const out = [];
    for (const src of CFG.autoSources || []) {
      if (src.lane !== laneId || !window.BoardSources || !BoardSources[src.from]) continue;
      try { for (const x of BoardSources[src.from](state.showDone)) out.push({ x, src }); } catch (e) { /* 來源資料格式不對時略過 */ }
    }
    return out;
  };
  const render = () => {
    const b = $('#board'); b.replaceChildren();
    for (const lane of LANES) {
      const all = state.tasks.filter((t) => t.cat === lane.id);
      const auto = autoItems(lane.id);
      const autoOpen = auto.filter((a) => !a.x.done);
      const open = all.filter((t) => !t.done);
      const shown = sorted(state.showDone ? all : open);
      const hot = open.filter((t) => t.due && dayDiff(t.due) <= 1).length + autoOpen.filter((a) => a.x.level === 'bad').length;
      b.append(el('section', { 'aria-label': lane.label },
        el('div', { class: 'lane-head' },
          el('span', { class: 'chip', style: `background:${lane.color}` }),
          el('b', { text: lane.label }),
          el('span', { text: `${open.length + autoOpen.length} 張` + (hot ? `・${hot} 張急件` : '') }),
          el('button', { type: 'button', class: 'add-sm', text: '＋ 新增', onclick: () => openEditor(null, lane.id) })),
        el('div', { class: 'lane' }, ...auto.map((a) => autoNoteEl(a.x, a.src)), ...shown.map(noteEl),
          el('button', { type: 'button', class: 'note add', text: '＋ 貼一張', onclick: () => openEditor(null, lane.id) }))));
    }
  };

  /* ---------- 編輯視窗 ---------- */
  const dlg = $('#editor');
  let editing = null;
  const fillToolSelect = (current) => {
    const s = $('#fTool'); s.replaceChildren(el('option', { value: '', text: '不連結' }));
    const links = allLinks();
    if (current && !links.some((l) => l.url === current)) links.push({ name: '自訂連結', url: current });
    for (const l of links) s.append(el('option', { value: l.url, text: l.name + (soonByUrl(l.url) ? '（還沒上線）' : '') }));
    s.value = current || '';
  };
  const renderStepFields = (steps) => {
    const box = $('#fSteps');
    box.querySelectorAll('.step-row').forEach((r) => r.remove());
    const list = steps && steps.length ? steps : STEP_NAMES.map((name) => ({ name, due: '' }));
    for (let i = 0; i < STEP_MAX; i++) {
      const s = list[i] || { name: '', due: '' };
      box.append(el('div', { class: 'step-row', 'data-done': s.done ? '1' : '' },
        el('input', { class: 'sn', maxlength: '8', 'aria-label': `第 ${i + 1} 個階段名稱`, placeholder: i < 3 ? STEP_NAMES[i] : '其他（例：核銷）', value: s.name }),
        el('input', { class: 'sd', type: 'date', 'aria-label': `第 ${i + 1} 個階段期限`, value: s.due || '' })));
    }
  };
  const readStepFields = () => [...$('#fSteps').querySelectorAll('.step-row')].map((r) => ({
    name: r.querySelector('.sn').value, due: r.querySelector('.sd').value, done: r.dataset.done === '1'
  }));
  const syncPlanFields = () => {
    const plan = $('#fCat').value === 'plan';
    $('#fSteps').hidden = !plan;
    $('#fDueWrap').hidden = plan;
    $('#fTitle').placeholder = plan ? '例如：114 年度校園安全補助計畫' : '例如：受理通知函 115-07';
  };
  $('#fCat').addEventListener('change', syncPlanFields);
  const openEditor = (t, cat) => {
    editing = t;
    renderStepFields(t && t.steps);
    $('#editTitle').textContent = t ? '編輯便利貼' : '新增便利貼';
    $('#fCat').value = t ? t.cat : cat;
    $('#fTitle').value = t ? t.title : '';
    $('#fNote').value = t ? t.note : '';
    $('#fDue').value = t ? t.due : '';
    fillToolSelect(t ? t.link : '');
    syncPlanFields();
    $('#btnDelete').hidden = !t;
    $('#btnDone').hidden = !t;
    if (t) $('#btnDone').textContent = t.done ? '改回未完成' : '標為完成';
    dlg.showModal();
    $('#fTitle').focus();
  };
  $('#editForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const data = { cat: $('#fCat').value, title: $('#fTitle').value.trim(), note: $('#fNote').value.trim(), due: $('#fDue').value, link: $('#fTool').value };
    if (data.cat === 'plan') { data.steps = readStepFields(); data.due = ''; }
    if (!data.title) { $('#fTitle').focus(); return; }
    if (editing) { const c = clean({ ...editing, ...data }); if (!c.steps) delete editing.steps; Object.assign(editing, c); }
    else state.tasks.push(clean(data));
    save(); render(); dlg.close(); toast(editing ? '已更新' : '已貼上');
  });
  $('#btnCancel').addEventListener('click', () => dlg.close());
  $('#btnDone').addEventListener('click', () => { editing.done = !editing.done; save(); render(); dlg.close(); });
  let lastDeleted = null;
  $('#btnDelete').addEventListener('click', () => {
    lastDeleted = editing;
    state.tasks = state.tasks.filter((t) => t !== editing); save(); render(); dlg.close();
    toast('已刪除（Ctrl+Z 可以復原）');
  });
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && lastDeleted && !dlg.open && !/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) {
      state.tasks.push(lastDeleted); lastDeleted = null; save(); render(); toast('已復原');
    }
  });

  /* ---------- 設定：已完成、備份 ---------- */
  $('#showDone').addEventListener('change', (e) => { state.showDone = e.target.checked; save(); render(); });
  $('#btnClearDone').addEventListener('click', () => {
    const n = state.tasks.filter((t) => t.done).length;
    if (!n) { toast('目前沒有已完成的便利貼'); return; }
    if (!confirm(`要清掉 ${n} 張已完成的便利貼嗎？`)) return;
    state.tasks = state.tasks.filter((t) => !t.done); save(); render(); toast(`已清掉 ${n} 張`);
  });
  $('#btnExport').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ app: 'sbBoard', v: 1, exported: new Date().toISOString(), tasks: state.tasks }, null, 2)], { type: 'application/json' });
    const a = el('a', { href: URL.createObjectURL(blob), download: `公布欄備份-${ymd(today()).replace(/-/g, '')}.json` });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    toast('已下載備份檔');
  });
  $('#fileImport').addEventListener('change', async (e) => {
    const f = e.target.files[0]; e.target.value = '';
    if (!f) return;
    try {
      let data;
      try { data = JSON.parse(await f.text()); } catch (_) { throw new Error('不是公布欄的備份檔'); }
      const list = Array.isArray(data) ? data : data.tasks;
      if (!Array.isArray(list)) throw new Error('不是公布欄的備份檔');
      if (!confirm(`備份檔有 ${list.length} 張便利貼，要取代目前的 ${state.tasks.length} 張嗎？`)) return;
      state.tasks = list.map(clean); state.seeded = true; save(); render(); toast('匯入完成');
    } catch (err) { toast('這個檔案無法匯入：' + err.message); }
  });

  // 工具在工作區（或另一個分頁）更新資料時，公布欄跟著更新
  window.addEventListener('storage', (e) => {
    if (e.key === null || (window.BoardSources && BoardSources.keys.includes(e.key))) render();
  });

  /* ---------- 啟動 ---------- */
  if (location.hash === '#tool') { try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* 忽略 */ } }
  load();
  if (!state.seeded) seed();
  document.title = CFG.title;
  $('#brand').textContent = CFG.title;
  $('#today').textContent = weekText();
  $('#showDone').checked = !!state.showDone;
  renderMenus(); renderDock(); render();
  // 過了午夜自動更新日期與倒數
  setInterval(() => { const w = weekText(); if ($('#today').textContent !== w) { $('#today').textContent = w; render(); } }, 60000);
})();
