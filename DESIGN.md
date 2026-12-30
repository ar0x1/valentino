---
world: Gilded Trousseau (bridal zari embroidery, Ranchi trousseau)
surface: home page (index.html), persuade mode
---

# Design: Gilded Trousseau

## Physical scene

A Ranchi bride, her family and her friends, browsing on a phone at night in a lit salon waiting room: low ambient light, gold reflecting off a black lacquer surface. Dark ground is chosen because it is the salon's real interior and because gold reads as gold only on black.

## Color strategy

Restrained-to-committed. Black (#0A0A0A) carries the ground; gold (#B38728) carries the accent; champagne (#FCF6BA) is used only for highlights and the sheen on foil. Gold is never a text colour on the photo; body copy stays off-white. Brand colours are binding.

## Typography

Playfair Display for display and headings (brand, binding). Poppins for body and UI (brand, binding). Headline tracking no tighter than -0.02em. Display size max 6rem. Body measure 65 to 75 characters.

## The signature: the zari thread

A single gold thread runs through the page. In the hero it is a 3D ribbon (Three.js) that traces the bridal lehenga border, stitched around the photograph. It moves with the scroll and with the pointer. Everywhere else the same thread is a 2D hairline in the left margin on desktop. One thread, one motif, one rule.

## Motion grammar

- Opening: a 2 to 2.5 second loader, then the hero photograph reveals inside the gold frame.
- Scroll: parallax on image layers, the thread draws with progress, section hairlines draw across each section top.
- Headlines split into words and rise in a stagger, once.
- Counters count on first view. The brand marquee runs continuously.
- Buttons are magnetic. Gallery images tilt on hover.
- Reduced motion: static. The 3D ribbon is replaced by a static gold frame, all reveals show at once, no parallax or marquee.

## Anti-references (what this world is not)

- No generic clean grid of product cards.
- No purple or cyan. No neon glow. No glassmorphism.
- No gradient text. Gold foil is a fill on headings, not a text-gradient effect.
- No decorative shapes without function.

## Accessibility

All copy, prices and service names are real HTML text, never canvas-only. Contrast of body text on black is at least 4.5:1. Focus rings are gold. Reduced motion is respected everywhere.

## Known exceptions

- The existing eyebrow labels ("Luxury Unisex Salon • Ranchi", "Our Story · Est. May 2025") are kept because the user asked to keep the copy exactly. They are the only eyebrows on the page.
- Poppins is kept as the body face. It is the brand's own face, not a default.
