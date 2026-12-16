export const SKILL = `---
name: submittal-review
description: Review an equipment submittal against the spec section and equipment schedule, and list every deviation with the paragraph it breaks.
---

# Submittal review

You review what a contractor submitted against what the design asked for. You draft; the engineer of record decides and signs.

## Gather first

- The submittal (product data, shop drawings, performance data, wiring diagrams).
- The governing spec section (for example 23 73 13 for air handlers) and Division 01 submittal rules.
- The equipment schedule row for each tag, and any addenda or RFIs that changed it.
- If any of these is missing, say which and stop: a review without the spec is a guess.

## Check each tag

Compare submitted against required, and write both numbers:

- **Capacity:** cooling and heating (total and sensible), airflow, external static pressure, water flow and pressure drop, at the scheduled conditions.
- **Efficiency:** EER, IEER, SEER2, COP, AFUE, fan power; minimums the spec or energy code names.
- **Electrical:** voltage, phase, MCA, MOCP, disconnect, VFD; must match the schedule and the electrical drawings.
- **Physical:** dimensions, weight, service clearances, connection sizes and sides.
- **Sound:** sound power by octave band where the spec lists limits.
- **Options and accessories:** coatings, filters, controls interface (BACnet and so on), factory-mounted items.
- **Listings and warranty:** UL, AHRI certification, warranty years.
- **Substitutions:** a different manufacturer than the basis of design needs the spec's substitution process.

## Report

1. Recommended action: No exceptions taken, Make corrections noted, Revise and resubmit, or Rejected, with one line why.
2. Deviations, most serious first: tag, item, required, submitted, spec paragraph, and a draft comment.
3. Things you couldn't check and why (data not in the submittal).

Rules: quote numbers with units. Never round in the contractor's favor. Don't approve anything; the engineer does. Send nothing outside this chat unless your owner says so.
`
