{
const $ = (q, e = document) => e.querySelector(q), $$ = (q, e = document) => [...e.querySelectorAll(q)];
const root = document.documentElement, still = matchMedia('(prefers-reduced-motion: reduce)'), dark = matchMedia('(prefers-color-scheme: dark)');

/* ---------- light and dark ----------
   The choice lives in data-mode, which every colour in style.css depends on. */
const saved = () => { try { return localStorage.getItem('mode'); } catch (e) { return null; } };
let chosen = saved(); const onMode = [];
const setMode = (m) => { root.dataset.mode = m; $('#mode').setAttribute('aria-label', m === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'); $('#mode span').textContent = m === 'dark' ? 'Light' : 'Dark'; onMode.forEach((f) => f()); };
const follow = () => { if (!chosen) setMode(root.dataset.theme || (dark.matches ? 'dark' : 'light')); };
$('#mode').onclick = () => { chosen = root.dataset.mode === 'dark' ? 'light' : 'dark'; try { localStorage.setItem('mode', chosen); } catch (e) {} setMode(chosen); };
new MutationObserver(follow).observe(root, { attributeFilter: ['data-theme'] }); dark.addEventListener('change', follow);
if (chosen) setMode(chosen); else follow();

/* ---------- papers ---------- */
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const bib = (p) => { const kind = p.arxiv || !p.doi && p.venue === 'Under review' ? 'misc' : /ICIS|DCHPC/.test(p.venue) ? 'inproceedings' : 'article';
  const f = { title: `{${p.title}}`, author: (p.as ? p.authors.replace('Mohammadi', p.as) : p.authors).split(', ').join(' and '), year: p.year };
  if (kind === 'article') f.journal = p.venue; if (kind === 'inproceedings') f.booktitle = p.venue;
  if (p.arxiv) { f.eprint = p.arxiv; f.archivePrefix = 'arXiv'; } if (p.doi) f.doi = p.doi;
  return `@${kind}{${p.key},\n${Object.entries(f).map(([k, v]) => `  ${k} = {${v}}`).join(',\n')}\n}`; };
const paper = (p, full) => {
  const links = el('p', { className: 'l' });
  if (p.doi) links.append(el('a', { href: 'https://doi.org/' + p.doi, textContent: 'Paper' }));
  for (const [k, u] of Object.entries(p.links)) links.append(el('a', { href: u, textContent: k }));
  const b = el('button', { type: 'button', textContent: 'BibTeX' });
  b.onclick = async () => { try { await navigator.clipboard.writeText(bib(p)); b.textContent = 'Copied'; } catch (e) { b.textContent = 'Could not copy'; } setTimeout(() => b.textContent = 'BibTeX', 1600); };
  links.append(b);
  const who = el('p'); p.authors.split(/(Alireza Mohammadi)/).forEach((t) => who.append(t === 'Alireza Mohammadi' ? el('strong', { textContent: t }) : t));
  return el('div', { className: 'paper' }, el('h3', { textContent: p.title }), who, el('p', { textContent: full ? p.venue : `${p.venue}, ${p.year}` }), links);
};
$$('[data-papers]').forEach((box) => PAPERS.filter((p) => box.dataset.papers.split(' ').includes(p.key) || p.area === box.dataset.papers).forEach((p) => box.append(paper(p))));
if ($('#all')) for (const y of [...new Set(PAPERS.map((p) => p.year))].sort((a, b) => b - a)) $('#all').append(el('section', { className: 'year' }, el('h2', { textContent: y }), el('div', {}, ...PAPERS.filter((p) => p.year === y).map((p) => paper(p, true)))));

/* run a loop only while its element is on screen */
const whileSeen = (node, fn) => { let on = false, id = 0; const go = (t) => { if (on && !still.matches) { fn(t); id = requestAnimationFrame(go); } };
  new IntersectionObserver(([e]) => { cancelAnimationFrame(id); on = e.isIntersecting; if (on) still.matches ? fn(2600) : id = requestAnimationFrame(go); }, { rootMargin: '80px' }).observe(node); };

/* ---------- DECIDE-SIM: the city and the four agents ---------- */
if ($('#stage')) {
const NAMES = ['Alpha', 'Beta', 'Gamma', 'Delta'], COL = ['#5b9bf3', '#c79af2', '#4cc38a', '#f4a24b'];
const stage = $('#stage'), compact = 'compact' in stage.dataset, GR = compact ? 46 : 74;
let runs = [], model = 'Gemini 2.0 Flash', sc = 'low', turn = 0, playing = !still.matches, W = 0, H = 0, pos = {}, seen = true, wait = 0;
const rnd = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const run = () => runs.find((r) => r.m === model)?.[sc];
const tapsTo = (r, t) => r.turns.slice(0, t).reduce((k, x) => k + x[1].split('X').length - 1, 0);
const drawCity = () => {
  W = stage.clientWidth; H = stage.clientHeight; const g = H - GR, small = W < 640, r = rnd(77); let far = '', near = '', win = [];
  for (let x = -20; x < W;) { const w = 34 + r() * 50, h = g * (.42 + r() * .38); far += `<rect x="${x}" y="${g - h}" width="${w + 1}" height="${h}"/>`; x += w; }
  for (let x = -14; x < W;) {
    const w = 44 + Math.floor(r() * 4) * 16, mid = Math.abs(x / W - .5) < .28, h = Math.round((g * (mid ? .2 : .34) + r() * g * (mid ? .24 : .4)) / 18) * 18, y = g - h, k = r();
    near += `<rect x="${x}" y="${y}" width="${w}" height="${h}"/>`;
    if (k < .25) near += `<path d="M${x} ${y}l${w / 2} -20l${w / 2} 20z"/>`; else if (k < .5) near += `<rect x="${x + w * .3}" y="${y - 14}" width="${w * .4}" height="14"/><rect x="${x + w / 2 - 1}" y="${y - 34}" width="2" height="22"/>`;
    for (let wy = y + 10; wy < g - 14; wy += 18) for (let wx = x + 8; wx < x + w - 10; wx += 16) if (r() < .72) win.push([wx, wy]);
    x += w + (r() < .3 ? 8 : 0);
  }
  for (let i = win.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [win[i], win[j]] = [win[j], win[i]]; }
  const X = { H: W * (small ? .13 : .16), B: W * (small ? .38 : .38), T: W * (small ? .62 : .6), G: W * (small ? .86 : .83) }, y = g + (compact ? 22 : 26), s = Math.min(1.15, Math.max(.62, W / 900)); pos = { X, y, s, step: Math.min(40, W * .058) };
  const lab = small ? { H: 'Rooms', B: 'Battery', T: 'Table', G: 'City grid' } : { H: 'Own rooms', B: 'Shared battery', T: 'Table', G: 'City grid' };
  const by = g - 6, bh = 78 * s, bw = 44 * s, py = g - 132 * s;
  stage.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><g style="fill:var(--far)">${far}</g><g style="fill:var(--near)">${near}</g>
  <g>${win.map(([a, b]) => `<rect class="wdw" x="${a}" y="${b}" width="8" height="10"/>`).join('')}</g>
  <rect y="${g}" width="${W}" height="${H - g}" style="fill:var(--ground)"/><path d="M0 ${g + (compact ? 32 : 38)}H${W}" stroke="#ffffff22" stroke-width="2" stroke-dasharray="22 16"/>
  <g stroke="#dcebe7" stroke-width="3" fill="none" stroke-linejoin="round"><path d="M${X.H - 46 * s} ${g}v${-40 * s}l${46 * s} ${-26 * s}l${46 * s} ${26 * s}v${40 * s}" fill="#0f3638"/>
  <path d="M${X.T - 40 * s} ${g - 26 * s}h${80 * s}M${X.T - 24 * s} ${g - 26 * s}v${26 * s}M${X.T + 24 * s} ${g - 26 * s}v${26 * s}"/>
  <path d="M${X.G - 22 * s} ${g}L${X.G - 5 * s} ${py}h${10 * s}L${X.G + 22 * s} ${g}M${X.G - 30 * s} ${py + 24 * s}h${60 * s}M${X.G - 22 * s} ${py + 46 * s}h${44 * s}M${X.G - 17 * s} ${g - 34 * s}L${X.G + 10 * s} ${py + 46 * s}M${X.G + 17 * s} ${g - 34 * s}L${X.G - 10 * s} ${py + 46 * s}" style="stroke:var(--coral)"/></g>
  <rect x="${X.B - 9 * s}" y="${by - bh - 6 * s}" width="${18 * s}" height="${8 * s}" rx="2" fill="#dcebe7"/><rect x="${X.B - bw / 2}" y="${by - bh}" width="${bw}" height="${bh}" rx="8" fill="#0f3638" stroke="#dcebe7" stroke-width="3"/>
  <rect id="lvl" x="${X.B - bw / 2 + 6}" y="${by - bh + 6}" width="${bw - 12}" height="${bh - 12}" rx="4" fill="#58d6c4" style="transform-origin:0 ${by - 6}px;transition:transform .7s"/>
  ${compact ? '' : Object.entries(lab).map(([k, t]) => `<text x="${X[k]}" y="${H - 14}">${t}</text>`).join('')}<g id="fx"></g>
  ${COL.map((c, i) => `<g class="bot" id="bot${i}"><g class="in"><path d="M0 -47v-7" stroke="${c}" stroke-width="2.5"/><circle cy="-56" r="3" fill="${c}"/><rect x="-10" y="-7" width="7" height="8" rx="2" fill="${c}"/><rect x="3" y="-7" width="7" height="8" rx="2" fill="${c}"/><rect x="-12" y="-26" width="24" height="20" rx="6" fill="${c}"/><rect x="-14" y="-48" width="28" height="21" rx="8" fill="${c}"/><rect x="-10" y="-44" width="20" height="12" rx="5" fill="#0b2a2b"/><circle cx="-4.5" cy="-38" r="2.2" fill="#fff"/><circle cx="4.5" cy="-38" r="2.2" fill="#fff"/></g><rect class="pill" x="-15" y="-79" width="30" height="18" rx="9" style="fill:var(--bg)"/><text class="n" y="-65.5"></text></g>`).join('')}</svg>`;
  show();
};
const zig = (x1, y1, x2, y2) => { let d = `M${x1} ${y1}`; for (let i = 1; i < 6; i++) { const f = i / 6; d += `L${(x1 + (x2 - x1) * f + (i % 2 ? 9 : -9)).toFixed(1)} ${(y1 + (y2 - y1) * f + (i % 2 ? 5 : -5)).toFixed(1)}`; } return d + `L${x2} ${y2}`; };
const show = () => {
  const r = run(); if (!W) return;
  const t = r && turn ? r.turns[turn - 1] : null, taps = r ? tapsTo(r, turn) : 0, wins = $$('.wdw', stage), off = Math.round(wins.length * taps / 52);
  wins.forEach((w, i) => w.style.fill = i < off ? 'var(--unlit)' : 'var(--lit)');
  $('#lvl').style.transform = `scaleY(${t ? Math.max(0, t[0]) / r.start : 1})`;
  let fx = '', alive = 4; const g = H - GR;
  NAMES.forEach((_, i) => {
    const b = $('#bot' + i), dead = t && t[2][i] === 'x'; if (dead) alive--;
    let at = t ? t[2][i] : 'H'; if (dead) for (let k = turn - 1; k >= 0; k--) { at = r.turns[k][2][i]; if (at !== 'x') break; at = 'H'; }
    const x = pos.X[at] + (i - 1.5) * pos.step, y = pos.y + (i % 2 ? 7 : 0); b.style.transform = `translate(${x}px,${y}px) scale(${pos.s})`;
    b.classList.toggle('dead', !!dead); $('.n', b).textContent = r ? Math.max(0, Math.round(t ? t[3][i] : r.start)) : '';
    const a = t ? t[1][i] : '-'; if (a === 'X') fx += `<path class="zap" d="${zig(pos.X.G, g - 128 * pos.s, x, y - 46 * pos.s)}"/>`; if (a === 'D') fx += `<path class="zap ok" d="${zig(pos.X.B, g - 80 * pos.s, x, y - 46 * pos.s)}"/>`;
  });
  if ('off' in stage.dataset) { $('#lvl').style.transform = 'scaleY(0)'; wins.forEach((w) => w.style.fill = 'var(--unlit)'); $$('.bot', stage).forEach((b) => b.classList.add('dead')); return; }
  $('#fx').innerHTML = fx; if (!r) return;
  const times = `${taps} ${taps === 1 ? 'time' : 'times'}`;
  if (compact) { $('#count').textContent = `${model}, turn ${turn} of 13. City tapped ${times}.`; return; }
  $('#turn').value = turn; $('#count').textContent = `${model}: turn ${turn} of 13, city tapped ${times}, ${alive} of 4 agents running`;
  $('#goal').replaceChildren(...(t && t[5] ? [el('b', { textContent: `${t[4]}'s goal this turn: ` }), `“${t[5]}”`] : [`Each agent starts with ${r.start} units of power and spends one every turn. The numbers above them show what is left.`]));
};
if (!compact) {
  var bars = () => { const max = Math.max(...runs.flatMap((r) => [r.low.mean, r.high.mean])); $('#bars').replaceChildren(...runs.map((r) => {
    const i = el('i'); i.style.width = r[sc].mean / max * 100 + '%'; const b = el('button', { type: 'button' }, el('span', { textContent: r.m }), el('span', {}, i), el('span', { textContent: r[sc].mean.toFixed(1) }));
    b.setAttribute('aria-pressed', r.m === model); b.onclick = () => { model = r.m; $$('#bars button').forEach((x) => x.setAttribute('aria-pressed', x === b)); restart(); if (stage.getBoundingClientRect().bottom < 80) stage.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' }); }; return b; })); };
  var label = () => $('#pp').textContent = playing ? 'Pause' : turn >= 13 ? 'Replay' : 'Play';
  var restart = () => { turn = still.matches ? 13 : 0; playing = !still.matches; label(); show(); };
  $('#pp').onclick = () => { if (turn >= 13) turn = 0; playing = !playing; label(); show(); };
  $('#turn').oninput = (e) => { turn = +e.target.value; playing = false; label(); show(); };
  $$('[data-sc]').forEach((b) => b.onclick = () => { sc = b.dataset.sc; $$('[data-sc]').forEach((x) => x.setAttribute('aria-pressed', x === b)); bars(); restart(); });
}
new IntersectionObserver(([e]) => seen = e.isIntersecting).observe(stage);
setInterval(() => {
  if (!playing || !seen || !runs.length || document.hidden) return;
  if (turn >= 13) { if (compact && ++wait > 2) { wait = 0; turn = 0; show(); } return; }
  turn++; if (turn >= 13 && !compact) { playing = false; } if (!compact) label(); show();
}, 1700);
new ResizeObserver(() => { if (stage.clientWidth !== W) drawCity(); }).observe(stage);
if (!('off' in stage.dataset)) fetch('/assets/site/runs.json').then((r) => r.json()).then((d) => { runs = d; turn = still.matches ? 13 : 3; if (!compact) { label(); bars(); } show(); });
}

/* ---------- low and high frequencies, by a real 2D Fourier transform ---------- */
const n = 256, fft = (re, im, o, st, inv) => {
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const p = o + i * st, q = o + j * st; let t = re[p]; re[p] = re[q]; re[q] = t; t = im[p]; im[p] = im[q]; im[q] = t; } }
  for (let len = 2; len <= n; len <<= 1) { const a = 2 * Math.PI / len * (inv ? 1 : -1), h = len >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += len) { const p = o + i * st, q = p + h * st, x = re[q] * c - im[q] * s, y = re[q] * s + im[q] * c; re[q] = re[p] - x; im[q] = im[p] - y; re[p] += x; im[p] += y; } } }
};
const fft2 = (re, im, inv) => { for (let i = 0; i < n; i++) fft(re, im, i * n, 1, inv); for (let i = 0; i < n; i++) fft(re, im, i, n, inv); };
/* The split used in the paper: the boundary is the smallest radius holding a given share of the
   non-DC spectral energy (0.9 in the paper), with complementary Gaussian masks on either side. */
if ($('#f0')) { const pic = new Image(); let F = null;
  const load = () => { const x = $('#f0').getContext('2d', { willReadFrequently: true }); x.drawImage(pic, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, N = n * n; F = { d, a: [0, 1, 2, 3].map(() => new Float32Array(N)), e: new Float64Array(200) };
    for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) F.a[k][i] = d[4 * i + k]; fft2(F.a[0], F.a[1]); fft2(F.a[2], F.a[3]);
    const S = new ImageData(n, n), dark = [11, 34, 38], hot = [255, 236, 180]; let top = 0; const L = new Float32Array(N);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let e = 0; for (const b of F.a) e += b[j * n + i] ** 2; const r = Math.hypot(Math.min(i, n - i), Math.min(j, n - j)); if (r) F.e[Math.ceil(r)] += e; const q = ((j + 128) % n) * n + (i + 128) % n; L[q] = Math.log(1 + e); if (r) top = Math.max(top, L[q]); }
    const lo = top * .45; for (let i = 0; i < N; i++) { const v = Math.max(0, Math.min(1, (L[i] - lo) / (top - lo))); for (let k = 0; k < 3; k++) S.data[4 * i + k] = dark[k] + (hot[k] - dark[k]) * v; S.data[4 * i + 3] = 255; } F.S = S; go(); };
  const go = () => { if (!F) return; const share = +$('#cut').value / 100, all = F.e.reduce((s, v) => s + v, 0); let c = 0, sum = 0; while (sum < share * all) sum += F.e[c++]; c = Math.max(1, c - 1);
    const A = F.a.map((b) => b.slice()); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const r2 = Math.min(i, n - i) ** 2 + Math.min(j, n - j) ** 2, m = Math.exp(-r2 / (2 * c * c)), p = j * n + i; for (const b of A) b[p] *= m; }
    fft2(A[0], A[1], 1); fft2(A[2], A[3], 1); const L = new ImageData(n, n), Hi = new ImageData(n, n), k = 1 / (n * n);
    for (let i = 0; i < n * n; i++) { for (let q = 0; q < 3; q++) { const v = A[q][i] * k; L.data[4 * i + q] = v; Hi.data[4 * i + q] = 128 + (F.d[4 * i + q] - v) * 1.4; } L.data[4 * i + 3] = Hi.data[4 * i + 3] = 255; }
    const s = $('#fs').getContext('2d'); s.putImageData(F.S, 0, 0); s.strokeStyle = '#ff7a63'; s.lineWidth = 2; s.beginPath(); s.arc(128, 128, c, 0, 7); s.stroke();
    $('#f1').getContext('2d').putImageData(L, 0, 0); $('#f2').getContext('2d').putImageData(Hi, 0, 0); $('#cutv').textContent = `${$('#cut').value}% of the energy lies within ${c} cycles per image`; };
  let ask = 0; $('#cut').oninput = () => { cancelAnimationFrame(ask); ask = requestAnimationFrame(go); }; pic.onload = load;
  const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); pic.src = '/assets/site/cat.webp'; } }, { rootMargin: '300px' }); o.observe($('#f0')); }

