import { initBotId } from 'botid/client/core';
import { SITE, X_ICON } from './content';
import FLOW from './workWithMe.flow.json';

/**
 * "Work with me": a small popup for someone who wants a site, software, automation or AI setup. They pick a stamp, answer a few
 * questions one at a time (each answer picks the next one), leave a name and address, and the lot is emailed to Matt by
 * api/work-with-me.js. Every question and answer is in workWithMe.flow.json, which the mailer reads too.
 * An answer with "say" (every "Something else") opens a text box under itself, and that box has to be filled in. A question has
 * either one of those or a "text" line of its own, never both, so an answer only ever holds one piece of writing.
 * Any element with data-work-with-me opens it. Closing it keeps the answers for the rest of the visit.
 */
// The hidden bot check on the mailer. It only wraps this one request, and loads nothing until someone presses Send.
let guarded = false;
const guard = () => {
  if (guarded) return;
  guarded = true;
  initBotId({ protect: [{ path: '/api/work-with-me', method: 'POST', advancedOptions: { checkLevel: 'basic' } }] });
};

interface Option { id: string; label: string; next?: string; alone?: boolean; say?: string }
interface Question { ask: string; next: string | null; pick: 'one' | 'many' | 'none'; text?: string; options?: Option[] }
interface Path { id: string; no: string; name: string; note: string; needs: string; start: string }
interface Answer { pick: string[]; text: string }
const PATHS = FLOW.paths as Path[];
const QUESTIONS = FLOW.questions as unknown as Record<string, Question>;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
// The old engraving printed on each stamp: public/work-with-me/<path>.webp, and -s.webp for phones and the small stamps, where the lines are drawn heavier.
const ART: Record<string, [number, number]> = { site: [293, 280], software: [371, 244], automation: [297, 292], ai: [160, 332], other: [217, 170] };
const artSrc = (id: string, small: boolean) => `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/work-with-me/${id}${small ? '-s' : ''}.webp`;
const PHONE = '(max-width: 640px)';
const art = (id: string, small: boolean) => `<picture>${small ? '' : `<source media="${PHONE}" srcset="${artSrc(id, true)}">`}<img class="wwm-art" src="${artSrc(id, small)}" width="${ART[id][0]}" height="${ART[id][1]}" alt="" draggable="false"></picture>`;
/**
 * The holes along the edges of each kind of stamp: how many run across, how many run down, and their radius in px. Each is one drawing as big as the
 * stamp, which globals.css cuts out of the paper. A small repeating tile won't do: Safari rounds its size to whole pixels, so the holes drift off the
 * right and bottom edges.
 */
