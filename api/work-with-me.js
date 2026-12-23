// Vercel serverless function: emails the answers from the "work with me" popup to Matt via Resend (free tier).
// The questions live in src/lib/workWithMe.flow.json, shared with the popup. Only ids travel from the browser: the words in the
// mail come from that file, so the only text a sender can write is their name, address, note and the few short text lines.
// Needs RESEND_API_KEY (set in Vercel). Rate limited via api/_ratelimit.js.
const { allow, clientIp } = require('./_ratelimit');
const flow = require('../src/lib/workWithMe.flow.json');
const TO = 'matthewb3333@gmail.com';
const ALLOWED = [/^https:\/\/(www\.)?matthewsbloomfield\.com$/, /^https:\/\/matt-portfolio-site[a-z0-9-]*\.vercel\.app$/];

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!ALLOWED.some((r) => r.test(req.headers.origin || ''))) return res.status(403).json({ error: 'forbidden' });
  const key = process.env.RESEND_API_KEY;
  if (!key) return res.status(503).json({ error: 'not configured' });
  const body = typeof req.body === 'string' ? safeParse(req.body) : req.body;
  if (!body || typeof body !== 'object' || body.website) return res.status(400).json({ error: 'bad request' }); // honeypot
  const name = clean(body.name, 100);
  const email = clean(body.email, 200);
  const note = (typeof body.note === 'string' ? body.note : '').replace(/\r\n?/g, '\n').trim().slice(0, 3000);
  const path = flow.paths.find((p) => p.id === body.path);
  const rows = path && readAnswers(path, body.answers);
  if (!name || !rows || !/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(email)) return res.status(400).json({ error: 'bad request' });
  if (note) rows.push(['Anything else?', note]);
  const ip = clientIp(req);
  // 3 per IP per 10 minutes, 8 per IP per day, 30 in total per day.
  if (!(await allow([{ key: `work:ip10m:${ip}`, limit: 3, windowSec: 600 }, { key: `work:ipday:${ip}`, limit: 8, windowSec: 86400 }, { key: 'work:day', limit: 30, windowSec: 86400 }]))) {
    res.setHeader('Retry-After', '600');
    return res.status(429).json({ error: 'slow down' });
  }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: 'Work with me <onboarding@resend.dev>', to: [TO], reply_to: email,
        subject: `${name} needs ${path.needs}`,
        ...mail({ name, email, path, rows }),
      }),
    });
    if (!r.ok) return res.status(502).json({ error: 'mail failed' });
    return res.status(200).json({ ok: true });
  } catch {
    return res.status(502).json({ error: 'mail failed' });
  }
};

/** Follows the path the sender took and returns [question, answer] pairs, or null if anything isn't one of the site's own choices. */
function readAnswers(path, answers) {
  if (!answers || typeof answers !== 'object') return null;
  const rows = [];
  for (let id = path.start; id;) {
    const q = flow.questions[id];
    const a = Object.prototype.hasOwnProperty.call(answers, id) && answers[id] && typeof answers[id] === 'object' ? answers[id] : {};
    const picked = Array.isArray(a.pick) ? a.pick : [];
    const options = q.options || [];
    const chosen = options.filter((o) => picked.includes(o.id));
    if (chosen.length !== picked.length || (q.pick === 'one' && chosen.length !== 1)) return null;
    const said = q.text ? clean(a.text, 300) : '';
    rows.push([q.ask, [chosen.map((o) => o.label).join('\n'), said].filter(Boolean).join('\n') || 'Skipped']);
    id = (q.pick === 'one' && chosen[0].next) || q.next;
  }
  return rows;
}

/** Plain text, and the same thing as simple HTML with the questions small and the answers bold. */
function mail({ name, email, path, rows }) {
  const how = `Reply to this email and it goes to ${email}.`;
  const text = `${name} needs ${path.needs}.\n${how}\n\n${rows.map(([q, a]) => `${q}\n${a.split('\n').map((l) => `  ${l}`).join('\n')}`).join('\n\n')}\n\nSent from matthewsbloomfield.com`;
  const p = (style, t) => `<p style="margin:0;${style}">${esc(t).replace(/\n/g, '<br>')}</p>`;
  const html = `<div style="max-width:560px;font:16px/1.5 Georgia,serif;color:#141414">${p('font-size:22px', `${name} needs ${path.needs}.`)}${p('padding:4px 0 10px;color:#555', how)}${rows.map(([q, a]) => `<div style="padding:10px 0;border-top:1px solid #ccc">${p('font-size:14px;color:#555', q)}${p('font-weight:bold', a)}</div>`).join('')}${p('padding-top:10px;border-top:1px solid #ccc;font-size:14px;color:#555', 'Sent from matthewsbloomfield.com')}</div>`;
  return { text, html };
}
function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function clean(v, n) { return (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f\u2028\u2029]+/g, ' ').trim().slice(0, n); }
function safeParse(s) { try { return JSON.parse(s); } catch { return null; } }
