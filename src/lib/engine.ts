import { initLetter } from './letter';
import { gsap } from 'gsap';
import { Flip } from 'gsap/Flip';
import { SITE, buildSections, stampImage, type Section, type SectionId, type SiteContent } from './content';

gsap.registerPlugin(Flip);

export function initPortfolio(content: SiteContent): () => void {
const HOME_TITLE = `${SITE.name} · ${SITE.role}`;
const SECTIONS = buildSections(content);
const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const T = (s: number) => (reduce ? Math.min(0.2, s) : s);
const $ = <E extends HTMLElement>(id: string) => document.getElementById(id) as E;

const stage = $('stage');
const stampsEl = $('stamps');
const homeBtn = $<HTMLButtonElement>('home');
const contentEl = $('content');
const bleedLayer = $('bleed-layer');

/** nav: home. page: a section. draw: home with the stamps tucked aside and the drawing tools out. */
type State = 'nav' | 'page' | 'draw';
let state: State = 'nav';
let active: SectionId | null = null;
let order: SectionId[] = []; // ids in mini-nav slots, left to right
let busy = false;
let clockTimer = 0;
let disposed = false;
/** The home fan-in while it runs: a re-layout then moves only the slots, so the stamps keep flying into them. */
let intro: gsap.core.Timeline | null = null;
const endIntro = () => { intro?.kill(); intro = null; };
/** End a transition, then re-sync with the URL/viewport if they changed meanwhile. */
function done() {
  busy = false;
  delete stage.dataset.moving;
  if (disposed) return;
  const { id, slug } = parseRoute();
  if (id !== active) enterInstant(id, slug);
  else if (state === 'nav') layoutNav();
  else if (state === 'page') layoutMini();
  else if (state === 'draw') layoutDraw();
}

const byId = (id: SectionId) => SECTIONS.find((s) => s.id === id) as Section;
const isMobile = () => window.innerWidth < 640;
/** Wide screens: section pages are a full-screen split, with the other stamps in the dark left column. */
const isSplit = () => window.innerWidth >= 900;
const colWidth = () => Math.max(240, stage.clientWidth * 0.22);
const restRotation = (id: SectionId) => (state === 'nav' ? tilt[id] : 0);
/* ---------- close button (home): a hand-drawn-style X, matching the footer tool icons ---------- */
function mountLogo() {
  homeBtn.innerHTML = '<svg class="x-icon" viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg>';
  homeBtn.setAttribute('aria-label', 'Close');
}

/* ---------- stamps ---------- */
const stampEls = new Map<SectionId, HTMLButtonElement>();
const tilt: Record<SectionId, number> = { work: -4, posters: 2, experience: 3, about: -2, photography: -3 };

/* Home stamps: three arrangements, each laid out in the open area under the headline.
   A spot is a column centre (fraction of the width), a row, and a small nudge (in row heights) for the scattered look.
   Whichever arrangement gives the biggest stamps for the viewport is used (two columns has to win clearly, as it
   looks sparse on landscape screens), so phones and portrait tablets get two columns, landscape screens three over
   two, and short wide screens a single row. */
interface NavSpot { x: number; row: number; dy: number }
interface Arrangement { rows: number; maxW: number; weight: number; spots: Record<SectionId, NavSpot> }
const ROW: Arrangement = { rows: 1, maxW: 0.17, weight: 1, spots: {
  work: { x: 0.1, row: 0, dy: 0.05 },
  posters: { x: 0.3, row: 0, dy: -0.05 },
  experience: { x: 0.5, row: 0, dy: 0.06 },
  photography: { x: 0.7, row: 0, dy: -0.03 },
  about: { x: 0.9, row: 0, dy: 0.04 },
} };
const WIDE: Arrangement = { rows: 2, maxW: 0.26, weight: 1, spots: {
  work: { x: 0.2, row: 0, dy: 0.06 },
  posters: { x: 0.5, row: 0, dy: -0.06 },
  experience: { x: 0.8, row: 0, dy: 0.1 },
  photography: { x: 0.34, row: 1, dy: 0.04 },
  about: { x: 0.68, row: 1, dy: -0.02 },
} };
const STACKED: Arrangement = { rows: 3, maxW: 0.44, weight: 0.87, spots: {
  work: { x: 0.26, row: 0, dy: 0.04 },
  posters: { x: 0.74, row: 0, dy: -0.04 },
  experience: { x: 0.26, row: 1, dy: -0.02 },
  photography: { x: 0.74, row: 1, dy: 0.06 },
  about: { x: 0.5, row: 2, dy: 0 },
} };
const ARRANGEMENTS = [ROW, WIDE, STACKED];
/* Phones: a slight random tilt for each stamp (2 to 5 degrees, either way), fresh on every load. */
if (window.innerWidth < 640) for (const id of Object.keys(tilt) as SectionId[]) tilt[id] = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 3);

function buildStamps() {
  for (const s of SECTIONS) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'stamp';
    b.dataset.id = s.id;
    b.setAttribute('aria-label', s.label);
    const art = stampImage(s.id);
    b.innerHTML = `<img src="${art.src}" srcset="${art.srcSet}" sizes="${art.sizes}" alt="${s.alt}" width="${s.ratio >= 1 ? 1000 : 682}" height="${s.ratio >= 1 ? 682 : 1000}" draggable="false" /><span class="tag">${s.label}</span>`;
    b.addEventListener('click', () => { if (!justDragged) select(s.id); });
    b.addEventListener('pointermove', (e) => { if (!dragging) nudge(b, s.id, e.clientX, e.clientY); });
    enableDrag(b, s.id);
    b.addEventListener('pointerleave', () => unnudge(b, s.id));
    b.addEventListener('focus', () => nudge(b, s.id));
    b.addEventListener('blur', () => unnudge(b, s.id));
    stampsEl.appendChild(b);
    stampEls.set(s.id, b);
  }
}

