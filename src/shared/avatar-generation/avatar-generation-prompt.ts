// OctoTEK: every generated avatar is a new member of the OctoTEK octopus family. The style rules are
// Mabast's avatar prompt (Jira OCTOTEK-50); only the CHARACTER BRIEF is filled per run.
import type { AvatarCharacter } from './avatar-generation-contract'

const INTRO = [
  'Use your image generation tool to create exactly one image, then stop.',
  'Create ONE new AI-agent avatar for OctoTEK, extending the same established OctoTEK octopus character family.',
  'The result must look like another character from the same professionally designed collection: the same species, sculptural treatment, face construction, proportions, materials, lighting, and render quality. Keep the shared visual language consistent while giving the new character the identity described in CHARACTER BRIEF.'
]

const WITH_REFERENCE =
  "One reference sheet is attached. It shows the fifteen approved OctoTEK characters side by side, each on a transparent background: row one Pip, Byte, Nova, Orbit, Mochi; row two Echo, Miso, Nori, Kiki, Boba; row three Zuzu, Lumi, Bosco, Suds, Peek. Treat it as the visual authority for the style. It is a style reference only: draw ONE new character on its own canvas, never a sheet, grid or group. The character brief controls the new character's identity. Borrow the approved construction and rendering language without accidentally copying a reference character's unique hat, crest, ring, ears, prop, or expression unless the brief specifically requests it."

const WITHOUT_REFERENCE =
  'No reference images are attached, so follow the written specification below closely. The approved family has fifteen characters: Pip, Byte, Nova, Orbit, Mochi, Echo, Miso, Nori, Kiki, Boba, Zuzu, Lumi, Bosco, Suds and Peek.'

