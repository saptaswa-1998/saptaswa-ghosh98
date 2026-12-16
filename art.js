/* Line-art figures, each drawn from its own equations.
   Any element with data-art="name" gets the matching SVG. */
(() => {
  let uid = 0;
  const f = n => (Math.round(n * 10) / 10).toString();
  const P = pts => 'M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L');
  const add = (a, b) => a.map((v, i) => v + b[i]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const mul = (a, k) => a.map(v => v * k);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const lin = (a, b, n) => Array.from({length: n}, (_, i) => a + (b - a) * i / (n - 1));
  // rotate about x by ax, then about y by ay (orthographic view, viewer on +z)
  const view = (ax, ay) => p => {
    let [x, y, z] = p, c = Math.cos(ax), s = Math.sin(ax);
    [y, z] = [y * c - z * s, y * s + z * c];
    c = Math.cos(ay); s = Math.sin(ay);
    [x, z] = [x * c + z * s, -x * s + z * c];
    return [x, y, z];
  };
  // split a sampled curve into visible (front) and hidden (back) runs
  const runs = (pts, fr, out) => {
    let cur = [pts[0]], on = fr[0];
    for (let i = 1; i < pts.length; i++) {
      cur.push(pts[i]);
      if (fr[i] !== on) { if (cur.length > 1) (on ? out.f : out.b).push(P(cur)); cur = [pts[i]]; on = fr[i]; }
    }
    if (cur.length > 1) (on ? out.f : out.b).push(P(cur));
  };
  const paths = (list, cls) => list.length ? `<path class="${cls}" d="${list.join('')}"/>` : '';
  const sub2 = (s, k) => `${s}<tspan font-size="68%" dy="${k || 6}">`;
  const svg = (w, h, label, body) =>
    `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const arrowDef = id => `<marker id="${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerUnits="userSpaceOnUse" markerWidth="12" markerHeight="12" orient="auto-start-reverse"><path d="M0 1L9 5L0 9z" fill="currentColor"/></marker>`;
  const wave = (x1, y1, x2, y2, amp, waves) => {
    const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, pts = [];
    for (let i = 0; i <= waves * 16; i++) {
      const t = i / (waves * 16), w = amp * Math.sin(t * waves * 2 * Math.PI);
      pts.push([x1 + ux * L * t - uy * w, y1 + uy * L * t + ux * w]);
    }
    return P(pts);
  };

  const ART = {};

  /* Four closed strings scattering: a worldsheet built from tubes, one per string,
     with rings at fixed worldsheet time (the strings themselves) and lines of fixed sigma. */
  ART.worldsheet = () => {
    const id = 'ws' + (++uid), W = 520, H = 640, S = 70, cx = W / 2 + 14, cy = H / 2 + 4, V = view(-0.5, 0.2);
    const scr = q => [cx + S * q[0], cy - S * q[1]];
    const bez = (c, t) => { const u = 1 - t; return c[0].map((_, i) => u*u*u*c[0][i] + 3*u*u*t*c[1][i] + 3*u*t*t*c[2][i] + t*t*t*c[3][i]); };
    const tubes = [
      {c: [[-2.3, -3.9, 0.7], [-1.8, -2.6, 0.5], [-0.7, -1.7, 0.1], [-0.33, -0.98, 0]], r: t => 0.40 + 0.11 * t, hi: 2, lab: 'k₁', lt: 0.14},
      {c: [[2.3, -3.9, -0.7], [1.8, -2.6, -0.5], [0.7, -1.7, -0.1], [0.33, -0.98, 0]], r: t => 0.40 + 0.11 * t, hi: 2, lab: 'k₂', lt: 0.14},
      {c: [[0, -1.08, 0], [0, -0.4, 0], [0, 0.4, 0], [0, 1.08, 0]], r: t => 0.8 - 0.24 * Math.sin(Math.PI * t), hi: 4},
      {c: [[-0.33, 0.98, 0], [-0.7, 1.7, -0.1], [-1.8, 2.6, -0.5], [-2.3, 3.9, -0.7]], r: t => 0.51 - 0.11 * t, hi: 6, lab: 'k₃', lt: 0.86},
      {c: [[0.33, 0.98, 0], [0.7, 1.7, 0.1], [1.8, 2.6, 0.5], [2.3, 3.9, 0.7]], r: t => 0.51 - 0.11 * t, hi: 6, lab: 'k₄', lt: 0.86}
    ];
    const ring = {f: [], b: []}, lon = {f: [], b: []}, hot = {f: [], b: []};
    const labs = [];
    for (const tb of tubes) {
      const at = (t, ph) => {
        const C = bez(tb.c, t), T = norm(sub(bez(tb.c, Math.min(1, t + 1e-3)), bez(tb.c, Math.max(0, t - 1e-3))));
        const N = norm(cross(T, [0, 0, 1])), B = cross(N, T);
        const n = add(mul(N, Math.cos(ph)), mul(B, Math.sin(ph)));
        return [scr(V(add(C, mul(n, tb.r(t))))), V(n)[2] > 0];
      };
      for (let j = 0; j <= 8; j++) {
        const pts = [], fr = [];
        for (const ph of lin(0, 2 * Math.PI, 61)) { const [p, v] = at(j / 8, ph); pts.push(p); fr.push(v); }
        runs(pts, fr, j === tb.hi ? hot : ring);
      }
      for (let k = 0; k < 16; k++) {
        const pts = [], fr = [];
        for (const t of lin(0, 1, 46)) { const [p, v] = at(t, k / 16 * 2 * Math.PI + 0.1); pts.push(p); fr.push(v); }
        runs(pts, fr, lon);
      }
      if (tb.lab) { const q = scr(V(bez(tb.c, tb.lt))); labs.push([q, tb.lab]); }
    }
    const neck = scr(V([0.9, 0.05, 0]));
    const lab = labs.map(([q, s]) => {
      const left = q[0] < cx, x = q[0] + (left ? -46 : 46), y = q[1] + 8;
      return `<text x="${f(x)}" y="${f(y)}" font-size="26" text-anchor="middle">${s}</text>`;
    }).join('');
    return svg(W, H, 'Wireframe drawing of a closed-string worldsheet: two incoming closed strings join into one and split into two outgoing strings, with worldsheet time running upward.',
      `<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".16" stop-color="#fff"/><stop offset=".84" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
       <mask id="${id}m"><rect width="${W}" height="${H}" fill="url(#${id}g)"/></mask>${arrowDef(id + 'a')}</defs>
       <g mask="url(#${id}m)" stroke-width="1" stroke-linecap="round">
         ${paths(lon.b, 'm bk')}${paths(ring.b, 'r bk')}${paths(hot.b, 'r bk')}
         ${paths(lon.f, 'm fr')}${paths(ring.f, 'r fr')}
         <g stroke-width="2.4">${paths(hot.f, 'r')}</g>
       </g>
       ${lab}
       <text x="${f(neck[0] + 26)}" y="${f(neck[1] + 8)}" font-size="28">X<tspan font-size="68%" dy="-12">μ</tspan><tspan dy="12">(σ, τ)</tspan></text>
       <g class="m" style="color:var(--mut)" stroke-width="1.4"><path d="M30 ${H - 150}V250" marker-end="url(#${id}a)"/></g>
       <text x="20" y="232" font-size="28" class="t-m">τ</text>`);
  };

  /* Hanson's picture of the quintic Calabi–Yau: the complex curve z1^5 + z2^5 = 1,
     built from 25 patches z1 = e^{2πik1/5} cos(ξ+iθ)^{2/5}, z2 = e^{2πik2/5} sin(ξ+iθ)^{2/5},
     drawn in 3D as (Re z1, Re z2, cos α Im z1 + sin α Im z2). */
  ART.calabiYau = (o = {}) => {
    const n = 5, a = o.a || 0.85, W = 520, H = 500, V = view(o.ax ?? 0.5, o.ay ?? 0.6), al = o.al ?? 0.3,
      nx = o.nx || 9, nt = o.nt || 11, quads = [], L = norm([-0.45, 0.6, 0.66]);
    const cpow = (re, im, p) => { const r = Math.hypot(re, im) ** p, t = Math.atan2(im, re) * p; return [r * Math.cos(t), r * Math.sin(t)]; };
    const rot = (z, ph) => [z[0] * Math.cos(ph) - z[1] * Math.sin(ph), z[0] * Math.sin(ph) + z[1] * Math.cos(ph)];
    const xs = lin(0, Math.PI / 2, nx), ts = lin(-a, a, nt);
    for (let k1 = 0; k1 < n; k1++) for (let k2 = 0; k2 < n; k2++) {
      const pt = (xi, th) => {
        let u = cpow(Math.cos(xi) * Math.cosh(th), -Math.sin(xi) * Math.sinh(th), 2 / n);
        let v = cpow(Math.sin(xi) * Math.cosh(th), Math.cos(xi) * Math.sinh(th), 2 / n);
        u = rot(u, 2 * Math.PI * k1 / n); v = rot(v, 2 * Math.PI * k2 / n);
        return V([u[0], v[0], Math.cos(al) * u[1] + Math.sin(al) * v[1]]);
      };
      const G = xs.map(xi => ts.map(th => pt(xi, th)));
      for (let i = 0; i < nx - 1; i++) for (let j = 0; j < nt - 1; j++) {
        const q = [G[i][j], G[i + 1][j], G[i + 1][j + 1], G[i][j + 1]];
        const nn = norm(cross(sub(q[2], q[0]), sub(q[3], q[1])));
        quads.push({q, z: (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4, sh: Math.abs(nn[0] * L[0] + nn[1] * L[1] + nn[2] * L[2]), k: k1});
      }
    }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const Q of quads) for (const [x, y] of Q.q) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    const S = Math.min((W - 30) / (x1 - x0), (H - 64) / (y1 - y0)), ox = (W - S * (x1 + x0)) / 2, oy = (H - 34 + S * (y1 + y0)) / 2;
    quads.sort((p, q) => p.z - q.z);
    const body = quads.map(Q => {
      const tint = Math.round(5 + 52 * (1 - Q.sh) ** 1.3), col = Q.k % 2 ? 'var(--ink)' : 'var(--rust)';
      return `<path style="fill:color-mix(in srgb,${col} ${tint}%,var(--card))" d="${P(Q.q.map(([x, y]) => [ox + S * x, oy - S * y]))}Z"/>`;
    }).join('');
    return svg(W, H, 'Shaded wireframe of a two-dimensional slice of the quintic Calabi–Yau threefold, built from 25 interlocking patches.',
      `<g stroke="var(--ink)" stroke-opacity=".38" stroke-width=".5" stroke-linejoin="round">${body}</g>
       <text x="${W / 2}" y="${H - 8}" font-size="24" text-anchor="middle" class="t-m">z₁⁵ + z₂⁵ = 1</text>`);
  };

  /* Torus: the one-loop closed-string worldsheet, with a- and b-cycles. */
  ART.torus = () => {
    const W = 460, H = 340, R = 1.9, r = 0.78, S = 84, V = view(-1.1, 0), g = {f: [], b: []}, ca = {f: [], b: []}, cb = {f: [], b: []};
    const at = (u, v) => {
      const p = [(R + r * Math.cos(v)) * Math.cos(u), (R + r * Math.cos(v)) * Math.sin(u), r * Math.sin(v)];
      const n = [Math.cos(v) * Math.cos(u), Math.cos(v) * Math.sin(u), Math.sin(v)];
      const q = V(p); return [[W / 2 + S * q[0], H / 2 - S * q[1]], V(n)[2] > 0];
    };
    const curve = (fn, ts, out) => { const pts = [], fr = []; for (const t of ts) { const [p, v] = fn(t); pts.push(p); fr.push(v); } runs(pts, fr, out); };
    for (let i = 0; i < 30; i++) curve(v => at(i / 30 * 2 * Math.PI, v), lin(0, 2 * Math.PI, 49), g);
    for (let j = 0; j < 12; j++) curve(u => at(u, j / 12 * 2 * Math.PI), lin(0, 2 * Math.PI, 97), g);
    const ua = -Math.PI / 2 - 0.55;
    curve(v => at(ua, v), lin(0, 2 * Math.PI, 61), ca);
    curve(u => at(u, Math.PI / 2), lin(0, 2 * Math.PI, 121), cb);
    const pa = at(ua, Math.PI)[0], pb = at(0.35, Math.PI / 2)[0];
    return svg(W, H, 'Wireframe torus, the one-loop closed-string worldsheet, with its a-cycle and b-cycle marked.',
      `<g stroke-width=".9">${paths(g.b, 'm bk')}${paths(g.f, 'm fr')}</g>
       <g stroke-width="2.6" stroke-linecap="round">${paths(ca.b, 'r bk')}${paths(cb.b, 'r bk')}${paths(ca.f, 'r')}${paths(cb.f, 'r')}</g>
       <text x="${f(pa[0] - 22)}" y="${f(pa[1] + 4)}" font-size="28" class="t-r">a</text>
       <text x="${f(pb[0] + 10)}" y="${f(pb[1] - 10)}" font-size="28" class="t-r">b</text>`);
  };

  /* Genus-two surface with a- and b-cycles: the boundary of a genus-two handlebody. */
  ART.genus2 = () => {
    const hole = c => `<path class="i" d="M${c - 36} 112Q${c} 138 ${c + 36} 112"/><path class="i" d="M${c - 25} 121Q${c} 105 ${c + 25} 121"/>`;
    const acyc = (c, k) => `<path class="r" stroke-width="2.4" d="M${c} 125A10 33 0 0 1 ${c} 191"/><path class="r" stroke-width="2.4" stroke-dasharray="4 5" d="M${c} 191A10 33 0 0 1 ${c} 125"/><text x="${c + 14}" y="214" font-size="24" class="t-r">a${k}</text>`;
    const bcyc = (c, k, side) => `<ellipse class="r" stroke-width="2.4" cx="${c}" cy="118" rx="62" ry="33"/><text x="${c + side * 78}" y="82" font-size="24" text-anchor="middle" class="t-r">b${k}</text>`;
    return svg(440, 240, 'Line drawing of a genus-two surface with two handles, its a-cycles around the tubes and b-cycles around the holes.',
      `<path class="wash" d="M50 120C50 45 150 35 220 75C290 35 390 45 390 120C390 195 290 205 220 165C150 205 50 195 50 120Z"/>
       <path class="i" stroke-width="1.8" d="M50 120C50 45 150 35 220 75C290 35 390 45 390 120C390 195 290 205 220 165C150 205 50 195 50 120Z"/>
       <g stroke-width="1.8">${hole(135)}${hole(305)}</g>
       ${bcyc(135, '₁', -1)}${bcyc(305, '₂', 1)}${acyc(135, '₁')}${acyc(305, '₂')}`);
  };

  /* Worldline QFT: two black-hole worldlines exchanging gravitons, one radiated. */
  ART.wqft = () => {
    const id = 'wq' + (++uid);
    return svg(440, 300, 'Worldline diagram: two black-hole worldlines exchange gravitons, and a three-graviton vertex radiates a gravitational wave.',
      `<defs>${arrowDef(id)}</defs>
       <g class="i" stroke-width="4" stroke-linecap="round" style="color:var(--ink)">
         <path d="M24 78C150 78 290 90 410 116" marker-end="url(#${id})"/>
         <path d="M24 222C150 222 290 210 410 184" marker-end="url(#${id})"/>
       </g>
       <g class="r" stroke-width="2" stroke-linecap="round">
         <path d="${wave(140, 82, 140, 218, 7, 6)}"/>
         <path d="${wave(250, 88, 250, 150, 7, 3)}"/><path d="${wave(250, 150, 250, 212, 7, 3)}"/>
         <path d="${wave(250, 150, 410, 150, 7, 7)}"/>
       </g>
       <g class="fi"><circle cx="140" cy="80" r="5"/><circle cx="140" cy="220" r="5"/><circle cx="250" cy="87" r="5"/><circle cx="250" cy="213" r="5"/><circle cx="250" cy="150" r="6" class="fr2"/></g>
       <text x="26" y="60" font-size="26">x<tspan font-size="68%" dy="6">1</tspan><tspan dy="-6">(τ)</tspan></text>
       <text x="26" y="258" font-size="26">x<tspan font-size="68%" dy="6">2</tspan><tspan dy="-6">(τ)</tspan></text>
       <text x="330" y="138" font-size="26" class="t-r">h<tspan font-size="68%" dy="6">μν</tspan></text>`);
  };

  /* Celestial sphere: momenta of scattered particles map to points z_i on the sphere at null infinity. */
  ART.celestial = () => {
    const id = 'cs' + (++uid), cx = 220, cy = 150, R = 118;
    const pts = [[-0.62, 0.55, 'z₁'], [0.78, 0.42, 'z₂'], [0.55, -0.62, 'z₃'], [-0.55, -0.5, 'z₄']];
    const arrows = pts.map(([x, y, s]) => {
      const px = cx + R * x * 0.93, py = cy - R * y * 0.93;
      return `<path d="M${cx} ${cy}L${f(cx + (px - cx) * 0.86)} ${f(cy + (py - cy) * 0.86)}" marker-end="url(#${id})"/>`;
    }).join('');
    const dots = pts.map(([x, y, s]) => {
      const px = cx + R * x * 0.93, py = cy - R * y * 0.93;
      return `<circle cx="${f(px)}" cy="${f(py)}" r="5.5" class="fr2"/><text x="${f(px + (x > 0 ? 12 : -12))}" y="${f(py + (y > 0 ? -8 : 22))}" font-size="24" text-anchor="${x > 0 ? 'start' : 'end'}">${s}</text>`;
    }).join('');
    return svg(440, 300, 'The celestial sphere: momenta leaving a scattering event end on points z1 to z4 of the sphere at null infinity.',
      `<defs>${arrowDef(id)}</defs>
       <circle cx="${cx}" cy="${cy}" r="${R}" class="wash"/>
       <circle cx="${cx}" cy="${cy}" r="${R}" class="i" stroke-width="1.8"/>
       <path class="m" stroke-width="1.2" stroke-dasharray="4 5" d="M${cx - R} ${cy}A${R} 34 0 0 1 ${cx + R} ${cy}"/>
       <path class="m" stroke-width="1.2" d="M${cx - R} ${cy}A${R} 34 0 0 0 ${cx + R} ${cy}"/>
       <path class="m" stroke-width="1.2" stroke-dasharray="4 5" d="M${cx} ${cy - R}A40 ${R} 0 0 0 ${cx} ${cy + R}"/>
       <path class="m" stroke-width="1.2" d="M${cx} ${cy - R}A40 ${R} 0 0 1 ${cx} ${cy + R}"/>
       <g class="r" stroke-width="2" style="color:var(--rust)">${arrows}</g>
       <circle cx="${cx}" cy="${cy}" r="6" class="fi"/>${dots}
       <text x="${cx + R - 6}" y="${cy - R + 6}" font-size="20" class="t-m">𝓘⁺</text>`);
  };

  /* Annulus partition function Z_ab with a topological defect line L wrapped around it. */
  ART.annulus = () => {
    const id = 'an' + (++uid), cx = 220, cy = 150;
    return svg(440, 300, 'An annulus with boundary conditions a and b, threaded by a topological defect line L.',
      `<defs>${arrowDef(id)}</defs>
       <path class="wash" fill-rule="evenodd" d="M${cx - 122} ${cy}a122 122 0 1 0 244 0a122 122 0 1 0 -244 0ZM${cx - 48} ${cy}a48 48 0 1 1 96 0a48 48 0 1 1 -96 0Z"/>
       <circle cx="${cx}" cy="${cy}" r="122" class="i" stroke-width="2.2"/>
       <circle cx="${cx}" cy="${cy}" r="48" class="i" stroke-width="2.2"/>
       <g style="color:var(--rust)"><path class="r" stroke-width="2.6" d="M${cx + 85} ${cy}A85 85 0 1 1 ${cx + 60.1} ${cy - 60.1}" marker-end="url(#${id})"/></g>
       <g style="color:var(--mut)"><path class="m" stroke-width="1.4" stroke-dasharray="5 5" d="M${cx + 34} ${cy + 34}L${cx + 82} ${cy + 82}" marker-end="url(#${id})"/></g>
       <text x="${cx + 92}" y="${cy - 62}" font-size="28" class="t-r">L</text>
       <text x="${cx + 104}" y="${cy + 120}" font-size="26">a</text>
       <text x="${cx - 7}" y="${cy + 9}" font-size="26">b</text>`);
  };

  /* Gravitational lensing: light from a source bends around a black hole; the observer sees images on the Einstein ring. */
  ART.lensing = () => {
    const star = (x, y, s, cls) => `<path class="${cls}" d="M${x} ${y - s}L${x + s * .28} ${y - s * .28}L${x + s} ${y}L${x + s * .28} ${y + s * .28}L${x} ${y + s}L${x - s * .28} ${y + s * .28}L${x - s} ${y}L${x - s * .28} ${y - s * .28}Z"/>`;
    return svg(440, 270, 'Gravitational lensing: rays from a source bend around a black hole and reach the observer, who sees images on the Einstein ring.',
      `<path class="m" stroke-width="1" stroke-dasharray="3 6" d="M20 135H420"/>
       <g class="m" stroke-width="1.2" stroke-dasharray="5 5"><path d="M404 131L220 73L60 22"/><path d="M404 139L220 197L60 248"/></g>
       <g class="i" stroke-width="2.2" stroke-linecap="round"><path d="M48 131L214 75Q220 72 226 75L404 131"/><path d="M48 139L214 195Q220 198 226 195L404 139"/></g>
       <ellipse cx="220" cy="135" rx="16" ry="63" class="i" stroke-width="1.8"/>
       <circle cx="220" cy="135" r="13" class="fi"/>
       ${star(40, 135, 13, 'fi')}${star(60, 22, 9, 'm')}${star(60, 248, 9, 'm')}
       <circle cx="404" cy="135" r="7" class="i" stroke-width="2"/><circle cx="406" cy="135" r="3" class="fi"/>
       <text x="12" y="172" font-size="21">source</text>
       <text x="220" y="226" font-size="21" text-anchor="middle">lens</text>
       <text x="432" y="172" font-size="21" text-anchor="end">observer</text>
       <text x="244" y="58" font-size="21">Einstein ring</text>`);
  };

  const draw = () => document.querySelectorAll('[data-art]').forEach(el => {
    const fn = ART[el.dataset.art];
    if (fn) el.innerHTML = fn();
  });
  window.SGART = ART;
  draw();
})();
