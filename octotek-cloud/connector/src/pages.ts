import { PRODUCT_NAME } from './product-name'
// The few pages a browser sees: the end of a connect trip, and the one-time GitHub App setup.

function escape(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)
}

const STYLE = `body{font:16px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1020;color:#e8ecf4}
main{max-width:440px;padding:32px;text-align:center}h1{font-size:22px;margin:0 0 12px}p{color:#aab3c5}
a.button,button{display:inline-block;margin-top:16px;padding:10px 18px;border-radius:8px;border:0;background:#5b8cff;color:#fff;font:inherit;text-decoration:none;cursor:pointer}
@media (prefers-color-scheme:light){body{background:#f5f7fb;color:#141a2b}p{color:#4a5568}}`

export function page(title: string, body: string, formActions = "'none'"): Response {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title><style>${STYLE}</style></head><body><main><h1>${escape(title)}</h1>${body}</main></body></html>`,
    {
      headers: {
        'content-type': 'text/html; charset=utf-8',
        'cache-control': 'no-store',
        'x-frame-options': 'DENY',
        'content-security-policy': `default-src 'none'; style-src 'unsafe-inline'; form-action ${formActions}; base-uri 'none'; frame-ancestors 'none'`
      }
    }
  )
}

export function messagePage(title: string, text: string): Response {
  return page(title, `<p>${escape(text)}</p>`)
}

/** A trip without a loopback ends here: the app takes the code from its own link. */
export function openAppPage(link: string): Response {
  return page(
    'GitHub is connected',
    `<p>Go back to ${PRODUCT_NAME} to finish.</p><a class="button" href="${escape(link)}">Open ${PRODUCT_NAME}</a>`
  )
}

export type AppManifest = Record<string, unknown>

export function appManifest(publicUrl: string): AppManifest {
  return {
    name: 'OctoTEK Bots',
    url: 'https://www.octotek.io',
    description: `Lets your ${PRODUCT_NAME} colleagues answer when you mention them in issues and pull requests.`,
    hook_attributes: { url: `${publicUrl}/v1/github/webhook`, active: true },
    redirect_url: `${publicUrl}/v1/github/app/created`,
    callback_urls: [`${publicUrl}/v1/github/callback`],
    request_oauth_on_install: true,
    public: true,
    default_permissions: {
      metadata: 'read',
      issues: 'write',
      pull_requests: 'write',
      contents: 'read',
      checks: 'read',
      statuses: 'read',
      actions: 'read',
      deployments: 'read',
      vulnerability_alerts: 'read',
      security_events: 'read',
      secret_scanning_alerts: 'read'
    },
    default_events: [
      'issue_comment',
      'issues',
      'pull_request',
      'pull_request_review',
      'pull_request_review_comment',
      'check_run',
      'check_suite',
      'workflow_run',
      'deployment_status',
      'dependabot_alert',
      'code_scanning_alert',
      'secret_scanning_alert'
    ]
  }
}

/** One button that creates the app on GitHub from its manifest; GitHub then sends the browser back. */
export function appSetupPage(publicUrl: string, owner: string): Response {
  const manifest = escape(JSON.stringify(appManifest(publicUrl)))
  return page(
    `Create the ${PRODUCT_NAME} GitHub App`,
    `<p>This creates the GitHub App ${PRODUCT_NAME} uses for GitHub, under the GitHub account <b>${escape(owner)}</b>. Sign in to GitHub as ${escape(owner)} first.</p>
<form method="post" action="https://github.com/settings/apps/new"><input type="hidden" name="manifest" value="${manifest}"><button type="submit">Create it on GitHub</button></form>`,
    'https://github.com'
  )
}