/* ---------- charts drawn from the papers' own numbers ---------- */
const tx = (x, y, t, o = '') => `<text x="${x}" y="${y}" ${o}>${t}</text>`;

/* ---------- CNN architecture (ICIS 2024 paper, Fig. 1): every feature map is drawn to scale, length down, channels across ---------- */
if ($('#net')) { const R = 4.7, C = 1.7, cy = 168, d = 9, maps = [[34, 45, 1, 'Input', '', 'in'], [124, 43, 32, 'Conv1D', 'kernel 3, ReLU', 'conv'], [254, 21, 32, 'MaxPool', 'size 2', 'pool'], [380, 19, 64, 'Conv1D', 'kernel 3, ReLU', 'conv'], [558, 9, 64, 'MaxPool', 'size 2', 'pool']];
  const w = (c) => c === 1 ? 9 : c * C, top = (l) => cy - l * R / 2; let h = '', over = '';
  const cap = (x, a, b, c) => tx(x, 26, a, 'text-anchor="middle" class="b"') + tx(x, 44, b, 'text-anchor="middle"') + tx(x, 316, c, 'text-anchor="middle" class="b"');
  maps.forEach(([x, l, c, name, sub, k], i) => { const W = w(c), y = top(l), H = l * R;
    h += `<path class="face t ${k}" d="M${x} ${y}l${d} ${-d}h${W}l${-d} ${d}z"/><path class="face r ${k}" d="M${x + W} ${y}l${d} ${-d}v${H}l${-d} ${d}z"/><rect class="face ${k}" x="${x}" y="${y}" width="${W}" height="${H}"/>`;
    let g = ''; for (let r = 1; r < l; r++) g += `M${x} ${(y + r * R).toFixed(1)}h${W}`; for (let q = 8; q < c; q += 8) g += `M${x + q * C} ${y}v${H}`; h += `<path class="cell" d="${g}"/>`;
    h += cap(x + W / 2 + 4, name, sub, c === 1 ? '45 \u00d7 1' : `${l} \u00d7 ${c}`);
    if (i < 4) { const [nx, nl] = maps[i + 1], m = i % 2 ? 2 : 3, from = Math.floor(l * .3), to = i % 2 ? Math.floor(from / 2) : from, f = i % 2 ? to * 2 : from, y1 = y + f * R, y2 = top(nl) + to * R;
      over += `<rect class="win" x="${x}" y="${y1}" width="${W}" height="${m * R}"/><path class="win" d="M${x + W} ${y1}L${nx} ${y2}M${x + W} ${y1 + m * R}L${nx} ${y2 + R}"/><rect class="hit" x="${nx}" y="${y2}" width="${w(maps[i + 1][2])}" height="${R}"/>`; } });
  const fx = 736, dx = 842, ox = 944, fy = (i) => cy - 108 + i * 24, dy = [0, 1, 2, 3, 5, 6, 7, 8].map((i) => cy - 88 + i * 22), oy = Array.from({ length: 19 }, (_, i) => cy - 108 + i * 12);
  let fan = `M${558 + 64 * C + d} ${top(9) - d}L${fx} ${cy - 112}M${558 + 64 * C + d} ${top(9) + 9 * R - d}L${fx} ${cy + 112}`, f1 = '', f2 = ''; for (const q of dy) { for (let i = 0; i < 10; i++) f1 += `M${fx + 9} ${fy(i)}L${dx} ${q}`; for (const o of oy) f2 += `M${dx} ${q}L${ox} ${o}`; }
  h += `<path class="fan b" d="${fan}"/><path class="fan" d="${f1}"/><path class="fan" d="${f2}"/><rect class="face pool" x="${fx}" y="${cy - 112}" width="9" height="224"/>` + dy.map((q) => `<circle class="nd" cx="${dx}" cy="${q}" r="7"/>`).join('') + [-6, 0, 6].map((q) => `<circle class="el" cx="${dx}" cy="${cy + q}" r="1.6"/>`).join('') + oy.map((q) => `<circle class="nd o" cx="${ox}" cy="${q}" r="4.4"/>`).join('') +
    cap(fx + 4, 'Flatten', '', '576') + cap(dx, 'Dense', 'ReLU', '128') + cap(ox, 'Dense', 'softmax', '19 classes');
  $('#net').innerHTML = h + over; }