/** Pick a stamp up and move it; on release it springs back to its spot. */
let dragging = false;
let justDragged = false;

/* Where the visitor has dragged each home-page stamp, as fractions of the stage so it survives resizes. */
const POS_KEY = 'stampPositions.v1';
/* Phones and tablets: stamps spring back to their spot on release and nothing is saved. */
const isTouchDevice = () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
const moved: Partial<Record<SectionId, { fx: number; fy: number }>> = (() => {
  if (isTouchDevice()) return {};
  try { return JSON.parse(localStorage.getItem(POS_KEY) || '{}'); } catch { return {}; }
})();
const savePositions = () => { try { localStorage.setItem(POS_KEY, JSON.stringify(moved)); } catch { /* private mode: positions last for the visit only */ } };
/** Keep a (dragged) home stamp fully inside the stage and below the headline, whatever the viewport or the saved position. */
function clampOffset(id: SectionId, x: number, y: number) {
  const W = stage.clientWidth, H = stage.clientHeight, pad = 10;
  const { rects, top: areaTop } = nav ?? measureNav();
  const { left, top, w, h } = rects[id];
  const cl = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
  return { x: cl(x, pad - left, W - pad - (left + w)), y: cl(y, areaTop - top, H - pad - (top + h)) };
}
const offsetOf = (id: SectionId) => clampOffset(id, (moved[id]?.fx || 0) * stage.clientWidth, (moved[id]?.fy || 0) * stage.clientHeight);
function enableDrag(el: HTMLButtonElement, id: SectionId) {
  let pid = -1, sx = 0, sy = 0, ox = 0, oy = 0, drag = false, vx = 0, vy = 0, touch = false;
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || busy || pid !== -1) return;
    touch = e.pointerType === 'touch' || isTouchDevice();
    pid = e.pointerId; sx = e.clientX; sy = e.clientY; drag = false; vx = 0; vy = 0;
    ox = Number(gsap.getProperty(el, 'x')) || 0; oy = Number(gsap.getProperty(el, 'y')) || 0;
  });
  el.addEventListener('pointermove', (e) => {
    if (e.pointerId !== pid) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!drag) {
      if (Math.hypot(dx, dy) < 6) return;
      drag = true; dragging = true;
      el.setPointerCapture(pid);
      el.classList.add('held');
      gsap.killTweensOf(el);
      gsap.to(el, { scale: 1.08, duration: 0.2, ease: 'power2.out', overwrite: 'auto' });
    }
    vx = vx * 0.6 + e.movementX * 0.4; vy = vy * 0.6 + e.movementY * 0.4;
    gsap.set(el, { x: ox + dx, y: oy + dy, rotation: restRotation(id) + Math.max(-8, Math.min(8, e.movementX * 0.6)) });
  });
  const end = (e: PointerEvent) => {
    if (e.pointerId !== pid) return;
    pid = -1;
    if (!drag) return;
    dragging = false;
    justDragged = true;
    setTimeout(() => { justDragged = false; }, 0);
    el.classList.remove('held');
    if (state !== 'nav' || touch) {
      gsap.to(el, { x: 0, y: 0, scale: 1, rotation: restRotation(id), duration: reduce ? 0.2 : 0.8, ease: reduce ? 'power2.out' : 'elastic.out(1, 0.55)', overwrite: 'auto' });
      return;
    }
    // Home page: the stamp stays where it is dropped, with a little throw and an elastic settle.
    const W = stage.clientWidth, H = stage.clientHeight;
    const cap = (v: number) => Math.max(-26, Math.min(26, v * 4));
    let x = Number(gsap.getProperty(el, 'x')) + (reduce ? 0 : cap(vx));
    let y = Number(gsap.getProperty(el, 'y')) + (reduce ? 0 : cap(vy));
    // keep the whole stamp on screen, so it can never be lost or clipped
    ({ x, y } = clampOffset(id, x, y));
    moved[id] = { fx: x / W, fy: y / H };
    savePositions();
    gsap.to(el, { x, y, scale: 1, rotation: restRotation(id), duration: reduce ? 0.2 : 0.9, ease: reduce ? 'power2.out' : 'elastic.out(1, 0.5)', overwrite: 'auto' });
  };
  el.addEventListener('pointerup', end);
  el.addEventListener('pointercancel', end);
}

function nudge(el: HTMLElement, id: SectionId, cx?: number, cy?: number) {
  if (state !== 'nav' || busy || reduce) return;
  const r = el.getBoundingClientRect();
  const dx = cx === undefined ? 0 : cx - (r.left + r.width / 2);
  const dy = cy === undefined ? -1 : cy - (r.top + r.height / 2);
  const k = Math.min(r.width, 200) / 200;
  const o = offsetOf(id);
  gsap.to(el, { x: o.x - dx * 0.12 * k, y: o.y - dy * 0.12 * k - 4, rotation: tilt[id] + dx * 0.03, duration: 0.35, ease: 'power2.out', overwrite: 'auto' });
}
function unnudge(el: HTMLElement, id: SectionId) {
  if (state !== 'nav' || busy) return;
  const o = offsetOf(id);
  gsap.to(el, { x: o.x, y: o.y, rotation: tilt[id], duration: 0.6, ease: 'elastic.out(1, 0.5)', overwrite: 'auto' });
}

/* ---------- home layout ---------- */
type Rect = { left: number; top: number; w: number; h: number };
const ROW_GAP = { min: 0.15, max: 0.35 }; // space between rows, as a share of a row's height
const EDGE = 10; // px kept clear at the stage edges
const taglineEl = stage.querySelector<HTMLElement>('.tagline');
const hoverLabels = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
/** Touch screens show every stamp's label under it all the time (see the CSS), so each row needs room for one. */
const labelRow = window.matchMedia('(hover: none), (pointer: coarse)').matches ? 24 : 0;
/** The last home layout; drag clamping reads it. */
let nav: { rects: Record<SectionId, Rect>; top: number } | null = null;

