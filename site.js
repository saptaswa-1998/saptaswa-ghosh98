/* Page behaviour: menu, counts, paper lists, filters, collaborators, copy buttons. */
(() => {
  const D = window.SG, $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const strip = s => s.replace(/<[^>]+>/g, '');
  const pid = p => 'p' + p.id.replace('.', '-');
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const fmt = d => { const [y, m, dd] = d.split('-'); return [dd ? +dd : '', m ? MON[+m - 1] : '', y].filter(Boolean).join(' '); };
  const rm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const P = D.papers.slice().sort((a, b) => b.d.localeCompare(a.d));

  /* menu */
  const btn = $('.menu'), nav = $('#nav');
  if (btn && nav) btn.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', open);
  });

  /* counts */
  const cs = P.map(p => p.c).sort((a, b) => b - a);
  const stat = {
    papers: P.filter(p => p.k !== 'thesis').length,
    published: P.filter(p => p.doi).length,
    cites: cs.reduce((a, b) => a + b, 0),
    h: cs.filter((c, i) => c >= i + 1).length
  };
  $$('[data-stat]').forEach(el => { el.textContent = stat[el.dataset.stat]; });
  $$('[data-count]').forEach(el => {
    const n = P.filter(p => p.th === el.dataset.count).length;
    el.textContent = n + (n === 1 ? ' paper' : ' papers');
  });

  /* one paper */
  const card = p => {
    const au = p.a.map(n => n === D.me ? `<b>${n}</b>` : n).join(', ');
    const pub = p.k === 'thesis' ? `<span>${p.j}</span>` : p.doi ? `<a href="https://doi.org/${p.doi}">${p.j}</a>` : `<span>Preprint</span>`;
    return `<article class="paper" id="${pid(p)}">
      <div>
        <p class="meta"><b>${D.themes[p.th].short}</b><span>${fmt(p.d)}</span><span>arXiv:${p.id}</span></p>
        <h4><a href="https://arxiv.org/abs/${p.id}">${p.t}</a></h4>
        <p class="au">${au}</p>
        <p class="sm">${p.s}</p>
        <p class="lk">${pub}<a href="https://arxiv.org/pdf/${p.id}">PDF</a><a href="https://inspirehep.net/literature/${p.r}">INSPIRE</a><a href="https://inspirehep.net/api/literature/${p.r}?format=bibtex">BibTeX</a></p>
      </div>
      <div class="cites"><b>${p.c}</b>${p.c === 1 ? 'citation' : 'citations'}</div>
    </article>`;
  };

  /* home: recent papers and news */
  const rec = $('#recent');
  if (rec) rec.innerHTML = P.slice(0, 4).map(card).join('');
  const news = $('#news');
  if (news) news.innerHTML = D.news.map(n => {
    const p = n.id && P.find(x => x.id === n.id);
    const link = p ? ` <a href="publications.html#${pid(p)}">Read</a>` : '';
    return `<li><time>${fmt(n.d)}</time><p>${n.t}${link}</p></li>`;
  }).join('');

  /* research: papers per theme */
  $$('[data-papers]').forEach(ul => {
    ul.innerHTML = P.filter(p => p.th === ul.dataset.papers).map(p =>
      `<li><a href="publications.html#${pid(p)}">${p.t}</a><span>${p.j || 'Preprint'}, arXiv:${p.id}</span></li>`).join('');
  });

  /* publications: filters, search, year groups */
  const list = $('#pubs');
  if (list) {
    let f = 'all';
    const q = $('#q'), fl = $('#filters');
    const keys = ['all', ...Object.keys(D.themes).filter(k => !D.themes[k].hide)];
    fl.innerHTML = keys.map(k => `<button type="button" id="f-${k}" data-f="${k}" aria-pressed="${k === f}">${k === 'all' ? 'All' : D.themes[k].short}<span>${k === 'all' ? P.length : P.filter(p => p.th === k).length}</span></button>`).join('');
    const sync = () => fl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f));
    const render = () => {
      const s = q.value.trim().toLowerCase();
      const L = P.filter(p => (f === 'all' || p.th === f) &&
        (!s || [strip(p.t), p.a.join(' '), p.j || '', strip(p.s), p.id].join(' ').toLowerCase().includes(s)));
      if (!L.length) { list.innerHTML = `<p class="none">No papers match “${esc(q.value.trim())}” here. Clear the search or choose All.</p>`; return; }
      const ys = [...new Set(L.map(p => p.d.slice(0, 4)))];
      list.innerHTML = ys.map(y => `<section class="yr"><h3>${y}</h3><div>${L.filter(p => p.d.startsWith(y)).map(card).join('')}</div></section>`).join('');
    };
    fl.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; f = b.dataset.f; sync(); render(); });
    q.addEventListener('input', render);
    render();
    const go = () => {
      const id = location.hash.slice(1);
      if (!/^p\d/.test(id)) return;
      if (!document.getElementById(id)) { f = 'all'; q.value = ''; sync(); render(); }
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({behavior: rm ? 'auto' : 'smooth', block: 'center'});
      el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    };
    addEventListener('hashchange', go);
    setTimeout(go, 60);
  }

  /* cv: collaborators */
  const col = $('#collab');
  if (col) {
    const cn = {};
    for (const p of P) for (const n of p.a) if (n !== D.me) cn[n] = (cn[n] || 0) + 1;
    const rows = Object.entries(cn).sort((a, b) => b[1] - a[1] || a[0].split(' ').pop().localeCompare(b[0].split(' ').pop()));
    const mx = rows[0][1];
    col.innerHTML = rows.map(([n, k]) => `<div><span>${esc(n)}</span><i style="width:${(k / mx * 100).toFixed(1)}%"></i><b>${k}</b></div>`).join('');
  }

  /* copy buttons */
  $$('[data-copy]').forEach(b => b.addEventListener('click', () => {
    const t = b.dataset.copy, old = b.textContent;
    const done = ok => { b.textContent = ok ? 'Copied' : 'Select the address to copy'; setTimeout(() => { b.textContent = old; }, 2400); };
    try { navigator.clipboard.writeText(t).then(() => done(true), () => done(false)); } catch (e) { done(false); }
  }));
})();
