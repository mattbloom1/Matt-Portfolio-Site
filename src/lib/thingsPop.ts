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
  let bag: number[] = [];
  const next = () => {
    if (!bag.length) { bag = PHOTOS.map((_, i) => i); for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } }
    return bag.pop() as number;
  };
  let warmed = false;
  const warm = () => { if (warmed) return; warmed = true; PHOTOS.forEach(([src]) => { const i = new Image(); i.decoding = 'async'; i.src = BASE + src; }); };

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
    const w = Math.round((phone ? rand(96, 126) : rand(150, 210)) * (ratio < 1.2 ? 0.85 : 1));
    side = -side; // alternate sides so they spread out, by a random amount
    const reach = phone ? W * 0.34 : Math.min(320, W * 0.22);
    const cx = r.left + r.width / 2 + side * rand(0.1, 1) * reach;
    const x = Math.max(8, Math.min(W - w - 8, cx - w / 2));
    // Below the whole tagline, so the photos never cover its second line.
    const line = word!.closest('.tagline')?.getBoundingClientRect().bottom ?? r.bottom;
    const y = line + (phone ? rand(8, 56) : rand(12, 90));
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
      else gsap.fromTo(el, { y: y + 16, rotation: rot - side * 8 }, { y, rotation: rot, opacity: 1, scale: 1, duration: rand(0.45, 0.65), ease: 'back.out(1.8)' });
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
  // Mouse users: fetch the few small images once the page is idle, so the first hover is instant.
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
