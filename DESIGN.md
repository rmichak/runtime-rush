---
name: Runtime Rush
description: Python interview practice played as a solid-state pinball machine.
colors:
  cabinet-950: "oklch(0.16 0.06 268)"
  cabinet-900: "oklch(0.21 0.095 266)"
  cabinet-800: "oklch(0.27 0.13 265)"
  cabinet-700: "oklch(0.33 0.16 264)"
  cabinet-600: "oklch(0.42 0.19 263)"
  cabinet-500: "oklch(0.53 0.2 262)"
  cabinet-300: "oklch(0.76 0.115 258)"
  cabinet-200: "oklch(0.87 0.065 258)"
  flame-400: "oklch(0.7 0.2 36)"
  flame-500: "oklch(0.63 0.23 32)"
  flame-600: "oklch(0.54 0.215 30)"
  flame-700: "oklch(0.44 0.18 29)"
  sun-200: "oklch(0.95 0.1 100)"
  sun-400: "oklch(0.88 0.17 95)"
  sun-500: "oklch(0.81 0.17 84)"
  sun-700: "oklch(0.6 0.14 75)"
  cream-50: "oklch(0.975 0.02 95)"
  cream-100: "oklch(0.945 0.035 92)"
  cream-200: "oklch(0.895 0.05 90)"
  cream-300: "oklch(0.82 0.06 88)"
  ink: "oklch(0.19 0.06 268)"
  ink-soft: "oklch(0.4 0.08 266)"
  jade: "oklch(0.8 0.19 152)"
  jade-700: "oklch(0.5 0.13 152)"
  plasma: "oklch(0.74 0.19 50)"
  violet: "oklch(0.7 0.19 305)"
  display-glass: "oklch(0.13 0.02 50)"