const EDGES: Record<string, [number, number, number]> = { card: [20, 12, 3.6], strip: [40, 6, 3.6], 'card-phone': [14, 14, 3.2], 'strip-phone': [28, 6, 3.2], small: [14, 10, 2.4], sent: [18, 12, 3] };
const edge = ([across, down, r]: [number, number, number]) => {
  const dot = (x: number, y: number) => `<circle cx="${+(100 * x).toFixed(3)}%" cy="${+(100 * y).toFixed(3)}%" r="${r}"/>`;
  const row = Array.from({ length: across + 1 }, (_, i) => dot(i / across, 0) + dot(i / across, 1));
  const side = Array.from({ length: down - 1 }, (_, i) => dot(0, (i + 1) / down) + dot(1, (i + 1) / down));
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg">${row.join('')}${side.join('')}</svg>`)}")`;
};
/** A path's stamp. With its note it's one of the five to pick from; without, the small one that stays beside the questions. */
const stamp = (p: Path, note = '') => `<span class="wwm-stamp" data-path="${p.id}"><span class="wwm-perf">${art(p.id, !note)}<span class="wwm-name">${esc(p.name)}</span>${note && `<span class="wwm-note">${esc(note).replace(/\bor .*/, '<span class="wwm-or">$&</span>')}</span>`}<span class="wwm-no">${p.no}</span></span></span>`;
const BACK_ICON = '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7.5 2L3.5 6l4 4"/></svg>';
const AGAIN_ICON = '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M2.2 4.4A4.2 4.2 0 1 1 1.8 6.6M2 1.8v2.7h2.7"/></svg>';
/** A round cancellation mark with today's date, for the stamp once the answers have gone. */
const postmark = () => {
  const d = new Date();
  const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(d).toUpperCase();
  return `<svg class="wwm-postmark" viewBox="0 0 170 96" aria-hidden="true" focusable="false"><defs><path id="wwm-arc" d="M48 81a33 33 0 1 1 .1 0"/></defs><g fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="48" cy="48" r="44"/><circle cx="48" cy="48" r="27"/><path d="M94 30q9-7 18 0t18 0 18 0 18 0M95 42q9-7 18 0t18 0 18 0 18 0M95 54q9-7 18 0t18 0 18 0 18 0M94 66q9-7 18 0t18 0 18 0 18 0"/></g><g fill="currentColor" text-anchor="middle"><text class="wwm-pm-name"><textPath href="#wwm-arc" startOffset="50%">MATTHEW BLOOMFIELD</textPath></text><text class="wwm-pm-day" x="48" y="47">${day}</text><text class="wwm-pm-day" x="48" y="60">${d.getFullYear()}</text></g></svg>`;
};

export function initWorkWithMe(): () => void {
  if (typeof window === 'undefined' || typeof HTMLDialogElement === 'undefined') return () => {};
  const dlg = document.createElement('dialog');
  dlg.className = 'wwm';
  dlg.setAttribute('aria-labelledby', 'wwm-q');
  for (const [kind, holes] of Object.entries(EDGES)) dlg.style.setProperty(`--edge-${kind}`, edge(holes));
  dlg.innerHTML = `<form class="wwm-card" novalidate>
    <div class="wwm-top"><button type="button" class="wwm-back">${BACK_ICON} Back</button><span class="wwm-count" id="wwm-count"></span><button type="button" class="wwm-close" aria-label="Close">Close ${X_ICON}</button></div>
    <div class="wwm-body"></div>
  </form>`;
  document.body.appendChild(dlg);
  const form = dlg.querySelector('form') as HTMLFormElement;
  const body = dlg.querySelector('.wwm-body') as HTMLElement;
  const backBtn = dlg.querySelector('.wwm-back') as HTMLButtonElement;
  const count = dlg.querySelector('.wwm-count') as HTMLElement;

  let path: Path | null = null;
  let answers: Record<string, Answer> = {};
  const contact = { name: '', email: '', note: '' };
  let at = 0; // 0 = the four stamps, then one per question, then name and address
  let sent = false, sending = false;
  let opener: HTMLElement | null = null;
  let timer = 0;

  const answerTo = (id: string) => (answers[id] ||= { pick: [], text: '' });
  /** The questions on the way from the chosen stamp, following the answers so far. */
  const trail = () => {
    const ids: string[] = [];
    for (let id: string | null = path && path.start; id;) {
      ids.push(id);
      const q: Question = QUESTIONS[id];
      const chosen = q.pick === 'one' ? q.options?.find((o) => o.id === answers[id as string]?.pick[0]) : undefined;
      id = chosen?.next || q.next;
    }
    return ids;
  };
  /** Whether an answer that opens its own text box is picked. */
  const elseOn = (id: string) => !!QUESTIONS[id].options?.some((o) => o.say && answers[id]?.pick.includes(o.id));
  /** What they wrote, unless the box it was written in has been closed again. */
  const words = (id: string) => (QUESTIONS[id].text || elseOn(id) ? answers[id]?.text.trim() || '' : '');
  /** Questions that are nothing but a text box, and any "Something else", can't be left empty. */
  const needsWords = (id: string) => QUESTIONS[id].pick === 'none' || elseOn(id);
  const said = (id: string) => {
    const w = words(id);
    const picked = (QUESTIONS[id].options || []).filter((o) => answers[id]?.pick.includes(o.id)).map((o) => (o.say && w ? `${o.label}: ${w}` : o.label));
    return [...picked, elseOn(id) ? '' : w].filter(Boolean).join(', ') || 'Skipped';
  };
  /** The same answers as an email from their own mail app, for when sending from here fails. */
  const mailto = () => {
    const lines = trail().map((id) => `${QUESTIONS[id].ask}\n${said(id)}`);
    if (contact.note.trim()) lines.push(contact.note.trim());
    return `mailto:${SITE.email}?subject=${encodeURIComponent(`I need ${path?.needs}`)}&body=${encodeURIComponent(`${lines.join('\n\n')}\n\n${contact.name}`)}`;
  };

  /* ---------- the pages ---------- */
  const choose = () => `<h2 id="wwm-q" tabindex="-1">What do you need?</h2>
    <div class="wwm-paths">${PATHS.map((p) => `<button type="button" class="wwm-path" data-go="${p.id}">${stamp(p, p.note)}</button>`).join('')}</div>`;
  const head = (ask: string, hint = '') => `<div class="wwm-head"><div><h2 id="wwm-q" tabindex="-1" aria-describedby="wwm-count">${esc(ask)}</h2>${hint && `<p class="wwm-hint">${esc(hint)}</p>`}</div>${stamp(path as Path)}</div>`;
  const field = (label: string, input: string) => `<label class="wwm-field">${esc(label)}${input}</label>`;
  const line = (value: string) => `<input name="text" type="text" maxlength="300" autocomplete="off" enterkeyhint="next" value="${esc(value)}">`;
  const question = (id: string) => {
    const q = QUESTIONS[id], a = answerTo(id);
    const rows = (q.options || []).map((o) => {
      const on = a.pick.includes(o.id);
      const row = q.pick === 'one'
        ? `<button type="button" class="wwm-row" data-pick="${o.id}" aria-pressed="${on}"><span class="wwm-tick"></span>${esc(o.label)}</button>`
        : `<label class="wwm-row"><input type="checkbox" value="${o.id}"${on ? ' checked' : ''}><span class="wwm-tick wwm-box"></span>${esc(o.label)}</label>`;
      return `<li>${row}${o.say ? `<div class="wwm-say"${on ? '' : ' hidden'}>${field(o.say, line(a.text))}</div>` : ''}</li>`;
    }).join('');
    const list = rows ? `<ul class="wwm-rows" aria-labelledby="wwm-q">${rows}</ul>` : '';
    const text = q.text ? field(q.text, q.pick === 'none' ? `<textarea name="text" rows="5" maxlength="1000">${esc(a.text)}</textarea>` : line(a.text)) : '';
    return `${head(q.ask, q.pick === 'many' ? 'Pick any that fit.' : '')}${list}${text}<p class="wwm-status" role="alert"></p><button type="submit" class="wwm-next"${q.pick === 'one' && !a.pick.length ? ' hidden' : ''}>Next</button>`;
  };
  const last = () => `${head('Where should I write back?')}
    <label class="wwm-field">Your name<input name="name" type="text" maxlength="100" autocomplete="name" value="${esc(contact.name)}"></label>
    <label class="wwm-field">Your email<input name="email" type="email" maxlength="200" autocomplete="email" value="${esc(contact.email)}"></label>
    <label class="wwm-field">Anything else? You can leave this empty<textarea name="note" rows="3" maxlength="3000">${esc(contact.note)}</textarea></label>
    <input class="hp" name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
    <details class="wwm-check"><summary>Look over your answers</summary><dl>${trail().map((id, i) => `<div><dt>${esc(QUESTIONS[id].ask)}</dt><dd>${esc(said(id))} <button type="button" data-to="${i + 1}" aria-label="Change your answer to: ${esc(QUESTIONS[id].ask)}">Change</button></dd></div>`).join('')}</dl></details>
    <div class="wwm-end"><button type="submit" class="wwm-next">Send</button><button type="button" class="wwm-again">${AGAIN_ICON} Start over</button></div>
    <p class="wwm-status" role="alert"></p>`;
  const done = () => `<div class="wwm-done"><div class="wwm-sent">${stamp(path as Path)}${postmark()}</div><h2 id="wwm-q" tabindex="-1">Sent. Thanks, ${esc(contact.name.trim().split(/\s+/)[0])}.</h2><p>Your answers are in my inbox. I’ll write back to <b>${esc(contact.email.trim())}</b>.</p><button type="button" class="wwm-next" data-done>Close</button></div>`;

  function show(dir: 1 | -1 | 0) {
    const ids = trail();
    window.clearTimeout(timer); timer = 0;
    backBtn.style.visibility = at && !sent ? '' : 'hidden';
    count.textContent = at && !sent ? `${at} of ${ids.length + 1}` : '';
    body.innerHTML = sent ? done() : !at ? choose() : at <= ids.length ? question(ids[at - 1]) : last();
    body.dataset.dir = String(dir);
    body.classList.remove('turn'); void body.offsetWidth; if (dir) body.classList.add('turn');
    body.scrollTop = 0;
    nextLabel();
    body.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
  }
  /** Optional questions can be skipped: the button says so until something is filled in. */
  function nextLabel() {
    const id = trail()[at - 1], btn = body.querySelector<HTMLButtonElement>('.wwm-next');
    if (!id || !btn || sent) return;
    btn.textContent = answers[id].pick.length || words(id) || needsWords(id) ? 'Next' : 'Skip';
  }
  const go = (to: number) => { const dir = to > at ? 1 : -1; at = to; show(dir); };
  /** Forgets every answer, the name and the address. */
  const clear = () => { path = null; answers = {}; contact.name = contact.email = contact.note = ''; };
  const back = () => { if (at && !sending) go(at - 1); };

  /** Scrolls the popup, and only the popup, until the field being typed in is on screen, with the button under it if both fit. */
  function reveal() {
    const f = document.activeElement as HTMLElement | null;
    if (!f || !body.contains(f) || !f.matches('input:not([type="checkbox"]), textarea')) return;
    const { top, bottom } = body.getBoundingClientRect();
    const under = body.querySelector('.wwm-next')?.getBoundingClientRect().bottom || 0;
    if (under > bottom - 12) body.scrollTop += under - bottom + 12;
    const over = (f.closest('li, label') || f).getBoundingClientRect().top;
    if (over < top) body.scrollTop -= top - over;
  }
  /** A phone's keyboard covers the bottom of the page without resizing it, so the popup is fitted to the part still showing (not while zoomed in). */
  const vv = window.visualViewport;
  const fit = (e?: Event) => {
    const on = vv && dlg.open && Math.abs(vv.scale - 1) < 0.02;
    dlg.style.setProperty('--seen', on ? `${vv.height}px` : '100dvh');
    dlg.style.setProperty('--seen-top', on ? `${vv.offsetTop}px` : '0px');
    if (on && e?.type === 'resize') reveal();
  };
  /** Opens or closes the text box under a "Something else". */
  function sayBox(id: string, focus: boolean) {
    const box = body.querySelector<HTMLElement>('.wwm-say');
    if (!box) return;
    box.hidden = !elseOn(id);
    say('');
    if (box.hidden || !focus) return;
    box.querySelector('input')?.focus({ preventScroll: true });
    reveal();
  }

  /* ---------- open and close ---------- */
  // The browser's Back button goes back a question, then closes the popup, instead of leaving the page. One history entry stands in for that.
  const mark = () => history.pushState({ ...history.state, workWithMe: true }, '');
  const open = (from: HTMLElement) => {
    if (dlg.open) return;
    opener = from;
    guard();
    dlg.showModal();
    document.documentElement.classList.add('wwm-open');
    mark();
    show(0);
    fit();
  };
  const close = () => { if (dlg.open) dlg.close(); };
  const onClosed = () => {
    document.documentElement.classList.remove('wwm-open');
    window.clearTimeout(timer); timer = 0;
    if (history.state?.workWithMe) history.back();
    if (sent) { sent = false; clear(); at = 0; }
    opener?.focus({ preventScroll: true });
  };
  const onPop = () => {
    if (!dlg.open || history.state?.workWithMe) return;
    if (at && !sent) { mark(); back(); } else close();
  };

  /* ---------- answering ---------- */
  let byPointer = false; // a tapped "Something else" goes straight to its text box; ticked from the keyboard, the box is one Tab away
  const onClick = (e: MouseEvent) => {
    const t = e.target as HTMLElement;
    byPointer = e.detail > 0;
    const el = t.closest<HTMLElement>('button');
    if (!el) return;
    if (el.classList.contains('wwm-close') || 'done' in el.dataset) { close(); return; }
    if (sending) return;
    if (el === backBtn) { back(); return; }
    if (el.classList.contains('wwm-again')) { clear(); go(0); return; }
    if (el.dataset.to) { go(Number(el.dataset.to)); return; }
    if (timer) return; // already on the way to the next question
    if (el.dataset.go) {
      if (path?.id !== el.dataset.go) answers = {};
      path = PATHS.find((p) => p.id === el.dataset.go) as Path;
      go(1);
    } else if (el.dataset.pick) {
      const id = trail()[at - 1];
      answerTo(id).pick = [el.dataset.pick];
      body.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
      sayBox(id, true);
      nextLabel();
      if (elseOn(id)) { body.querySelector('.wwm-next')?.removeAttribute('hidden'); reveal(); return; } // they have something to write first
      timer = window.setTimeout(() => go(at + 1), 220); // long enough to see the tick land
    }
  };
  const onInput = (e: Event) => {
    const t = e.target as HTMLInputElement;
    if (at > trail().length) {
      if (t.name === 'name' || t.name === 'email' || t.name === 'note') contact[t.name] = t.value;
      return;
    }
    const id = trail()[at - 1];
    if (!id) return;
    const a = answerTo(id);
    if (t.type === 'checkbox') {
      const boxes = [...body.querySelectorAll<HTMLInputElement>('input[type="checkbox"]')];
      const alone = (v: string) => !!QUESTIONS[id].options?.find((o) => o.id === v)?.alone;
      // "None of that yet" clears the others, and the others clear it.
      if (t.checked) boxes.forEach((b) => { if (b !== t && (alone(t.value) || alone(b.value))) b.checked = false; });
      a.pick = boxes.filter((b) => b.checked).map((b) => b.value);
      sayBox(id, byPointer && !!QUESTIONS[id].options?.find((o) => o.id === t.value)?.say);
    } else if (t.name === 'text') { a.text = t.value; if (t.hasAttribute('aria-invalid')) { t.removeAttribute('aria-invalid'); say(''); } }
    nextLabel();
  };
  const say = (t: string, withMail = false) => {
    const s = body.querySelector<HTMLElement>('.wwm-status');
    if (!s) return;
    s.innerHTML = esc(t) + (withMail ? ` <a href="${esc(mailto())}">Email them to me instead</a>` : '');
    // With the answers unfolded the message lands below the edge, where nobody would see why it didn't send.
    if (withMail) body.scrollTop += Math.max(0, s.getBoundingClientRect().bottom - body.getBoundingClientRect().bottom + 12);
  };
  async function send() {
    const field = (n: string) => body.querySelector<HTMLInputElement>(`[name="${n}"]`) as HTMLInputElement;
    const bad = !contact.name.trim() ? field('name') : !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(contact.email.trim()) ? field('email') : null;
    body.querySelectorAll('[aria-invalid]').forEach((f) => f.removeAttribute('aria-invalid'));
    if (bad) {
      say(bad.name === 'name' ? 'Please fill in your name.' : contact.email.trim() ? 'That email address does not look right.' : 'Please fill in your email.');
      bad.setAttribute('aria-invalid', 'true');
      bad.focus();
      return;
    }
    const btn = body.querySelector('.wwm-next') as HTMLButtonElement;
    const picked = Object.fromEntries(trail().map((id) => [id, { pick: answers[id]?.pick || [], text: words(id) }]));
    sending = true; say('');
    btn.setAttribute('aria-disabled', 'true'); btn.textContent = 'Sending…';
    let status = 0;
    const slow = new AbortController(); // the bot check can hang, and "Sending…" must not
    const timeout = window.setTimeout(() => slow.abort(), 25000);
    try {
      const post = fetch('/api/work-with-me', {
        signal: slow.signal, method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: path?.id, answers: picked, ...contact, website: field('website').value }),
      });
      const res = await Promise.race([post, new Promise<never>((_, no) => slow.signal.addEventListener('abort', no))]);
      status = res.status;
    } catch { /* offline, blocked or too slow: status stays 0 */ }
    window.clearTimeout(timeout);
    sending = false;
    if (status === 200) { sent = true; if (dlg.open) show(1); return; }
    btn.removeAttribute('aria-disabled'); btn.textContent = 'Send';
    say(status === 429 ? 'That is a lot of messages at once. Your answers are still here, so try again in a few minutes.'
      : status === 403 ? 'My spam filter stopped that by mistake, sorry. Your answers are still here.'
      : 'That didn’t send. Your answers are still here, so you can try again.', true);
  }
  const onSubmit = (e: Event) => {
    e.preventDefault();
    if (sending || sent || !at || timer) return;
    if (at > trail().length) { void send(); return; }
    const id = trail()[at - 1];
    if (needsWords(id) && !words(id)) {
      const f = body.querySelector<HTMLInputElement>('[name="text"]');
      say('Please fill this in first.');
      f?.setAttribute('aria-invalid', 'true');
      f?.focus();
      return;
    }
    go(at + 1);
  };
  const onKey = (e: KeyboardEvent) => {
    if (!dlg.open || e.key !== 'Escape') return;
    e.preventDefault(); e.stopImmediatePropagation(); // or the page behind closes too
    close();
  };
  // Android's Back button asks an open dialog to close (Escape never gets here, see onKey).
  const onCancel = (e: Event) => { if (at && !sent) { e.preventDefault(); back(); } };
  let downOn: EventTarget | null = null;
  const onDown = (e: PointerEvent) => { downOn = e.target; };
  const onBackdrop = (e: MouseEvent) => { if (e.target === dlg && downOn === dlg) close(); };
  const onOpen = (e: MouseEvent) => { const b = (e.target as Element | null)?.closest?.<HTMLElement>('[data-work-with-me]'); if (b) open(b); };

  /** Fetches the stamps' pictures as soon as someone points at or touches a way in, so they are there when the popup opens. */
  let warmed = false;
  const onWarm = (e: Event) => {
    if (warmed || !(e.target as Element | null)?.closest?.('[data-work-with-me]')) return;
    warmed = true;
    const phone = window.matchMedia(PHONE).matches;
    for (const id of Object.keys(ART)) { new Image().src = artSrc(id, true); if (!phone) new Image().src = artSrc(id, false); }
  };

  // A reload with the popup open leaves its history entry behind; make it an ordinary one.
  if (history.state?.workWithMe) history.replaceState({ ...history.state, workWithMe: undefined }, '');
  document.addEventListener('click', onOpen);
  document.addEventListener('pointerover', onWarm);
  document.addEventListener('focusin', onWarm);
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('popstate', onPop);
  vv?.addEventListener('resize', fit);
  vv?.addEventListener('scroll', fit);
  form.addEventListener('click', onClick);
  form.addEventListener('input', onInput);
  form.addEventListener('submit', onSubmit);
  dlg.addEventListener('cancel', onCancel);
  dlg.addEventListener('close', onClosed);
  dlg.addEventListener('pointerdown', onDown);
  dlg.addEventListener('click', onBackdrop);
  return () => {
    document.removeEventListener('click', onOpen);
    document.removeEventListener('pointerover', onWarm);
    document.removeEventListener('focusin', onWarm);
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('popstate', onPop);
    vv?.removeEventListener('resize', fit);
    vv?.removeEventListener('scroll', fit);
    window.clearTimeout(timer);
    dlg.remove();
    document.documentElement.classList.remove('wwm-open');
  };
}
