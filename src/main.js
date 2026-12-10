import '@fontsource-variable/unbounded';
import 'lenis/dist/lenis.css';
import './style.css';

import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { CustomEase } from 'gsap/CustomEase';
import { renderSpecimens, weave, hexPath } from './specimens.js';

gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin, CustomEase);

/* ---------- Motion tokens (Figma: Bioarch / Motion) ---------- */
CustomEase.create('grow', 'M0,0 C0.16,1 0.3,1 1,1');
CustomEase.create('unfold', 'M0,0 C0.76,0 0.24,1 1,1');
CustomEase.create('settle', 'M0,0 C0.34,1.3 0.64,1 1,1');
const D = { micro: 0.18, small: 0.32, medium: 0.64, large: 1.1, epic: 1.8 };
const STAGGER = { line: 0.08, cell: 0.035 };

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = matchMedia('(pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- Smooth scroll ---------- */
history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

let lenis = null;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, autoRaf: false });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const lockScroll = (on) => {
  document.documentElement.style.overflow = on ? 'hidden' : '';
  if (lenis) on ? lenis.stop() : lenis.start();
};
const scrollToTarget = (target, opts = {}) => {
  if (lenis) return lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4), ...opts });
  if (typeof target === 'number') window.scrollTo(0, target);
  else target.scrollIntoView();
};

/* ---------- Helpers ---------- */
function splitOnce(el, type, opts = {}) {
  return SplitText.create(el, { type, mask: type.includes('chars') ? 'chars' : 'lines', ...opts });
}
function counter(el) {
  const end = Number(el.dataset.count);
  const pre = el.dataset.prefix || '';
  const o = { v: 0 };
  el.textContent = pre + '0';
  return gsap.to(o, {
    v: end, duration: D.large, ease: 'grow',
    onUpdate: () => { el.textContent = pre + Math.round(o.v).toLocaleString('en-US'); },
  });
}
const once = (trigger, start = 'top 80%') => ({ trigger, start, once: true });

/* ==========================================================================
   Loader: "Seed → lattice", then "the lattice opens"
   ========================================================================== */
const loader = $('#loader');
const loaderArt = $('.loader__specimen', loader);

function runLoader() {
  return new Promise((resolve) => {
    const paths = $$('path', loaderArt);
    gsap.set(paths, { drawSVG: '0%' });
    const draw = gsap.timeline({ paused: true }).to(paths, { drawSVG: '100%', duration: 1, ease: 'none', stagger: STAGGER.cell });
    const strips = $$('.digit__strip', loader).map((s) => gsap.quickTo(s, 'yPercent', { duration: 0.4, ease: 'grow' }));
    const bar = $('.loader__bar', loader);

    const critical = ['/img/cover.jpg', '/img/g1.jpg'];
    const state = { time: 0, real: 0, shown: 0 };
    let loaded = 0;
    critical.forEach((src) => {
      const im = new Image();
      im.onload = im.onerror = () => { loaded += 1; state.real = loaded / critical.length; };
      im.src = src;
    });
    gsap.to(state, { time: 1, duration: reduce ? 0.3 : 1.9, ease: 'none' });

    let last = -1;
    const tick = () => {
      const target = Math.min(state.time, state.real);
      state.shown += (target - state.shown) * 0.12;
      if (target - state.shown < 0.002) state.shown = target;
      draw.progress(state.shown);
      bar.style.transform = `scaleX(${state.shown})`;
      const v = Math.round(state.shown * 100);
      if (v !== last) {
        last = v;
        String(v).padStart(3, '0').split('').forEach((d, i) => strips[i](-Number(d) * 10));
      }
      if (state.shown >= 1) { gsap.ticker.remove(tick); resolve(); }
    };
    gsap.ticker.add(tick);
  });
}

function exitLoader() {
  const tl = gsap.timeline({ onComplete: () => { loader.style.visibility = 'hidden'; } });
  if (reduce) return tl.to(loader, { opacity: 0, duration: D.small });
  gsap.set(loader, { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 });
  tl.to(loaderArt, { scale: 8, opacity: 0, duration: D.large, ease: 'unfold' })
    .to(loader, { clipPath: 'inset(0% 0% 100% 0%)', duration: D.large, ease: 'unfold' }, 0.15);
  return tl;
}

/* ==========================================================================
   Cover: masthead rises, hero settles
   ========================================================================== */
