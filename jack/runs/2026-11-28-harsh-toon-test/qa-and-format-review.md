# Harsh toon test: visual QA and format review (28 Nov)

## 1. Visual QA: what was broken in v1, and the fix in v2

| # | Problem in v1 | Cause | Fix in v2 |
|---|---|---|---|
| 1 | Hands and arms looked morphed: balloon shoulders, hands on hips, and a broken elbow in the arms-up pose | The H3 "parts" arms from Gemini don't fit the sleeveless torso, and rotating them bent them the wrong way | Dropped the H3 arms. The body now comes **straight from the H1 front view**, so the arms and hands are the original art |
| 2 | Face didn't match H1 (small eyes, thin brows) | My face was drawn in code, separately from the art | H1's own face is kept. Only the eyes, brows and mouth are swapped: the H1 originals for neutral and smile, and new ones drawn in the same style (thick slab brows, big glossy eyes) for the other expressions |
| 3 | Long thin neck, with a gap between chin and collar | Head scaled and placed by hand | The head sits on the H1 collar line with a skin patch behind it, and only small tilts |
| 4 | Light halo around the character | Rim-light filter plus a white fringe left from the cut-out | Rim light removed, and the cut-out edge trimmed by 1 px |
| 5 | Head and hair cut off by the caption bar during zooms | Framing too tight | Medium shot, smaller zoom punch |

What's still missing: **gestures**, meaning pointing, waving, holding a phone, hands on head and thumbs up. They need extra body poses from Gemini (prompt H6 below). Until then, Harsh acts with his face, head, body bob and comic effects.

## 2. Format review: are we drifting?

**Yes.** The test clip is a pure comedy POV: Wi-Fi drops, Harsh panics, the end. It has no tech, no Bit and no takeaway. The Technology Fiction is built on a different promise:

| Our agreed format | Test clip |
|---|---|
| Harsh lives a real moment and hits a **tech doubt** | Real moment ✓, but no doubt is raised |
| **Bit** appears: "Kabhi socha hai…?" | No Bit |
| A **visual adventure inside the machine** (cinematic 2.5D/3D) | None |
| Back to Harsh for the payoff, **one useful tip** and a CTA | None |
| Hinglish, emotion and a comedy beat | ✓ |
| 45–60 s story | 9 s gag |

If we posted gags like this, the account would turn into a generic comedy page. That's a crowded space, with no reason to follow us over the big creators, and it would sit outside the "Real tech, told as stories" brand.

## 3. My suggestion: use the toon look as the hook, not the whole format

1. **0–6 s, toon POV hook.** Harsh in the new flat cartoon style, with a POV caption bar and a real Indian moment plus a comedy beat (exactly this Wi-Fi gag). This is where the new style pays off: it's relatable, funny and stops the scroll.
2. **6–9 s, Bit pops in.** "Ruko! Kabhi socha hai Wi-Fi actually aata kahan se hai?" Bit needs a light restyle with the **same bold black outline**, so the duo looks like one world.
3. **9–45 s, inside the machine.** Keep our cinematic 2.5D/3D explainer, with Harsh's toon face reacting in small cut-ins.
4. **45–55 s, back home.** Payoff, one tip ("router ko 30 second band karke on karo") and the follow CTA.

So the toon look replaces only the real-world scenes, not the explainer. That keeps our identity and adds the comedy hook you liked.

## 4. Next steps (if you agree)
- **H6 pose prompt** for Gemini (below). It gives Harsh real gestures without morphing.
- **A1–A3** for Anu, the same way.
- I restyle Bit with a bold outline to match.
- Then a **25–30 s sample** in the full format: toon hook → Bit → short inside-the-router scene → tip.

### H6: Harsh body poses (attach H1)
```
Same character as the attached image, same style, same outfit, same proportions. Pose sheet: 8 full-body FRONT views of Harsh in a row, same size, same head position and same neck height in every pose, plain pure white background, no text, generous space between poses.
Poses: 1 pointing to his left with index finger, 2 waving with right hand, 3 holding a smartphone in front of his chest looking at it, 4 both hands on his head in panic, 5 thumbs up, 6 shrugging with both palms up, 7 arms crossed, 8 both arms raised straight up in frustration.
Bold black outlines, flat colours, one hard shadow tone. Hands must be clean with 5 fingers, not merged.
```
