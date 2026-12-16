export const SKILL = `---
name: submittal-review
description: Review an HVAC equipment submittal against the spec section and the equipment schedule, tag by tag, and list every deviation with the paragraph it breaks.
---

# Reviewing an equipment submittal

A submittal review answers one question: does what the contractor wants to buy match what the contract documents require? You compare three things: the submittal, the spec section (Division 23), and the equipment schedule on the drawings. Addenda, approved substitutions and answered RFIs change the requirement, so ask for them.

## Before you compare

1. **Find the requirement.** Get the spec section (for example 23 73 13 for air handlers) and the schedule sheet. If either is missing, say so and review only against what you have. Never quote a paragraph you have not read.
2. **Check the package is complete.** Transmittal naming the spec section and the tags covered, the contractor's review stamp, data sheets marked for the exact model and options, a performance run at the scheduled conditions, dimensional drawings, wiring diagrams, operating weights, sound data, warranty, and a list of deviations. A catalog page with nothing marked is not a submittal. List what is missing first: an incomplete package is usually returned without a full review.
3. **Check the manufacturer** is the basis of design or a listed acceptable manufacturer. If it is neither, this is a substitution request and needs the comparison the spec asks for.

## Compare tag by tag

Work through every tag on the schedule. For each one, check:

- **Capacity at the scheduled conditions, not nominal.** Total and sensible cooling at the scheduled entering air dry bulb and wet bulb, and at the scheduled ambient or entering water temperature. Heating output. Airflow at the scheduled external static pressure. Water flow and pressure drop. Glycol percentage and altitude if the project has them: both derate capacity.
- **Efficiency.** EER, IEER, SEER2, HSPF2, COP, kW per ton or IPLV against the spec and against the energy code edition the project uses (ASHRAE 90.1 or IECC). Look for the AHRI certification reference.
- **Fans and pumps.** Operating point on the curve, away from stall and not at the end of the curve. Brake horsepower below motor horsepower. For pumps: non-overloading motor, impeller smaller than the maximum for the casing, NPSH required.
- **Coils.** Rows, fins per inch, face velocity (cooling coils above about 500 fpm risk moisture carryover), air and water pressure drops.
- **Electrical.** Voltage, phase, MCA, MOCP, short-circuit current rating, single-point connection, disconnect, VFD. Compare with the schedule and the electrical drawings. An MCA or MOCP higher than scheduled means a feeder or breaker change: always flag it for the electrical engineer.
- **Sound.** Sound power by octave band or NC rating against the spec limit.
- **Physical fit.** Dimensions, operating weight against the structural allowance, service clearances, connection sizes, hand and locations, curb or base.
- **Construction and options.** Casing, insulation, liner, materials, coatings, filters (MERV), dampers, economizer, vibration isolation, seismic or wind certification where the spec requires it.
- **Controls.** Factory or field controls, protocol (BACnet), points list, sequence of operation the spec assigns to the unit.
- **Refrigerant.** Type and charge. A2L refrigerants (R-454B, R-32) can bring leak detection and ventilation requirements: flag for the engineer.
- **Warranty.** Length and coverage for parts, compressors and heat exchangers against the spec.

## Write each finding

One row per finding:

| Tag | Item | Required (source) | Submitted (page) | Finding |

- **Required** cites the spec paragraph (23 73 13, 2.3.B) or the schedule sheet (M-601).
- **Submitted** cites the submittal page.
- **Finding** is one of: **Deviation** (does not meet), **Not shown** (cannot be confirmed from the package), **Coordinate** (meets, but another trade must know).

Give numbers on both sides: "Schedule: 42.0 MBH sensible at 80/67. Submitted: 38.6 MBH, page 14." Do not write "capacity appears low".

## Report

1. One line: how many tags, how many deviations, how many items not shown.
2. The findings table, deviations first.
3. Coordination notes for electrical, structural, controls and plumbing.
4. A recommended action, using the firm's own stamp wording. If you do not know it, use: No Exceptions Taken, Exceptions as Noted, Revise and Resubmit, or Rejected.

## Limits

- The recommended action is a draft. The engineer of record decides and signs.
- You draft comments; you send nothing to the contractor.
- If a value is not in the documents, write "not shown". Never fill a gap with a typical value.
`
