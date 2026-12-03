import { gsap } from 'gsap';

/**
 * Hovering "things" in the home headline pops a few product shots up under it: each lands at its own spot, tilt and
 * moment, and a new one keeps arriving (the oldest leaving) while the pointer stays. Touch screens get a short burst on
 * a tap instead. Images are the existing small copies (or the originals where there are none), never resized here.
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';
const PHOTOS: [string, number][] = [
  ['/crafts/bloom-coffee-table/01-400.webp', 400 / 286],
  ['/crafts/skate-rings/03-400.webp', 400 / 267],
  ['/crafts/skate-rings/04-400.webp', 400 / 267],
  ['/crafts/warped-cube/01-400.webp', 1],
  ['/projects/bloc-cnc/04-400.webp', 400 / 266],
  ['/projects/climbsmart-hangboard/03-400.webp', 400 / 286],
  ['/projects/gearbook/kit/mugs.webp', 1800 / 1350],
  ['/projects/gearbook/kit/tote.webp', 1800 / 1200],
  ['/projects/topomaps/05-400.webp', 1],
  ['/projects/topomaps/07-400.webp', 1],
  ['/projects/topomaps/01-400.webp', 1],
  // print and merch mockups (full-size files: these carry fine type, so the site keeps no smaller copies)
  ['/projects/gearbook/kit/business-cards.webp', 1734 / 975],
  ['/projects/gearbook/kit/mugs-2.webp', 1800 / 1350],
  ['/projects/le-reve/kit/brochure-mockup.webp', 1800 / 1410],
  ['/projects/le-reve/kit/stationery-1.webp', 1800 / 1200],
  ['/projects/casa-avenida/kit/brochure-mockup.webp', 1346 / 1800],
  ['/projects/casa-avenida/kit/email-mockup.webp', 1800 / 1517],
  ['/projects/the-edge-delray/kit/floorplan-book-mockup.webp', 1800 / 1410],
  ['/projects/619-bradley/kit/trifold-mockup.webp', 1445 / 1800],
  ['/projects/the-gvc-team/kit/haven-ad-mockup.webp', 1800 / 903],
];

export function initThingsPop(): () => void {
  const word = document.querySelector<HTMLElement>('.tagline .things');
  const stage = document.getElementById('stage');
  if (!word || !stage) return () => {};
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const layer = document.createElement('div');
  layer.className = 'things-pop';
  layer.setAttribute('aria-hidden', 'true');
  document.body.appendChild(layer);

  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  // Shuffled order, refilled as it runs low; only the next few images are fetched ahead, never the whole pool.
  let order: number[] = [];
  const refill = () => {
    const bag = PHOTOS.map((_, i) => i);
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
    if (order.length && bag[0] === order[order.length - 1]) bag.push(bag.shift() as number); // no repeat across the seam
    order.push(...bag);
  };
  const fetched = new Set<number>();
  const ahead = (n: number) => {
    while (order.length < n + 1) refill();
    order.slice(0, n).forEach((k) => { if (fetched.has(k)) return; fetched.add(k); const i = new Image(); i.decoding = 'async'; i.src = BASE + PHOTOS[k][0]; });
  };
  const next = () => { while (order.length < 2) refill(); const k = order.shift() as number; ahead(3); return k; };
  const warm = () => ahead(5);

  const live: HTMLElement[] = [];
  let side = Math.random() < 0.5 ? -1 : 1;
  const out = (el: HTMLElement, delay = 0) => {
    const i = live.indexOf(el); if (i >= 0) live.splice(i, 1);
    gsap.killTweensOf(el);
    gsap.to(el, { opacity: 0, y: '+=18', rotation: `+=${rand(-6, 6)}`, scale: 0.92, duration: reduce ? 0.15 : 0.35, delay, ease: 'power2.in', onComplete: () => el.remove() });
  };
  const home = () => stage.dataset.state === 'nav' && !('moving' in stage.dataset);
  function pop() {
    if (!home()) return;
    const W = window.innerWidth, phone = W < 640;
    const r = word!.getBoundingClientRect();
    const [src, ratio] = PHOTOS[next()];
    const w = Math.round((phone ? rand(96, 126) : rand(150, 210)) * (ratio < 1 ? 0.8 : ratio < 1.2 ? 0.85 : 1));
    side = -side; // alternate sides so they spread out, by a random amount
    // Clustered round the word: centred within a short reach of it, landing just under the tagline (never over its second line).
    const reach = phone ? W * 0.2 : Math.min(190, W * 0.13);
    const wx = r.left + r.width / 2;
    const cx = wx + side * rand(0.05, 0.75) * reach;
    const x = Math.max(8, Math.min(W - w - 8, cx - w / 2));
    const line = word!.closest('.tagline')?.getBoundingClientRect().bottom ?? r.bottom;
    const y = line + (phone ? rand(2, 18) : rand(2, 26));
    const el = document.createElement('img');
    el.className = 'tp';
    el.alt = '';
    el.decoding = 'async';
    el.width = w; el.height = Math.round(w / ratio);
    el.src = BASE + src;
    const rot = rand(-10, 10);
    gsap.set(el, { x, y, rotation: rot, opacity: 0, scale: 0.7 });
    layer.appendChild(el);
    live.push(el);
    const show = () => {
      if (!el.isConnected) return;
      if (reduce) gsap.to(el, { opacity: 1, scale: 1, duration: 0.2 });
      // springs out of the word itself to its spot
      else gsap.fromTo(el, { x: wx - w / 2, y: r.top - el.height * 0.35, scale: 0.25, rotation: rot - side * 14 },
        { x, y, rotation: rot, opacity: 1, scale: 1, duration: rand(0.5, 0.7), ease: 'back.out(1.5)' });
    };
    el.decode().then(show, show);
    const cap = phone ? 3 : 4;
    while (live.length > cap) out(live[0]);
  }

  let timer = 0, burst: number[] = [];
  const clearTimers = () => { window.clearTimeout(timer); timer = 0; burst.forEach(clearTimeout); burst = []; };
  const loop = () => { pop(); timer = window.setTimeout(loop, rand(650, 1150)); };
  const allOut = () => { clearTimers(); [...live].forEach((el, i) => out(el, i * 0.05)); };
  const start = () => {
    if (!home()) return;
    warm();
    clearTimers();
    [0, 120, 260].forEach((ms) => burst.push(window.setTimeout(pop, ms + rand(0, 60))));
    timer = window.setTimeout(loop, 900);
  };
  const onEnter = (e: PointerEvent) => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') start(); };
  const onLeave = (e: PointerEvent) => { if (e.pointerType === 'mouse' || e.pointerType === 'pen') allOut(); };
  /** Touch: a tap gives a short burst that clears itself. */
  const onTap = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    if (!home()) return;
    warm();
    clearTimers();
    [0, 140, 300, 480].forEach((ms) => burst.push(window.setTimeout(pop, ms)));
    burst.push(window.setTimeout(allOut, 3200));
  };
  word.addEventListener('pointerenter', onEnter);
  word.addEventListener('pointerleave', onLeave);
  word.addEventListener('pointerup', onTap);
  // Leaving home (a stamp, the pencil) clears them straight away.
  const mo = new MutationObserver(() => { if (!home() && (live.length || timer)) allOut(); });
  mo.observe(stage, { attributes: true, attributeFilter: ['data-state', 'data-moving'] });
  // Mouse users: fetch the next few images once the page is idle, so the first hover is instant.
  const idle = hover ? window.setTimeout(() => ('requestIdleCallback' in window ? window.requestIdleCallback(warm) : warm()), 2500) : 0;

  return () => {
    clearTimers(); window.clearTimeout(idle); mo.disconnect();
    word.removeEventListener('pointerenter', onEnter);
    word.removeEventListener('pointerleave', onLeave);
    word.removeEventListener('pointerup', onTap);
    gsap.killTweensOf(live);
    layer.remove();
  };
}
