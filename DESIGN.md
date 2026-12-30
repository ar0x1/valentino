---
world: Corinthian Trousseau (bridal silk and pink-and-purple zari, Ranchi trousseau)
surface: home page (index.html), persuade mode
---

# Design: Corinthian Trousseau

## Physical scene

A Ranchi bride, her family and her friends, browsing on a phone at night in a lit salon waiting room. Soft pink light on dark plum lacquer, with a purple sheen. The dark ground is the salon's own interior, and the pink and purple glow like silk under lamps.

## Color strategy

Committed pink and purple, taken from the palette reference. Plum-black (#160C1A) carries the ground. Corinthian Pink (#FEB6BA) is the accent and the highlight. Purple (#A769A3) is the secondary and the sheen. Pale pink (#FFD6D9) is for the brightest light and the stitches. Pink and purple never set body text on a photograph. Text on the dark ground stays at 4.5:1 or more.

## Typography

Playfair Display for display and headings (brand, binding). Poppins for body and UI (brand, binding). Headline tracking no tighter than -0.02em. Display max 6rem. Body measure 65 to 75 characters.

## The signature: the stitched frame

A pink thread sews itself around the hero (SVG, 2D). The thread draws once on load, and the champagne stitches appear after it. Each service panel carries its own dashed stitch line inside the edge. Section hairlines draw across each section's top edge. A pink-to-purple metallic sheen sits on the headings and buttons.

No 3D. The brief dropped the Three.js ribbon.

## Motion grammar

- Opening: a 2 to 2.5 second loader, then the hero photograph reveals inside the stitched frame.
- Scroll: parallax on image layers, a pink thread in the left margin on desktop, section hairlines draw in.
- Headlines split into words and rise in a stagger, once.
- Counters count on first view. The brand marquee runs continuously.
- Service panels open on hover and focus.
- Cinematic scroll (GSAP and ScrollTrigger, `js/home-cinematic.js`, vendored in `lib/gsap/`): the hero photograph pushes in as you leave it; the three about photographs travel at different speeds; the services section pins while its panels rise into place one by one; the founder card pins while the quote lights word by word; gallery photographs settle from a close crop. Desktop gets the pins. Phones get the same ideas without pins. Reduced motion gets none of it.
- Reduced motion: static. The frame is drawn at once. No parallax, no marquee, no sweeps.

## Lighting and motion (CSS and SVG only, no 3D)

- Key light: a slow pink bloom drifts across each hero slide (`css/theme-effects.css`).
- Surface depth: an inner top highlight and a deep, soft drop shadow on cards and photographs.
- Specular sheen: a light band crosses service panels on hover.
- Motion blur: `js/motion-blur.js` sets `--vx-motion` from scroll speed. Cards and photographs soften while you scroll fast and sharpen when you stop.
- PBR-style: this is an approximation with gradients, sheens and layered shadows. It is not physically based shading.
- Reduced motion turns off the drift, the sheen, and the blur.

## Anti-references

- No generic grid of equal product cards.
- No cyan. No neon glow. No glassmorphism.
- No gradient text.
- No decorative shapes without function.

## Accessibility

All copy, prices and service names are real HTML text. Body text on the plum ground meets 4.5:1. Focus is pink. Reduced motion is respected everywhere.

## Known exceptions

- The existing eyebrow labels ("Luxury Unisex Salon • Ranchi", "Est. May 2025 · Ashok Nagar, Ranchi") are kept because the user asked to keep the copy exactly.
- The WhatsApp button stays green, as the client asked.
- The logo and wordmark keep their original artwork.
- Open Sans is the base body font and Poppins the brand face, both from the existing site.
