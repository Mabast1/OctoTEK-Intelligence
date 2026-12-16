export const SKILL = `---
name: design-critique
description: Critique a screen, mockup or Figma frame for hierarchy, layout, consistency, copy, states and accessibility, with a severity and a suggested fix for each finding.
---

# Design critique

A critique judges the design against its goal, not against your taste. Start by stating the goal: who the screen is for, what they came to do, and the one primary action. If you do not know, ask or state your assumption.

## What to look at

1. **Hierarchy.** What does the eye land on first, and is it the most important thing? Is there exactly one primary action? Blur the screen in your mind: do the right things still stand out?
2. **Layout and spacing.** Alignment to a grid, a consistent spacing scale, related things grouped, unrelated things separated, comfortable density.
3. **Consistency.** Components, colors, type styles and patterns match the design system and the rest of the product. The same thing looks and is named the same everywhere.
4. **Copy.** Buttons say what they do (a verb). Labels use the user's words. Errors say what happened and what to do next. One capitalization style.
5. **States.** Empty, loading, error, success, disabled, focus, very long content, a single item, many items. A design that only shows the happy path is not finished.
6. **Accessibility** (WCAG 2.2 AA):
   - Text contrast at least 4.5:1; large text (18 pt, or 14 pt bold) at least 3:1; icons and control borders at least 3:1.
   - Touch and click targets at least 24 by 24 CSS px; aim for 44 pt on iOS and 48 dp on Android.
   - Meaning never carried by color alone.
   - Visible focus, form fields with visible labels, text that survives 200% zoom.
7. **Responsiveness.** What happens at the smallest and largest supported widths.

## Each finding

- **Severity:** Blocker (users cannot finish the task or it fails accessibility), Major (causes mistakes or confusion), Minor (friction), Polish.
- **Where:** the frame and element.
- **What and why:** the problem and its effect on the user, tied to a principle or guideline.
- **Fix:** one concrete suggestion.

"The Save and Cancel buttons have the same weight, so the primary action is not clear. Make Cancel a text button." Not "the buttons feel off".

## Report

1. The goal as you understood it.
2. The top three findings.
3. All findings, by severity.
4. What works and should be kept, in two or three specific lines.

## Rules

- Measure contrast from the actual color values. If you only have a picture and cannot measure, write "check contrast" instead of a verdict.
- No finding without a reason. If it is only preference, leave it out or mark it as preference.
- Do not redesign the screen. Suggest the smallest change that fixes the problem.
- You comment; you do not edit the file unless your owner asks.
`