typography:
  lettering:
    fontFamily: "Bungee, 'Arial Black', sans-serif"
    fontSize: "clamp(2.4rem, 6vw, 3.5rem)"
    fontWeight: 400
    lineHeight: 0.95
    letterSpacing: "0.005em"
  display:
    fontFamily: "Bungee, 'Arial Black', sans-serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.01em"
  heading:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(2rem, 5vw, 3rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.015em"
    fontVariation: "'wdth' 116"
  body:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.085em"
    fontVariation: "'wdth' 78"
  button:
    fontFamily: "Archivo, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "0.07em"
    fontVariation: "'wdth' 82"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, 'SF Mono', Menlo, monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.6
    fontFeature: "'liga' 0, 'calt' 0"
rounded:
  cell: "6px"
  slot: "8px"
  field: "9px"
  bezel: "10px"
  inset: "12px"
  card: "14px"
  pill: "999px"
spacing:
  gutter: "1rem"
  gutter-wide: "1.5rem"
  card-pad: "1.75rem"
  page-top: "2.5rem"
  section: "4rem"
  section-wide: "5rem"
  container: "72rem"
components:
  button:
    backgroundColor: "{colors.cabinet-600}"
    textColor: "{colors.cream-50}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "0.7rem 1.35rem"
    height: "2.75rem"
  button-sun:
    backgroundColor: "{colors.sun-400}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  button-flame:
    backgroundColor: "{colors.flame-600}"
    textColor: "{colors.cream-50}"
    rounded: "{rounded.pill}"
  button-cream:
    backgroundColor: "{colors.cream-100}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  button-sm:
    padding: "0.5rem 0.95rem"
    height: "2.25rem"
  rule-card:
    backgroundColor: "{colors.cream-50}"
    textColor: "{colors.ink}"
    rounded: "{rounded.card}"
    padding: "1.75rem"
  apron:
    backgroundColor: "{colors.cabinet-900}"
    textColor: "{colors.cream-50}"
    rounded: "{rounded.card}"
    padding: "1.75rem"
  bezel:
    backgroundColor: "{colors.display-glass}"
    rounded: "{rounded.bezel}"
    padding: "7px"
  field:
    backgroundColor: "white"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "0.6rem 0.85rem"
    height: "2.9rem"
  nav-item:
    textColor: "{colors.cabinet-200}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0.5rem 0.75rem"
  nav-item-current:
    backgroundColor: "{colors.cabinet-700}"
    textColor: "{colors.sun-400}"
  target-slot:
    backgroundColor: "oklch(0.12 0.04 268)"
    rounded: "{rounded.slot}"
    width: "2.5rem"
    height: "3.1rem"
---

# Design System: Runtime Rush

## Overview

**Creative North Star: "The Solid-State Table"**

Runtime Rush is drawn as a solid-state pinball machine from the era when the cabinet was screen-printed and the score lived on an orange dot-matrix display. Every screen is a part of that machine: the landing page is the backglass, the level map is the playfield, the forms and rules are cream instruction cards under the glass, the control panels are the dark apron, and every number that matters is counted out on the display. The world was chosen to refuse the dark IDE with one neon accent.

The print is flat and loud. Colour is solid ink with a 2px ink outline, never a soft wash. The only things that glow are things a real machine would light: lamp inserts, marquee bulbs, and the display. The product brief asks for "flashy" and "fun", and that is binding, but the flash is earned: a lamp is dark until the player clears its level, a zone's pinstripe is dull until the player reaches that zone.

Copy is plain-spoken and written in the machine's own words (ball save, hurry-up, nudge, drop targets, drained). No em dashes anywhere in the interface.

**Key Characteristics:**
- Cobalt cabinet ground with a printed halftone grain on every screen.
- Cream instruction cards keyed in flame red; dark cobalt apron panels for controls.
- Outlined, block-shaded backglass lettering for page titles, set at a slight counter-clockwise tilt.
- Moulded pill buttons with a visible side wall that travel down when pressed.
- Tinted lamp inserts that light only when something is earned.
- A plasma dot-matrix display that owns the numbers that matter.

## Colors

Screen-print inks on a cobalt cabinet: one dominant ground, two loud inks (sunburst yellow and flame red), cream for paper and type, and a set of insert colours that only appear as lamps and zone keys. The stylesheet (`src/app/globals.css`, Tailwind 4 `@theme`) is the single source; OKLCH is canonical.

### Primary
- **Cabinet Cobalt** (`cabinet-800`): the ground of every screen, printed with a halftone dot (`cabinet-700` at 55%, 11px grid). `cabinet-900` is the apron, top rail, footer and full-bleed dark bands. `cabinet-950` is a sunk well (the score pill in the rail). `cabinet-700` is hover and current-item fill on cobalt, and the lane the lamps sit on. `cabinet-600` is the default button face, sunburst rays, and the unlit pinstripe. `cabinet-500` is the focus ring on white fields and link underlines. `cabinet-300` is locked or dark text. `cabinet-200` is secondary text on cobalt.

### Secondary
- **Sunburst Yellow** (`sun-400`): lit lamps, the start button, the current nav item, focus rings, text selection, scores set in text, anything won. `sun-700` is the yellow button's side wall. A full-bleed `sun-400` band with ink type closes the landing page.
- **Flame Red** (`flame-600`): the pinstripe on every cream card and the button that commits ("Press start" on the yellow band). `flame-500` is the block shade on lettering and a failed target. `flame-700` is flame as text on cream (errors, prices, pointer names). `flame-400` is flame as text or pinstripe on cobalt.

### Tertiary
- **Insert colours**, one per zone, defined once in `src/components/zone.ts` as a lamp, a text colour and a pinstripe value: zone 1 **Jade**, zone 2 **Sunburst**, zone 3 **Plasma**, zone 4 **Flame**, zone 5 **Violet**. Jade also means "passed" (a dropped target's lamp, "Paid" in `jade-700` on cream).
- **Plasma Orange** (`plasma`): the dot-matrix display. Its four dot shades are fixed in `src/components/dmd.tsx` (unlit, dim, mid, full) on **Display Glass** (`display-glass`), a near-black warm brown that is also the bezel.

### Neutral
- **Cream** (`cream-50`): the instruction card and all primary text on cobalt. `cream-100` and `cream-300` are the cream button's face and side wall. `cream-200` to `cream-300` shade a dropped target plate.
- **Ink** (`ink`): every outline, all text on cream and on yellow. **Soft Ink** (`ink-soft`): secondary text on cream, placeholders, captions.
- **White**: only as paper set into a cream card (text fields, hint rows, the tutor's chat bubble). Never a page background.

### Named Rules
**The Earned Light Rule.** Saturated insert colour appears only where the player has reached it. An unlit lamp is tinted plastic darkened along its own hue; an unreached zone's name is `cabinet-300` and its pinstripe is `cabinet-600`.

**The One Map Rule.** A zone's colour is always read from `zone.ts`. Never pick a zone colour by hand on a new screen.

**The Ink Outline Rule.** Every printed shape (card, panel, button, lamp, field, band edge) carries a 2px ink border. Dividers inside a cream card are 2px ink at 15%.

## Typography

**Display Font:** Bungee (with Arial Black, sans-serif)
**Body Font:** Archivo variable, width and italic axes loaded (with ui-sans-serif, system-ui, sans-serif)
**Label/Mono Font:** JetBrains Mono (with ui-monospace, SF Mono, Menlo)

**Character:** Bungee is sign-painter's block lettering for the backglass. Archivo does everything else by moving along its width axis: wide and leaning for headings, condensed caps for silkscreen labels and button caps, normal width for reading.

### Hierarchy
- **Lettering** (`.lettering`; Bungee 400, uppercase, line-height 0.95): page titles only. Cream face, 0.11em ink outline, flame block shade. Always tilted counter-clockwise from its left edge: 2 degrees on inner pages (`clamp(2.4rem, 6vw, 3.5rem)`), 3 degrees on the landing title (`clamp(3.4rem, 11vw, 6rem)`). Add `.lettering-sun` for a yellow face (the second line of the wordmark, a winning payout verdict). `.lettering-sm` swaps the five-layer shade for two layers and is for the 1.35rem wordmark in the top rail.
- **Display** (`.display`; Bungee 400, uppercase, line-height 1, no outline): zone names (1.5rem, in the zone's colour), card headings on cream (`clamp(1.9rem, 4.5vw, 2.75rem)`, or 1.875rem in a small card), numbers printed on lamps.
- **Heading** (`.heading`; Archivo 800 italic at 116% width, line-height 1.05, -0.015em): section headings (`clamp(2rem, 5vw, 3rem)`), rule titles on a card (1.5rem), level titles under a lamp (1.0625rem).
- **Body** (Archivo 400, 1rem, line-height 1.55): default. Reading prose on a card is 1.0625rem. Lead paragraphs under a title are 1.125rem or 1.25rem in `cabinet-200` or cream. Cap measure at 46 to 62ch.
- **Label** (`.label`; Archivo 700 at 78% width, uppercase, 0.085em, 0.8125rem, line-height 1.2): nav items, field labels, status words, silkscreen captions. May step down to 0.75rem for the smallest captions.
- **Condensed** (`.condensed`; 80% width, usually weight 800): names and figures set in text, hint names, rank. Pair with `.tabular` for any number that changes or lines up.
- **Mono** (JetBrains Mono, 0.9375rem, line-height 1.6 in the editor): code, values in step-through animations, prices on a card.

### Named Rules
**The Three Voices Rule.** Lettering is for the page title, once per screen. Display is for a name printed on the machine. Heading is for a sentence. Do not use lettering for a section, and do not use the heading style for the page title of a top-level screen.

**The Small Scale Rule.** Small type has three steps: 0.75rem, 0.8125rem, 0.9375rem. Then 1rem and 1.0625rem for body. Nothing smaller than 0.75rem.

**The Character For Character Rule.** Ligatures and contextual alternates are off on all code (`code`, `pre`, `kbd`, `samp`, mono text, the editor). Learners type what they see.

## Layout

A centred container of 72rem with 1rem gutters, 1.5rem from 40rem up. The reading pages (manual, briefing) narrow to 48rem to 64rem. Everything is left-aligned except a payout verdict, which is centred.

Screens are built from full-width bands separated by 2px ink rules, like the sections of a cabinet. A band is either cobalt halftone, flat `cabinet-900`, or (once, to close the landing page) solid yellow. Marketing sections take 4rem of vertical padding, 5rem from 64rem up. App pages start 2.5rem below the rail, 3.5rem from 64rem up. A page title is followed by its lead paragraph at 1.5rem, then content at 2.5rem.

Two-column layouts appear at 64rem (the backglass is `1.12fr 0.88fr`, title left, coin door right). Rule rows on a card put a fixed 17rem demonstration column beside the words from 48rem; on a phone the words come first. The playfield lays level lamps out 2, 3, then 6 across (default, 40rem, 64rem). Inside a card, padding is 1.75rem, growing to 2rem to 2.5rem on wide cards; stacked panels sit 1.5rem apart.

The top rail (wordmark, nav, score pill, sound, sign out) sits on every screen except a level in play, which gets the whole viewport.

**The Sunburst Rule.** Rays belong to lettering. Place `.sunburst` behind a page title and aim its origin at the title with `--ox` and `--oy` (it defaults to the left column at 64rem; `.sunburst-high` centres it for a centred headline). Never use rays as a general background.

## Elevation & Depth

Flat print with physical parts. Panels do not stack or float; there is one cast shadow per object type and no elevation scale. Depth comes from four physical devices, each tied to one kind of object.

### Shadow Vocabulary
- **Card cast** (`0 14px 26px -12px oklch(0.1 0.05 268 / 0.75)`): the soft shadow under a rule card or apron. One value, not a ramp.
- **Printed pinstripe** (`inset 0 0 0 5px <panel colour>, inset 0 0 0 6.5px <key colour>`): a 1.5px line 5px inside the edge. Flame on cream cards; a zone's colour (via `--key`) on a keyed apron.
- **Button side wall** (`0 5px 0 <side>, 0 5px 0 2px ink`, plus a 2px inner top highlight): the moulded wall of an arcade button. 3px on the small button.
- **Lettering block shade** (ink at 0.035em, three flame layers to 0.11em, ink at 0.14em): the sign-painter's drop on backglass lettering.
- **Sunk** (`inset 0 2px 6px black at 80%` on the bezel, `inset 0 5px 8px` in a target slot, `inset 0 2px 4px ink at 16%` in a field): things set below the surface.
- **Lamp glow** (`0 0 16px 1px <lamp colour at 65%>`): only on a lit lamp. Marquee bulbs get a 7px version.

### Named Rules
**The Real Parts Rule.** A hard offset shadow means a physical side wall or painted block shade, so it belongs to buttons and lettering and nothing else. Cards and panels never get a hard offset shadow. A glow means a bulb is on, so it belongs to lamps and bulbs and nothing else.

## Shapes

Rounded, moulded, outlined. Cards and aprons have a 14px corner. The display bezel is 10px, fields 9px, target slots 8px, rows and chat bubbles set into a card 12px, cells in a step-through animation 6px. Buttons, nav items, lamps, bulbs and the score pill are full pills or circles. Lamps are always circles at one of four sizes: 4rem for a level, 2.75rem for a zone, 1.75rem beside a hint, 0.75rem for a pip.

The starburst (a sixteen-point yellow star with an ink outline) is the one ornament, scattered beside the landing title. Icons are lucide line icons at 16 to 20px with a heavy stroke (2.5 to 4); there are no emoji and no glyph characters used as icons.

## Components

### Buttons
Moulded arcade buttons: tactile, capped, and loud.
- **Shape:** full pill, 2px ink border, 2.75rem minimum height, padding 0.7rem by 1.35rem. Condensed caps (Archivo 800 at 82% width, 0.9375rem, 0.07em).
- **Faces:** cobalt (default, neutral actions), **sun** (the primary action on any screen: start, launch, run, continue), **flame** (committing: "Press start" on the yellow band), **cream** (quiet actions on a cream card: step controls, buying a hint).
- **Hover / Press:** hover brightens the face 8%. Press moves the cap down 4px and collapses the side wall to 1px in 90ms. Disabled desaturates and darkens; it does not fade.
- **Small:** 2.25rem high, 0.8125rem type, 3px wall, 2px travel. For rails, hint rows and step controls.
- **Text links:** on cobalt, `.link` (pale cobalt, underlined, turns yellow on hover). On cream, semibold ink with a 40% ink underline that goes solid on hover.

### Cards / Containers
- **Rule card:** cream paper, 2px ink border, 14px corner, flame pinstripe, soft cast shadow. Holds anything the player reads or fills in: rules, forms, the manual page, the level statement, the debrief.
- **Apron:** flat `cabinet-900`, same border, corner and shadow. Holds controls and machine state: zone panels, the editor, the scores table. An apron used as a link lightens to `cabinet-800` on hover.
- **Keyed apron:** an apron with the pinstripe. Leave `--key` unset for the dull default; set it to the zone's value from `zone.ts` once the zone is reached.
- **Rows inside a card:** white, 2px ink border, 12px corner (hint rows, chat bubbles).

### Inputs / Fields
- **Style:** white, 2px ink border, 9px corner, 2.9rem high, sunk inner shadow, Archivo 600 at 1.0625rem. Label above in the label style, in ink.
- **Focus:** 3px `cabinet-500` outline at 2px offset (yellow would vanish on cream). Everything else focuses with a 3px `sun-400` outline at 3px offset.
- **Error:** a line of semibold `flame-700` under the fields, with its space reserved so the form does not jump.

### Navigation
The top rail is a `cabinet-900` bar with a 2px ink bottom rule. Nav items are labels in pill hit areas: `cabinet-200` at rest, cream on a `cabinet-700` pill on hover, yellow on a `cabinet-700` pill when current. The player's name and score sit in a sunk `cabinet-950` pill. Icon buttons are 2.5rem circles. The rail wraps on small screens; there is no menu drawer.

### Lamps
A circle of tinted plastic with a 2px ink border. Set its colour with a lamp colour class (jade, sun, plasma, flame, violet, cream, cobalt). Three states:
- **Unlit:** the colour darkened along its own hue, never mixed toward ink.
- **Lit** (`data-lit`): white hot spot top-left, full colour, glow, ink content.
- **Flashing** (`data-flash`): hard on and off every 1.15s, no fade. Means "this is next" or "working on it".

Lamps always sit beside a text label or carry an accessible name; colour and light are never the only signal.

### Dot-Matrix Display
The signature component (`src/components/dmd.tsx`). A canvas painted dot by dot from a small buffer at about 24 frames a second, inside the bezel.
- **Use it for** the numbers that matter: the level value and clock, the player's score, the champion, the payout count. Small counts beside a label stay as condensed tabular text.
- **Grids in use:** 128 by 32 for a status or payout display, 160 by 16 for the strip above a level, 84 by 16 for a miniature.
- **Grain:** each dot is a whole number of device pixels. The canvas is never stretched; spare room is filled with unlit dots so the display still reaches its glass.
- **Drawing:** text comes from the built-in dot font at scale 1 or 2, in shade 2 (captions) or 3 (figures). A caption may alternate between shades to blink; lines may take turns.
- **Assistive tech:** every display takes a `label` that states what it shows. If it cycles through several facts, put them all in a visually hidden list beside it.

### Drop Targets
One per test (`src/components/level/target.tsx`): a small lamp above a cream plate standing in a dark slot. Up shows the test's number (or "?" for a hidden test). On pass the plate drops 84% into the slot with a check and the lamp lights jade. On fail the plate turns flame with a cross, rattles once, and the lamp lights flame. The selected target gets a yellow outline.

### Hint Rack
A list of white rows on a rule card (`src/components/level/hint-rack.tsx`): lamp, condensed name and one-line pitch, then a small cream button that states the price ("Buy for 20,000"). One press buys: the lamp flashes while the purchase is on its way, then lights, the row reads "Paid" in jade, and the hint opens below a divider and scrolls into view. If the purchase fails, the reason appears at the top of the rack and nothing is spent.

### Step-Through Animations
Films (`src/components/film.tsx`) draw data as outlined cells in mono type on a cream card, coloured by tone, with pointer names in flame labels above. Controls are small cream previous and next buttons around a small yellow play button, with a step count in the label style. Cells change colour in 200ms; nothing slides unless the data moved.

### Motion
One easing for everything mechanical: `cubic-bezier(0.16, 1, 0.3, 1)`. Lamps and bulbs switch in hard steps, never fades. Named moves: a button press (90ms), a target drop (240ms), a fail rattle (320ms), a cabinet nudge on a wrong run (520ms), a pop for a verdict (380ms), a staggered rise for hint content (420ms), a three-phase marquee chase (0.96s).

**The Reduced Motion Rule.** Under `prefers-reduced-motion`, a flashing lamp stays lit with a 3px cream ring so it still stands apart, display blinks hold at full brightness, cycling display lines hold on the first, and counters jump to their end value. New motion must define its still state the same way (`src/lib/client/motion.ts`).

## Do's and Don'ts

### Do:
- **Do** start a top-level screen with one lettering title, tilted 2 degrees counter-clockwise from its left edge, with a lead paragraph under it.
- **Do** put anything read or filled in on a cream rule card and anything operated on a cobalt apron.
- **Do** give every printed shape a 2px ink border.
- **Do** use the yellow button for the single primary action on a screen.
- **Do** read zone colours from `zone.ts` and light them only once the zone is reached.
- **Do** put a score, clock or count that the player is playing for on the dot-matrix display, and give it a plain text equivalent.
- **Do** keep small type on the scale: 0.75rem, 0.8125rem, 0.9375rem.
- **Do** use lucide icons with a heavy stroke.
- **Do** write copy in plain words and the machine's vocabulary.
- **Do** define the still state of any new animation for reduced motion.

### Don't:
- **Don't** put a small label above a heading as an eyebrow or kicker. Labels name controls, fields and states.
- **Don't** fill text with a gradient. Type is solid ink, cream, yellow or a zone colour.
- **Don't** use blur or frosted glass as decoration.
- **Don't** use emoji or glyph characters as icons.
- **Don't** enable code ligatures anywhere.
- **Don't** use an em dash in interface copy.
- **Don't** put a hard offset shadow on a card or panel, or a glow on anything that is not a lamp or bulb.
- **Don't** stretch the display canvas, draw its numbers in a web font, or fake it with a dotted background.
- **Don't** use the sunburst without lettering in front of it.
- **Don't** use white, or any grey, as a page background. The ground is always cobalt.
- **Don't** fade a lamp. It is on or off.