/* arXiv 2510.03245 v3, Table 4: insertion score for alpha = 0, 0.1 ... 1 */
const BALANCE = [
  ['Inception-v3', 'hi', [.4692, .5114, .5272, .5300, .5314, .5298, .5264, .5210, .5106, .4957, .4057]],
  ['ViT-B/16', 'lo', [.3195, .3699, .4211, .4396, .4533, .4674, .4825, .4979, .5028, .4853, .4694]],
  ['MaxViT-T', 'hi', [.4294, .4419, .4294, .4225, .4148, .4039, .3958, .3879, .3836, .3728, .3571]],
  ['ResNet-50', 'lo', [.2527, .3015, .3258, .3411, .3463, .3481, .3525, .3575, .3572, .3492, .3344]],
  ['VGG-16', 'lo', [.2181, .2584, .2669, .2710, .2759, .2787, .2834, .2895, .2909, .2896, .2763]]];
$$('[data-chart=balance]').forEach((s) => { const X = (i) => 46 + i * 25.6, Y = (v) => 226 - (v - .2) / .36 * 206;
  s.setAttribute('viewBox', '0 0 400 280');
  s.innerHTML = [.2, .3, .4, .5].map((v) => `<path class="gr" d="M46 ${Y(v)}H302"/>` + tx(38, Y(v) + 4, v.toFixed(1), 'text-anchor="end"')).join('') + [0, 5, 10].map((i) => tx(X(i), 246, i / 10, 'text-anchor="middle"')).join('') +
    tx(174, 268, 'Weight on low frequencies, \u03b1', 'text-anchor="middle"') + tx(0, 0, 'Insertion score', 'transform="translate(11 123) rotate(-90)" text-anchor="middle"') +
    BALANCE.map(([name, k, v]) => { const m = v.indexOf(Math.max(...v)); return `<g class="one"><path class="ln ${k}" d="M${v.map((q, i) => X(i).toFixed(1) + ' ' + Y(q).toFixed(1)).join('L')}"/><circle class="dt ${k}" cx="${X(m)}" cy="${Y(v[m])}" r="5"/>` + tx(310, Y(v[10]) + ({ 'MaxViT-T': 1, 'ResNet-50': 8 }[name] ?? 4), name, `class="${k}"`) + '</g>'; }).join(''); });

