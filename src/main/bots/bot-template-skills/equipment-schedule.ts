export const SKILL = `---
name: equipment-schedule
description: Build or update an HVAC equipment schedule spreadsheet from selections and the spec, and flag tags that don't match the drawings.
---

# Equipment schedule

## Columns by type

Use the office's existing schedule as the template when one is in the folder. Otherwise, per equipment type:

- **Air handlers and RTUs:** tag, area served, manufacturer and model, supply cfm, outdoor air cfm, ESP, cooling total and sensible MBH, heating MBH, EAT and LAT, fan motor hp, electrical (V/ph/Hz, MCA, MOCP), weight, notes.
- **Fans:** tag, service, cfm, ESP, rpm, motor hp, drive, electrical, sound (sones), weight.
- **VAV and terminal units:** tag, max and min cfm, inlet size, reheat type and capacity.
- **Pumps, chillers, boilers, VRF:** the same idea: duty, efficiency, electrical, weight.

## Rules

- One row per tag; tags exactly as on the drawings.
- Units in the column header, never in the cell.
- Electrical data must match the electrical schedule. Flag any difference.
- Keep a notes column for options and accessories.

## Cross-check

- Every tag on the drawing list is in the schedule, and every schedule tag is on a drawing.
- Capacities match the selections and the load calc totals.

## Deliver

Save the spreadsheet next to the project files (xlsx, or csv if asked), and report what changed, plus each mismatch as a question.
`
