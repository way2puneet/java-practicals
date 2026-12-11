/* Java Practicals — page behaviour: menu, code tabs, copy/download, search */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  // menu
  const mb = $('.menu-btn'), nav = $('#nav');
  if (mb && nav) mb.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    mb.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // code tabs
  $$('.codebox, .editor').forEach(box => {
    const tabs = $$(':scope > .tabs button', box);
    tabs.forEach(t => t.addEventListener('click', () => {
      tabs.forEach(x => x.setAttribute('aria-selected', x === t ? 'true' : 'false'));
      $$(':scope > [data-pane]', box).forEach(p => { p.hidden = p.dataset.pane !== t.dataset.tab; });
    }));
  });

  // copy / download
  async function copyText(text, btn) {
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta);
      ta.select(); try { document.execCommand('copy'); } catch (e2) { /* ignore */ } ta.remove();
    }
    if (btn) { const o = btn.textContent; btn.textContent = 'Copied'; setTimeout(() => { btn.textContent = o; }, 1300); }
  }
  function download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  window.JP = { copyText, download };
  document.addEventListener('click', e => {
    const c = e.target.closest('[data-copy]');
    if (c) { copyText($('textarea.raw', c.closest('.pane')).value, c); return; }
    const d = e.target.closest('[data-download]');
    if (d) download(d.dataset.download, $('textarea.raw', d.closest('.pane')).value);
  });

  // search
  let idxP = null;
  function loadIndex() {
    if (!idxP) idxP = new Promise(res => {
      if (window.JP_INDEX) return res(window.JP_INDEX);
      const s = document.createElement('script'); s.src = 'assets/search-index.js';
      s.onload = () => res(window.JP_INDEX || []); s.onerror = () => res([]);
      document.head.appendChild(s);
    });
    return idxP;
  }
  function score(it, terms) {
    const l = it.l.toLowerCase(), t = it.t.toLowerCase(), k = it.k.toLowerCase();
    let s = 0;
    for (const w of terms) {
      if (l === w || l.endsWith(' ' + w)) s += 50;
      else if (l.includes(w)) s += 20;
      if (t.includes(w)) s += 10; else if (k.includes(w)) s += 3; else if (!l.includes(w)) return 0;
    }
    return s;
  }
  async function find(q, n) {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return [];
    const idx = await loadIndex();
    return idx.map(it => [score(it, terms), it]).filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
  }
  const escH = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const row = it => `<a href="${it.u}"><strong>${escH(it.l)}</strong> ${escH(it.t)}<small>${escH(it.c)}</small></a>`;
  const form = $('.search'), inp = form && $('input', form), pop = form && $('.search-pop', form);
  if (inp) {
    let sel = -1;
    inp.addEventListener('focus', loadIndex, { once: true });
    inp.addEventListener('input', async () => {
      const r = await find(inp.value, 8);
      sel = -1;
      pop.innerHTML = r.map(row).join('') || (inp.value.trim() ? '<a class="none">No matching program</a>' : '');
      pop.hidden = !pop.innerHTML;
    });
    inp.addEventListener('keydown', e => {
      const links = $$('a[href]', pop);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); if (!links.length) return;
        sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
        links.forEach((a, k) => a.classList.toggle('sel', k === sel));
      } else if (e.key === 'Enter' && sel >= 0 && links[sel]) { e.preventDefault(); location.href = links[sel].href; }
      else if (e.key === 'Escape') { pop.hidden = true; }
    });
    document.addEventListener('click', e => { if (!form.contains(e.target)) pop.hidden = true; });
  }
  const res = $('#results');
  if (res) {
    const q = new URLSearchParams(location.search).get('q') || '';
    const big = $('.search-big input'); if (big) big.value = q;
    find(q, 100).then(r => {
      res.innerHTML = r.map(it => `<li><a href="${it.u}"><span class="num">${escH(it.l)}</span><span class="t">${escH(it.t)}</span></a><span class="tags"><span class="chip">${escH(it.c || 'Page')}</span></span></li>`).join('')
        || (q ? '<li>No matching program. Try a program number such as 5.12, a class name or a topic.</li>' : '');
    });
  }
})();