/** Lay one arrangement out in the band [top, bottom]: the widest stamps its spots allow, shrunk if the band is too short. */
function arrange(a: Arrangement, W: number, top: number, bottom: number) {
  const bandH = Math.max(1, bottom - top - a.rows * labelRow); // the stamps' share of the band, after the labels under each row
  // Each stamp's box at width 1 once it is tilted (the height also leaves room for the hover lift).
  const box = (id: SectionId) => {
    const t = (Math.abs(tilt[id]) * Math.PI) / 180, r = byId(id).ratio;
    return { w: Math.cos(t) + Math.sin(t) / r, h: (Math.cos(t) / r + Math.sin(t)) * 1.04 };
  };
  const rowH = Math.max(...SECTIONS.map((s) => box(s.id).h));
  const centreY = (sp: NavSpot, gap: number) => (sp.row * (1 + gap) + sp.dy) * rowH; // at width 1, labels left out
  // Top and height of the whole group at width 1, for a given gap between rows.
  const extent = (gap: number) => {
    const tops = SECTIONS.map((s) => centreY(a.spots[s.id], gap) - box(s.id).h / 2);
    const bottoms = SECTIONS.map((s) => centreY(a.spots[s.id], gap) + box(s.id).h / 2);
    return { top: Math.min(...tops), height: Math.max(...bottoms) - Math.min(...tops) };
  };
  const tight = extent(ROW_GAP.min).height;
  const fitsWidth = Math.min(...SECTIONS.map((s) => { const x = a.spots[s.id].x; return ((Math.min(x, 1 - x) * W - EDGE) * 2) / box(s.id).w; }));
  const w = Math.max(24, Math.min(a.maxW * W, fitsWidth, bandH / tight));
  // Spare height opens the rows up (the group grows by rows - 1 row heights per unit of gap); what is left is split above and below.
  const gap = a.rows > 1 ? Math.min(ROW_GAP.max, ROW_GAP.min + (bandH / w - tight) / ((a.rows - 1) * rowH)) : 0;
  const g = extent(gap), y0 = top + (bandH - g.height * w) / 2 - g.top * w;
  const rects = {} as Record<SectionId, Rect>;
  for (const s of SECTIONS) {
    const sp = a.spots[s.id], h = w / byId(s.id).ratio, cy = y0 + centreY(sp, gap) * w + sp.row * labelRow;
    rects[s.id] = { left: sp.x * W - w / 2, top: cy - h / 2, w, h };
  }
  return { w, score: w * a.weight, rects };
}
/** Measure the open area under the headline and lay the stamps out in it, using whichever arrangement fits them biggest. */
function measureNav() {
  const W = stage.clientWidth;
  const top = taglineEl ? taglineEl.offsetTop + taglineEl.offsetHeight + (isMobile() ? 14 : 24) : EDGE;
  const bottom = stage.clientHeight - (hoverLabels ? 32 : EDGE); // room for the hover label under the bottom row
  const best = ARRANGEMENTS.map((a) => arrange(a, W, top, bottom)).reduce((b, x) => (x.score > b.score ? x : b));
  nav = { rects: best.rects, top };
  return nav;
}
function layoutNav() {
  const { rects } = measureNav();
  for (const s of SECTIONS) {
    const el = stampEls.get(s.id)!, { left, top, w } = rects[s.id], o = offsetOf(s.id);
    gsap.set(el, intro ? { left, top, width: w } : { left, top, width: w, rotation: tilt[s.id], x: o.x, y: o.y, opacity: 1, scale: 1 });
  }
  stampsEl.dataset.mode = 'nav';
}
/** Label font size (px) and the width a slot needs so neighbouring labels never collide. */
const labelPx = () => (isMobile() ? 10 : 12);
const measuredLabel = (id: SectionId) => stampEls.get(id)?.querySelector<HTMLElement>('.tag')?.offsetWidth || 0;
function miniSlots() {
  const mob = isMobile();
  const gap = mob ? (stage.clientWidth < 360 ? 3 : 6) : 20;
  const build = (hgt: number) => {
    const slots = order.map((id) => {
      const sw = hgt * byId(id).ratio;
      const lw = measuredLabel(id) || byId(id).label.length * labelPx() * 0.78; // real rendered width when available
      return { id, sw, w: Math.max(sw, lw) };
    });
    return { slots, total: slots.reduce((t, x) => t + x.w, 0) + gap * (slots.length - 1) };
  };
  let hgt = mob ? 46 : 62;
  let { slots, total } = build(hgt);
  // shrink the stamps on narrow screens until the whole row fits
  for (let i = 0; i < 12 && total > stage.clientWidth - 16 && hgt > 24; i++) { hgt -= 3; ({ slots, total } = build(hgt)); }
  let left = Math.max(8, (stage.clientWidth - total) / 2);
  return slots.map((x) => { const o = { ...x, left: left + (x.w - x.sw) / 2 }; left += x.w + gap; return o; });
}
function placeMini(id: SectionId, slot: number) {
  if (isSplit()) {
    // Stamps sit in the dark column above the heading. Pick 1, 2 or 3 columns, whichever gives the biggest stamps for this viewport.
    const cw = colWidth(), H = stage.clientHeight, n = order.length;
    const pad = Math.min(44, Math.max(24, stage.clientWidth * 0.03));
    const label = hoverLabels ? 22 : 30;
    const top = 48;
    const title = contentEl.querySelector<HTMLElement>('.panel-head h1');
    const bottom = title && title.offsetParent ? Math.max(90, stage.getBoundingClientRect().bottom - title.getBoundingClientRect().top + 20) : 210;
    const r = byId(id).ratio, avail = Math.max(60, H - top - bottom), gap = 14;
    let best = { cols: 1, w: 0 };
    for (let cols = 1; cols <= 3; cols++) {
      const rows = Math.ceil(n / cols);
      const colW = (cw - pad * 2 - gap * (cols - 1)) / cols;
      const w = Math.min(colW * (cols === 1 ? 0.8 : 1), (avail / rows - label) * r, 150 * r);
      if (w > best.w * 1.15) best = { cols, w };
    }
    const rows = Math.ceil(n / best.cols), slotH = avail / rows;
    const w = Math.max(28, best.w), h = w / r;
    const colW = (cw - pad * 2 - gap * (best.cols - 1)) / best.cols;
    const col = slot % best.cols, row = Math.floor(slot / best.cols);
    gsap.set(stampEls.get(id)!, { left: pad + col * (colW + gap), top: top + row * slotH + (slotH - label - h) / 2, width: w, rotation: 0, x: 0, y: 0, scale: 1 });
    return;
  }
  const sp = miniSlots()[slot];
  gsap.set(stampEls.get(id)!, { left: sp.left, top: isMobile() ? 14 : 18, width: sp.sw, rotation: 0, x: 0, y: 0, opacity: 1, scale: 1 });
}
function layoutMini() {
  stampsEl.dataset.mode = 'mini';
  order.forEach((id, i) => placeMini(id, i));
  stampEls.forEach((el, id) => {
    el.removeAttribute('tabindex');
    gsap.set(el, { opacity: 1, pointerEvents: 'auto' });
    // the CSS dims every stamp but the current one
    if (id === active) el.setAttribute('aria-current', 'page'); else el.removeAttribute('aria-current');
  });
}