function coverIntro() {
  const tl = gsap.timeline();
  if (reduce) return tl.from('.cover__inner, .hdr', { opacity: 0, duration: D.small });
  const mast = splitOnce($('.masthead'), 'chars');
  const quote = splitOnce($('.cover__quote'), 'lines');
  const intro = splitOnce($('.cover__intro .body-l'), 'lines');
  tl.from(mast.chars, { yPercent: 110, duration: D.large, ease: 'grow', stagger: 0.03, onComplete: () => mast.revert() }, 0)
    .from('.cover__img', { scale: 1.18, duration: D.epic, ease: 'grow' }, 0)
    .from('.cover__media', { opacity: 0.25, duration: D.epic, ease: 'grow' }, 0)
    .from(quote.lines, { yPercent: 100, duration: D.large, ease: 'grow', stagger: STAGGER.line, onComplete: () => quote.revert() }, 0.25)
    .from(intro.lines, { yPercent: 100, duration: D.large, ease: 'grow', stagger: STAGGER.line, onComplete: () => intro.revert() }, 0.35)
    .from('.cover .pill, .cover__facts', { y: 24, opacity: 0, duration: D.medium, ease: 'grow', stagger: 0.08 }, 0.6)
    .from('.hdr', { yPercent: -100, opacity: 0, duration: D.medium, ease: 'grow' }, 0.5);
  return tl;
}

function coverScroll() {
  const st = { trigger: '.cover', start: 'top top', end: 'bottom top', scrub: 0.6 };
  gsap.to('.masthead', { y: () => innerHeight * 0.4, ease: 'none', scrollTrigger: st });
  gsap.to('.cover__media', { y: () => innerHeight * 0.15, scale: 1.08, ease: 'none', scrollTrigger: st });
  gsap.to('.cover__quote, .cover__intro', { opacity: 0, ease: 'none', scrollTrigger: { trigger: '.cover', start: 'top top', end: '50% top', scrub: true } });
}

/* ==========================================================================
   Header: tone, chapter label, progress ticks
   ========================================================================== */
const hdr = $('.hdr');
const hdrCurrent = $('.hdr__current');
const ticks = $$('.hdr__progress i');
let currentChapter = 'Preface';

function setHeader(sec) {
  hdr.dataset.tone = sec.dataset.tone;
  const idx = sec.dataset.index !== undefined ? Number(sec.dataset.index) : -1;
  ticks.forEach((t, i) => t.classList.toggle('is-active', i === idx));
  if (sec.dataset.chapter !== currentChapter) {
    currentChapter = sec.dataset.chapter;
    if (reduce) { hdrCurrent.textContent = currentChapter; return; }
    gsap.timeline()
      .to(hdrCurrent, { yPercent: -100, opacity: 0, duration: D.micro, ease: 'power2.in' })
      .add(() => { hdrCurrent.textContent = currentChapter; })
      .fromTo(hdrCurrent, { yPercent: 100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: D.small, ease: 'grow' });
  }
}

function headerTriggers() {
  $$('[data-chapter]').forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec, start: 'top 36px', end: 'bottom 36px',
      onToggle: (self) => self.isActive && setHeader(sec),
    });
  });
  ScrollTrigger.create({
    trigger: '.cover', start: 'bottom top+=72',
    onEnter: () => hdr.classList.add('hdr--solid'),
    onLeaveBack: () => hdr.classList.remove('hdr--solid'),
  });
}

/* ==========================================================================
   Background crossfade between chapter tones
   ========================================================================== */
function backgroundTriggers() {
  const secs = $$('[data-bg]');
  const setBg = (c) => { document.body.style.backgroundColor = c; };
  setBg(secs[0].dataset.bg);
  secs.forEach((sec, i) => {
    if (!i) return;
    const from = secs[i - 1].dataset.bg, to = sec.dataset.bg;
    if (from === to) return;
    const mix = gsap.utils.interpolate(from, to);
    ScrollTrigger.create({
      trigger: sec, start: 'top 80%', end: 'top 20%',
      onUpdate: (s) => setBg(mix(s.progress)),
      onLeave: () => setBg(to),
      onLeaveBack: () => setBg(from),
    });
  });
}

/* ==========================================================================
   Cursor
   ========================================================================== */
