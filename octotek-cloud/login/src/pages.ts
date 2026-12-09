import type { OAuthProvider } from './config'
import { createHash } from 'node:crypto'

import { OCTOPUS_PATH } from './logo'

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const STYLE = `
:root { color-scheme: dark light; --pink: #F24E6E; --pink-deep: #D93A5B; --soft: #F7B6C8; --ivory: #F6EDE6;
  --ink: #2A2530; --bg: #141117; --card: #201C25; --line: rgba(246, 237, 230, 0.10); --muted: rgba(246, 237, 230, 0.62);
  --field: rgba(246, 237, 230, 0.04); --text: #F6EDE6; }
@media (prefers-color-scheme: light) {
  :root { --bg: #F6EDE6; --card: #FFFFFF; --line: rgba(42, 37, 48, 0.10); --muted: rgba(42, 37, 48, 0.62);
    --field: rgba(42, 37, 48, 0.03); --text: #2A2530; }
}
* { box-sizing: border-box; }
html { background: var(--bg); }
body { margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center;
  gap: 28px; padding: 40px 16px; color: var(--text);
  background: radial-gradient(900px 520px at 50% -10%, rgba(242, 78, 110, 0.22), transparent 70%),
    radial-gradient(600px 400px at 100% 110%, rgba(247, 182, 200, 0.10), transparent 70%), var(--bg);
  font: 15px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, system-ui, sans-serif;
  -webkit-font-smoothing: antialiased; }
.brand { display: flex; align-items: center; gap: 12px; text-decoration: none; color: inherit; }
.mark { width: 48px; height: 48px; border-radius: 13px; background: #1B171F; display: grid; place-items: center;
  box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.06), 0 10px 30px rgba(242, 78, 110, 0.25); }
.mark svg { width: 26px; height: 33px; }
.wordmark { font-size: 22px; font-weight: 700; letter-spacing: -0.02em; }
.wordmark span { color: var(--pink); }
.card { width: min(420px, 100%); background: var(--card); border: 1px solid var(--line); border-radius: 20px;
  padding: 36px 32px 28px; box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35); }
@media (prefers-color-scheme: light) { .card { box-shadow: 0 24px 60px rgba(42, 37, 48, 0.12); } }
.icon { width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; margin-bottom: 18px;
  background: rgba(242, 78, 110, 0.12); color: var(--pink); }
.icon svg { width: 22px; height: 22px; }
h1 { font-size: 24px; line-height: 1.25; letter-spacing: -0.02em; margin: 0 0 8px; }
p { margin: 0 0 24px; color: var(--muted); }
p strong { color: inherit; }
label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 8px; }
input { width: 100%; height: 46px; padding: 0 14px; border-radius: 12px; border: 1px solid var(--line);
  font: inherit; background: var(--field); color: inherit; transition: border-color 0.15s, box-shadow 0.15s; }
input::placeholder { color: var(--muted); opacity: 0.7; }
input:focus { outline: none; border-color: var(--pink); box-shadow: 0 0 0 4px rgba(242, 78, 110, 0.18); }
button, .button { display: block; width: 100%; height: 46px; margin-top: 16px; border: 0; border-radius: 12px;
  font: inherit; font-weight: 600; cursor: pointer; text-align: center; text-decoration: none; line-height: 46px;
  transition: background 0.15s, transform 0.05s; }
button:active, .button:active { transform: translateY(1px); }
.primary { background: var(--pink); color: #fff; box-shadow: 0 8px 20px rgba(242, 78, 110, 0.30); }
.primary:hover { background: var(--pink-deep); }
.secondary { background: transparent; color: inherit; border: 1px solid var(--line); margin-top: 10px; }
.secondary:hover { background: var(--field); }
.divider { display: flex; align-items: center; gap: 12px; margin: 22px 0 6px; font-size: 12px; color: var(--muted); }
.divider::before, .divider::after { content: ""; flex: 1; height: 1px; background: var(--line); }
.error { background: rgba(242, 78, 110, 0.12); color: var(--soft); border: 1px solid rgba(242, 78, 110, 0.35);
  padding: 10px 12px; border-radius: 12px; margin-bottom: 18px; font-size: 14px; }
@media (prefers-color-scheme: light) { .error { color: #8a1f30; } }
.steps { list-style: none; padding: 0; margin: 0 0 24px; display: grid; gap: 10px; }
.steps li { display: flex; gap: 12px; align-items: flex-start; color: var(--muted); }
.steps b { flex: none; width: 22px; height: 22px; border-radius: 50%; display: grid; place-items: center; font-size: 12px;
  background: rgba(242, 78, 110, 0.14); color: var(--pink); }
.digits { display: none; gap: 10px; justify-content: space-between; }
.js .digits { display: flex; }
.js .code-fallback { display: none; }
.digit { width: 100%; max-width: 52px; height: 60px; padding: 0; text-align: center; font-size: 26px; font-weight: 700;
  font-variant-numeric: tabular-nums; caret-color: var(--pink); }
.digit.filled { border-color: rgba(242, 78, 110, 0.55); }
.code-fallback { text-align: center; letter-spacing: 8px; font-size: 22px; font-weight: 700; }
.hint { margin: 20px 0 0; font-size: 13px; text-align: center; }
.cancel { display: block; margin-top: 20px; text-align: center; font-size: 13px; color: var(--muted); text-decoration: none; }
.cancel:hover { color: inherit; }
footer { font-size: 12px; color: var(--muted); display: flex; align-items: center; gap: 6px; }
footer svg { width: 12px; height: 12px; }
`