/* ---------- draw mode: the stamps step aside so the paper is free to draw on ---------- */
/** Wide screens: one column down the left edge, on the paper. Narrower: the same top row as on section pages. */
function layoutDraw() {
  order = SECTIONS.map((s) => s.id);
  stampsEl.dataset.mode = 'mini';
  if (isSplit()) {
    const H = stage.clientHeight, n = order.length, pad = 24, label = hoverLabels ? 8 : 26, gap = 14;
    const slotH = (H - pad * 2) / n;
    const colW = Math.min(150, Math.max(90, stage.clientWidth * 0.1));
    order.forEach((id, i) => {
      const r = byId(id).ratio;
      const h0 = Math.max(24, Math.min(slotH - label - gap, colW / r));
      const w = h0 * r, h = h0;
      gsap.set(stampEls.get(id)!, { left: pad + (colW - w) / 2, top: pad + i * slotH + (slotH - label - h) / 2, width: w, rotation: 0, x: 0, y: 0, opacity: 1, scale: 1 });
    });
  } else {
    miniSlots().forEach((sp) => gsap.set(stampEls.get(sp.id)!, { left: sp.left, top: isMobile() ? 14 : 18, width: sp.sw, rotation: 0, x: 0, y: 0, opacity: 1, scale: 1 }));
  }
  stampEls.forEach((el) => { el.removeAttribute('aria-current'); el.removeAttribute('tabindex'); gsap.set(el, { pointerEvents: 'auto' }); });
}
const drawOpen = document.getElementById('draw-open') as HTMLButtonElement | null;
const drawClose = document.getElementById('draw-close') as HTMLButtonElement | null;
const drawSet = document.getElementById('draw-set');
/** The pencil opens out into the full tool row (and folds back), from its middle. */
function toolsReveal(open: boolean) {
  if (!drawSet) return;
  gsap.killTweensOf(drawSet);
  if (open) gsap.fromTo(drawSet, { clipPath: 'inset(0% 50% 0% 50%)', opacity: 0.4 }, { clipPath: 'inset(0% 0% 0% 0%)', opacity: 1, duration: T(0.5), ease: 'power3.out', clearProps: 'clipPath,opacity' });
}
/** Home -> draw: the stamps fly to the side (the first one leads), the pencil opens out into the tools. */
async function enterDraw() {
  if (busy || state !== 'nav') return;
  busy = true;
  endIntro();
  stage.dataset.moving = '';
  const stamps = [...stampEls.values()];
  gsap.killTweensOf(stamps);
  stamps.forEach((el) => { const sid = el.dataset.id as SectionId, o = offsetOf(sid); gsap.set(el, { x: o.x, y: o.y, rotation: tilt[sid], scale: 1 }); });
  const from = Flip.getState(stamps);
  state = 'draw';
  stage.dataset.state = 'draw';
  drawOpen?.setAttribute('aria-expanded', 'true');
  layoutDraw();
  toolsReveal(true);
  document.getElementById('tool-pencil')?.focus({ preventScroll: true });
  await Flip.from(from, { duration: T(0.8), ease: 'power3.inOut', stagger: lead(stamps[0]), absolute: false });
  done();
}
/** Draw -> home: the tools fold back into the pencil and the stamps fly home. The drawing stays on the paper. */
async function leaveDraw() {
  if (busy || state !== 'draw') return;
  busy = true;
  stage.dataset.moving = '';
  const stamps = [...stampEls.values()];
  const from = Flip.getState(stamps);
  state = 'nav';
  stage.dataset.state = 'nav';
  drawOpen?.setAttribute('aria-expanded', 'false');
  layoutNav();
  drawOpen?.focus({ preventScroll: true });
  await Flip.from(from, { duration: T(0.8), ease: 'power2.inOut', stagger: lead(stamps[0]), absolute: false });
  done();
}

/* ---------- the dark title block during transitions ---------- */
/** A plain stand-in for the dark title block (the left column on wide screens, the band under the stamp row on
    narrow ones), measured from the page's own heading block. It wipes in or out by itself while the stamps travel,
    so they always land in, or leave from, a dark column. */