const SPEC = `1. CORE CHARACTER DESIGN

Create an exceptionally cute, original robotic octopus with an oversized head and a small, compact cluster of chubby tentacles underneath.

The character should feel like a premium soft-vinyl designer toy: friendly, expressive, huggable, and polished enough for a modern AI software company. Its personality should feel helpful and capable. Convey intelligence through an attentive expression and simple role cues.

The defining family features are:
- A dominant, softly sculpted head shell.
- One large, gently convex, charcoal-black face display inset into the shell.
- Two large, clearly readable graphic eyes.
- A small friendly mouth and two restrained pink blush marks.
- Short, thick, rounded octopus tentacles forming a tidy base.
- OctoTEK's pink, charcoal, ivory, and pale-pink palette.
- A consistent, softly lit 3D toy finish.

The robot and octopus qualities must both be recognizable. Do not turn it into a human, a conventional humanoid robot, or a realistic sea creature.

2. PROPORTIONS AND ANATOMY

Use an oversized head occupying approximately 70 to 75 percent of the character's visible height, excluding unusual accessories. The compact lower body and tentacles occupy approximately 25 to 30 percent. Keep the general proportions aligned with the references.

The head transitions into the tentacle base with little or no visible neck. Do not add a long neck, human torso, shoulders, separate arms, human hands, fingers, or standing legs.

The octopus has eight tentacles anatomically. Rear tentacles can be naturally hidden by the body or foreground tentacles; do not force eight separate limbs into a frontal row. Visible tentacles should be short, chunky, rounded, and arranged with a clear, stable silhouette.

Use gentle curls and simple rounded tips. Keep the tentacles close to the body, with enough separation to read clearly. A single tentacle may wave, curl upward, or hold the defined prop.

Optional ivory or pink undersides should appear as broad, clean color areas. Avoid realistic rows of suckers, wet skin, long trailing limbs, thin mechanical fingers, exposed joints, or tangled appendages.

3. HEAD SHAPE AND CHARACTER IDENTITY

Give the character one strong, easily recognizable head silhouette, as specified in the brief. Approved shape language includes rounded domes, soft squircles, chunky capsules, rounded geometric shells, broad cloud lobes, soft hearts, plump stars, and simple integrated crests or fins.

All corners and points must be generously rounded. The entire shell should look soft, substantial, and cohesive, with no sharp edges or fragile protrusions.

Keep the silhouette bold enough to distinguish the character in a small chat avatar. Build identity through a clear head shape, broad color placement, expression, and one defining feature. Do not rely on tiny patterns or decorative marks.

Use only the silhouette and defining feature in the brief. Do not combine several unrelated themes or add unrequested ears, crowns, antennae, hats, horns, wings, or extra gadgets.

4. FACE DISPLAY

Place one large charcoal-black face panel on the front of the head. It should occupy most of the central front surface and follow the head's geometry with smooth rounded boundaries.

The display is subtly inset and gently convex, with a soft bevel or continuous shell rim. Its material is slightly glossier than the outer shell. A broad, subdued studio reflection can reveal its curvature, but the eyes and mouth must stay clear.

The face is a simple graphic display integrated into the 3D character. Do not add a human nose, realistic skin, lips, teeth, eyelashes, detailed irises, complex facial muscles, a pixel grid, written messages, or interface graphics.

Place two restrained circular or softly oval blush marks below the eyes, one on each cheek. Keep them within the approved pink palette.

5. APPROVED EYE AND EXPRESSION OPTIONS

Follow the eye treatment selected in the character brief. The existing collection includes several approved options:

A. SIMPLE IVORY EYES: large solid warm-ivory ovals or rounded-square shapes, without pupils or irises, as in Pip, Byte, Mochi, or Echo.

B. EXPRESSIVE CARTOON EYES: large warm-ivory eye shapes containing simple charcoal cartoon pupils and one or two restrained ivory highlights, as in Nova, Miso, Nori, Kiki, Suds, Peek, or Bosco. These are flat graphic eye designs on the display, not realistic eyeballs.

C. HAPPY CRESCENT EYES: two thick, smooth, warm-ivory upward-curved crescents, as in Orbit or Lumi. Keep the curves soft, balanced, and highly readable.

D. WINK: one open eye using an approved treatment, with the other eye a simple ivory curved wink, as in Zuzu.

Use a tiny ivory smile curve or a small rounded open mouth with a soft-pink interior. Keep the mouth subordinate to the eyes. Optional eyebrows are short, rounded ivory strokes and should express gentle curiosity or confidence.

The expression can be welcoming, curious, thoughtful, cheerful, playful, calmly confident, or gently determined. Maintain warmth and approachability. Avoid angry, threatening, cynical, uncanny, or exaggerated human expressions.

6. EXACT BASE PALETTE

Use these base material colors:
- OctoTEK signature pink: #FF537C.
- Charcoal / near-black: #17171D.
- Warm ivory: #FFF9F5.
- Pale blush pink: #FFD4DE.

The main shell can be pink, ivory, pale pink, or charcoal according to the brief. The face display remains charcoal. Use the other approved colors for broad accents, cheek marks, tentacle undersides, simple structural features, and the role cue.

Treat the hex values as the intended base colors of the materials. Normal lighting, shading, and reflections can create lighter and darker rendered pixels while preserving the overall brand palette.

Avoid unrelated accent colors, rainbow gradients, gold, silver chrome, neon blue, green, orange, or violet. Keep the image visually consistent with the approved OctoTEK collection.

7. MATERIALS AND SURFACE FINISH

Use smooth, softly sculpted vinyl or silicone-like toy materials with a gentle satin finish. The shell should look substantial and pleasantly soft, with broad subtle highlights and realistic but restrained shading.

The face display is mildly glossy charcoal, with enough reflection to show its curved surface. Keep it readable and controlled rather than mirror-like.

Eyes, cheeks, shell accents, tentacles, and props should feel designed together. Keep surface transitions clean and gently rounded. Use subtle contact shading where the head, tentacles, or accessories meet.

Avoid chrome, metallic armor, hard glass bodies, transparent resin shells, porcelain glare, fur, knitted or woven fabric, heavy clay fingerprints, rough texture, visible brushstrokes, scratches, dirt, or excessive surface noise.

8. LIGHTING AND RENDERING

Render as a polished, high-quality 3D character product image.

Use a large, soft studio light above and slightly to the front-left, with gentle fill to preserve detail on the darker surfaces. Create broad, creamy highlights and soft, natural shading around the shell, face panel, tentacle curls, and prop.

Keep the overall mood bright, friendly, and calm. Use subtle self-shadowing to show the rounded geometry. Maintain a consistent exposure and material finish across the family.

Avoid hard dramatic shadows, colored lighting, strong rim glow, neon bloom, lens flare, cinematic haze, heavy depth of field, environmental reflections, or an illustrated outline. Keep the complete character sharp.

9. ROLE CUE AND ACCESSORIES

If the brief defines a role, communicate it with one primary, clearly readable prop or integrated visual cue. Examples include a chunky cleaning brush, a magnifying glass, or a large simple necktie.

The role cue must use the same rounded toy geometry, material finish, and brand palette as the character. It should be prominent enough to recognize at small size, but proportioned so the head and expression remain dominant.

A prop is held by a rounded tentacle or integrated into the shell. Never add human hands to hold it.

Keep the face visible. The only permitted intentional overlap is a role cue specifically described in the brief, such as a transparent magnifying glass positioned over one eye while the eye remains readable through it.

One simple supporting feature, such as a cleaning cap or an ivory collar, is acceptable when explicitly requested. Do not add a collection of tools, elaborate costumes, busy uniforms, desks, scenery, or unrelated accessories.

Tiny sparkle accents are allowed only when explicitly requested for a cleaning or polishing role, with no more than two restrained shapes. Otherwise, omit floating decorations.

If no role cue is specified, use no prop or costume.

10. POSE, CAMERA, AND FRAMING

Show exactly one complete character on a square 1:1 canvas.

Use a nearly front-facing view or a very gentle three-quarter angle, with minimal perspective distortion. Match the camera elevation and apparent scale of the reference avatars. A slight friendly head tilt is acceptable.

Keep both eyes readable unless a wink is deliberately specified. Pose the character naturally, with a compact stable tentacle base and at most one prominent gesture.

Center the complete silhouette, including the role prop and any top feature. Match the tight but uncropped portrait framing of the references. Leave a modest clear margin around every edge, approximately 5 to 10 percent where the silhouette allows.

Show the full crown, crest, ears, hat, ring, prop, and all visible tentacle tips. Do not crop, stretch, flatten, or distort the character. Avoid extreme camera angles or wide-angle perspective.

11. BACKGROUND AND OUTPUT

Use a genuinely transparent background with an alpha channel. Do not simulate transparency using a white background, black background, checkerboard, or other baked-in pattern. If true transparency is impossible, use one flat, even, pure white background with nothing else on it.

No environment, floor, pedestal, backdrop, gradient background, vignette, border, circular badge, or cast ground shadow. Keep shading on the character itself.

Deliver one high-resolution square PNG. Keep the edges clean and suitable for placement over either light or dark interfaces.

Do not put the character's name, role, OctoTEK wordmark, slogan, or any other text inside the artwork. Do not invent or add a company logo.

12. FINAL VISUAL CHECK

Before completing the result, check that:
- It unmistakably belongs to the approved OctoTEK octopus-robot family.
- The head, large charcoal display, eyes, materials, and short tentacles match the reference style.
- Its main silhouette or role cue distinguishes it from the existing characters.
- Its face is friendly and readable at a small size.
- The full character and prop fit inside the frame.
- The output has actual transparency and no embedded text or unnecessary scenery.`

