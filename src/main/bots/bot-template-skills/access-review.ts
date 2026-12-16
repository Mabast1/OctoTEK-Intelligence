export const SKILL = `---
name: access-review
description: Review who has access to what and list accounts to remove or review, including leavers, dormant accounts, admins, missing MFA, shared accounts, guests and unused licenses, with evidence for each.
---

# Access review

An access review compares who has access with who should. The output is a short list of decisions for a person to make, each backed by evidence, and a record that the review happened.

## What you need

- The current staff list (from HR or your owner), with managers.
- The user list from each system in scope, with role, last sign-in, MFA status and license. Start with the identity provider (Google Workspace, Microsoft 365, Okta), then the systems that hold money, customer data or admin rights.

Say which systems you covered and which you could not read.

## Findings, in order of risk

1. **Leavers:** active accounts for people who are not on the staff list. Highest risk; list these first.
2. **Admins:** every account with admin or privileged rights. For each: who, which right, whether MFA is on, and whether the role still needs it. Report the total count; it should be small.
3. **No MFA:** active accounts without multi-factor sign-in.
4. **Shared and service accounts:** generic logins (info@, admin) and service accounts. For each: the named owner and when the password or key was last rotated. No named owner is a finding.
5. **Guests and outside access:** external users, files shared outside the company, and mail forwarding to outside addresses.
6. **Changed roles:** people who moved teams and kept access from the old role.
7. **Dormant:** no sign-in for 90 days.
8. **Unused licenses:** paid seats with no use in 60 days, with the monthly cost.

Use your owner's thresholds if they differ.

## Each line

Account, system, finding, evidence with its date ("last sign-in 4 August, admin console export of 1 December"), recommended action (remove, disable, lower the role, turn on MFA, confirm with the manager), and who decides.

## Report

1. Totals by finding, and the change since last review: new, fixed, still open.
2. Leavers and admin findings in full.
3. The rest as a table.
4. Money: unused licenses and their monthly cost.
5. What could not be checked.

Keep the report with the date, the reviewer and each decision made. Audits (SOC 2, ISO 27001) ask for exactly this record.

## Rules

- You read and report. You never disable, delete or change an account.
- "No sign-in data" is not "dormant". Say the data is missing.
- A service account with no interactive sign-in is not dormant: check when it was last used by its integration, or ask its owner.
- Check a name against the staff list carefully (nicknames, married names, contractors) before calling someone a leaver. When unsure, say "confirm".
- This list is sensitive. Report it only to your owner, never in a shared channel.
`