function columnCurtain() {
  const head = contentEl.querySelector<HTMLElement>('.panel-head');
  if (!head) return null;
  const r = head.getBoundingClientRect(), box = contentEl.getBoundingClientRect(), s = stage.getBoundingClientRect();
  const top = Math.max(r.top, box.top), bottom = Math.min(r.bottom, box.bottom); // only the part in view
  if (bottom <= top) return null;
  const el = document.createElement('div');
  el.className = 'column-curtain';
  Object.assign(el.style, { left: `${r.left - s.left}px`, top: `${top - s.top}px`, width: `${r.width}px`, height: `${bottom - top}px`, background: getComputedStyle(head).backgroundColor });
  stage.insertBefore(el, contentEl); // under the page and the stamps
  return el;
}
const OPEN = 'inset(0% 0% 0% 0%)';
/** Wide screens: the column wipes from the left edge. Narrow: the band wipes down from the stamp row. */
const shut = () => (isSplit() ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 100% 0%)');
/** Flip stagger: the clicked stamp moves first, the rest follow it. */
const lead = (first: HTMLElement) => (i: number, el: Element) => (reduce || el === first ? 0 : 0.06 + i * 0.03);

/* ---------- content ---------- */
function renderContent(id: SectionId) {
  const s = byId(id);
  contentEl.hidden = false;
  contentEl.innerHTML = `<div class="panel"><header class="panel-head"><h1 tabindex="-1">${s.label}</h1></header><div class="panel-body">${s.html}</div></div>`;
  contentEl.scrollTop = 0;
  document.title = `${s.label} · ${SITE.name}`;
  stopFilmStrip();
  if (id === 'photography') startFilmStrip();
  stopLetter?.(); stopLetter = null;
  if (id === 'about') stopLetter = initLetter(contentEl);
}
let stopLetter: (() => void) | null = null;
/* ---------- photography film strip: highlights the roll in view, advances the film as you scroll, jumps to a roll on tap ---------- */
let stopStrip: (() => void) | null = null;
function stopFilmStrip() { stopStrip?.(); stopStrip = null; }
function startFilmStrip() {
  const strip = contentEl.querySelector<HTMLElement>('.filmstrip');
  if (!strip) return;
  const track = strip.querySelector<HTMLElement>('.fs-track')!;
  const frames = [...strip.querySelectorAll<HTMLAnchorElement>('.fs-frame')];
  const rolls = frames.map((f) => contentEl.querySelector<HTMLElement>('#' + f.dataset.roll));
  let cur = -1, raf = 0, last = contentEl.scrollTop, lock = -1;
  const timers: number[] = [];
  const unlock = () => { lock = -1; timers.splice(0).forEach(clearTimeout); };
  const center = (i: number, smooth: boolean) => {
    const f = frames[i];
    if (!f || track.scrollWidth <= track.clientWidth) return;
    track.scrollTo({ left: f.offsetLeft - (track.clientWidth - f.offsetWidth) / 2, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  };
  const set = (i: number, smooth = true) => {
    if (i === cur) return;
    cur = i;
    frames.forEach((f, k) => { if (k === i) f.setAttribute('aria-current', 'true'); else f.removeAttribute('aria-current'); });
    center(i, smooth);
  };
  const update = () => {
    raf = 0;
    const top = contentEl.getBoundingClientRect().top;
    const line = top + contentEl.clientHeight * 0.4;
    let i = 0;
    rolls.forEach((r, k) => { if (r && r.getBoundingClientRect().top <= line) i = k; });
    // At the very bottom the last roll wins even if it is short.
    if (contentEl.scrollTop + contentEl.clientHeight >= contentEl.scrollHeight - 4) i = rolls.length - 1;
    if (lock >= 0) i = lock;
    set(i);
    // Film advance: the sprocket holes crawl along with the scroll, and the strip leans slightly in the direction of travel.
    const y = contentEl.scrollTop;
    strip.style.setProperty('--adv', `${(-y * 0.6).toFixed(1)}px`);
    strip.dataset.dir = y > last + 1 ? 'down' : y < last - 1 ? 'up' : strip.dataset.dir || '';
    last = y;
  };
  const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
  const onClick = (e: Event) => {
    const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('.fs-frame');
    if (!a) return;
    e.preventDefault();
    const i = frames.indexOf(a);
    set(i);
    strip.classList.remove('click');
    void strip.offsetWidth;
    strip.classList.add('click');
    // Lazy images above the target change its position as they load, so jump, then re-align a few times unless the reader takes over.
    unlock();
    lock = i;
    const go = () => rolls[i]?.scrollIntoView({ behavior: 'auto', block: 'start' });
    go();
    [250, 700, 1500].forEach((ms) => timers.push(window.setTimeout(go, ms)));
    timers.push(window.setTimeout(unlock, 1600));
    rolls[i]?.querySelector<HTMLElement>('h2')?.setAttribute('tabindex', '-1');
    rolls[i]?.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  };
  const takeOver = () => unlock();
  contentEl.addEventListener('wheel', takeOver, { passive: true });
  contentEl.addEventListener('touchstart', takeOver, { passive: true });
  contentEl.addEventListener('keydown', takeOver);
  contentEl.addEventListener('scroll', onScroll, { passive: true });
  strip.addEventListener('click', onClick);
  window.addEventListener('resize', onScroll);
  update();
  center(Math.max(cur, 0), false);
  stopStrip = () => {
    unlock();
    contentEl.removeEventListener('wheel', takeOver);
    contentEl.removeEventListener('touchstart', takeOver);
    contentEl.removeEventListener('keydown', takeOver);
    contentEl.removeEventListener('scroll', onScroll);
    strip.removeEventListener('click', onClick);
    window.removeEventListener('resize', onScroll);
    if (raf) cancelAnimationFrame(raf);
  };
}
const focusHeading = () => contentEl.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });

/* ---------- state transitions ---------- */
function setPath(path: string, mode: 'push' | 'replace' = 'push', state: unknown = null) {
  if (location.pathname + location.hash !== path) history[mode === 'push' ? 'pushState' : 'replaceState'](state, '', path);
}

async function select(id: SectionId) {
  if (busy || id === active) return;
  setPath(routePath(id));
  if (state === 'page') await pageSwap(id);
  else await navToPage(id);
}


