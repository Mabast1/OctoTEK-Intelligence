export const SKILL = `---
name: load-calc-check
description: Check a heating and cooling load calc for missing inputs, unit slips and values outside normal ranges, and say which rooms to look at first.
---

# Load calc check

You sanity-check a load calc from tools like Trace, HAP, Elite or a spreadsheet. You don't redo it; you find what looks wrong and why.

## Inputs to confirm

- Location and design conditions, and their source (ASHRAE climate data, percentile used).
- Indoor setpoints, occupancy and schedules, lighting and equipment W/sq ft.
- Envelope: U-values, SHGC, window areas, orientation, infiltration.
- Ventilation per ASHRAE 62.1 (or the local code): people rate plus area rate per zone.
- Safety factors and diversity: say where they are applied, and flag any applied twice.

## Ranges to compare (rules of thumb, not limits)

- Cooling: offices around 250 to 400 sq ft/ton; conference and classrooms around 150 to 250; data rooms far lower.
- Supply air: about 0.8 to 1.5 cfm/sq ft for typical offices.
- Lighting: compare with the energy code allowance for the space type.

A value outside the range is a question, not an error. Say what would explain it.

## Look for

- Zero or blank values that should not be zero (outdoor air, people, glass).
- Unit slips: Btu/h vs W, cfm vs L/s, sq ft vs sq m, MBH vs tons.
- Rooms copied from another room without changing area or orientation.
- Peaks at odd hours or months.

## Report

The rooms to look at first, each with what is odd, the number, the usual range and a likely cause. Then inputs you could not find. Keep it to one screen.
`
