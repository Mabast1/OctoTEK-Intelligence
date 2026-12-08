import type { OAuthProvider } from './config'

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

const STYLE = `
:root { color-scheme: light dark; --pink: #F24E6E; --soft: #F7B6C8; --ivory: #F6EDE6; --ink: #2A2530; }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: var(--ivory);
  color: var(--ink); font: 15px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Inter, sans-serif; }
.card { width: min(400px, calc(100vw - 32px)); background: #fff; border-radius: 16px; padding: 32px;
  box-shadow: 0 12px 40px rgba(42, 37, 48, 0.12); }
h1 { font-size: 22px; margin: 0 0 4px; }
p { margin: 0 0 20px; opacity: 0.75; }
label { display: block; font-weight: 600; margin-bottom: 6px; }
input { width: 100%; padding: 11px 12px; border-radius: 10px; border: 1px solid rgba(42, 37, 48, 0.2);
  font: inherit; background: transparent; color: inherit; }
input:focus { outline: 2px solid var(--pink); outline-offset: 1px; }
button, .button { display: block; width: 100%; margin-top: 14px; padding: 11px; border: 0; border-radius: 10px;
  font: inherit; font-weight: 600; cursor: pointer; text-align: center; text-decoration: none; }
.primary { background: var(--pink); color: #fff; }
.secondary { background: transparent; color: inherit; border: 1px solid rgba(42, 37, 48, 0.2); }
.divider { margin: 22px 0 8px; text-align: center; font-size: 13px; opacity: 0.6; }
.error { background: #fbebeb; color: #8a1f30; padding: 10px 12px; border-radius: 10px; margin-bottom: 16px; }
.cancel { display: block; margin-top: 18px; text-align: center; font-size: 13px; color: inherit; opacity: 0.6; }
@media (prefers-color-scheme: dark) {
  body { background: #1d1a21; color: var(--ivory); }
  .card { background: #2A2530; }
  input, .secondary { border-color: rgba(246, 237, 230, 0.25); }
}
`

function page(title: string, body: string): string {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="referrer" content="no-referrer"><title>${escapeHtml(title)}</title><style>${STYLE}</style></head>
<body><main class="card">${body}</main></body></html>`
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
    `<h1>Sign in to OctoTEK</h1>
<p>Your settings and look will follow you to every computer you sign in on.</p>
${args.error ? `<div class="error">${escapeHtml(args.error)}</div>` : ''}
<form method="post" action="/v1/desktop/auth/email">
<input type="hidden" name="request" value="${id}">
<label for="email">Email</label>
<input id="email" name="email" type="email" autocomplete="email" required autofocus>
<button class="primary" type="submit">Email me a sign-in code</button>
</form>
${providers}
<a class="cancel" href="/v1/desktop/auth/cancel?request=${id}">Cancel and return to OctoTEK</a>`
  )
}

export function codePage(args: { requestId: string; email: string; error?: string }): string {
  const id = escapeHtml(args.requestId)
  return page(
    'Enter your code',
    `<h1>Check your email</h1>
<p>We sent an email to <strong>${escapeHtml(args.email)}</strong>. Open it <strong>on this computer</strong> and click the sign-in link, and OctoTEK will finish signing you in. If the email shows a code instead, type it below.</p>
${args.error ? `<div class="error">${escapeHtml(args.error)}</div>` : ''}
<form method="post" action="/v1/desktop/auth/verify">
<input type="hidden" name="request" value="${id}">
<input type="hidden" name="email" value="${escapeHtml(args.email)}">
<label for="code">Code (only if your email shows one)</label>
<input id="code" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6,10}" required autofocus>
<button class="primary" type="submit">Sign in</button>
</form>
<a class="cancel" href="/v1/desktop/auth/cancel?request=${id}">Cancel and return to OctoTEK</a>`
  )
}

export function messagePage(title: string, message: string): string {
  return page(title, `<h1>${escapeHtml(title)}</h1><p>${escapeHtml(message)}</p>`)
}
