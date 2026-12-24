/* =========================================================
   木質主題的外掛：把底部工具列變成「紅花梨木釘座」
   - 不改 app.js：只在它畫好的 #dock 上加孔、木釘、木板面。
   - 木釘插在「目前在工作區打開的工具」那個孔；沒開工具時插在最左邊的「公布欄」孔。
   - 換工具時：木釘拔起來 → 移過去 → 插進去。使用者設定「減少動態」時直接換位置。
   ========================================================= */
(() => {
  const dock = document.getElementById('dock');
  if (!dock) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mk = (cls, tag = 'span') => { const n = document.createElement(tag); n.className = cls; n.setAttribute('aria-hidden', 'true'); return n; };
  const num = (v) => parseFloat(getComputedStyle(dock).getPropertyValue(v)) || 0;

  let bar, face, peg, shadow, at = null, target = null, anim = [], busy = false;

  // 「公布欄」孔：點了回到公布欄（和「← 回公布欄」一樣）
  const homeSlot = () => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'dk dk-home'; b.title = '回公布欄';
    const lb = document.createElement('span'); lb.className = 'lb'; lb.textContent = '公布欄';
    b.append(lb);
    b.addEventListener('click', () => {
      if (document.body.classList.contains('ws-open')) document.getElementById('wsBack').click();
      else window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
    return b;
  };

  // app.js 每次重畫工具列後，補上孔與木釘
  const build = () => {
    busy = true;
    if (!dock.querySelector('.dk-home')) dock.prepend(homeSlot());
    dock.querySelectorAll('.dk').forEach((d) => { if (!d.querySelector('.hole')) d.prepend(mk('hole'), mk('lip')); });
    if (!dock.querySelector('.bar')) {
      bar = mk('bar'); face = mk('face'); peg = mk('peg'); shadow = mk('peg-shadow');
      peg.append(mk('body'), mk('cap'));
      dock.prepend(bar, face); dock.append(shadow, peg);
      at = null;
    }
    layout();
    busy = false;
  };

  const items = () => [...dock.querySelectorAll('.dk')];
  const current = () => dock.querySelector('.dk.on') || dock.querySelector('.dk-home');
  const xOf = (it) => it.offsetLeft + it.offsetWidth / 2;

  const layout = () => {
    const w = dock.scrollWidth;
    bar.style.width = face.style.width = w + 'px'; bar.style.right = face.style.right = 'auto';
    const hw = num('--hole-w'), hh = num('--hole-h'), H = num('--top-h') - num('--hole-y');
    items().forEach((it) => {
      const lip = it.querySelector('.lip');
      const lw = hw + 4, rx = hw / 2, ry = hh / 2;
      // 上緣沿著孔的前半圈：孔前面的板面擋住木釘插在孔裡的那一截
      lip.style.clipPath = `path('M0 0 L2 0 A${rx} ${ry} 0 0 0 ${lw - 2} 0 L${lw} 0 L${lw} ${H} L0 ${H} Z')`;
      lip.style.backgroundPosition = `0 0, ${-(it.offsetLeft + lip.offsetLeft)}px ${-(lip.offsetTop - num('--head'))}px`;
    });
    anim.forEach((a) => a.cancel()); anim = [];
    place(current(), false);
  };

  const place = (it, animate) => {
    if (!it) return;
    target = it;
    items().forEach((x) => x.classList.toggle('peg-here', x === it));
    const pw = num('--peg-w');
    const to = xOf(it) - pw / 2, from = at;
    at = to;
    if (!animate || from === null || from === to || reduce) {
      anim.forEach((a) => a.cancel()); anim = [];
      peg.style.transform = `translate(${to}px, 0)`;
      shadow.style.transform = `translate(${to - 2}px, 0)`;
      return;
    }
    const lift = num('--peg-len') - num('--peg-up') + 6;     // 整根拔出孔外
    const tilt = to > from ? 6 : -6, T = 820;
    anim.forEach((a) => a.cancel());
    anim = [
      peg.animate([
        { transform: `translate(${from}px, 0)` },
        { transform: `translate(${from}px, -${lift * .25}px)`, offset: .1, easing: 'ease-out' },            // 卡在孔裡，先拔鬆
        { transform: `translate(${from}px, -${lift}px)`, offset: .32, easing: 'ease-in-out' },               // 整根拔出來
        { transform: `translate(${(from + to) / 2}px, -${lift + 8}px) rotate(${tilt}deg)`, offset: .55, easing: 'ease-in-out' },
        { transform: `translate(${to}px, -${lift}px)`, offset: .76, easing: 'cubic-bezier(.55,0,.85,.35)' },
        { transform: `translate(${to}px, 3px)`, offset: .93, easing: 'ease-out' },                         // 插進去，稍微壓深
        { transform: `translate(${to}px, 0)` }
      ], { duration: T, fill: 'forwards' }),
      shadow.animate([
        { transform: `translate(${from - 2}px, 0) scale(1)`, opacity: .55 },
        { transform: `translate(${from + 8}px, 6px) scale(1.5)`, opacity: .25, offset: .32 },
        { transform: `translate(${to + 8}px, 6px) scale(1.6)`, opacity: .22, offset: .76 },
        { transform: `translate(${to - 2}px, 0) scale(1)`, opacity: .55 }
      ], { duration: T, fill: 'forwards' }),
      dock.animate([{ transform: 'none' }, { transform: 'translateY(1.5px)' }, { transform: 'none' }], { duration: 140, delay: T * .9 })   // 「咚」一下
    ];
    // 手機版可以左右滑：讓插著木釘的孔露出來
    if (dock.scrollWidth > dock.clientWidth) {
      const l = it.offsetLeft - (dock.clientWidth - it.offsetWidth) / 2;
      dock.scrollTo({ left: Math.max(0, l), behavior: 'smooth' });
    }
  };

  // 監看 app.js 的變化：重畫工具列 → 補孔；工具開關（.on）→ 移動木釘
  new MutationObserver((list) => {
    if (busy) return;
    if (list.some((m) => m.type === 'childList' && [...m.removedNodes].some((n) => n === bar || (n.classList && n.classList.contains('dk'))))) { build(); return; }
    const it = current();
    if (it && it !== target) place(it, true);
  }).observe(dock, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });

  build();
  new ResizeObserver(() => { if (bar) layout(); }).observe(dock);
  if (document.fonts) document.fonts.ready.then(() => bar && layout());
})();
