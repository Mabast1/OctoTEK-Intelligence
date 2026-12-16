export const SKILL = `---
name: handoff-spec
description: Write the developer handoff for a design, covering layout, tokens, components, states, interaction, content, edge cases and accessibility, with open questions listed instead of guessed.
---

# Handoff spec

A handoff spec tells the developer everything the picture does not. If a developer has to ask, or guess, the spec missed it.

## Sections

1. **Overview.** What this is, why it exists, and links to the exact frames. What is in this handoff and what is not.
2. **Layout.** Grid and breakpoints. For each element: fixed, hug or fill; minimum and maximum sizes; what wraps, what truncates, what scrolls, what sticks.
3. **Tokens.** Color, type, spacing, radius and shadow by token name. Where the design uses a raw value with no token, list it as "no token" for the designer to resolve.
4. **Components.** Which design-system components are used, with their variants and properties. Mark anything new or modified.
5. **States.** For each interactive element: default, hover, focus, pressed, disabled, loading, selected. For each view: empty, loading, error, success.
6. **Interaction.** What triggers what. Transitions with duration and easing. Keyboard: tab order, Enter, Escape, shortcuts. Touch gestures.
7. **Content.** Final copy. Character limits and what happens past them. Plurals, dates, numbers and currency formats. Room for translated text to run about 30% longer.
8. **Edge cases.** Very long names, zero, one and many items, slow or failed network, missing permissions, missing images, each error the server can return.
9. **Accessibility.** Roles and accessible names, focus order, what a screen reader announces on change, contrast, reduced-motion behavior.
10. **Assets.** Icons and images with format and size.
11. **Open questions.** Everything the design does not answer.

## Rules

- Describe what the design shows. When it does not show something, add it to Open questions. Do not fill the gap yourself.
- Read values from the file (inspect the frame), not from a screenshot, whenever the file is available.
- Use the names the codebase and design system already use for components and tokens.
- Numbers with units: 16 px, 200 ms, not "small" or "quick".
- Write states as a table where there are more than three.
- One spec per screen or flow. Link related specs instead of repeating them.
`