const LOCK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
const MAIL =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>'
const SPARK =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M5.6 18.4l2.8-2.8M15.6 8.4l2.8-2.8"/></svg>'

function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer"><title>${escapeHtml(title)}</title>
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 470 600"><path fill="#F24E6E" fill-rule="evenodd" d="${OCTOPUS_PATH}"/></svg>`)}">
<style>${STYLE}</style></head>
<body>
<div class="brand"><div class="mark"><svg viewBox="0 0 470 600" aria-hidden="true"><path fill="#F24E6E" fill-rule="evenodd" d="${OCTOPUS_PATH}"/></svg></div>
<div class="wordmark">Octo<span>TEK</span></div></div>
<main class="card">${body}</main>
<footer>${LOCK}Secure sign-in for the OctoTEK desktop app</footer>
</body></html>`
}

const PROVIDER_LABELS: Record<OAuthProvider, string> = {
  github: 'Continue with GitHub',
  google: 'Continue with Google'
}

export function emailPage(args: {
  requestId: string
  providers: OAuthProvider[]
  error?: string
}): string {
  const id = escapeHtml(args.requestId)
  const providers = args.providers.length
    ? `<div class="divider">or</div>${args.providers
        .map(
          (provider) =>
            `<a class="button secondary" href="/v1/desktop/auth/oauth?request=${id}&amp;provider=${provider}">${PROVIDER_LABELS[provider]}</a>`
        )
        .join('')}`
    : ''
  return page(
    'Sign in to OctoTEK',
    `<div class="icon">${SPARK}</div>