/** Home -> section page: the dark column wipes in, the clicked stamp leads the others into it,
    then the page fades up. Labels and dimming wait until the stamps land (CSS, while data-moving is set). */
async function navToPage(id: SectionId) {
  busy = true;
  endIntro();
  stage.dataset.moving = '';
  const stamps = [...stampEls.values()];
  gsap.killTweensOf(stamps);
  if (state === 'nav') stamps.forEach((el) => { const sid = el.dataset.id as SectionId, o = offsetOf(sid); gsap.set(el, { x: o.x, y: o.y, rotation: tilt[sid], scale: 1 }); });
  else gsap.set(stamps, { x: 0, y: 0, scale: 1 }); // from draw mode: straight from their spots at the side
  drawOpen?.setAttribute('aria-expanded', 'false');
  active = id;
  order = SECTIONS.map((s) => s.id); // all five stamps stay, in fixed slots
  const from = Flip.getState(stamps);
  state = 'page';
  stage.dataset.state = 'page'; // the footer leaves and the stage fills the screen before the column is laid out
  // Put the (still invisible) page in first: the stamp column is sized from where its heading sits.
  gsap.set(contentEl, { opacity: 0 });
  renderContent(id);
  layoutMini();
  focusHeading();
  homeBtn.hidden = false;
  const curtain = columnCurtain();
  const tl = gsap.timeline();
  if (curtain) tl.fromTo(curtain, { clipPath: shut() }, { clipPath: OPEN, duration: T(0.5), ease: 'power3.out' }, 0);
  tl.add(Flip.from(from, { duration: T(0.8), ease: 'power3.inOut', stagger: lead(stampEls.get(id)!), absolute: false }), 0);
  tl.to(contentEl, { opacity: 1, duration: T(0.5), ease: 'power2.out' }, T(0.45));
  tl.from(contentEl.querySelector('.panel-body'), { y: 18, duration: T(0.8), ease: 'power3.out', clearProps: 'transform' }, T(0.45));
  tl.fromTo(homeBtn, { opacity: 0 }, { opacity: 1, duration: T(0.5) }, T(0.5));
  await tl;
  curtain?.remove();
  done();
}

async function pageSwap(id: SectionId) {
  busy = true;
  const prev = active as SectionId;
  active = id;
  // Stamps never move: the new one lights up (CSS). Only the page body swaps, the dark column stays.
  stampEls.get(prev)!.removeAttribute('aria-current');
  stampEls.get(id)!.setAttribute('aria-current', 'page');
  await gsap.to(contentEl.querySelector('.panel-body'), { opacity: 0, duration: T(0.2) });
  renderContent(id);
  gsap.fromTo(contentEl.querySelector('.panel-body'), { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: T(0.6), ease: 'power3.out', clearProps: 'transform' });
  focusHeading();
  done();
}

/** Section page -> home, the same move in reverse: the page clears, then the column wipes away as the stamps fly home. */
async function goHome() {
  if (busy || state !== 'page') return;
  busy = true;
  stage.dataset.moving = '';
  gsap.to(homeBtn, { opacity: 0, duration: T(0.3), onComplete: () => { homeBtn.hidden = true; } });
  await gsap.to([contentEl.querySelector('.panel-head h1'), contentEl.querySelector('.panel-body')], { opacity: 0, duration: T(0.2) });
  const curtain = columnCurtain(); // measured while the page is still laid out
  contentEl.hidden = true;
  stopFilmStrip();
  const activeEl = stampEls.get(active as SectionId)!;
  active = null;
  state = 'nav';
  stage.dataset.state = 'nav';
  const stamps = [...stampEls.values()];
  const from = Flip.getState(stamps);
  layoutNav();
  activeEl.focus({ preventScroll: true });
  document.title = HOME_TITLE;
  setPath(routePath(null));
  const tl = gsap.timeline();
  tl.add(Flip.from(from, { duration: T(0.8), ease: 'power2.inOut', stagger: lead(activeEl), absolute: false }), 0);
  if (curtain) tl.fromTo(curtain, { clipPath: OPEN }, { clipPath: shut(), duration: T(0.55), ease: 'power2.inOut' }, T(0.05));
  await tl;
  curtain?.remove();
  done();
}

