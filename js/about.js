/* =========================================================
   VALENTINO X · ABOUT CINEMATIC LAYER
   GSAP + ScrollTrigger, about page only. The page is complete
   and static without this file.

   Same rules as the home layer (js/home-cinematic.js):
   - No pins. Layout never changes, so CLS stays at zero.
   - GSAP moves transforms and opacity only.
   - The scrubbed element is the inner .vx-ab-par wrapper; the
     reveal system animates the frame above it.
   - Phones get the quote and theme light-ups. Parallax and the
     timeline draw are for tablet and up.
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

    /* Wrap each word in a span, text unchanged */
    function splitWords(el) {
        var parts = (el.textContent || "").split(/\s+/).filter(Boolean);
        el.textContent = "";
        parts.forEach(function (word, i) {
            var span = document.createElement("span");
            span.className = "vx-ab-w";
            span.textContent = word;
            el.appendChild(span);
            if (i < parts.length - 1) {
                el.appendChild(document.createTextNode(" "));
            }
        });
        return el.querySelectorAll(".vx-ab-w");
    }

    /* Parallax: an inner wrapper drifts within its frame, ±amount % */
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

    /* ---------- Everyone: the founder's message lights up word by word ---------- */
    var quote = document.querySelector(".vx-ab-quote p");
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
                    start: "top 80%",
                    end: "bottom 45%",
                    scrub: true
                }
            }
        );
    }

    /* ---------- Everyone: the philosophy themes come into focus in turn ---------- */
    var themes = document.querySelectorAll(".vx-ab-theme__name");
    if (themes.length) {
        var list = document.querySelector(".vx-ab-themes");
        gsap.fromTo(
            themes,
            { opacity: 0.28 },
            {
                opacity: 1,
                ease: "none",
                stagger: 0.2,
                scrollTrigger: {
                    trigger: list,
                    start: "top 78%",
                    end: "bottom 60%",
                    scrub: true
                }
            }
        );
    }

    /* ---------- Everyone: the timeline line draws as the visitor reads down ---------- */
    var fill = document.querySelector(".vx-ab-timeline__fill");
    if (fill) {
        gsap.fromTo(
            fill,
            { scaleY: 0 },
            {
                scaleY: 1,
                ease: "none",
                scrollTrigger: {
                    trigger: document.querySelector(".vx-ab-timeline"),
                    start: "top 72%",
                    end: "bottom 58%",
                    scrub: true
                }
            }
        );
    }

    /* ---------- Tablet and desktop: layered parallax ---------- */
    mm.add("(min-width: 768px)", function () {
        // Introduction: the photograph recedes, the inset drifts faster
        var intro = document.querySelector(".vx-ab-intro");
        if (intro) {
            drift(document.querySelector(".vx-ab-intro__media .vx-ab-par"), intro, 6);
            drift(document.querySelector(".vx-ab-intro__inset .vx-ab-par"), intro, 4);
        }

        // Story: the main photograph and its inset move at different speeds
        var main = document.querySelector(".vx-ab-story__main");
        drift(document.querySelector(".vx-ab-story__main .vx-ab-par"), main, 5);
        drift(document.querySelector(".vx-ab-story__inset .vx-ab-par"), document.querySelector(".vx-ab-story__inset"), 8);

        // Philosophy: the immersive photograph moves behind the themes
        drift(document.querySelector(".vx-ab-phil__media .vx-ab-par"), document.querySelector(".vx-ab-phil"), 7);

        // Founder, team, journey and closing photographs
        drift(document.querySelector(".vx-ab-founder__portrait .vx-ab-par"), document.querySelector(".vx-ab-founder__portrait"), 5);
        drift(document.querySelector(".vx-ab-team__frame .vx-ab-par"), document.querySelector(".vx-ab-team__frame"), 5);
        drift(document.querySelector(".vx-ab-journey__photo .vx-ab-par"), document.querySelector(".vx-ab-journey__photo"), 4);
        drift(document.querySelector(".vx-ab-close__media .vx-ab-par"), document.querySelector(".vx-ab-close"), 6);

        return function () {
            /* gsap.matchMedia reverts every trigger created here */
        };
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
