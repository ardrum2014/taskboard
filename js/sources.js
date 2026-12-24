/* =========================================================
   自動提醒來源：讀其他工具存在瀏覽器裡的資料（只讀，不修改）
   需要公布欄和工具在同一個網域（ardrum2014.github.io）才讀得到。
   ========================================================= */
window.BoardSources = (() => {
  'use strict';
  const pad = (n) => String(n).padStart(2, '0');
  const parseISO = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const isoToday = () => toISO(new Date());
  const dateOK = (s) => { const d = parseISO(s); return !!d && d.getFullYear() >= 2000 && d.getFullYear() <= 2100; };
  const readJSON = (key) => { try { const r = localStorage.getItem(key); return r ? JSON.parse(r) : null; } catch (e) { return null; } };

  /* ---------- 霸凌事件表件產生器：與該網站 app.js 的期限規則相同 ---------- */
  const BULLY_KEY = 'bullyDocs.v1';
  const addDays = (s, n) => { const d = parseISO(s); if (!d) return ''; d.setDate(d.getDate() + n); return toISO(d); };
  const addMonths = (s, n) => { const d = parseISO(s); if (!d) return ''; const day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); return toISO(d); };
  const addHours = (dt, h) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(dt || ''); if (!m) return ''; const d = new Date(+m[1], +m[2] - 1, +m[3], +m[4] + h, +m[5]); return `${toISO(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);

  // 工作日：人事總處辦公日曆（從霸凌表件網站載入 holidays.js、offdays.js）＋ 該網站「學校設定」的不上班日
  let offSet = null, workSet = null;
  const buildCal = (settings) => {
    const CAL = window.TW_OFFICE_CALENDAR || {};
    const EXTRA = Array.isArray(window.TW_EXTRA_OFFDAYS) ? window.TW_EXTRA_OFFDAYS : [];
    offSet = new Set(); workSet = new Set();
    Object.values(CAL).forEach((y) => { (y.off || []).forEach((d) => offSet.add(d)); (y.work || []).forEach((d) => workSet.add(d)); });
    EXTRA.forEach((x) => x && x.date && offSet.add(x.date));
    ((settings && settings.停班日) || []).forEach((x) => x && /^\d{4}-\d{2}-\d{2}$/.test(x.日期) && offSet.add(x.日期));
  };
  const isWorkday = (s) => { if (offSet.has(s)) return false; if (workSet.has(s)) return true; const d = parseISO(s).getDay(); return d !== 0 && d !== 6; };
  const addWorkdays = (s, n) => { let d = s; if (!dateOK(d)) return ''; let k = 0; while (k < n) { d = addDays(d, 1); if (isWorkday(d)) k++; } return d; };
  const workdaysUntil = (a, b) => {
    if (!dateOK(a) || !dateOK(b)) return null;
    if (b === a) return 0;
    const sign = b > a ? 1 : -1; let [x, y] = sign > 0 ? [a, b] : [b, a]; let n = 0;
    while (x < y) { x = addDays(x, 1); if (isWorkday(x)) n++; }
    return sign > 0 ? n : -Math.max(1, n);
  };

  const nodes = (c) => {
    const T = c.時程 || {}, R = c.審查 || {}, F = c.函 || {};
    const decided = dateOK(R.日期), rej = decided && R.決議 === '不受理';
    const L = [];
    L.push({ short: '校安通報', kind: 'hr', start: T.知悉, due: addHours(T.知悉, 24), done: T.通報 });
    L.push({ short: '受理通知', kind: 'wd', start: c.檢舉日期, due: addWorkdays(c.檢舉日期, 20), done: F.發文日期 });
    if (rej) {
      L.push({ short: '陳情期間', kind: 'day', info: true, start: F.送達日期, due: addDays(F.送達日期, 30), done: T.結案 });
      return L;
    }
    const acc = decided ? R.日期 : '';
    const ext = Math.max(0, Math.min(2, Number(T.延長) || 0));
    L.push({ short: '組成處理小組', kind: 'wd', start: acc, due: addWorkdays(acc, 5), done: T.組成 });
    L.push({ short: '會前會', kind: 'wd', start: T.組成, due: addWorkdays(T.組成, 10), done: T.會前會 });
    L.push({ short: '完成報告', kind: 'mo', start: T.會前會, due: addMonths(T.會前會, 2 + ext), done: T.報告完成 });
    if (dateOK(T.調和成立)) L.push({ short: '調和報告', kind: 'wd', start: T.調和成立, due: addWorkdays(T.調和成立, 7), done: T.報告完成 });
    L.push({ short: '終局處理', kind: 'wd', start: T.委員會決議, due: addWorkdays(T.委員會決議, 15), done: T.終局處理 });
    L.push({ short: '結果通知', kind: 'wd', start: T.終局處理, due: addWorkdays(T.終局處理, 10), done: T.結果通知 });
    L.push({ short: '函報教育局', kind: 'wd', start: T.終局處理, due: addWorkdays(T.終局處理, 5), done: T.函報 });
    L.push({ short: '救濟期間', kind: 'day', info: true, start: T.結果送達, due: addDays(T.結果送達, 30), done: T.結案 });
    return L;
  };
  // level：bad 逾期／今天、warn 快到、'' 一般
  const status = (n, today) => {
    if (n.done && (n.kind === 'hr' ? /T\d/.test(n.done) : dateOK(n.done))) return { done: true };
    if (!n.start || !n.due) return { na: true };
    if (n.kind === 'hr') {
      const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(n.due);
      const ms = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) - Date.now();
      return ms < 0 ? { level: 'bad', text: '已逾期' } : { level: ms < 6 * 36e5 ? 'warn' : '', text: `剩 ${Math.ceil(ms / 36e5)} 小時` };
    }
    if (n.info) { const d = daysBetween(today, n.due); return d < 0 ? { level: '', text: '期間已屆滿，可結案' } : { level: '', text: `剩 ${d} 天` }; }
    if (n.kind === 'wd') {
      const w = workdaysUntil(today, n.due);
      if (w < 0) return { level: 'bad', text: `逾期 ${-w} 個工作日` };
      if (w === 0) return { level: 'bad', text: '今天到期' };
      return { level: w <= 3 ? 'warn' : '', text: `剩 ${w} 個工作日` };
    }
    const d = daysBetween(today, n.due);
    if (d < 0) return { level: 'bad', text: `逾期 ${-d} 天` };
    if (d === 0) return { level: 'bad', text: '今天到期' };
    return { level: d <= 14 ? 'warn' : '', text: `剩 ${d} 天` };
  };
  const dueKey = (n) => (n.kind === 'hr' ? n.due.slice(0, 10) : n.due);

  // 每個未結案案件回傳「最近的一個期限」。只用案號，不帶學生姓名。
  const bully = () => {
    const S = readJSON(BULLY_KEY);
    if (!S || !Array.isArray(S.cases)) return [];
    buildCal(S.settings);
    const today = isoToday();
    const out = [];
    for (const c of S.cases) {
      if (!c || typeof c !== 'object') continue;
      if (dateOK(c.時程 && c.時程.結案)) continue;
      const L = nodes(c).map((n) => ({ n, s: status(n, today) })).filter((x) => !x.s.done && !x.s.na);
      if (!L.length) continue;
      const main = L.filter((x) => !x.n.info);
      const pick = (main.length ? main : L).sort((a, b) => (dueKey(a.n) < dueKey(b.n) ? -1 : 1))[0];
      out.push({
        id: 'bully:' + c.id,
        title: c.案號 ? `案 ${c.案號}` : '未編號案件',
        note: pick.n.short,
        due: dueKey(pick.n),
        dueText: pick.s.text,
        level: pick.s.level
      });
    }
    return out.sort((a, b) => (a.due < b.due ? -1 : 1));
  };

  /* ---------- 南寧咖啡館手帳：首頁「待辦事項」 ---------- */
  const TA_KEY = 'cozy_teacher_tasks';
  const WD = '日一二三四五六';
  const ta = (showDone) => {
    const list = readJSON(TA_KEY);
    if (!Array.isArray(list)) return [];
    const today = isoToday();
    return list.filter((t) => t && typeof t === 'object' && t.title && (showDone || !t.done)).map((t) => {
      const date = dateOK(t.date) ? t.date : '';
      const time = /^\d{1,2}:\d{2}$/.test(t.time || '') ? t.time : '';
      let dueText = '', level = '';
      if (date) {
        const end = new Date(`${date}T${time || '23:59'}:00`);
        const d = daysBetween(today, date);
        if (!t.done && end < new Date()) { dueText = '已逾期'; level = 'bad'; }
        else if (d === 0) { dueText = time ? `今天 ${time}` : '今天'; level = 'bad'; }
        else if (d === 1) { dueText = time ? `明天 ${time}` : '明天'; level = 'warn'; }
        else if (d > 1 && d < 7) dueText = `週${WD[parseISO(date).getDay()]}${time ? ' ' + time : ''}`;
        else { const p = parseISO(date); dueText = `${p.getMonth() + 1}/${p.getDate()}${time ? ' ' + time : ''}`; }
      }
      return { id: 'ta:' + t.id, title: String(t.title).slice(0, 60), note: '', due: date, dueText, level, done: !!t.done };
    }).sort((a, b) => (a.done - b.done) || ((a.due || '9999') < (b.due || '9999') ? -1 : 1));
  };

  return { bully, ta, keys: [BULLY_KEY, TA_KEY] };
})();