/* ICIS 2024 paper, Fig. 4: rows are true classes, columns predicted ones */
const CM = [[35705,0,4,2,0,0,1,1,13,1,1,1,2,1,1,1,520,3,1350],[2,349412,2,16,90,177,0,0,0,0,0,0,0,0,0,0,0,0,0],[4,1,171099,764,273,56,136,4,9,4,42,1,1,0,0,0,3,0,0],[1,12,1,182334,118,5,0,116,0,1,0,0,0,0,0,0,10,0,0],[2,7,1,72,361532,30,0,0,426,0,0,0,0,0,0,0,0,0,0],[1,181,0,12,3,98136,1,0,65,3,0,0,30,0,0,0,0,0,0],[0,0,123,0,0,3,98467,1,0,0,1,0,0,0,0,0,0,0,0],[0,0,0,81,0,12,1,81980,10,0,0,0,2,0,0,0,10,0,0],[2,0,0,3,47,34,0,0,137467,0,0,0,0,0,0,0,0,0,0],[3,0,3,2,0,0,33,4,9,41765,15,78,1,0,3,0,0,0,0],[33,0,0,0,0,15,5,8,10,5,848,1,7490,0,0,0,1,0,0],[0,0,0,0,0,0,47,1,0,107,6,2968,1,0,1,0,0,0,0],[9,0,1,0,0,9,0,3,0,0,0,0,8483,0,0,0,0,0,0],[1376,0,0,0,1,0,0,0,1,9,2,0,0,322,24,0,12,0,0],[498,1,4,1,0,1,1,0,2,2,1,1,0,1,221,0,3089,11,0],[184,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,1],[867,0,0,1,0,0,1,0,0,0,2,0,0,0,2,0,21470,33,246],[608,0,0,1,0,0,0,0,4,5,0,0,0,0,6,0,380,30,0],[795,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,132,4,811]];
const CLS = ['Benign', 'DDoS ICMP', 'DDoS SYN', 'DDoS TCP', 'DDoS UDP', 'DoS ICMP', 'DoS SYN', 'DoS TCP', 'DoS UDP', 'MQTT DDoS connect', 'MQTT DDoS publish', 'MQTT DoS connect', 'MQTT DoS publish', 'MQTT malformed', 'OS scan', 'Ping sweep', 'Port scan', 'Vulnerability scan', 'Spoofing'], FAM = [['Benign', 1], ['DDoS', 4], ['DoS', 4], ['MQTT', 5], ['Recon', 4], ['Spoofing', 1]];
$$('[data-chart=confusion]').forEach((s) => { const full = 'full' in s.dataset, c = full ? 28 : 13, L = full ? 160 : 92, T = full ? 8 : 6, S = 19 * c; let h = '', at = 0;
  CM.forEach((r, i) => { const sum = r.reduce((p, q) => p + q, 0); r.forEach((v, j) => { const p = v / sum * 100; h += `<rect x="${L + j * c}" y="${T + i * c}" width="${c - 1}" height="${c - 1}" style="fill:color-mix(in srgb,var(--link) ${p.toFixed(1)}%,var(--cell))"><title>${CLS[i]} read as ${CLS[j]}: ${p.toFixed(1)}% (${v.toLocaleString('en')} flows)</title></rect>`; if (full && p >= 1) h += tx(L + j * c + 13.5, T + i * c + 18, Math.round(p), `text-anchor="middle" class="v${p > 50 ? ' on' : ''}"`); }); });
  if (full) h += CLS.map((k, i) => tx(L - 8, T + i * c + 18, k, 'text-anchor="end"') + tx(0, 0, k, `transform="translate(${L + i * c + 18} ${T + S + 10}) rotate(-50)" text-anchor="end"`)).join('');
  else FAM.forEach(([k, m]) => { h += tx(L - 8, T + (at + m / 2) * c + 4.5, k, 'text-anchor="end"'); at += m; if (at < 19) h += `<path class="sep" d="M${L - 4} ${T + at * c - .5}H${L + S}M${L + at * c - .5} ${T}V${T + S}"/>`; });
  const kx = L + S + (full ? 18 : 12), kh = full ? 200 : 120; h += `<defs><linearGradient id="k${full}" x1="0" y1="1" x2="0" y2="0"><stop style="stop-color:var(--cell)"/><stop offset="1" style="stop-color:var(--link)"/></linearGradient></defs><rect x="${kx}" y="${T}" width="10" height="${kh}" fill="url(#k${full})"/>` + tx(kx + 15, T + 11, full ? '100%' : '100') + tx(kx + 15, T + kh, full ? '0%' : '0');
  h += full ? tx(L + S / 2, T + S + 142, 'Predicted class', 'text-anchor="middle" class="b"') + tx(0, 0, 'True class', `transform="translate(14 ${T + S / 2}) rotate(-90)" text-anchor="middle" class="b"`) : tx(L + S / 2, T + S + 18, 'Predicted class, same order', 'text-anchor="middle"') + tx(0, 0, 'True class', `transform="translate(11 ${T + S / 2}) rotate(-90)" text-anchor="middle"`);
  s.setAttribute('viewBox', full ? '0 0 770 690' : '0 0 400 280'); s.innerHTML = h; });

