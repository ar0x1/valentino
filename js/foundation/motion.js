/* =========================================================
   VALENTINO X · MOTION
   One scroll-trigger system for every page, built on
   IntersectionObserver and the VX.onScroll bus from core.js.
   GSAP is used only by the home-page pinned sequence
   (js/home-cinematic.js), which needs scrubbing. Elements that
   GSAP controls must not carry these attributes.

   Attributes (markup):
     data-vx-reveal              fade and rise once when in view
     data-vx-reveal="mask"       photograph opens from an inset, once
     data-vx-split              headline rises word by word, once
     data-vx-stagger            direct children enter in sequence, once
     data-vx-seen               section hairline draws in, once
     data-vx-delay="200"        delay in milliseconds
     data-vx-magnetic           button leans toward the pointer
     data-vx-drift              element drifts up and fades with the
                                first viewport of scroll (hero copy)

   Legacy class .vx-reveal (inner pages) is supported here as
   well, so there is exactly one reveal system.

   Reduced motion: every target shows its final state immediately.
   Cleanup: observers and listeners are released by VX.destroy().
   ========================================================= */
(function () {
    "use strict";

    var VX = window.VX || {};
    var onDestroy = VX.onDestroy || function () {};
    var reduced = !!VX.reduced;
    var root = document.documentElement;

    var SELECT = {
        reveal: "[data-vx-reveal], .vx-reveal",
        split: "[data-vx-split]",
        stagger: "[data-vx-stagger]",
        seen: "[data-vx-seen]",
        magnetic: "[data-vx-magnetic], .vx-buttons a, .vx-center-btn a",
        drift: "[data-vx-drift], .vx-hero .vx-content",
        team: "#vxTeamParallax"
    };

    /* ---------- 1. Split headlines into words ----------
       Text content, spacing and <br> stay the same. Each word is
       wrapped so it can rise from behind a mask. */
    function splitWords(el) {
        var index = 0;
        var label = (el.textContent || "").replace(/\s+/g, " ").trim();

        function wrap(node) {
            Array.prototype.slice.call(node.childNodes).forEach(function (child) {
                if (child.nodeType === 3) {
                    var frag = document.createDocumentFragment();
                    child.textContent.split(/(\s+)/).forEach(function (part) {
                        if (!part) {
                            return;
                        }
                        if (/^\s+$/.test(part)) {
                            frag.appendChild(document.createTextNode(" "));
                            return;
                        }
                        var outer = document.createElement("span");
                        outer.className = "vx-word";
                        outer.setAttribute("aria-hidden", "true");
                        var inner = document.createElement("span");
                        inner.className = "vx-word__inner";
                        inner.style.setProperty("--vx-i", String(index++));
                        inner.textContent = part;
                        outer.appendChild(inner);
                        frag.appendChild(outer);
                    });
                    node.replaceChild(frag, child);
                } else if (child.nodeType === 1 && child.tagName !== "BR") {
                    wrap(child);
                }
            });
        }

        wrap(el);
        el.setAttribute("aria-label", label);
    }

    var splitTargets = document.querySelectorAll(SELECT.split);
    Array.prototype.forEach.call(splitTargets, splitWords);

    /* ---------- 2. Stagger indexes for direct children ---------- */
    Array.prototype.forEach.call(document.querySelectorAll(SELECT.stagger), function (group) {
        Array.prototype.forEach.call(group.children, function (child, i) {
            child.style.setProperty("--vx-i", String(i));
        });
    });

    /* ---------- 3. Delays from data attributes ---------- */
    var timed = document.querySelectorAll("[data-vx-reveal], [data-vx-split], [data-vx-stagger]");
    Array.prototype.forEach.call(timed, function (el) {
        var delay = el.getAttribute("data-vx-delay");
        if (delay) {
            el.style.setProperty("--vx-delay", parseInt(delay, 10) + "ms");
        }
    });

    /* ---------- 4. Reveal once when visible ---------- */
    function show(el) {
        el.classList.add("is-in");
        el.classList.add("in-view");
    }

    var revealTargets = Array.prototype.slice.call(
        document.querySelectorAll(SELECT.reveal + ", " + SELECT.split + ", " + SELECT.stagger + ", " + SELECT.seen)
    );

    if (reduced || !("IntersectionObserver" in window)) {
        revealTargets.forEach(show);
    } else {
        var io = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        show(entry.target);
                        io.unobserve(entry.target);
                    }
                });
            },
            { rootMargin: "0px 0px -12% 0px", threshold: 0.12 }
        );
        revealTargets.forEach(function (el) {
            io.observe(el);
        });
        onDestroy(function () {
            io.disconnect();
        });
    }

    /* ---------- 5. Hero drift: copy rises and fades over the first screen ----------
       Uses the shared scroll bus. Reduced motion keeps the copy still. */
    var drift = document.querySelectorAll(SELECT.drift);
    if (drift.length && !reduced) {
        var unsubscribeDrift = VX.onScroll(function (state) {
            var p = Math.max(0, Math.min(1, state.y / Math.max(window.innerHeight, 1)));
            root.style.setProperty("--vx-scroll", p.toFixed(4));
        });
        onDestroy(unsubscribeDrift);
    }

    /* ---------- 6. Team section: slow background drift (home) ---------- */
    var team = document.querySelector(SELECT.team);
    if (team && !reduced) {
        var unsubscribeTeam = VX.onScroll(function () {
            var rect = team.getBoundingClientRect();
            if (rect.bottom > 0 && rect.top < window.innerHeight) {
                var offset = rect.top * 0.06;
                team.style.backgroundPosition = "center " + (50 + offset) + "%";
            }
        });
        onDestroy(unsubscribeTeam);
    }

    /* ---------- 7. Magnetic buttons: fine pointers only, 12px at most ---------- */
    if (!reduced && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
        var magnets = document.querySelectorAll(SELECT.magnetic);
        Array.prototype.forEach.call(magnets, function (el) {
            function move(event) {
                var rect = el.getBoundingClientRect();
                var x = (event.clientX - (rect.left + rect.width / 2)) / rect.width;
                var y = (event.clientY - (rect.top + rect.height / 2)) / rect.height;
                el.style.translate = (x * 12).toFixed(2) + "px " + (y * 12).toFixed(2) + "px";
            }
            function reset() {
                el.style.translate = "";
            }
            el.addEventListener("pointermove", move);
            el.addEventListener("pointerleave", reset);
            onDestroy(function () {
                el.removeEventListener("pointermove", move);
                el.removeEventListener("pointerleave", reset);
                el.style.translate = "";
            });
        });
    }
})();