<h1>Sign in to OctoTEK</h1>
<p>Your theme, layout and preferences follow you to every computer you sign in on.</p>
${args.error ? `<div class="error">${escapeHtml(args.error)}</div>` : ''}
<form method="post" action="/v1/desktop/auth/email">
<input type="hidden" name="request" value="${id}">
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="email" placeholder="you@company.com" required autofocus>
<button class="primary" type="submit">Email me a sign-in link</button>
</form>
${providers}
<a class="cancel" href="/v1/desktop/auth/cancel?request=${id}">Cancel and return to OctoTEK</a>`
  )
}

export const CODE_LENGTH = 6

// Digit boxes: type, paste or autofill the whole code into any box; submits when full.
const CODE_SCRIPT = `(() => {
  const form = document.getElementById('code-form');
  const boxes = [...form.querySelectorAll('.digit')];
  const hidden = form.querySelector('input[name=code]');
  const sync = () => {
    hidden.value = boxes.map((b) => b.value).join('');
    boxes.forEach((b) => b.classList.toggle('filled', b.value !== ''));
    if (hidden.value.length === boxes.length && !form.dataset.sent) form.requestSubmit();
  };
  const fill = (start, digits) => {
    let i = start;
    for (const d of digits) { if (i >= boxes.length) break; boxes[i++].value = d; }
    boxes[Math.min(i, boxes.length - 1)].focus();
    sync();
  };
  boxes.forEach((box, i) => {
    box.addEventListener('input', () => {
      const digits = box.value.replace(/\\D/g, '');
      box.value = '';
      if (digits.length > 1) { fill(digits.length >= boxes.length ? 0 : i, digits); return; }
      box.value = digits;
      if (digits && i < boxes.length - 1) boxes[i + 1].focus();
      sync();
    });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !box.value && i > 0) { boxes[i - 1].value = ''; boxes[i - 1].focus(); sync(); e.preventDefault(); }
      else if (e.key === 'ArrowLeft' && i > 0) { boxes[i - 1].focus(); e.preventDefault(); }
      else if (e.key === 'ArrowRight' && i < boxes.length - 1) { boxes[i + 1].focus(); e.preventDefault(); }
    });
    box.addEventListener('focus', () => box.select());
    box.addEventListener('paste', (e) => {
      const digits = (e.clipboardData || window.clipboardData).getData('text').replace(/\\D/g, '');
      if (!digits) return;
      e.preventDefault();
      fill(digits.length >= boxes.length ? 0 : i, digits);
    });
  });
  // Send once: a second post (Enter or a click while the first is in flight) would find the
  // sign-in already used and show the expired page over the successful one.
  form.addEventListener('submit', (e) => {
    if (form.dataset.sent) { e.preventDefault(); return; }
    hidden.value = boxes.map((b) => b.value).join('');
    form.dataset.sent = '1';
    const button = form.querySelector('button');
    button.textContent = 'Signing in...';
    button.setAttribute('aria-disabled', 'true');
  });
  form.classList.add('js');
  boxes[0].focus();
})();`

export const CODE_SCRIPT_HASH = `sha256-${createHash('sha256').update(CODE_SCRIPT).digest('base64')}`

export function codePage(args: { requestId: string; email: string; error?: string }): string {
  const id = escapeHtml(args.requestId)
  const boxes = Array.from(
    { length: CODE_LENGTH },
    (_, i) =>
      `<input class="digit" type="text" inputmode="numeric" maxlength="${CODE_LENGTH}" aria-label="Digit ${i + 1} of ${CODE_LENGTH}"${i === 0 ? ' autocomplete="one-time-code"' : ' autocomplete="off"'}>`
  ).join('')
  return page(
    'Enter your code',
    `<div class="icon">${MAIL}</div>
<h1>Check your email</h1>
<p>We sent a ${CODE_LENGTH}-digit code to <strong>${escapeHtml(args.email)}</strong>. Enter it below.</p>
${args.error ? `<div class="error">${escapeHtml(args.error)}</div>` : ''}
<form id="code-form" method="post" action="/v1/desktop/auth/verify">
<input type="hidden" name="request" value="${id}">
<input type="hidden" name="email" value="${escapeHtml(args.email)}">
<div class="digits" role="group" aria-label="Sign-in code">${boxes}</div>
<input class="code-fallback" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" aria-label="Sign-in code" placeholder="${'0'.repeat(CODE_LENGTH)}">
<button class="primary" type="submit">Sign in</button>
</form>
<p class="hint">Or open the email on this computer and click <strong>Sign in to OctoTEK</strong>.</p>
<a class="cancel" href="/v1/desktop/auth/cancel?request=${id}">Cancel and return to OctoTEK</a>
<script>${CODE_SCRIPT}</script>`
  )
}

export function messagePage(title: string, message: string): string {
  return page(title, `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>`)
}