/* ---------- entrances ---------- */
function fanIn() {
  const W = stage.clientWidth, stamps = [...stampEls.values()];
  if (!reduce) gsap.set(stamps, { pointerEvents: 'none' });
  intro = gsap.timeline({ onComplete: () => { intro = null; if (!disposed && state === 'nav') gsap.set(stamps, { pointerEvents: 'auto' }); } });
  SECTIONS.forEach((s, i) => {
    const el = stampEls.get(s.id)!;
    const side = i % 2 === 0 ? -1 : 1;
    if (reduce) { intro!.fromTo(el, { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0); return; }
    intro!.fromTo(el,
      { x: side * W * 0.9, y: gsap.utils.random(-120, 120), rotation: tilt[s.id] + side * gsap.utils.random(25, 60), opacity: 0 },
      { x: offsetOf(s.id).x, y: offsetOf(s.id).y, rotation: tilt[s.id], opacity: 1, duration: T(1.4), ease: 'power3.out' }, i * 0.08);
  });
}

/* ---------- routing ---------- */
/** Real URLs: /projects/ for a section, /projects/gearbook/ for one open project. */
/** Earlier section URLs (and the old Crafts stamp) now live under Work. */
const LEGACY: Record<string, string> = { websites: 'work', projects: 'work', crafts: 'work' };
/** Slugs renamed to match project names; old links keep working. */
const SLUG_ALIAS: Record<string, string> = { 'the-gvc-team': 'gvc-team', 'trimble-business-systems': 'trimble', 'pictorial-symbols-library': 'pictorial-symbols', 'client-portfolio-site': 'client-portfolio' };
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
const routePath = (id: SectionId | null, slug?: string | null) => `${BASE}/${id ? id + '/' : ''}${id && slug ? slug + '/' : ''}`;
/** Old links used #/projects/gearbook; rewrite them to the real URL without adding a history entry. */
function migrateHash() {
  const m = location.hash.match(/^#\/([a-z]+)(?:\/([a-z0-9-]+))?\/?$/);
  if (m && (LEGACY[m[1]] || SECTIONS.some((s) => s.id === m[1]))) history.replaceState(history.state, '', routePath(LEGACY[m[1]] as SectionId || m[1] as SectionId, SLUG_ALIAS[m[2]] || m[2]));
  else if (location.hash.startsWith('#/')) history.replaceState(history.state, '', routePath(null));
}
function parseRoute(): { id: SectionId | null; slug: string | null } {
  migrateHash();
  const path = location.pathname.slice(BASE.length);
  const m = path.match(/^\/([a-z]+)(?:\/([a-z0-9-]+))?\/?$/);
  const id = (LEGACY[m?.[1] || ''] || m?.[1]) as SectionId | undefined;
  return id && SECTIONS.some((s) => s.id === id) ? { id, slug: (m![2] && SLUG_ALIAS[m![2]]) || m![2] || null } : { id: null, slug: null };
}
function enterInstant(id: SectionId | null, slug: string | null = null) {
  delete stage.dataset.detailOpen; // a leftover open project would keep the stamps hidden (blank page)
  contentEl.querySelectorAll<HTMLElement>('.detail').forEach((d) => { d.hidden = true; });
  setModal(false);
  endIntro();
  gsap.killTweensOf([...stampEls.values(), contentEl]);
  stampEls.forEach((el) => { gsap.set(el, { pointerEvents: 'auto', opacity: 1 }); el.removeAttribute('tabindex'); });
  if (id) {
    state = 'page';
    active = id;
    order = SECTIONS.map((s) => s.id);
    stage.dataset.state = 'page';
    renderContent(id); // before layoutMini: the stamp column is sized from where the page heading sits
    gsap.set(contentEl, { opacity: 1 });
    layoutMini();
    homeBtn.hidden = false;
    gsap.set(homeBtn, { opacity: 1 });
    if (slug) syncDetail(slug);
  } else {
    state = 'nav';
    active = null;
    stage.dataset.state = 'nav';
    drawOpen?.setAttribute('aria-expanded', 'false');
    layoutNav();
    contentEl.hidden = true;
    stopFilmStrip();
    homeBtn.hidden = true;
    document.title = HOME_TITLE;
  }
  busy = false;
}

/* ---------- footer ---------- */
function buildFooter() {
  $('email').textContent = SITE.email;
  ($('email') as HTMLAnchorElement).href = `mailto:${SITE.email}`;
  const clock = $<HTMLTimeElement>('clock');
  const fmt = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' /* visitor's local time */ });
  const tick = () => { const d = new Date(); clock.textContent = fmt.format(d); clock.dateTime = d.toISOString(); };
  tick();
  clockTimer = window.setInterval(tick, 15000);
}

