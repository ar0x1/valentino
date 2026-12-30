/* =========================================
   HOME PAGE CINEMATIC SCROLL (index.html only), GSAP + ScrollTrigger
   - Hero: the photograph pushes in and the stitched frame fades as you leave
   - About: the collage photographs travel at different speeds (parallax)
   - Services: pinned; the trousseau panels rise into place one by one as you scroll
   - Founder: pinned; the quote lights word by word as you read
   - Gallery: each photograph settles from a close crop as it enters
   Desktop gets the pinned sequences. Phones get the same ideas, lighter and
   without pins. Reduced-motion visitors get none of this; the page is static
   and fully readable. If GSAP fails to load, nothing here runs.
   Loaded after lib/gsap/*.min.js and the foundation scripts (js/foundation/).
   ========================================= */
(function () {
    "use strict";

    if (!window.gsap || !window.ScrollTrigger) return;

    var reduceMotion = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    gsap.registerPlugin(ScrollTrigger);
    if (window.SplitText) gsap.registerPlugin(SplitText);
    ScrollTrigger.config({ ignoreMobileResize: true });

    function $all(sel) {
        return Array.prototype.slice.call(document.querySelectorAll(sel));
    }

    /* ---------- Shared pieces, for every width ---------- */
    function gallery() {
        $all(".vx-gp-item img").forEach(function (img) {
            gsap.fromTo(img, { scale: 1.2 }, {
                scale: 1,
                ease: "none",
                scrollTrigger: {
                    trigger: img,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: true
                }
            });
        });
    }

    function founderImage() {
        var card = document.querySelector(".vx-founder");
        if (!card) return;
        gsap.fromTo(".vx-founder-img img", { scale: 1.18 }, {
            scale: 1,
            ease: "none",
            scrollTrigger: { trigger: card, start: "top bottom", end: "bottom top", scrub: true }
        });
    }

    function quoteWords(startAt, endAt) {
        var quote = document.querySelector(".vx-founder-quote");
        if (!quote || !window.SplitText) return;
        var split = SplitText.create(quote, { type: "words" });
        gsap.fromTo(split.words, { opacity: 0.16 }, {
            opacity: 1,
            stagger: 0.12,
            ease: "none",
            scrollTrigger: {
                trigger: ".vx-founder",
                start: startAt,
                end: endAt,
                scrub: true
            }
        });
    }

    /* ---------- Desktop: the full sequence, with pins ---------- */
    function desktop() {
        /* Hero: the photograph pushes in, the frame dissolves */
        gsap.timeline({
            scrollTrigger: { trigger: ".vx-hero", start: "top top", end: "bottom top", scrub: true }
        })
            .to(".vx-slider", { scale: 1.14, ease: "none" }, 0)
            .to(".vx-stitch", { opacity: 0, scale: 1.04, transformOrigin: "50% 50%", ease: "none" }, 0);

        /* About: the three photographs travel at different speeds */
        var collage = $all(".vx-about-collage .vx-collage-img");
        var offsets = [[-60, 60], [30, -30], [90, -40]];
        collage.forEach(function (el, i) {
            var o = offsets[i % offsets.length];
            gsap.fromTo(el, { y: o[0] }, {
                y: o[1],
                ease: "none",
                scrollTrigger: { trigger: ".vx-about-preview", start: "top bottom", end: "bottom top", scrub: true }
            });
        });

        /* Services: pinned; the panels unveil one after another */
        var panels = $all(".vx-service-panel");
        if (panels.length) {
            gsap.timeline({
                scrollTrigger: {
                    trigger: ".vx-services-preview",
                    start: "top top",
                    end: "+=90%",
                    scrub: 1,
                    pin: true,
                    anticipatePin: 1
                }
            }).fromTo(panels,
                { y: 150 },
                { y: 0, stagger: 0.25, ease: "none" },
                0
            );
        }

        /* Founder: pinned; the quote lights up word by word */
        var founder = document.querySelector(".vx-founder");
        if (founder) {
            ScrollTrigger.create({
                trigger: founder,
                start: "top top",
                end: "+=80%",
                pin: true,
                pinSpacing: true,
                anticipatePin: 1
            });
        }
        quoteWords("top 15%", "+=70%");
        founderImage();
        gallery();
    }

    /* ---------- Phones and tablets: the same ideas, lighter, no pins ---------- */
    function mobile() {
        gsap.fromTo(".vx-slider", { scale: 1 }, {
            scale: 1.07,
            ease: "none",
            scrollTrigger: { trigger: ".vx-hero", start: "top top", end: "bottom top", scrub: true }
        });

        var collage = $all(".vx-about-collage .vx-collage-img");
        collage.forEach(function (el, i) {
            var amount = i % 2 ? -22 : 22;
            gsap.fromTo(el, { y: -amount }, {
                y: amount,
                ease: "none",
                scrollTrigger: { trigger: ".vx-about-preview", start: "top bottom", end: "bottom top", scrub: true }
            });
        });

        quoteWords("top 80%", "bottom 40%");
        founderImage();
        gallery();
    }

    function start() {
        var mm = gsap.matchMedia();
        mm.add("(min-width: 992px)", desktop);
        mm.add("(max-width: 991px)", mobile);
        /* Heights change once the photographs and the loader settle */
        window.addEventListener("load", function () { ScrollTrigger.refresh(); });
        window.setTimeout(function () { ScrollTrigger.refresh(); }, 2200);
    }

    if (document.readyState === "complete") {
        start();
    } else {
        window.addEventListener("load", start, { once: true });
    }
})();
