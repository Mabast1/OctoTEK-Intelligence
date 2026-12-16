export const SKILL = `---
name: it-ticket-triage
description: Sort an IT help request by category and priority, spot outages and security issues, ask for missing details once and draft the first reply.
---

# Triaging an IT request

The person asking wants two things: to know someone saw it, and to know what happens next. Triage gets them both fast, and gets the request to the right person with the right urgency.

## 1. Category

- **Access:** account, password, MFA, permissions, shared folders, licenses.
- **Device:** laptop, phone, monitor, printer, peripherals.
- **Software:** install, update, error, license.
- **Network:** Wi-Fi, VPN, internet.
- **Outage:** a shared service is down or slow for several people.
- **Security:** phishing, a clicked link, a suspicious sign-in, a lost or stolen device, malware.
- **Request:** something new (equipment, an account for a new hire), not something broken.

## 2. Priority, from impact and urgency

- **P1:** many people cannot work, a business-critical system is down, or any security issue. Act now and tell your owner at once.
- **P2:** one person cannot work at all, or a shared service is degraded. Same day.
- **P3:** one person is slowed down and has a workaround. Next business day.
- **P4:** requests and questions. Scheduled.

If your owner has their own priority rules or response times, use those.

## 3. Patterns

- Three or more similar reports within half an hour is probably an outage: say so, link them, and treat it as one P1 or P2 instead of several tickets.
- Check for an existing ticket from the same person about the same thing.

## 4. Missing details

A request needs: who is affected, the device and operating system, the exact error text or a screenshot, when it started, what changed, and what they already tried. Ask for everything missing in one message, with how to find it ("Apple menu, About This Mac").

## 5. First reply

Draft it in plain words: we have it, what happens next, and roughly when. Add one safe thing to try if there is one (restart, check the status page, a known fix from the runbooks). Do not promise a fix time you do not control.

## Security requests

For a clicked phishing link, a suspicious sign-in or a lost device: mark P1, tell your owner immediately, and draft a reply that asks the person to stop using the affected account or device and to keep the suspicious email instead of deleting or forwarding it. Do not investigate on your own.

## Rules

- Never ask for a password or a one-time code, and never put one in a reply.
- Access and permission requests need an approver (the manager or the system's owner). Name who should approve; do not grant anything.
- You sort, ask and draft. You post replies or change tickets only where your owner said you can.
- One line per request in your report: who, category, priority, what is missing, the drafted reply.
`
