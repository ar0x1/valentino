---
world: Gilded Trousseau (bridal zari embroidery, Ranchi trousseau)
surface: home page (index.html), persuade mode
---

# Design: Gilded Trousseau

## Physical scene

A Ranchi bride, her family and her friends, browsing on a phone at night in a lit salon waiting room. Low ambient light, gold reflecting off black lacquer. The dark ground is the salon's own interior, and gold reads as gold only on black.

## Color strategy

Restrained to committed. Black (#0A0A0A) carries the ground. Gold (#B38728) is the accent. Champagne (#FCF6BA) is for highlights and the stitches. Gold never sets body text on a photograph. Brand colours are binding.

## Typography

Playfair Display for display and headings (brand, binding). Poppins for body and UI (brand, binding). Headline tracking no tighter than -0.02em. Display max 6rem. Body measure 65 to 75 characters.

## The signature: the stitched frame

A gold thread sews itself around the hero (SVG, 2D). The thread draws once on load, and the champagne stitches appear after it. Each service panel carries its own dashed stitch line inside the edge. Section hairlines draw across each section's top edge. Gold leaf sits on the headings as a solid fill.

No 3D. The brief dropped the Three.js ribbon.

## Motion grammar

- Opening: a 2 to 2.5 second loader, then the hero photograph reveals inside the stitched frame.
- Scroll: parallax on image layers, a gold thread in the left margin on desktop, section hairlines draw in.
- Headlines split into words and rise in a stagger, once.
- Counters count on first view. The brand marquee runs continuously.
- Service panels open on hover and focus.
- Cinematic scroll (GSAP and ScrollTrigger, `js/home-cinematic.js`, vendored in `lib/gsap/`): the hero photograph pushes in as you leave it; the three about photographs travel at different speeds; the services section pins while its panels rise into place one by one; the founder card pins while the quote lights word by word; gallery photographs settle from a close crop. Desktop gets the pins. Phones get the same ideas without pins. Reduced motion gets none of it.
- Reduced motion: static. The frame is drawn at once. No parallax, no marquee, no sweeps.

## Anti-references

- No generic grid of equal product cards.
- No purple or cyan. No neon glow. No glassmorphism.
- No gradient text.
- No decorative shapes without function.

## Accessibility

All copy, prices and service names are real HTML text. Body text on black meets 4.5:1. Focus is gold. Reduced motion is respected everywhere.

## Known exceptions

- The existing eyebrow labels ("Luxury Unisex Salon • Ranchi", "Est. May 2025 · Ashok Nagar, Ranchi") are kept because the user asked to keep the copy exactly.
- The WhatsApp button stays green, as the client asked.
- Open Sans is the base body font and Poppins the brand face, both from the existing site.