function cursor() {
  if (!finePointer) return;
  const root = $('.cursor'), dot = $('.cursor__dot'), disc = $('.cursor__disc'), label = $('.cursor__label');
  gsap.set([dot, disc], { xPercent: -50, yPercent: -50 });
  gsap.set(disc, { scale: 0 });
  const xTo = gsap.quickTo(root, 'x', { duration: 0.45, ease: 'power3' });
  const yTo = gsap.quickTo(root, 'y', { duration: 0.45, ease: 'power3' });
  let shown = false, current = null;
  addEventListener('pointermove', (e) => {
    if (!shown) { shown = true; gsap.set(root, { x: e.clientX, y: e.clientY, visibility: 'visible' }); }
    xTo(e.clientX); yTo(e.clientY);
  });
  document.addEventListener('pointerover', (e) => {
    const t = e.target.closest('[data-cursor]');
    if (t === current) return;
    current = t;
    if (t) {
      label.textContent = t.dataset.cursor;
      gsap.to(disc, { scale: 1, duration: D.small, ease: 'settle', overwrite: 'auto' });
      gsap.to(dot, { scale: 0, duration: D.micro, overwrite: 'auto' });
    } else {
      gsap.to(disc, { scale: 0, duration: D.micro, ease: 'power2.in', overwrite: 'auto' });
      gsap.to(dot, { scale: 1, duration: D.small, ease: 'settle', overwrite: 'auto' });
    }
  });
  document.addEventListener('pointerleave', () => gsap.set(root, { visibility: 'hidden' }));
  document.addEventListener('pointerenter', () => shown && gsap.set(root, { visibility: 'visible' }));
}

/* ==========================================================================
   Menu
   ========================================================================== */
const menu = $('#menu');
const menuBtn = $('.hdr__menu');
const main = $('#main');
let menuOpen = false;

function openMenu() {
  if (menuOpen) return;
  menuOpen = true;
  menu.hidden = false;
  document.documentElement.classList.add('menu-open');
  menuBtn.setAttribute('aria-expanded', 'true');
  $('.hdr__menu-label').textContent = 'Close';
  lockScroll(true);
  gsap.set(main, { transformOrigin: `50% ${scrollY + innerHeight / 2}px` });
  const tl = gsap.timeline();
  if (reduce) tl.fromTo(menu, { opacity: 0, clipPath: 'inset(0% 0% 0% 0%)' }, { opacity: 1, duration: D.small });
  else {
    tl.fromTo(menu, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: D.medium, ease: 'unfold' })
      .to(main, { scale: 0.96, opacity: 0.5, duration: D.medium, ease: 'unfold' }, 0)
      .fromTo('.card', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: D.large, ease: 'grow', stagger: 0.06, clearProps: 'transform,opacity' }, 0.2)
      .fromTo('.card__img img', { scale: 1.12 }, { scale: 1, duration: D.large, ease: 'grow', stagger: 0.06, clearProps: 'transform' }, 0.2)
      .fromTo('.menu__kicker, .menu__foot', { opacity: 0 }, { opacity: 1, duration: D.medium, ease: 'grow' }, 0.35);
  }
  $('.card', menu).focus({ preventScroll: true });
}

function closeMenu() {
  if (!menuOpen) return Promise.resolve();
  menuOpen = false;
  return new Promise((resolve) => {
    gsap.timeline({
      onComplete: () => {
        menu.hidden = true;
        document.documentElement.classList.remove('menu-open');
        menuBtn.setAttribute('aria-expanded', 'false');
        $('.hdr__menu-label').textContent = 'Chapters';
        lockScroll(false);
        menuBtn.focus({ preventScroll: true });
        resolve();
      },
    })
      .to(menu, reduce ? { opacity: 0, duration: D.micro } : { clipPath: 'inset(0% 0% 100% 0%)', duration: D.medium, ease: 'unfold' })
      .to(main, { scale: 1, opacity: 1, duration: D.medium, ease: 'unfold', clearProps: 'transform,opacity' }, 0);
  });
}

function menuBindings() {
  menuBtn.addEventListener('click', () => (menuOpen ? closeMenu() : openMenu()));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menuOpen) closeMenu(); });
  document.addEventListener('click', async (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href');
    const target = id.length > 1 && document.querySelector(id);
    if (!target) return;
    e.preventDefault();
    if (menuOpen) await closeMenu();
    scrollToTarget(target);
  });
}

/* ==========================================================================
   Contents: rows draw in, hover preview follows the cursor
   ========================================================================== */
