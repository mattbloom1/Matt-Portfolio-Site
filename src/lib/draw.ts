/** Charcoal-pencil drawing on the paper. Pointer events are read from the document so links, buttons and text keep working. */
export function initDrawing(canvas: HTMLCanvasElement, sendBtn: HTMLButtonElement): () => void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const c = ctx;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  let erasing = false;
  let tool: 'pencil' | 'eraser' = 'pencil';
  const pencilBtn = document.getElementById('tool-pencil');
  const eraserBtn = document.getElementById('tool-eraser');
  const setTool = (t: 'pencil' | 'eraser') => {
    tool = t;
    pencilBtn?.classList.toggle('on', t === 'pencil'); pencilBtn?.setAttribute('aria-pressed', String(t === 'pencil'));
    eraserBtn?.classList.toggle('on', t === 'eraser'); eraserBtn?.setAttribute('aria-pressed', String(t === 'eraser'));
    canvas.dataset.tool = t;
  };
  const pickPencil = () => setTool('pencil');
  const pickEraser = () => setTool('eraser');
  pencilBtn?.addEventListener('click', pickPencil);
  eraserBtn?.addEventListener('click', pickEraser);
  setTool('pencil');

  // Phones and touch screens show the tools as a panel on the right edge that folds down to a pencil tab.
  const toolsPanel = document.getElementById('foot-tools');
  const toggleBtn = document.getElementById('tools-toggle');
  const FOLD_KEY = 'drawToolsFolded';
  const setFolded = (on: boolean) => {
    toolsPanel?.toggleAttribute('data-folded', on);
    toggleBtn?.setAttribute('aria-expanded', String(!on));
    const label = on ? 'Show drawing tools' : 'Hide drawing tools';
    toggleBtn?.setAttribute('aria-label', label);
    toggleBtn?.setAttribute('title', label);
  };
  // Folded to a small tab until someone opens it, so on a phone the stamps aren't covered; their choice is remembered.
  let folded = true;
  try { folded = localStorage.getItem(FOLD_KEY) !== '0'; } catch { /* private mode */ }
  setFolded(folded);
  const onToggle = () => {
    folded = !folded;
    setFolded(folded);
    try { localStorage.setItem(FOLD_KEY, folded ? '1' : '0'); } catch { /* private mode: lasts for the visit */ }
  };
  toggleBtn?.addEventListener('click', onToggle);
  let cooldownUntil = 0;

  function size() {
    const w = window.innerWidth, h = window.innerHeight;
    if (canvas.width === Math.round(w * dpr) && canvas.height === Math.round(h * dpr)) return;
    const old = document.createElement('canvas');
    old.width = canvas.width; old.height = canvas.height;
    old.getContext('2d')!.drawImage(canvas, 0, 0);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.drawImage(old, 0, 0, old.width / dpr, old.height / dpr);
  }
  size();

  function erase(x: number, y: number) {
    c.save();
    c.globalCompositeOperation = 'destination-out';
    c.fillStyle = 'rgba(0,0,0,.9)';
    c.beginPath(); c.arc(x, y, 16, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
  /** One charcoal "dab": a faint soft core plus scattered grain specks. */
  function dab(x: number, y: number, r: number, pressure: number) {
    c.fillStyle = `rgba(38,36,34,${0.035 * pressure})`;
    c.beginPath(); c.arc(x, y, r * 0.8, 0, Math.PI * 2); c.fill();
    const n = Math.round(14 + r * 4);
    for (let i = 0; i < n; i++) {
      const a = (0.08 + Math.random() * 0.45) * pressure;
      const s = 0.5 + Math.random() * 1.3;
      c.fillStyle = `rgba(${28 + Math.random() * 16 | 0},${26 + Math.random() * 14 | 0},${24 + Math.random() * 12 | 0},${a})`;
      c.fillRect(x + gauss() * r * 1.3, y + gauss() * r * 1.3, s, s * (0.6 + Math.random() * 0.8));
    }
  }

  const undoStack: ImageData[] = [];
  const snapshot = () => { try { undoStack.push(c.getImageData(0, 0, canvas.width, canvas.height)); if (undoStack.length > 12) undoStack.shift(); } catch { /* ignore */ } };
  const undo = () => {
    const prev = undoStack.pop();
    if (!prev) return; // nothing left to undo: keep what is there
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height);
    if (prev.width === canvas.width && prev.height === canvas.height) c.putImageData(prev, 0, 0);
    else c.drawImage(toCanvas(prev), 0, 0, canvas.width, canvas.height); // the window was resized since: scale it to fit
    c.restore();
  };
  const toCanvas = (d: ImageData) => { const t = document.createElement('canvas'); t.width = d.width; t.height = d.height; t.getContext('2d')!.putImageData(d, 0, 0); return t; };
  /** Ctrl+Z / Cmd+Z undoes the last stroke, unless someone is typing in a field. */
  const onKeyUndo = (e: KeyboardEvent) => {
    if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z') return;
    const t = e.target as HTMLElement | null;
    if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (!undoStack.length) return; // leave the browser's own undo alone when there's no drawing to undo
    e.preventDefault();
    undo();
  };
  const reset = () => {
    if (isBlank()) return;
    snapshot();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.restore();
  };
  const undoBtn = document.getElementById('tool-undo');
  const resetBtn = document.getElementById('tool-reset');
  undoBtn?.addEventListener('click', undo);
  resetBtn?.addEventListener('click', reset);

  let last: { x: number; y: number; t: number; w: number } | null = null;
  let id = -1;
  const stageOnly = (t: EventTarget | null) => {
    if (!(t instanceof HTMLElement)) return false;
    return t === canvas || t === document.body || t === document.documentElement
      || ['stage', 'stamps', 'content', 'bg'].includes(t.id) || t.classList.contains('panel') || t.classList.contains('bleed-layer');
  };
  function segment(x: number, y: number, t: number, p: number) {
    if (!last) return;
    const dx = x - last.x, dy = y - last.y, d = Math.hypot(dx, dy);
    const speed = d / Math.max(t - last.t, 1);
    const target = Math.max(3.2, 7 - speed * 2) * (0.7 + p * 0.6);
    const step = erasing ? 6 : 1.2;
    const n = Math.max(1, Math.ceil(d / step));
    for (let i = 1; i <= n; i++) {
      const k = i / n;
      if (erasing) { erase(last.x + dx * k, last.y + dy * k); continue; }
      last.w += (target - last.w) * 0.08;
      dab(last.x + dx * k, last.y + dy * k, last.w, 0.6 + p * 0.6);
    }
    last.x = x; last.y = y; last.t = t;
  }
  const isBlank = () => {
    const d = c.getImageData(0, 0, canvas.width, canvas.height).data;
    for (let i = 3; i < d.length; i += 4) if (d[i] > 8) return false;
    return true;
  };
  const bubble = document.getElementById('send-bubble');
  const DEFAULT_MSG = 'Send doodle to Matt';
  let typer = 0;
  /** Typewriter-style text in the speech bubble. */
  function typeInto(text: string) {
    if (!bubble) return;
    window.clearInterval(typer);
    bubble.textContent = '';
    let i = 0;
    typer = window.setInterval(() => { bubble.textContent = text.slice(0, ++i); if (i >= text.length) window.clearInterval(typer); }, 28);
  }
  let hold = 0;
  const flash = (t: string, ms = 2500) => {
    bubble?.parentElement?.classList.add('show');
    typeInto(t);
    window.clearTimeout(hold);
    hold = window.setTimeout(() => { hold = 0; bubble?.parentElement?.classList.remove('show'); sendBtn.disabled = Date.now() < cooldownUntil; }, ms);
  };
  const onEnter = () => { if (hold) return; typeInto(DEFAULT_MSG); };
  sendBtn.addEventListener('mouseenter', onEnter);
  sendBtn.addEventListener('focus', onEnter);
  /** Flatten onto paper, downscale, and POST to the serverless mailer. */
  async function send() {
    if (sendBtn.disabled) return;
    if (isBlank()) { flash('draw something first'); return; }
    sendBtn.disabled = true; flash('sending\u2026', 60000);
    try {
      const out = document.createElement('canvas');
      const scale = Math.min(1, 1400 / canvas.width);
      out.width = Math.round(canvas.width * scale); out.height = Math.round(canvas.height * scale);
      const o = out.getContext('2d')!;
      o.fillStyle = '#ece9e2'; o.fillRect(0, 0, out.width, out.height);
      o.drawImage(canvas, 0, 0, out.width, out.height);
      const res = await fetch('/api/doodle', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: out.toDataURL('image/jpeg', 0.85), website: '' }),
      });
      if (!res.ok) throw new Error(String(res.status));
      cooldownUntil = Date.now() + 30000;
      flash('sent, thank you!');
    } catch {
      flash("couldn't send, try again");
    }
  }

  const down = (e: PointerEvent) => {
    if ((e.button !== 0 && e.button !== 2) || id !== -1 || !stageOnly(e.target)) return;
    if (document.getElementById('stage')?.dataset.state === 'page' && e.pointerType === 'touch') return; // let touch scroll content
    erasing = e.button === 2 || tool === 'eraser';
    snapshot(); // only for a real stroke, so a scroll doesn't add an empty undo step
    e.preventDefault();
    id = e.pointerId;
    last = { x: e.clientX, y: e.clientY, t: e.timeStamp, w: 5 };
    const p = e.pressure || 0.5;
    if (erasing) erase(e.clientX, e.clientY);
    else dab(e.clientX, e.clientY, 5, 0.6 + p * 0.6);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    const evs = e.getCoalescedEvents?.() ?? [e];
    for (const ev of evs) segment(ev.clientX, ev.clientY, ev.timeStamp, ev.pressure || 0.5);
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = -1; last = null;
  };
  const ctxMenu = (e: Event) => { if (stageOnly(e.target)) e.preventDefault(); };

  document.addEventListener('pointerdown', down);
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  window.addEventListener('resize', size);
  document.addEventListener('contextmenu', ctxMenu);
  document.addEventListener('keydown', onKeyUndo);
  sendBtn.addEventListener('click', send);
  return () => {
    document.removeEventListener('pointerdown', down);
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', up);
    window.removeEventListener('resize', size);
    document.removeEventListener('contextmenu', ctxMenu);
    document.removeEventListener('keydown', onKeyUndo);
    sendBtn.removeEventListener('click', send);
    pencilBtn?.removeEventListener('click', pickPencil);
    eraserBtn?.removeEventListener('click', pickEraser);
    undoBtn?.removeEventListener('click', undo);
    resetBtn?.removeEventListener('click', reset);
    toggleBtn?.removeEventListener('click', onToggle);
    sendBtn.removeEventListener('mouseenter', onEnter);
    sendBtn.removeEventListener('focus', onEnter);
  };
}
