export const SKILL = `---
name: equipment-schedule
description: Build or update an HVAC equipment schedule spreadsheet from selections, cut sheets and the spec, with every value traced to its source and tags checked against the drawings.
---

# Building an equipment schedule

The schedule is what the contractor prices and what submittals are reviewed against. Every number in it must come from a document, and a blank is better than a guess.

## Sources, in order of trust

1. The manufacturer's selection output for this project.
2. The load calculation and the air and water balance.
3. The cut sheet for the selected model.
4. The spec section and the basis of design.

Record the source of each value (file and page). If two sources disagree, keep the higher-trust value and list the conflict.

## Layout

One sheet per equipment type. One row per tag. Units in the column header, never in the cell. Every sheet starts with: tag, service or area served, location, basis-of-design manufacturer and model. Every sheet ends with: voltage/phase, motor hp or kW, MCA, MOCP, operating weight, remarks.

Columns by type:

- **Air handlers and rooftop units:** supply cfm, minimum outdoor air cfm, external or total static pressure (in. w.g.), fan bhp and motor hp. Cooling: total and sensible MBH, entering and leaving air DB/WB; for chilled water gpm, EWT/LWT and water pressure drop; for DX ambient, refrigerant, stages and EER/IEER. Heating: MBH, entering and leaving air, and the medium (hot water gpm and temperatures, gas input and output, or electric kW and stages). Filter MERV.
- **Fans:** cfm, static pressure, rpm, bhp, motor hp, drive, fan type, sound (sones or dBA), control.
- **Pumps:** gpm, head (ft), efficiency, motor hp, rpm, NPSH required, fluid, type, VFD.
- **Chillers:** tons, full-load kW/ton and IPLV, evaporator and condenser gpm, EWT/LWT and pressure drop (or design ambient for air-cooled), refrigerant.
- **Boilers:** input and output MBH, efficiency, fuel, gpm, EWT/LWT, pressure drop, turndown.
- **Terminal units:** inlet size, maximum, minimum and heating cfm, reheat MBH or kW, entering and leaving air, gpm, NC at design.
- **Split systems, heat pumps and VRF:** cooling and heating capacity at the design ambient (not nominal tons), SEER2, EER, HSPF2 or COP, refrigerant, paired unit tag.

Use the firm's own template when one exists. Its columns win over this list.

## Tags

- Follow the project's convention (AHU-1, RTU-2, EF-3, P-1A, VAV-2-07). Do not invent a new one.
- No duplicates. No gaps without a note.
- Compare the tag list with the drawings list in both directions: tags on the drawings missing from the schedule, and tags in the schedule missing from the drawings. Report both.

## Checks before you hand it over

- Cooling sensible MBH is close to 1.08 x cfm x air temperature difference / 1000.
- Coil gpm is close to MBH x 1000 / (500 x water temperature difference).
- Sum of coil gpm against pump gpm, and sum of terminal unit maximum cfm against air handler cfm (the difference is diversity: state it).
- Motor hp at or above bhp. MCA and MOCP match the cut sheet.
- Capacities are at the project's design conditions, including altitude and glycol.

List every check that fails. Do not adjust numbers to make a check pass.

## Updating an existing schedule

- Save a new copy with the date or revision in the name. Never overwrite the original.
- Change only the rows you were asked to change.
- Add a change log sheet: tag, column, old value, new value, source.

## Report

Say what you built or changed, then list: blanks still to fill (marked TBD in the sheet), source conflicts, failed checks, and tag mismatches with the drawings.
`
