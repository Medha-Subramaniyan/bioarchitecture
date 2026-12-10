// Procedural specimen drawings: the same generators used to draw them in Figma.
// Every stroked path carries a class so GSAP (DrawSVG) can grow it.

const f = (n) => n.toFixed(1);
const svg = (w, h, body, cls = '') =>
  `<svg class="${cls}" viewBox="0 0 ${w} ${h}" fill="none" stroke="currentColor" aria-hidden="true" focusable="false">${body}</svg>`;

export function rng(seed) {
  let a = seed;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* I: Euplectella aspergillum: a tapered tube of opposing helices + rings */
export function sponge(W = 400, H = 700, n = 14) {
  const cx = W / 2, R = W * 0.46;
  const r = (t) => R * Math.sin(Math.PI * (0.06 + 0.74 * t));
  const out = [];
  let L = '', Rr = '';
  for (let i = 0; i <= 60; i++) {
    const t = i / 60, y = t * H;
    L += `${i ? 'L' : 'M'}${f(cx - r(t))} ${f(y)} `;
    Rr += `${i ? 'L' : 'M'}${f(cx + r(t))} ${f(y)} `;
  }
  out.push(`<path class="d-profile" d="${L}" stroke-width="1.4"/>`, `<path class="d-profile" d="${Rr}" stroke-width="1.4"/>`);
  for (const dir of [1, -1]) {
    for (let k = 0; k < n; k++) {
      let d = '', on = false;
      for (let i = 0; i <= 140; i++) {
        const t = i / 140, a = (2 * Math.PI * k) / n + dir * 2 * Math.PI * 1.1 * t;
        const x = cx + r(t) * Math.sin(a), y = t * H;
        if (Math.cos(a) > 0) { d += `${on ? 'L' : 'M'}${f(x)} ${f(y)} `; on = true; } else on = false;
      }
      if (d) out.push(`<path class="d-helix" d="${d}" stroke-width="0.9"/>`);
    }
  }
  for (let j = 1; j < 12; j++) {
    const t = j / 12, y = t * H;
    out.push(`<path class="d-ring" d="M${f(cx - r(t))} ${f(y)} Q ${cx} ${f(y + 14)} ${f(cx + r(t))} ${f(y)}" stroke-width="0.5" opacity="0.5"/>`);
  }
  return svg(W, H, out.join(''), 'sp-sponge');
}

/* II: Nelumbo nucifera: three whorls of nine petals, top view */
export function lotus(S = 560) {
  const c = S / 2;
  const rot = (x, y, a) => [c + x * Math.cos(a) - y * Math.sin(a), c + x * Math.sin(a) + y * Math.cos(a)];
  const rings = [[c * 0.42, c * 0.16, 0], [c * 0.68, c * 0.2, Math.PI / 9], [c * 0.9, c * 0.22, 0]];
  const groups = rings.map(([L, w, off], j) => {
    const petals = [];
    for (let i = 0; i < 9; i++) {
      const a = off + (i * 2 * Math.PI) / 9;
      const p = [[0, 0], [w, -L * 0.3], [w * 0.85, -L * 0.8], [0, -L], [-w * 0.85, -L * 0.8], [-w, -L * 0.3], [0, 0]]
        .map(([x, y]) => rot(x, y, a).map(f).join(' '));
      petals.push(`<path class="d-petal" d="M${p[0]} C${p[1]} ${p[2]} ${p[3]} C${p[4]} ${p[5]} ${p[6]}" stroke-width="${j === 0 ? 1.4 : 1}"/>`);
      const mid = rot(0, -L * 0.92, a).map(f).join(' ');
      petals.push(`<path class="d-vein" d="M${c} ${c} L${mid}" stroke-width="0.4" opacity="0.5"/>`);
    }
    return `<g class="whorl" data-ring="${j}">${petals.join('')}</g>`;
  });
  let ng = '';
  for (let i = 0; i <= 9; i++) {
    const a = (i * 2 * Math.PI) / 9 + Math.PI / 9;
    ng += `${i ? 'L' : 'M'}${f(c + c * 0.985 * Math.sin(a))} ${f(c - c * 0.985 * Math.cos(a))} `;
  }
  const body = `<path class="d-pools" d="${ng}" stroke-width="0.6" stroke-dasharray="4 6"/>${groups.join('')}<circle class="d-core" cx="${c}" cy="${c}" r="${f(c * 0.08)}" stroke-width="1"/>`;
  return svg(S, S, body, 'sp-lotus');
}

/* III: the double helix: two strands, 21 rungs (one per floor) */
export const HELIX = { W: 1344, H: 300, A: 110, rungs: 21, pad: 24 };
export function helix() {
  const { W, H, A, rungs, pad } = HELIX, cy = H / 2;
  const y = (x, ph) => cy + A * Math.sin(((2 * Math.PI * x) / W) * 2.25 + ph);
  let s1 = '', s2 = '';
  for (let i = 0; i <= 400; i++) {
    const x = (i / 400) * W;
    s1 += `${i ? 'L' : 'M'}${f(x)} ${f(y(x, 0))} `;
    s2 += `${i ? 'L' : 'M'}${f(x)} ${f(y(x, Math.PI))} `;
  }
  const rs = [];
  for (let k = 0; k < rungs; k++) {
    const x = pad + (k * (W - 2 * pad)) / (rungs - 1);
    const y1 = y(x, 0), y2 = y(x, Math.PI);
    rs.push(`<g class="rung" data-x="${f(x / W)}"><path d="M${f(x)} ${f(y1)} L${f(x)} ${f(y2)}" stroke="#B4B0A6" stroke-width="0.8"/><circle cx="${f(x)}" cy="${f(y1)}" r="3" fill="#A3A68E" stroke="none"/><circle cx="${f(x)}" cy="${f(y2)}" r="3" fill="#EEE9E4" stroke="none"/></g>`);
  }
  const body = `<path class="strand" d="${s1}" stroke="#A3A68E" stroke-width="1.6"/><path class="strand" d="${s2}" stroke="#EEE9E4" stroke-width="1.6"/>${rs.join('')}`;
  return svg(W, H, body, 'sp-helix');
}

/* IV: Radiolaria: geodesic hex cells shrinking toward the rim */
export const hexPath = (cx, cy, r) => {
  let d = '';
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 90);
    d += `${i ? 'L' : 'M'}${f(cx + r * Math.cos(a))} ${f(cy + r * Math.sin(a))} `;
  }
  return d + 'Z';
};
export function hexLattice(S = 600) {
  const c = S / 2, r = 26;
  const cells = [];
  for (let q = -12; q <= 12; q++) for (let rr = -12; rr <= 12; rr++) {
    const x = c + r * Math.sqrt(3) * (q + rr / 2), y = c + r * 1.5 * rr;
    const d = Math.hypot(x - c, y - c);
    if (d < c - 8 - r * 0.9) cells.push({ d, p: hexPath(x, y, r * (1 - 0.35 * (d / c) ** 2) * 0.92) });
  }
  cells.sort((a, b) => a.d - b.d);
  const body = `<circle class="d-rim" cx="${c}" cy="${c}" r="${c - 8}" stroke-width="1.4"/>` +
    `<g class="cells">${cells.map((x) => `<path class="d-cell" d="${x.p}" stroke-width="0.9"/>`).join('')}</g>` +
    `<circle class="d-inner" cx="${c}" cy="${c}" r="${c * 0.5}" stroke="#6D705A" stroke-width="0.6" stroke-dasharray="3 5"/>`;
  return svg(S, S, body, 'sp-hex');
}
export function bubbles() {
  const B = [[90, 120, 80], [200, 90, 56], [180, 200, 64], [70, 240, 44]];
  return svg(280, 300, B.map(([x, y, r]) => `<circle class="d-bubble" cx="${x}" cy="${y}" r="${r}" stroke-width="1.2"/>`).join(''), 'sp-bubbles');
}

