export const SKILL = `---
name: runbook-format
description: Write a step-by-step runbook with when to use it, exact steps, a check after each step and how to undo.
---

# Runbook format

## Sections

1. **When to use this:** the symptom or request, in the words people use.
2. **Before you start:** access and tools needed, and time it takes.
3. **Steps:** numbered; each one exact (menu path, command, setting), followed by how to check it worked.
4. **If it didn't work:** the common failures and what to do.
5. **Undo:** how to go back.
6. **Owner and last checked date.**

## Rules

- One action per step. Copyable commands in code blocks.
- No secrets in the runbook; say where to get them.
- Mark any step that affects other people.
`