function contents() {
  const rows = $$('.row');
  gsap.set(rows, { '--rule-s': 0 });
  gsap.timeline({ scrollTrigger: once('.contents__list', 'top 80%') })
    .to(rows, { '--rule-s': 1, duration: D.medium, ease: 'unfold', stagger: STAGGER.line })
    .from(rows.map((r) => [...r.children].filter((c) => !c.classList.contains('row__fill'))), { y: 24, opacity: 0, duration: D.medium, ease: 'grow', stagger: 0.04, clearProps: 'transform,opacity' }, 0.2);

  if (!finePointer) return;
  const preview = $('.preview'), pImg = $('img', preview);
  gsap.set(preview, { clipPath: 'inset(100% 0% 0% 0%)' });
  const px = gsap.quickTo(preview, 'x', { duration: 0.6, ease: 'power3' });
  const py = gsap.quickTo(preview, 'y', { duration: 0.6, ease: 'power3' });
  const pr = gsap.quickTo(preview, 'rotation', { duration: 0.5, ease: 'power3' });
  let lastX = 0;
  addEventListener('pointermove', (e) => {
    px(e.clientX + 48); py(e.clientY - preview.offsetHeight / 2);
    pr(gsap.utils.clamp(-4, 4, (e.clientX - lastX) * 0.4)); lastX = e.clientX;
  });
  rows.forEach((row) => {
    row.addEventListener('pointerenter', () => {
      if (!pImg.src.endsWith(row.dataset.img)) pImg.src = row.dataset.img;
      gsap.set(preview, { visibility: 'visible' });
      gsap.to(preview, { clipPath: 'inset(0% 0% 0% 0%)', duration: D.small, ease: 'grow', overwrite: 'auto' });
    });
    row.addEventListener('pointerleave', () => {
      gsap.to(preview, { clipPath: 'inset(100% 0% 0% 0%)', duration: D.micro, ease: 'power2.in', overwrite: 'auto' });
    });
  });
}

/* ==========================================================================
   Generic reveals: lines, chars, rules, metrics, next links
   ========================================================================== */
function genericReveals() {
  $$('[data-lines]').forEach((el) => {
    if (el.closest('.cover')) return;
    const s = splitOnce(el, 'lines');
    gsap.from(s.lines, { yPercent: 100, duration: D.large, ease: 'grow', stagger: STAGGER.line, scrollTrigger: once(el, 'top 85%'), onComplete: () => s.revert() });
  });
  $$('[data-chars]').forEach((el) => {
    if (el.classList.contains('masthead')) return;
    const s = splitOnce(el, 'chars');
    gsap.from(s.chars, { yPercent: 110, duration: D.large, ease: 'grow', stagger: 0.03, scrollTrigger: once(el, 'top 85%'), onComplete: () => s.revert() });
  });
  $$('.chlabel').forEach((el) => {
    gsap.timeline({ scrollTrigger: once(el, 'top 90%') })
      .from($$('.label', el), { y: 12, opacity: 0, duration: D.medium, ease: 'grow', stagger: 0.1 })
      .from($('i', el), { scaleX: 0, duration: D.medium, ease: 'unfold' }, 0.1);
  });
  $$('.ch__loc').forEach((el) => gsap.from(el, { opacity: 0, y: 16, duration: D.medium, ease: 'grow', scrollTrigger: once(el, 'top 90%') }));
  $$('.metas').forEach((el) => {
    const metas = $$('.meta', el);
    gsap.set(metas, { '--rule-s': 0 });
    gsap.timeline({ scrollTrigger: once(el, 'top 88%') })
      .to(metas, { '--rule-s': 1, duration: D.medium, ease: 'unfold', stagger: STAGGER.line })
      .from(metas.map((m) => m.children), { y: 16, opacity: 0, duration: D.medium, ease: 'grow', stagger: 0.04 }, 0.15);
  });
  $$('.metric').forEach((m, i) => {
    gsap.set(m, { '--rule-s': 0 });
    const tl = gsap.timeline({ scrollTrigger: once(m, 'top 85%'), delay: (i % 3) * 0.12 });
    tl.to(m, { '--rule-s': 1, duration: D.medium, ease: 'unfold' });
    $$('[data-count]', m).forEach((c) => tl.add(counter(c), 0.1));
    tl.from($$('.h3, .body-m, .label', m), { opacity: 0, y: 12, duration: D.medium, ease: 'grow', stagger: 0.06 }, 0.3);
  });
  $$('[data-fade]').forEach((el) => gsap.from(el, { opacity: 0, y: 24, duration: D.medium, ease: 'grow', scrollTrigger: once(el, 'top 90%') }));
  $$('.specimen').forEach((el) => gsap.from(el.children, { opacity: 0, y: 20, duration: D.medium, ease: 'grow', stagger: 0.08, scrollTrigger: once(el, 'top 85%') }));
  $$('.figcap').forEach((el) => gsap.from(el, { opacity: 0, duration: D.medium, ease: 'grow', scrollTrigger: once(el, 'top 95%') }));
  $$('.next').forEach((el) => {
    gsap.timeline({ scrollTrigger: once(el, 'top 85%') })
      .from($('.next__title', el), { xPercent: 12, opacity: 0, duration: D.medium, ease: 'unfold' })
      .from($('.next__arrow', el), { x: -40, opacity: 0, duration: D.medium, ease: 'grow', clearProps: 'transform,opacity' }, 0.2)
      .from($('.label', el), { opacity: 0, duration: D.small }, 0);
  });
}