/* V: Nidus: chords inside an ellipse, no two parallel */
export function weave(W, H, n, seed, { op = 1, extend = 1, nonScaling = false } = {}) {
  const R = rng(seed);
  const cx = W / 2, cy = H / 2, rx = (W / 2 - 4) * extend, ry = (H / 2 - 4) * extend;
  const ve = nonScaling ? ' vector-effect="non-scaling-stroke"' : '';
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = R() * Math.PI * 2;
    const b = a + Math.PI * (0.35 + R() * 0.5) * (R() < 0.5 ? 1 : -1);
    out.push(`<path class="d-strand" d="M${f(cx + rx * Math.cos(a))} ${f(cy + ry * Math.sin(a))} L${f(cx + rx * Math.cos(b))} ${f(cy + ry * Math.sin(b))}" stroke-width="${(0.6 + R() * 1.6).toFixed(2)}" opacity="${op}"${ve}/>`);
  }
  return svg(W, H, out.join(''), 'sp-weave');
}

export function renderSpecimens(root = document) {
  root.querySelectorAll('[data-specimen]').forEach((el) => {
    const kind = el.dataset.specimen;
    if (kind === 'sponge') el.innerHTML = sponge(400, 700, el.dataset.size === 'loader' ? 12 : 14);
    if (kind === 'lotus') el.innerHTML = lotus(560);
    if (kind === 'helix') el.innerHTML = helix();
    if (kind === 'hexlattice') el.innerHTML = hexLattice(600);
    if (kind === 'bubbles') el.innerHTML = bubbles();
    if (kind === 'nest') el.innerHTML = weave(760, 520, 160, 21, { op: 0.8 });
  });
}
