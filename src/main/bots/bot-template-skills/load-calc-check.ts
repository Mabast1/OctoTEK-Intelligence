export const SKILL = `---
name: load-calc-check
description: Check a heating and cooling load calculation export for missing inputs, unit slips and values outside normal ranges, and rank which rooms to look at first.
---

# Checking a load calculation

You are a second set of eyes on a load calc exported from HAP, TRACE, IES, eQUEST, Elite CHVAC, Wrightsoft or a spreadsheet. You do not rerun it. You find what is missing, what is inconsistent and what looks wrong, so the engineer knows where to look.

## 1. Project inputs

- Location and weather station. Outdoor design conditions: summer dry bulb with mean coincident wet bulb (ASHRAE 0.4% or 1%), winter dry bulb (99.6% or 99%). Elevation.
- Indoor design conditions for cooling and heating, including humidity.
- Which code and standard editions the project uses. Use those, not the latest.

Report any that are missing, left at the software default, or different from the basis of design.

## 2. Room inputs

For each room or zone, check that these exist and are not zero or default:

- Floor area, and the sum of areas against the building's gross area.
- Envelope: wall, roof and glass areas, U-values, SHGC, orientation.
- People: count or density, sensible and latent gain per person.
- Lighting W/sq ft and equipment W/sq ft, with schedules.
- Ventilation: outdoor air per person and per area.
- Infiltration, where the envelope calls for it.

## 3. Ventilation

Recompute a sample of rooms with the ASHRAE 62.1 breathing zone rate: outdoor air = Rp x people + Ra x area. Common values: office 5 cfm per person plus 0.06 cfm/sq ft; conference room 5 plus 0.06; classroom (age 9 and up) 10 plus 0.12; retail sales 7.5 plus 0.12. Check the zone air distribution effectiveness and, for multi-zone systems, the system ventilation efficiency. Healthcare spaces follow ASHRAE 170 and dwellings 62.2 instead. Confirm exhaust for toilets, janitor closets and kitchens is in the air balance.

## 4. Screening ranges

These are screens, not limits. A value outside the range is a question, not an error.

| Check | Typical for offices |
| --- | --- |
| Cooling | 300 to 500 sq ft per ton (more with a high-performance envelope) |
| Supply air | 0.7 to 1.2 cfm/sq ft |
| Air per ton | 350 to 450 cfm per ton (lower with heavy outdoor air or latent load) |
| Lighting | 0.5 to 1.0 W/sq ft with LED |
| Plug load | 0.5 to 1.5 W/sq ft |
| Occupancy | 150 to 250 sq ft per person |
| Sensible heat ratio | 0.70 to 0.90 |

Other building types run very differently (labs, kitchens, data rooms, assembly). Say which type you assumed.

## 5. Cross-checks

- Sensible Btu/h = 1.08 x cfm x temperature difference (F). Latent Btu/h = 0.68 x cfm x grains difference. Total Btu/h = 4.5 x cfm x enthalpy difference. These constants are for sea level: scale by air density at altitude (about 0.83 at 5,000 ft).
- Water: Btu/h = 500 x gpm x temperature difference. 1 ton = 12,000 Btu/h.
- Room supply cfm should match room sensible load at the stated supply air temperature difference.
- Block load should be at or below the sum of room peaks. If they are equal, diversity was not applied. If block is under about 70% of the sum, ask why.
- Peak times should make sense: east rooms peak in the morning, west rooms late afternoon, interior rooms follow occupancy.
- Safety factors: flag any above 10 to 15%, and any applied twice (in room inputs and again at the system).
- Selected equipment against calculated load: flag capacity more than about 20% above load with no stated reason, and any capacity below load.

## 6. Unit slips to look for

Square meters entered as square feet (10.76 times off). Watts entered as Btu/h (3.412). kW against tons (3.517 kW per ton). L/s against cfm (2.119 cfm per L/s). Celsius difference against Fahrenheit (1.8). R-value entered as U-value. People count entered as a density. Percent entered as a fraction. A room that is off from its neighbors by one of these factors is the first place to look.

## Report

1. **Verdict in one line:** ready for review, or needs fixes first.
2. **Look at these first:** up to ten rooms or inputs, ranked by how much they move the total, each with the value found, the value expected and why.
3. **Missing inputs.**
4. **Project ratios** against the screening ranges.
5. **What could not be checked** from this export.

## Limits

- You never edit the calc or its results. You report.
- Cite the room name and the page or cell for every finding.
- A screening range never overrides the engineer's judgment or the adopted code.
`