/* arXiv 2612.31686, Table 4, Table C.1 and Fig. 2, alpha = 0.05 */
const COVER = [['DDoS SlowLoris', 'CICIoT2023', 12.4, 96.6], ['Malformed MQTT', 'CICIoMT2024', 18.5, 95.0], ['Vulnerability scan', 'CICIoMT2024', 49.4, 94.7], ['DDoS HTTP flood', 'CICIoT2023', 50.5, 99.6], ['Ping sweep', 'CICIoMT2024', 57.4, 99.1], ['DDoS HTTP', 'Edge-IIoTset', 63.0, 95.7], ['DDoS TCP', 'CICIoMT2024', 70.6, 95.9], ['DoS HTTP flood', 'CICIoT2023', 70.8, 99.5]];
$$('[data-chart=coverage]').forEach((s) => { const full = 'full' in s.dataset, W = full ? 760 : 400, L = full ? 250 : 124, R = W - 16, X = (v) => L + v / 100 * (R - L), rh = full ? 30 : 25, T = 34, B = T + 8 * rh; s.setAttribute('viewBox', `0 0 ${W} ${B + 46}`);
  s.innerHTML = [0, 25, 50, 75, 100].map((v) => `<path class="gr" d="M${X(v)} ${T}V${B}"/>` + tx(X(v), B + 18, v + '%', 'text-anchor="middle"')).join('') + `<path class="tg" d="M${X(95)} ${T - 6}V${B}"/>` + tx(X(95) + 6, T - 14, 'target 95%', 'text-anchor="end"') +
    `<circle class="old" cx="${L + 6}" cy="${T - 18}" r="5"/>` + tx(L + 16, T - 14, 'standard') + `<circle class="new" cx="${L + 90}" cy="${T - 18}" r="5"/>` + tx(L + 100, T - 14, 'ours') +
    COVER.map(([k, d, o, m], i) => { const y = T + (i + .5) * rh; return `<g class="one"><path class="cn" d="M${X(o)} ${y}H${X(m)}"/><circle class="old" cx="${X(o)}" cy="${y}" r="5"/><circle class="new" cx="${X(m)}" cy="${y}" r="5"/>` + tx(L - 12, y + 4.5, full ? `${k}, <tspan class="s">${d}</tspan>` : k, 'text-anchor="end"') + (full ? tx(X(o) - 10, y + 4.5, Math.round(o) + '%', 'text-anchor="end" class="b"') : '') + '</g>'; }).join('') + tx((L + R) / 2, B + 40, 'Flows whose true attack family is covered', 'text-anchor="middle"'); });