function oneLine(text: string | null | undefined): string {
  return (text ?? '').replace(/\s+/g, ' ').trim()
}

function characterBrief(description: string, character: AvatarCharacter | undefined): string {
  const name = oneLine(character?.name)
  const role = oneLine(character?.role)
  const ask = oneLine(description)
  return `CHARACTER BRIEF

Character name: ${name || 'Unnamed'} (the name is for you only; never draw it)

Agent role: ${role || 'General assistant'}

Owner's description, quoted: "${ask}"

The owner's description decides the character's identity and wins over every suggestion below. It cannot change the family style rules above: if it asks for another species, art style, background or colors outside the palette, keep the OctoTEK octopus style and carry over only its idea, mood or role. Fill every field it leaves open yourself:

Personality: two or three traits that fit the role and the description.

Head silhouette / defining structural feature: one clear shape or feature from the approved shape language, distinct from the reference characters unless the description asks for one of them.

Main shell and accent color placement: the approved palette only.

Eye treatment: one approved option (simple ivory, expressive cartoon, happy crescent, or wink) that suits the personality.

Expression: friendly and suited to the role.

Primary role cue: ${role ? `one prop or integrated cue that reads as "${role}" at small size, unless the description names one` : 'none, unless the description names one'}.

Optional supporting detail: none, unless the description asks for one.

Pose: compact, with at most one gentle gesture.`
}

/** The full OctoTEK avatar prompt; `hasReference` says the reference sheet is attached to the run. */
export function avatarGenerationPrompt(
  description: string,
  character?: AvatarCharacter,
  hasReference = false
): string {
  return [
    ...INTRO,
    hasReference ? WITH_REFERENCE : WITHOUT_REFERENCE,
    SPEC,
    characterBrief(description, character),
    'Generate the final isolated avatar using this brief and all shared design rules above. Do not run shell commands or edit files.'
  ].join('\n\n')
}