/* ---------- boot ---------- */
buildStamps();
buildFooter();
mountLogo();
const onHome = () => goHome();
const onHash = () => {
  if (busy) return; // done() re-syncs when a transition ends
  const { id, slug } = parseRoute();
  if (!id && location.pathname.slice(BASE.length).replace(/\/$/, '')) history.replaceState(null, '', routePath(null));
  if (id === active) { if (id) syncDetail(slug); return; }
  enterInstant(id, slug);
};
let resizeRaf = 0;
// Re-lay out every frame while the window changes size so the stamps track it live.
const onResize = () => {
  if (resizeRaf) return;
  resizeRaf = requestAnimationFrame(() => {
    resizeRaf = 0;
    if (busy) return; // done() re-syncs when the transition ends
    if (state === 'nav') layoutNav();
    else if (state === 'page') layoutMini();
    else if (state === 'draw') layoutDraw();
  });
};
const openDetail = () => contentEl.querySelector<HTMLElement>('.detail:not([hidden])');
const footerEl = document.querySelector<HTMLElement>('.footer');
/** While a project is open everything behind it is inert: Tab stays inside the dialog and screen readers skip the page. */
function setModal(on: boolean) {
  const behind: (HTMLElement | null)[] = [stampsEl, homeBtn, footerEl, ...contentEl.querySelectorAll<HTMLElement>('.panel-head, .panel-body > :not(.detail)')];
  behind.forEach((e) => { if (e) e.inert = on; });
}
const sectionTitle = () => (active ? `${byId(active).label} · ${SITE.name}` : HOME_TITLE);
const detailHash = (d: HTMLElement) => routePath(active, d.id.slice(2));
const hideDetail = () => {
  const d = openDetail();
  if (!d) return false;
  d.hidden = true;
  setModal(false);
  delete stage.dataset.detailOpen;
  document.title = sectionTitle();
  const opener = contentEl.querySelector<HTMLElement>(`[data-detail="${d.id}"]`);
  opener?.focus({ preventScroll: true });
  return true;
};
const showDetail = (d: HTMLElement) => {
  // a transform on the page body would pin the fixed overlay to the body instead of the screen
  const body = contentEl.querySelector('.panel-body');
  if (body) { gsap.killTweensOf(body, 'y'); gsap.set(body, { clearProps: 'transform' }); }
  d.hidden = false;
  setModal(true);
  stage.dataset.detailOpen = '1';
  document.title = `${d.getAttribute('aria-label')} · ${sectionTitle()}`;
  d.scrollTop = 0;
  gsap.fromTo(d, { opacity: 0 }, { opacity: 1, duration: T(0.35) });
  d.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
};
/** Make the open project match a URL slug (null = none). */
function syncDetail(slug: string | null) {
  const cur = openDetail();
  const d = slug ? contentEl.querySelector<HTMLElement>(`#${CSS.escape('d-' + slug)}`) : null;
  if (d === cur) return;
  if (cur) hideDetail();
  if (d) showDetail(d);
}
// Each open project is its own history entry and its own URL (/projects/gearbook/), so back closes it and it can be shared.
const closeDetail = () => {
  if (!openDetail()) return false;
  if (history.state && history.state.detail) history.back();
  else { hideDetail(); if (active) history.replaceState(null, '', routePath(active)); }
  return true;
};
const onPop = () => {
  if (state !== 'page' || busy) return;
  const r = parseRoute();
  if (r.id === active) syncDetail(r.slug);
};
let filterTl: gsap.core.Timeline | null = null;
const onContentClick = (e: MouseEvent) => {
  const t = e.target as HTMLElement;
  const chip = t.closest<HTMLElement>('[data-filter]');
  if (chip) {
    const tag = chip.dataset.filter || '';
    contentEl.querySelectorAll<HTMLElement>('.filter').forEach((b) => b.setAttribute('aria-pressed', String(b === chip)));
    const cards = [...contentEl.querySelectorAll<HTMLElement>('.cards .card')];
    const grid = contentEl.querySelector<HTMLElement>('.cards');
    const show = (c: HTMLElement) => !tag || (c.dataset.tags || c.dataset.tag || '').split('|').includes(tag);
    if (reduce || !grid) { cards.forEach((c) => { c.hidden = !show(c); }); return; }
    // 1) cards that go fade out, 2) the rest glide into their new spots, 3) cards that come back fade in.
    filterTl?.kill(); gsap.killTweensOf(cards);
    grid.classList.add('filtering');
    const leaving = cards.filter((c) => !c.hidden && !show(c));
    const entering = cards.filter((c) => c.hidden && show(c));
    // 'filtering' stays on so the CSS card-rise never replays over the cards.
    const finish = () => { gsap.set(cards, { clearProps: 'opacity,transform' }); };
    filterTl = gsap.timeline({ onComplete: finish, onInterrupt: finish });
    filterTl.to(leaving, { opacity: 0, scale: 0.96, duration: 0.2, ease: 'power2.out' });
    filterTl.add(() => {
      const fs = Flip.getState(cards.filter((c) => !c.hidden && show(c)));
      leaving.forEach((c) => { c.hidden = true; });
      entering.forEach((c) => { c.hidden = false; gsap.set(c, { opacity: 0, y: 16 }); });
      gsap.set(cards, { clearProps: 'scale' });
      Flip.from(fs, { duration: 0.7, ease: 'power3.inOut', absolute: false });
      gsap.to(entering, { opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' });
    });
    filterTl.to({}, { duration: 1 });
    return;
  }
  const card = t.closest<HTMLElement>('[data-detail]');
  if (card) {
    const d = contentEl.querySelector<HTMLElement>(`#${CSS.escape(card.dataset.detail!)}`);
    if (d) { history.pushState({ detail: d.id }, '', detailHash(d)); showDetail(d); }
    return;
  }
  const step = t.closest<HTMLElement>('[data-step]');
  if (step) {
    const d = contentEl.querySelector<HTMLElement>(`#${CSS.escape(step.dataset.step!)}`);
    // replace (not push) the history entry so back still closes the project
    if (d) { history.replaceState({ detail: d.id }, '', detailHash(d)); hideDetail(); showDetail(d); }
    return;
  }
  if (t.closest('[data-close]')) closeDetail();
};
const onKey = (e: KeyboardEvent) => {
  if (e.key !== 'Escape') return;
  if (state === 'page' && !closeDetail()) goHome();
  else if (state === 'draw') leaveDraw();
};
const onDrawOpen = () => enterDraw();
const onDrawClose = () => leaveDraw();
const onImgDone = (e: Event) => { if (e.target instanceof HTMLImageElement) e.target.closest('.gimg, .card-img')?.classList.add('ld'); };
contentEl.addEventListener('load', onImgDone, true);
contentEl.addEventListener('error', onImgDone, true);
contentEl.addEventListener('click', onContentClick);
homeBtn.addEventListener('click', onHome);
drawOpen?.addEventListener('click', onDrawOpen);
drawClose?.addEventListener('click', onDrawClose);
window.addEventListener('hashchange', onHash);
window.addEventListener('popstate', onPop);
window.addEventListener('resize', onResize);
document.addEventListener('keydown', onKey);
// Web fonts change the headline's and the page title's height, which both layouts measure: lay out again once they load.
document.fonts?.ready.then(() => { if (!disposed) onResize(); });

{
  const route = parseRoute();
  if (route.id) enterInstant(route.id, route.slug);
  else { enterInstant(null); fanIn(); }
  // The page is laid out for its URL: let it show, with transitions back on from the next frame (see html[data-boot] in globals.css).
  void document.body.offsetWidth;
  requestAnimationFrame(() => { delete document.documentElement.dataset.boot; });
}

return () => {
  cancelAnimationFrame(resizeRaf);
  clearInterval(clockTimer);
  homeBtn.removeEventListener('click', onHome);
  drawOpen?.removeEventListener('click', onDrawOpen);
  drawClose?.removeEventListener('click', onDrawClose);
  window.removeEventListener('hashchange', onHash);
  window.removeEventListener('popstate', onPop);
  window.removeEventListener('resize', onResize);
  document.removeEventListener('keydown', onKey);
  contentEl.removeEventListener('click', onContentClick);
  contentEl.removeEventListener('load', onImgDone, true);
  contentEl.removeEventListener('error', onImgDone, true);
  disposed = true;
  endIntro();
  dragging = false; justDragged = false;
  gsap.killTweensOf([...stampEls.values(), contentEl, homeBtn]);
  stage.querySelectorAll('.column-curtain').forEach((e) => e.remove());
  stampsEl.replaceChildren();
  bleedLayer.replaceChildren();
  document.title = HOME_TITLE;
};
}
