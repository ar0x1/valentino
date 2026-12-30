/* =========================================================
   VALENTINO X · HOME CINEMATIC LAYER
   GSAP + ScrollTrigger, home page only. The layer is
   progressive: without GSAP the page is complete and static.

   Rules that keep it smooth and free of layout shift:
   - No pins. Sticky layout is CSS (services stage), so no
     element leaves the document flow while scrolling.
   - GSAP only moves transforms and opacity. Layout never
     changes, so CLS stays at zero.
   - The element that GSAP scrubs is never the element that
     the reveal system animates. Parallax sits on the inner
     .vx-hm-par wrapper, reveals sit on the frame above it.
   - Phones keep the quote light-up only. Parallax is for
     tablet and desktop, where the frames have room to move.
   - Reduced motion returns before anything is created.
   ========================================================= */
(function () {
    "use strict";

    if (!window.gsap || !window.ScrollTrigger) {
        return;
    }

    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
        return;
    }

    gsap.registerPlugin(ScrollTrigger);

    var mm = gsap.matchMedia();

    /* Wrap each word of a quote in a span, text unchanged */
    function splitWords(el) {
        var parts = (el.textContent || "").split(/\s+/).filter(Boolean);
        el.textContent = "";
        parts.forEach(function (word, i) {
            var span = document.createElement("span");
            span.className = "vx-hm-w";
            span.textContent = word;
            el.appendChild(span);
            if (i < parts.length - 1) {
                el.appendChild(document.createTextNode(" "));
            }
        });
        return el.querySelectorAll(".vx-hm-w");
    }

    /* Parallax: an inner wrapper drifts against its frame, ±5% */
    function drift(el, trigger, amount) {
        if (!el || !trigger) {
            return;
        }
        gsap.fromTo(
            el,
            { yPercent: -amount },
            {
                yPercent: amount,
                ease: "none",
                scrollTrigger: {
                    trigger: trigger,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: true
                }
            }
        );
    }

    /* ---------- Everyone: the quote lights up word by word ---------- */
    var quote = document.querySelector("[data-vx-quote] p");
    if (quote) {
        var words = splitWords(quote);
        gsap.fromTo(
            words,
            { opacity: 0.18 },
            {
                opacity: 1,
                ease: "none",
                stagger: 0.12,
                scrollTrigger: {
                    trigger: quote,
                    start: "top 78%",
                    end: "bottom 42%",
                    scrub: true
                }
            }
        );
    }

    /* ---------- Tablet and desktop: layered parallax ---------- */
    mm.add("(min-width: 768px)", function () {
        // Hero: the photograph recedes as the visitor scrolls on
        var hero = document.querySelector("[data-vx-hero]");
        var stage = document.querySelector(".vx-hm-hero__stage");
        if (hero && stage) {
            gsap.to(stage, {
                yPercent: -12,
                ease: "none",
                scrollTrigger: {
                    trigger: hero,
                    start: "top top",
                    end: "bottom top",
                    scrub: true
                }
            });
        }

        // Brand introduction: both frames drift at different speeds
        var collage = document.querySelectorAll(".vx-hm-collage .vx-frame");
        Array.prototype.forEach.call(collage, function (frame, i) {
            drift(frame.querySelector(".vx-hm-par"), frame, i === 0 ? 4 : 6);
        });

        // Experience still, founder portrait, team and closing image
        drift(document.querySelector(".vx-hm-space__still .vx-hm-par"), document.querySelector(".vx-hm-space__still"), 5);
        drift(document.querySelector(".vx-hm-founder__portrait .vx-hm-par"), document.querySelector(".vx-hm-founder__portrait"), 5);
        drift(document.querySelector(".vx-hm-team__frame .vx-hm-par"), document.querySelector(".vx-hm-team__frame"), 5);
        drift(document.querySelector(".vx-hm-close__media .vx-hm-par"), document.querySelector(".vx-hm-close"), 6);

        return function () {
            /* gsap.matchMedia reverts every trigger created here */
        };
    });

    /* ---------- Desktop: the gallery tiles move at three speeds ---------- */
    mm.add("(min-width: 1024px)", function () {
        var speeds = { ".vx-hm-tile--b": -70, ".vx-hm-tile--c": 50, ".vx-hm-tile--d": -40 };
        Object.keys(speeds).forEach(function (selector) {
            var tile = document.querySelector(selector);
            if (!tile) {
                return;
            }
            gsap.fromTo(
                tile,
                { y: -speeds[selector] / 2 },
                {
                    y: speeds[selector] / 2,
                    ease: "none",
                    scrollTrigger: {
                        trigger: tile,
                        start: "top bottom",
                        end: "bottom top",
                        scrub: true
                    }
                }
            );
        });
    });

    if (window.VX && typeof VX.onDestroy === "function") {
        VX.onDestroy(function () {
            mm.revert();
            ScrollTrigger.getAll().forEach(function (trigger) {
                trigger.kill();
            });
        });
    }

    window.addEventListener("load", function () {
        ScrollTrigger.refresh();
    });
})();