/* ==========================================================================
   I · Diagrid wipe: the lattice parts along 30° diagonals
   ========================================================================== */
function buildDiagrid(frame, n = 10) {
  const wrap = document.createElement('div');
  wrap.className = 'diagrid';
  for (let i = 0; i < n; i++) wrap.append(Object.assign(document.createElement('span'), { className: 'diagrid__band' }));
  frame.append(wrap);
  const bands = [...wrap.children];
  gsap.set(bands, { skewX: -30, transformOrigin: (i) => (i % 2 ? '100% 50%' : '0% 50%') });
  return { wrap, bands };
}

function chapterOne() {
  $$('.ch1 .reveal-diagrid').forEach((frame) => {
    const { wrap, bands } = buildDiagrid(frame);
    if (frame.hasAttribute('data-scrub')) {
      gsap.to(bands, { scaleX: 0, ease: 'none', stagger: 0.06, scrollTrigger: { trigger: frame, start: 'top 90%', end: 'center 55%', scrub: 0.6 } });
    } else {
      gsap.to(bands, { scaleX: 0, duration: D.large, ease: 'unfold', stagger: 0.06, scrollTrigger: once(frame, 'top 75%'), onComplete: () => wrap.remove() });
    }
  });
  const zoom = $('.ch1 .inner-zoom');
  gsap.fromTo(zoom, { scale: 1.1, yPercent: -4 }, { scale: 1, yPercent: 4, ease: 'none', scrollTrigger: { trigger: zoom.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });

  // Specimen inset drifts against the main plate
  gsap.fromTo('.spec-inset', { yPercent: 12 }, { yPercent: -12, ease: 'none', scrollTrigger: { trigger: '.ch1__spec', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });

  const bleed = $('.ch1__bleed img');
  gsap.fromTo(bleed, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.ch1__bleed', start: 'top bottom', end: 'bottom top', scrub: true } });
}

/* ==========================================================================
   II · Petal iris: a 9-lobed mask unfolds from the centre
   ========================================================================== */
function irisPolygon(s, rotDeg, ar) {
  const rot = (rotDeg * Math.PI) / 180, pts = [];
  for (let i = 0; i < 108; i++) {
    const th = (i / 108) * Math.PI * 2;
    const r = s * (0.72 + 0.28 * Math.cos(9 * (th + rot)));
    pts.push(`${(50 + r * Math.cos(th) * 50).toFixed(2)}% ${(50 + r * Math.sin(th) * 50 * ar).toFixed(2)}%`);
  }
  return `polygon(${pts.join(',')})`;
}

function chapterTwo() {
  $$('.ch2 .reveal-iris').forEach((frame) => {
    const p = { s: 0, r: 40 };
    let ar = 1, sMax = 4;
    const apply = () => { frame.style.clipPath = irisPolygon(p.s, p.r, ar); };
    apply();
    gsap.to(p, {
      s: () => sMax, r: 0, duration: D.epic, ease: 'grow',
      scrollTrigger: once(frame, 'top 78%'),
      onStart: () => { ar = frame.offsetWidth / frame.offsetHeight; sMax = Math.hypot(1, 1 / ar) / 0.44 + 0.1; },
      onUpdate: apply,
      onComplete: () => { frame.style.clipPath = 'none'; },
    });
  });

  // The lotus settles a few degrees as it opens, like a whorl locking in
  gsap.from('.ch2__art img', { rotation: -9, scale: 1.12, duration: D.epic, ease: 'grow', scrollTrigger: once('.ch2__art', 'top 78%') });

  // Quote balances toward the middle
  const [l1, l2] = $$('.ch2__quote .q-line');
  gsap.timeline({ scrollTrigger: once('.ch2__quote', 'top 85%') })
    .from(l1, { y: -36, opacity: 0, duration: D.medium, ease: 'grow' })
    .from(l2, { y: 36, opacity: 0, duration: D.medium, ease: 'grow' }, 0);

  const drift = $('.ch2 [data-drift]');
  gsap.fromTo(drift, { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: drift.parentElement, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
}

/* ==========================================================================
   III · Rotate-settle: floors lock into place
   ========================================================================== */
function buildSlices(frame, n = 6) {
  const img = $('img', frame);
  const src = img.currentSrc || img.src;
  const slices = [];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('div');
    s.className = 'slice';
    s.style.backgroundImage = `url("${src}")`;
    s.style.clipPath = `inset(${(i * 100) / n}% 0 ${100 - ((i + 1) * 100) / n}% 0)`;
    s.style.transformOrigin = `50% ${((i + 0.5) * 100) / n}%`;
    frame.append(s);
    slices.push(s);
  }
  img.style.opacity = 0;
  return { img, slices };
}

function chapterThree() {
  const lines = $$('.ch3 .turn');
  gsap.from(lines, { rotation: (i) => 4.5 * (i + 1), yPercent: 40, opacity: 0, duration: D.large, ease: 'settle', stagger: STAGGER.line, scrollTrigger: once('.ch3__title', 'top 85%') });
  gsap.from('.ch3__turnnote', { opacity: 0, duration: D.medium, delay: 0.5, scrollTrigger: once('.ch3__title', 'top 85%') });

  $$('.ch3 .reveal-slices').forEach((frame) => {
    const n = 6;
    const { img, slices } = buildSlices(frame, n);
    gsap.from(slices, {
      rotation: (i) => 4.5 * (n - i), opacity: 0, duration: D.medium, ease: 'settle',
      stagger: { each: STAGGER.line, from: 'end' },
      scrollTrigger: once(frame, 'top 75%'),
      onComplete: () => { img.style.opacity = 1; slices.forEach((s) => s.remove()); },
    });
  });

  // Aerial band: the tower keeps turning slowly as you pass over it
  gsap.fromTo('.ch3__helix img', { scale: 1.14, rotation: -2.25 }, { scale: 1.04, rotation: 2.25, ease: 'none', scrollTrigger: { trigger: '.ch3__helix', start: 'top bottom', end: 'bottom top', scrub: 0.8 } });

  // Growing forest
  const forest = $('.forest-img');
  const fst = { trigger: '.ch3__forest', start: 'top bottom', end: 'center 45%', scrub: true };
  gsap.fromTo(forest, { scale: 1.15 }, { scale: 1, ease: 'none', scrollTrigger: fst });
  gsap.fromTo('.forest-vignette', { opacity: 1 }, { opacity: 0, ease: 'none', scrollTrigger: fst });
}

/* ==========================================================================
   IV · Cell inflate: hexagon cells take air outward from a seed
   ========================================================================== */
let maskId = 0;
function buildHexMask(frame) {
  const img = $('img', frame);
  const src = img.currentSrc || img.src;
  const w = frame.offsetWidth || 1, h = frame.offsetHeight || 1;
  const VW = 1000, VH = Math.round((1000 * h) / w);
  const r = VW / 9, cx = VW / 2, cy = VH / 2;
  const cells = [];
  for (let row = -8; row <= 8; row++) {
    for (let q = -8; q <= 8; q++) {
      const x = cx + r * Math.sqrt(3) * (q + row / 2), y = cy + r * 1.5 * row;
      if (x < -r || x > VW + r || y < -r || y > VH + r) continue;
      cells.push({ x, y, d: Math.hypot(x - cx, y - cy) });
    }
  }
  cells.sort((a, b) => a.d - b.d);
  const id = `hexmask-${maskId++}`;
  frame.insertAdjacentHTML('beforeend',
    `<svg class="hexmask" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="none" aria-hidden="true"><defs><mask id="${id}" maskUnits="userSpaceOnUse" x="0" y="0" width="${VW}" height="${VH}">${cells.map((c) => `<path d="${hexPath(c.x, c.y, r * 1.06)}" fill="#fff"/>`).join('')}</mask></defs><image href="${src}" x="0" y="0" width="${VW}" height="${VH}" preserveAspectRatio="xMidYMid slice" mask="url(#${id})"/></svg>`);
  const svg = frame.lastElementChild;
  img.style.opacity = 0;
  return { img, svg, cells: $$('mask path', svg) };
}

function chapterFour() {
  $$('.ch4 .reveal-hex').forEach((frame) => {
    const { img, svg, cells } = buildHexMask(frame);
    gsap.from(cells, {
      scale: 0, transformOrigin: '50% 50%', duration: D.medium, ease: 'settle', stagger: STAGGER.cell,
      scrollTrigger: once(frame, 'top 78%'),
      onComplete: () => { img.style.opacity = 1; svg.remove(); },
    });
  });

  // Honeycomb parallax: cells shear, then lock in the centre
  $$('.honeycomb .hc').forEach((hc) => {
    const k = (Number(hc.dataset.speed) - 1) * 400;
    gsap.fromTo(hc, { y: k }, { y: -k, ease: 'none', scrollTrigger: { trigger: '.honeycomb', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  });

  // Haeckel plate is pulled from the press: the sheet rises, the print settles
  gsap.timeline({ scrollTrigger: once('.ch4__plate', 'top 78%') })
    .from('.ch4__plate', { yPercent: 8, opacity: 0, duration: D.large, ease: 'grow' })
    .from('.ch4__plate img', { scale: 1.15, duration: D.epic, ease: 'grow' }, 0);
  // Foam breathes while in view (the only ambient loop)
  const foam = $('.ch4__foam');
  const breathe = gsap.to(foam, { scale: 1.02, duration: 3, ease: 'sine.inOut', yoyo: true, repeat: -1, paused: true });
  ScrollTrigger.create({ trigger: foam, start: 'top bottom', end: 'bottom top', onToggle: (st) => (st.isActive ? breathe.play() : breathe.pause()) });

  // Moss band: hex teeth close into a straight edge
  const band = $('.ch4__metrics');
  const edge = { a: 28 };
  const teeth = () => {
    const n = Math.max(12, Math.round(band.offsetWidth / 36));
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push(`${((i / n) * 100).toFixed(2)}% ${i % 2 ? edge.a : 0}px`);
    band.style.clipPath = `polygon(${pts.join(',')}, 100% 100%, 0% 100%)`;
  };
  teeth();
  gsap.to(edge, { a: 0, duration: D.large, ease: 'grow', onUpdate: teeth, onComplete: () => { band.style.clipPath = 'none'; }, scrollTrigger: once(band, 'top 85%') });
}

/* ==========================================================================
   V · Weave draw: structure first, surface second
   ========================================================================== */
function buildWeave(frame) {
  const n = Number(frame.dataset.strands || 40), seed = Number(frame.dataset.seed || 1);
  const w = frame.offsetWidth || 1, h = frame.offsetHeight || 1;
  const VW = 1000, VH = Math.round((1000 * h) / w);
  frame.insertAdjacentHTML('beforeend', weave(VW, VH, n, seed, { extend: 1.25, nonScaling: true }).replace('class="sp-weave"', 'class="weave"'));
  const svg = frame.lastElementChild;
  svg.setAttribute('preserveAspectRatio', 'none');
  const strands = $$('path', svg);
  const img = $('img', frame);
  gsap.set(strands, { drawSVG: '0%' });
  gsap.set(img, { opacity: 0 });
  return { svg, strands, img };
}

function chapterFive() {
  $$('.ch5 .reveal-weave').forEach((frame) => {
    const { svg, strands, img } = buildWeave(frame);
    if (frame.hasAttribute('data-scrub')) {
      gsap.timeline({ scrollTrigger: { trigger: '.ch5__open', start: 'top 85%', end: 'top 5%', scrub: 0.6 } })
        .to(strands, { drawSVG: '100%', duration: 0.5, ease: 'none', stagger: { amount: 0.5 } }, 0)
        .to(img, { opacity: 1, duration: 0.3, ease: 'none' }, 0.7)
        .to(svg, { opacity: 0.55, duration: 0.3, ease: 'none' }, 0.7);
    } else {
      gsap.timeline({ scrollTrigger: once(frame, 'top 75%') })
        .to(strands, { drawSVG: '100%', duration: D.large, ease: 'grow', stagger: 0.012 })
        .to(img, { opacity: 1, duration: D.medium, ease: 'grow' }, '-=0.6')
        .to(svg, { opacity: 0, duration: D.large, ease: 'grow' }, '-=0.2');
    }
  });

  // Title lines interlock from alternating sides
  gsap.from('.weave-line', { xPercent: (i) => (i % 2 ? 30 : -30), opacity: 0, duration: D.large, ease: 'unfold', stagger: 0.12, scrollTrigger: once('.ch5__title', 'top 88%') });

  // Ledger
  $$('.ledger__row').forEach((row) => {
    gsap.set(row, { '--rule-s': 0 });
    const tl = gsap.timeline({ scrollTrigger: once(row, 'top 85%') })
      .to(row, { '--rule-s': 1, duration: D.medium, ease: 'unfold' })
      .from($$('.h3, .body-l', row), { opacity: 0, y: 12, duration: D.medium, ease: 'grow', stagger: 0.08 }, 0.2);
    const c = $('[data-count]', row);
    if (c) tl.add(counter(c), 0.1);
    else tl.from($('.numeral-m', row), { opacity: 0, y: 20, duration: D.large, ease: 'grow' }, 0.1);
  });
}

/* ==========================================================================
   Coda: arrival, recap, back to the seed
   ========================================================================== */
function coda() {
  gsap.fromTo('.coda__media img', { scale: 1.1 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.coda', start: 'top bottom', end: 'top top', scrub: true } });
  $$('.recap__row').forEach((row, i) => {
    gsap.set(row, { '--rule-s': 0 });
    gsap.timeline({ scrollTrigger: once(row, 'top 88%'), delay: i * STAGGER.line })
      .to(row, { '--rule-s': 1, duration: D.medium, ease: 'unfold' })
      .from(row.children, { opacity: 0, y: 14, duration: D.medium, ease: 'grow', stagger: 0.12 }, 0.1);
  });
  gsap.from('.colophon > *', { opacity: 0, y: 20, duration: D.medium, ease: 'grow', stagger: 0.08, scrollTrigger: once('.colophon', 'top 85%') });

  $('.seed').addEventListener('click', backToSeed);
}

function backToSeed() {
  const paths = $$('path', loaderArt);
  loader.style.visibility = 'visible';
  if (reduce) {
    gsap.set(loader, { opacity: 1, clipPath: 'none' });
    window.scrollTo(0, 0);
    exitLoader();
    return;
  }
  gsap.set(loader, { clipPath: 'inset(100% 0% 0% 0%)', opacity: 1 });
  gsap.set(loaderArt, { scale: 1, opacity: 1 });
  gsap.set(paths, { drawSVG: '100%' });
  lockScroll(true);
  gsap.timeline()
    .to(loader, { clipPath: 'inset(0% 0% 0% 0%)', duration: D.large, ease: 'unfold' })
    .to(paths, { drawSVG: '0%', duration: D.medium, ease: 'grow', stagger: { each: 0.012, from: 'end' } }, 0.5)
    .add(() => { lenis ? lenis.scrollTo(0, { immediate: true, force: true }) : window.scrollTo(0, 0); ScrollTrigger.update(); })
    .add(() => {
      lockScroll(false);
      exitLoader();
      gsap.delayedCall(D.large - 0.2, () => {
        const mast = splitOnce($('.masthead'), 'chars');
        gsap.from(mast.chars, { yPercent: 110, duration: D.large, ease: 'grow', stagger: 0.03, onComplete: () => mast.revert() });
        gsap.from('.cover__img', { scale: 1.18, duration: D.epic, ease: 'grow' });
      });
    }, '+=0.15');
}

/* ==========================================================================
   Reduced motion: every reveal becomes a short opacity fade
   ========================================================================== */
function reducedReveals() {
  $$('[data-lines], [data-chars], .frame, .hex, .metric, .meta, .specimen, .specimen-art, .row, .ledger__row, .recap__row, .next').forEach((el) => {
    if (el.closest('.cover')) return;
    gsap.from(el, { opacity: 0, duration: D.small, scrollTrigger: once(el, 'top 92%') });
  });

}

/* ==========================================================================
   Boot
   ========================================================================== */
async function boot() {
  loader.style.animation = 'none';
  lockScroll(true);
  renderSpecimens();
  await document.fonts.ready;

  cursor();
  menuBindings();
  headerTriggers();
  backgroundTriggers();

  if (reduce) {
    reducedReveals();
  } else {
    coverScroll();
    contents();
    genericReveals();
    chapterOne();
    chapterTwo();
    chapterThree();
    chapterFour();
    chapterFive();
    coda();
  }
  if (reduce) $('.seed').addEventListener('click', backToSeed);

  // Build the cover intro now and park it at frame 0, so the cover already sits in
  // its "before" state behind the loader. The wipe then uncovers that state and the
  // intro plays during the wipe, instead of snapping back after the cover was shown.
  const intro = coverIntro().pause(0);

  await runLoader();
  const exit = exitLoader();
  exit.add(() => intro.play(), reduce ? 0 : 0.3);
  exit.add(() => lockScroll(false), exit.duration());
  ScrollTrigger.refresh();
}

addEventListener('load', () => ScrollTrigger.refresh());
boot();
