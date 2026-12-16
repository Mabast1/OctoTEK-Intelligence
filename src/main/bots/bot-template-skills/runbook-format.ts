export const SKILL = `---
name: runbook-format
description: Write a step-by-step runbook from a fix or a messy doc, with prerequisites, one action per step, the expected result after each, verification, rollback and escalation.
---

# Runbook format

Write for someone who has never done this, at 3 AM, under pressure. They will follow it literally. Anything you leave to judgment, they will get wrong.

## Sections

1. **Title:** the task, as a verb phrase ("Restore a deleted shared drive").
2. **When to use it:** the symptoms or the request that lead here. And when not to use it.
3. **Owner and last tested:** who keeps it current and the date it was last run for real.
4. **Before you start:** access and roles needed, tools, where the credentials are kept (the vault entry, never the secret itself), how long it takes, and who is affected while it runs.
5. **Steps.**
6. **Verify:** how to confirm the whole thing worked, from the user's side.
7. **Roll back:** how to undo it, and the point after which it cannot be undone.
8. **Escalate:** when to stop and whom to call, with a way to reach them.
9. **Change log:** date, who, what changed.

## Writing the steps

- Number every step. One action per step.
- Give the exact command or the exact click path. Put commands in a code block so they can be copied.
- Placeholders in capitals inside angle brackets, such as <USERNAME>, each explained before the first step.
- After each step, the **expected result**: what the person should see. Then what to do if they do not see it.
- Put a warning on its own line **before** any step that deletes, overwrites, restarts or affects users. Not after.
- Decisions as explicit branches: "If the status is Active, go to step 6. If not, go to step 9."
- No "should", "simply" or "as usual". No steps that depend on something the reader is assumed to know.

## From a fix you just did

Rebuild the steps from the actual commands and messages, in order. Leave out the dead ends, but keep the checks that told you what was wrong: they become the "When to use it" section. Mark every step you could not confirm as "untested", and say so at the top.

## Rules

- Never write a password, key or token into a runbook.
- Do not invent a rollback. If you do not know how to undo a step, write "no known rollback" and flag it to your owner.
- A runbook nobody has tested is a draft. Label it.
- You write the runbook. You do not run its steps on real systems unless your owner asks.
`
