/* Contact form on a paper sheet. Sending is plain: the button reads "Sending…", then "Letter sent" once it has gone. Wired up each time the About page renders. */
export function initLetter(root: HTMLElement): () => void {
  const form = root.querySelector<HTMLFormElement>('.letter-form');
  const btn = root.querySelector<HTMLButtonElement>('.letter-send');
  const status = root.querySelector<HTMLElement>('.letter-status');
  if (!form || !btn || !status) return () => {};
  let busy = false, cool = 0, sent = false;
  const say = (t: string) => { status.textContent = t; };
  const label = (t: string) => { btn.textContent = t; };

  async function post(fd: FormData): Promise<boolean> {
    try {
      const res = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: fd.get('name'), email: fd.get('email'), message: fd.get('message'), website: fd.get('website') || '' }),
      });
      if (res.status === 429) { say('That is a lot of letters. Try again in a few minutes, or email me directly.'); return false; }
      if (!res.ok) throw new Error(String(res.status));
      return true;
    } catch { if (!status!.textContent) say("Couldn't send. Try again, or email me directly."); return false; }
  }

  const onSubmit = async (e: Event) => {
    e.preventDefault();
    if (busy || sent) return;
    if (Date.now() < cool) { say('Give it a minute before sending another.'); return; }
    if (!form.checkValidity()) {
      const bad = form.querySelector<HTMLInputElement | HTMLTextAreaElement>(':invalid');
      const field = bad?.closest('label')?.firstChild?.textContent?.trim().toLowerCase() || 'a field';
      say(bad?.validity.valueMissing ? `Please fill in ${field}.` : bad?.validity.typeMismatch ? 'That email address does not look right.' : `Please check ${field}.`);
      bad?.focus();
      return;
    }
    const fd = new FormData(form);
    busy = true; say('');
    btn.disabled = true; label('Sending…');
    const ok = await post(fd);
    busy = false;
    if (ok) {
      cool = Date.now() + 60000;
      sent = true;
      form.reset();
      btn.classList.add('done');
      label('Letter sent');
      say('Letter sent.');
      status.classList.add('sr-only'); // the button says it; the status line still tells screen readers
    } else {
      btn.disabled = false; label('Send');
    }
  };
  /** Starting a new letter brings the Send button back. */
  const onInput = () => {
    if (!sent) return;
    sent = false;
    btn.disabled = false; btn.classList.remove('done'); label('Send');
    say(''); status.classList.remove('sr-only');
  };
  form.addEventListener('submit', onSubmit);
  form.addEventListener('input', onInput);
  return () => { form.removeEventListener('submit', onSubmit); form.removeEventListener('input', onInput); };
}
