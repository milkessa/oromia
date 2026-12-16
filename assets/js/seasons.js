/* Holidays page: the four Oromo seasons as a wheel.
 * The seasons are written in events.html as a plain list (it works without JavaScript and gets translated
 * like the rest of the page). This script draws a wheel beside it: each quarter is a tab that shows one
 * season's card. The season we are in now is chosen first and marked "Now".
 * Keyboard: Tab to the wheel, arrow keys move between seasons, Home/End jump to the first/last. */
(function () {
  const O = window.Oromia;
  const NS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs, kids) => { const n = document.createElementNS(NS, tag); Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v)); (kids || []).forEach(c => n.append(c)); return n; };
  const IDS = ['birra', 'bona', 'arfaasaa', 'ganna'];
  const m = new Date().getMonth(); // 0 = January
  const nowId = [8, 9, 10].includes(m) ? 'birra' : [11, 0, 1].includes(m) ? 'bona' : [2, 3, 4].includes(m) ? 'arfaasaa' : 'ganna';
  let current = nowId;

  function arc(cx, cy, r1, r2, a0, a1) {
    const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
    const [x0, y0] = p(r2, a0), [x1, y1] = p(r2, a1), [x2, y2] = p(r1, a1), [x3, y3] = p(r1, a0);
    return `M${x0} ${y0}A${r2} ${r2} 0 0 1 ${x1} ${y1}L${x2} ${y2}A${r1} ${r1} 0 0 0 ${x3} ${y3}Z`;
  }

  function init() {
    const sec = document.querySelector('.seasons-sec'); if (!sec) return;
    const cards = IDS.map(id => document.getElementById('season-' + id));
    if (cards.some(c => !c)) return;
    const list = sec.querySelector('.season-list');
    const ring = svg('svg', { class: 'season-ring', viewBox: '-22 -22 384 384', role: 'tablist', 'aria-label': 'The four Oromo seasons' });
    const wrap = O.el('div', { class: 'season-wheel' }, [O.el('div', { class: 'season-ring-wrap' }, [ring])]);
    list.before(wrap); wrap.append(list);
    sec.classList.add('has-wheel');
    list.removeAttribute('role');
    cards.forEach((c, i) => { c.setAttribute('role', 'tabpanel'); c.setAttribute('aria-labelledby', 'season-tab-' + IDS[i]); c.tabIndex = -1; });

    const draw = () => {
      const cx = 170, cy = 170, gap = 0.035;
      const kids = IDS.map((id, i) => {
        const card = cards[i];
        const name = card.querySelector('h3').firstChild.textContent.trim();
        const months = (card.querySelector('.season-months') || {}).textContent || '';
        const a0 = -Math.PI / 2 + i * Math.PI / 2 + gap, a1 = a0 + Math.PI / 2 - 2 * gap, mid = (a0 + a1) / 2;
        const on = id === current, push = on ? 9 : 0;
        const tx = cx + 126 * Math.cos(mid), ty = cy + 126 * Math.sin(mid);
        const g = svg('g', {
          class: 'arc' + (on ? ' on' : ''), role: 'tab', id: 'season-tab-' + id, tabindex: on ? '0' : '-1',
          'aria-selected': String(on), 'aria-controls': 'season-' + id, 'aria-label': name + ', ' + months + (id === nowId ? ', ' + O.tf('Now') : ''),
          style: `transform: translate(${push * Math.cos(mid)}px, ${push * Math.sin(mid)}px)`
        }, [
          svg('path', { d: arc(cx, cy, 90, 160, a0, a1) }),
          Object.assign(svg('text', { x: tx, y: ty + 2, class: 'arc-name', 'text-anchor': 'middle' }), { textContent: name }),
          Object.assign(svg('text', { x: tx, y: ty + 21, class: 'arc-months', 'text-anchor': 'middle' }), { textContent: months })
        ]);
        g.addEventListener('click', () => choose(id, false));
        g.addEventListener('keydown', e => {
          e.stopPropagation(); // this wheel redraws itself, so the site's shared tab keys must not run as well
          const k = e.key, rtl = document.documentElement.dir === 'rtl';
          let j = null;
          if (k === 'ArrowRight' || k === 'ArrowDown') j = (i + (rtl && k === 'ArrowRight' ? 3 : 1)) % 4;
          else if (k === 'ArrowLeft' || k === 'ArrowUp') j = (i + (rtl && k === 'ArrowLeft' ? 1 : 3)) % 4;
          else if (k === 'Home') j = 0; else if (k === 'End') j = 3;
          else if (k === 'Enter' || k === ' ') { e.preventDefault(); choose(id, false); return; }
          if (j !== null) { e.preventDefault(); choose(IDS[j], true); }
        });
        return g;
      });
      const cur = cards[IDS.indexOf(current)];
      const centre = [
        svg('circle', { cx, cy, r: 78, class: 'ring-centre' }),
        Object.assign(svg('text', { x: cx, y: cy - 4, class: 'centre-name', 'text-anchor': 'middle' }), { textContent: cur.querySelector('h3').firstChild.textContent.trim() }),
        Object.assign(svg('text', { x: cx, y: cy + 20, class: 'centre-sub', 'text-anchor': 'middle' }), { textContent: current === nowId ? O.tf('Now') : (cur.querySelector('.season-months') || {}).textContent || '' })
      ];
      const nowMid = -Math.PI / 2 + IDS.indexOf(nowId) * Math.PI / 2 + Math.PI / 4;
      const marker = svg('circle', { cx: cx + 183 * Math.cos(nowMid), cy: cy + 183 * Math.sin(nowMid), r: 6, class: 'now-dot', 'aria-hidden': 'true' });
      ring.replaceChildren(...kids, ...centre, marker);
      cards.forEach((c, i) => { c.hidden = IDS[i] !== current; });
    };
    function choose(id, focus) {
      current = id; draw();
      if (focus) { const t = document.getElementById('season-tab-' + id); if (t) t.focus(); }
    }
    draw();
    // Redraw when the language changes, so the wheel shows the translated months and "Now".
    if (O.onLang) O.onLang(() => setTimeout(draw, 60));
  }
  document.addEventListener('DOMContentLoaded', init);
})();
