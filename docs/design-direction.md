# Design direction — Specimen

Chosen 2026-11-20 from the ten concepts in the design lab. The direction is **Specimen**
(lab concept 4): the security as a catalogued specimen in a natural-history collection —
a fine-lined plate beside a letterpress catalogue label.

This file is instruction for a builder. Name the part, say what to change, say why.

## Why this one

The product's hardest design problem is marking what is not real without the marking
becoming the page. **A museum label is the most refined provenance format ever designed** —
where a thing was collected, by whom, when, under what authority — and that is exactly what
`24.30bn shares · 10-Q · 2026-10-26` is saying. Specimen does not decorate the problem, it
inherits a grammar that already solved it.

Three things follow, and they are the reason this direction generalises:

1. **The provenance grammar is theme-independent.** `Det.` / `Det. uncertain · sample` /
   the dagger and its legend can be lifted onto any surface, in any palette.
2. **The determination label is the conviction slot.** An unfilled, pre-printed label with
   ruled blank lines reads as *you have not written this yet*, not *no data available*.
   That is the best empty state any of the ten produced.
3. **Colour is spent on one job.** One oxide (`#9A3A16`) carries the primary action,
   uncertainty and focus. Nothing else is coloured, which leaves the three data hues free
   for conviction identity — the job no competitor's colour does.

## The open decision this forces

**Specimen is natively light and the product is dark-first.** Its author was explicit that
it cannot simply be inverted: a dark Specimen has to become the *other half* of the
metaphor — plate and label printed in warm grey on near-black, ink becoming bone-white,
oxide warming to a rust that still clears 4.5:1. The paper grain is dropped, not inverted.
The hatch and the double rules survive.

**Decision taken:** ship both, with **paper as the default** and a true dark Specimen under
the existing toggle, because the direction was chosen for its paper character and the user
reads at night. One line in `app/layout.tsx` flips which one opens first.

## Tokens

| Role | Paper | Night |
| --- | --- | --- |
| Ground (mount board) | `#E8E6DA` | `#15171A` |
| Plate (label stock) | `#F4F2EA` | `#1C1F21` |
| Ink | `#1E2321` | `#ECE7DA` |
| Ink, soft | `#4A514C` | `#BDB9AC` |
| Label (micro-type) | `#5C635C` | `#95938A` |
| Rule, decorative | `#C9C6B8` | `#33383A` |
| Rule, control border | `#6E736A` | `#6E736A` |
| Oxide — action, uncertainty, focus | `#9A3A16` | `#D4683C` |

Paper grain is two repeating hairline gradients plus a radial highlight, kept beneath
perception. **It is dropped entirely in night mode.**

## Type

- **EB Garamond** carries everything a person reads: prose, figures, headings, filing
  titles. Figures are set with `lining-nums tabular-nums`.
- **DM Mono** is reserved for accession numbers only — CIK, share counts, form IDs. Not
  for prices. This is deliberate and it is the direction's loudest break with every
  competitor: it reframes the page as a catalogue record rather than a quote screen.
- Micro-labels: 11px, uppercase, `letter-spacing: .19em`, weight 500.
- Section heads: 11.5px uppercase `.19em` weight 600 over a 1px rule. Major divisions take
  a `3px double` rule.
- Base 17px / 1.5. Prose holds a 60–75 character measure, never full pane width.

## Structure

- **Zero border radius. Zero shadows.** The only exception is the inset hairline inside the
  primary button, which reads as an impression in ink.
- **Cards are tipped-in labels**: `background: plate; border: 1px solid ink`.
- **Fields are ruled rows**: `padding: 13px 0; border-top: 1px solid rule`. Values at 27px,
  small values at 16.5px, citation beneath in 13px italic.
- **Rules, not boxes.** Hairlines do the structural work.

## The provenance grammar — the part that matters

This is the rule the whole system exists to serve. **Every figure names its source.**

- `Det.` names the source that fixes a figure: `Det. computed from daily bars · avg volume 214.3M`
- `Det. uncertain · sample` is the collection's word for a determination not yet confirmed.
- An uncertain figure also takes a **135° oxide hatch stripe down its left edge** and an
  outlined oxide tag. Three signals, never colour alone.
- A sample *section* takes a **dagger (†)** with a legend at the foot.
- Filings are set as a bibliography: **Literature cited**, hanging indents, formal citation
  order.
- A `Conventions` note at the foot of the label states the grammar in one sentence, so the
  reader learns it once.

**`Held` is the test case.** It is the only figure on any page asserting something about the
reader's own money, and it is invented. It must carry the hatch, the tag and a sentence
saying so. It may never render as a plain figure.

## Applying it outward

Securities is the hero and sets the pattern. The other four inherit it:

- **Portfolio** — book value becomes the determination; the exposure bar is the second
  block; holdings become a register. Every figure carries `Det.` or the hatch. The current
  footer line "Chase connected" must read as sample until a brokerage exists.
- **Convictions** — the thesis is the determination label, filled. Pinned header of four
  figures, body at reading measure, claims paired with their disconfirming figure.
- **News** — the filings bibliography promoted to a surface, grouped by conviction. The
  "why it matters" line carries the same weight as the headline.
- **Emerging tech** — the same entry shape, ordered by the thesis it would change.

## Taken from other concepts

Independent of direction, and worth keeping:

- **Tape** — print the model cost beside the only control that spends money.
- **Desk** — when a control is disabled, state the true reason (`1D needs intraday bars,
  and this source returns daily`).
- **Grid** — a second state for the returning reader, where the ticker shrinks and the
  space it vacates goes to "since you last looked".
- **Blueprint** — a figure with no source is not drawn as a figure.

## Not taken

Loudness (Tape's own verdict: the takeaways button was only the sixth loudest object),
radial layout (answers one figure well and nothing else), and the single-column no-table
model (Comps breaks it).
