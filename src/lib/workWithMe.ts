import { SITE, X_ICON } from './content';
import FLOW from './workWithMe.flow.json';

/**
 * "Work with me": a small popup for someone who wants a site, software, automation or AI setup. They pick a stamp, answer a few
 * questions one at a time (each answer picks the next one), leave a name and address, and the lot is emailed to Matt by
 * api/work-with-me.js. Every question and answer is in workWithMe.flow.json, which the mailer reads too.
 * Any element with data-work-with-me opens it. Closing it keeps the answers for the rest of the visit.
 */
interface Option { id: string; label: string; next?: string; alone?: boolean }
interface Question { ask: string; next: string | null; pick: 'one' | 'many' | 'none'; text?: string; options?: Option[] }
interface Path { id: string; no: string; name: string; note: string; needs: string; start: string }
interface Answer { pick: string[]; text: string }
const PATHS = FLOW.paths as Path[];
const QUESTIONS = FLOW.questions as unknown as Record<string, Question>;

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c] as string));
const stamp = (p: Path, extra = '') => `<span class="wwm-stamp" data-path="${p.id}"><span class="wwm-perf"><span class="wwm-name">${esc(p.name)}</span>${extra}<span class="wwm-no">${p.no}</span></span></span>`;
const BACK_ICON = '<svg viewBox="0 0 12 12" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M7.5 2L3.5 6l4 4"/></svg>';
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
  const said = (id: string) => {
    const a = answers[id];
    const picked = (QUESTIONS[id].options || []).filter((o) => a?.pick.includes(o.id)).map((o) => o.label);
    return [...picked, a?.text.trim()].filter(Boolean).join(', ') || 'Skipped';
  };
  /** The same answers as an email from their own mail app, for when sending from here fails. */
  const mailto = () => {
    const lines = trail().map((id) => `${QUESTIONS[id].ask}\n${said(id)}`);
    if (contact.note.trim()) lines.push(contact.note.trim());
    return `mailto:${SITE.email}?subject=${encodeURIComponent(`I need ${path?.needs}`)}&body=${encodeURIComponent(`${lines.join('\n\n')}\n\n${contact.name}`)}`;
  };

  /* ---------- the pages ---------- */
  const choose = () => `<h2 id="wwm-q" tabindex="-1">What do you need?</h2>
    <div class="wwm-paths">${PATHS.map((p) => `<button type="button" class="wwm-path" data-go="${p.id}">${stamp(p, `<span class="wwm-note">${esc(p.note)}</span>`)}</button>`).join('')}</div>
    <p class="wwm-aside">Something else? Write to me at <a href="mailto:${SITE.email}">${SITE.email}</a>.</p>`;
  const head = (ask: string, hint = '') => `<div class="wwm-head"><div><h2 id="wwm-q" tabindex="-1" aria-describedby="wwm-count">${esc(ask)}</h2>${hint && `<p class="wwm-hint">${esc(hint)}</p>`}</div>${stamp(path as Path)}</div>`;
  const question = (id: string) => {
    const q = QUESTIONS[id], a = answerTo(id);
    const rows = (q.options || []).map((o) => {
      const on = a.pick.includes(o.id);
      return q.pick === 'one'
        ? `<li><button type="button" class="wwm-row" data-pick="${o.id}" aria-pressed="${on}"><span class="wwm-tick"></span>${esc(o.label)}</button></li>`
        : `<li><label class="wwm-row"><input type="checkbox" value="${o.id}"${on ? ' checked' : ''}><span class="wwm-tick wwm-box"></span>${esc(o.label)}</label></li>`;
    }).join('');
    const list = rows ? `<ul class="wwm-rows" aria-labelledby="wwm-q">${rows}</ul>` : '';
    const text = q.text ? `<label class="wwm-field">${esc(q.text)}<input name="text" type="text" maxlength="300" autocomplete="off" value="${esc(a.text)}"></label>` : '';
    return `${head(q.ask, q.pick === 'many' ? 'Pick any that fit.' : '')}${list}${text}${q.pick === 'one' && !a.pick.length ? '' : '<button type="submit" class="wwm-next">Next</button>'}`;
  };
  const last = () => `${head('Where should I write back?')}
    <label class="wwm-field">Your name<input name="name" type="text" maxlength="100" autocomplete="name" value="${esc(contact.name)}"></label>
    <label class="wwm-field">Your email<input name="email" type="email" maxlength="200" autocomplete="email" value="${esc(contact.email)}"></label>
    <label class="wwm-field">Anything else? You can leave this empty<textarea name="note" rows="3" maxlength="3000">${esc(contact.note)}</textarea></label>
    <input class="hp" name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
    <details class="wwm-check"><summary>Look over your answers</summary><dl>${trail().map((id, i) => `<div><dt>${esc(QUESTIONS[id].ask)}</dt><dd>${esc(said(id))} <button type="button" data-to="${i + 1}" aria-label="Change your answer to: ${esc(QUESTIONS[id].ask)}">Change</button></dd></div>`).join('')}</dl></details>
    <button type="submit" class="wwm-next">Send</button>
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
    btn.textContent = answers[id].pick.length || answers[id].text.trim() ? 'Next' : 'Skip';
  }
  const go = (to: number) => { const dir = to > at ? 1 : -1; at = to; show(dir); };
  const back = () => { if (at && !sending) go(at - 1); };

  /* ---------- open and close ---------- */
  // The browser's Back button goes back a question, then closes the popup, instead of leaving the page. One history entry stands in for that.
  const mark = () => history.pushState({ ...history.state, workWithMe: true }, '');
  const open = (from: HTMLElement) => {
    if (dlg.open) return;
    opener = from;
    dlg.showModal();
    document.documentElement.classList.add('wwm-open');
    mark();
    show(0);
  };
  const close = () => { if (dlg.open) dlg.close(); };
  const onClosed = () => {
    document.documentElement.classList.remove('wwm-open');
    window.clearTimeout(timer); timer = 0;
    if (history.state?.workWithMe) history.back();
    if (sent) { sent = false; path = null; answers = {}; contact.name = contact.email = contact.note = ''; at = 0; }
    opener?.focus({ preventScroll: true });
  };
  const onPop = () => {
    if (!dlg.open || history.state?.workWithMe) return;
    if (at && !sent) { mark(); back(); } else close();
  };

  /* ---------- answering ---------- */
  const onClick = (e: MouseEvent) => {
    const t = e.target as HTMLElement;
    const el = t.closest<HTMLElement>('button');
    if (!el) return;
    if (el.classList.contains('wwm-close') || 'done' in el.dataset) { close(); return; }
    if (sending) return;
    if (el === backBtn) { back(); return; }
    if (el.dataset.to) { go(Number(el.dataset.to)); return; }
    if (timer) return; // already on the way to the next question
    if (el.dataset.go) {
      if (path?.id !== el.dataset.go) answers = {};
      path = PATHS.find((p) => p.id === el.dataset.go) as Path;
      go(1);
    } else if (el.dataset.pick) {
      answerTo(trail()[at - 1]).pick = [el.dataset.pick];
      body.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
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
    } else if (t.name === 'text') a.text = t.value;
    nextLabel();
  };
  const say = (t: string, withMail = false) => {
    const s = body.querySelector<HTMLElement>('.wwm-status');
    if (s) s.innerHTML = esc(t) + (withMail ? ` <a href="${esc(mailto())}">Email them to me instead</a>` : '');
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
    const picked = Object.fromEntries(trail().map((id) => [id, answers[id] || { pick: [], text: '' }]));
    sending = true; say('');
    btn.setAttribute('aria-disabled', 'true'); btn.textContent = 'Sending…';
    let status = 0;
    try {
      const res = await fetch('/api/work-with-me', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ path: path?.id, answers: picked, ...contact, website: field('website').value }),
      });
      status = res.status;
    } catch { /* offline: status stays 0 */ }
    sending = false;
    if (status === 200) { sent = true; if (dlg.open) show(1); return; }
    btn.removeAttribute('aria-disabled'); btn.textContent = 'Send';
    say(status === 429 ? 'That is a lot of messages at once. Your answers are still here, so try again in a few minutes.' : 'That didn’t send. Your answers are still here, so you can try again.', true);
  }
  const onSubmit = (e: Event) => {
    e.preventDefault();
    if (sending || sent || !at || timer) return;
    if (at > trail().length) { void send(); return; }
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

  // A reload with the popup open leaves its history entry behind; make it an ordinary one.
  if (history.state?.workWithMe) history.replaceState({ ...history.state, workWithMe: undefined }, '');
  document.addEventListener('click', onOpen);
  document.addEventListener('keydown', onKey, true);
  window.addEventListener('popstate', onPop);
  form.addEventListener('click', onClick);
  form.addEventListener('input', onInput);
  form.addEventListener('submit', onSubmit);
  dlg.addEventListener('cancel', onCancel);
  dlg.addEventListener('close', onClosed);
  dlg.addEventListener('pointerdown', onDown);
  dlg.addEventListener('click', onBackdrop);
  return () => {
    document.removeEventListener('click', onOpen);
    document.removeEventListener('keydown', onKey, true);
    window.removeEventListener('popstate', onPop);
    window.clearTimeout(timer);
    dlg.remove();
    document.documentElement.classList.remove('wwm-open');
  };
}