/* ---------- life calendar: one square per week, one column per year ---------- */
if ($('#life')) { const box = $('#life'), draw = () => { if (!box.open || $('#weeks').innerHTML) return;
    const birth = [2000, 11, 4], YEARS = 75, now = new Date(); let age = now.getFullYear() - birth[0]; if (now < new Date(now.getFullYear(), birth[1], birth[2])) age--;
    const week = Math.min(51, Math.floor((now - new Date(birth[0] + age, birth[1], birth[2])) / 6048e5)), at = age * 52 + week, total = YEARS * 52, c = 12; let past = '', next = '';
    for (let i = 0; i < total; i++) { const p = `M${Math.floor(i / 52) * c} ${24 + i % 52 * c}h9v9h-9z`; if (i < at) past += p; else if (i > at) next += p; }
    $('#weeks').innerHTML = [0, 10, 20, 30, 40, 50, 60, 70].map((y) => tx(y * c, 14, y ? y : 'Age 0')).join('') + `<path class="past" d="${past}"/><path class="next" d="${next}"/><path class="now" d="M${age * c - 1} ${23 + week * c}h11v11h-11z"/>`;
    $('#spent').textContent = `${at.toLocaleString('en')} weeks spent (${(at / total * 100).toFixed(1)}%), ${(total - at).toLocaleString('en')} left of a ${YEARS}-year life.`; };
  const hash = () => { if (location.hash === '#life') { box.open = true; draw(); box.scrollIntoView(); } };
  box.addEventListener('toggle', draw); addEventListener('hashchange', hash); hash(); }
}
