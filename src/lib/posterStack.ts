/**
 * Piles of poster versions on the Posters page. Closed, a pile takes one place in the grid; its button (or a tap anywhere on the
 * pile) deals the versions out into the grid, and the same button piles them up again. Open posters use the normal viewer.
 */
const MS = 520;

export function initPosterStacks(): () => void {
  if (typeof window === 'undefined') return () => {};
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');

  const toggle = (stack: HTMLElement, open: boolean) => {
    const gallery = stack.closest('.poster-gallery');
    const btn = stack.querySelector<HTMLButtonElement>('.pstack-btn');
    if (!gallery || !btn) return;
    // Everything in the grid moves when a pile opens, so note where each poster was, switch, and play the difference.
    const movers = [...gallery.querySelectorAll<HTMLElement>('.gimg, .pstack-btn')];
    movers.forEach((el) => el.getAnimations().forEach((a) => a.cancel()));
    const state = (el: HTMLElement) => {
      const m = new DOMMatrix(getComputedStyle(el).transform);
      const r = el.getBoundingClientRect(); // of the turned box: its centre is still the poster's centre
      return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: el.offsetWidth, turn: (Math.atan2(m.b, m.a) * 180) / Math.PI };
    };
    const before = movers.map(state);
    stack.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', String(open));
    (btn.querySelector('.pstack-act') as HTMLElement).textContent = open ? 'Stack them' : btn.dataset.more || '';
    stack.querySelectorAll('img').forEach((img) => { img.tabIndex = open ? 0 : -1; });
    stack.querySelectorAll<HTMLElement>(':scope > .gimg').forEach((f) => { f.inert = !open; });
    if (reduce.matches) return;
    movers.forEach((el, i) => {
      const a = before[i], b = state(el);
      const dx = a.x - b.x, dy = a.y - b.y, own = stack.contains(el);
      if (!b.w || (Math.abs(dx) < 1 && Math.abs(dy) < 1 && a.turn === b.turn)) return;
      const end = getComputedStyle(el).transform;
      el.animate(
        [{ transform: `translate(${dx}px, ${dy}px) rotate(${a.turn}deg) scale(${a.w / b.w})` }, { transform: end === 'none' ? 'none' : end }],
        { duration: MS, delay: own && open ? Math.min(i, 5) * 35 : 0, easing: 'cubic-bezier(.2, .75, .25, 1)', fill: 'backwards' },
      );
    });
  };

  // Capture: a tap on a closed pile opens the pile, before the viewer sees a tap on a poster.
  const onClick = (e: MouseEvent) => {
    const t = e.target as Element | null;
    const stack = t?.closest?.<HTMLElement>('#content .pstack');
    if (!stack) return;
    const open = stack.classList.contains('open');
    if (!open || t?.closest('.pstack-btn')) { e.preventDefault(); e.stopPropagation(); toggle(stack, !open); }
  };
  document.addEventListener('click', onClick, true);
  return () => document.removeEventListener('click', onClick, true);
}
