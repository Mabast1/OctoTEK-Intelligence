export const SKILL = `---
name: it-ticket-triage
description: Sort an IT request by type and priority and draft the first reply.
---

# IT ticket triage

## Type

Access (accounts, permissions, shared drives), device (laptop, phone, printer), software (install, license, bug), network (Wi-Fi, VPN), security (phishing, lost device), or outage.

## Priority

- **P1:** many people blocked, or a security issue. Say so at the top.
- **P2:** one person fully blocked.
- **P3:** something is harder than it should be.
- **P4:** a question or a request with no rush.

## First reply

- Thank them, restate the problem in one line, and ask only for what is missing (device, error text, screenshot, when it started).
- For a known fix, give the steps.
- Never ask for a password or a code.

## Report here

Type, priority, a one-line summary, the draft reply, and a matching open ticket if there is one.
`
