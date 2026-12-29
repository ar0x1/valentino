/* =========================================
   HOME PAGE MOTION (index.html only)
   - Opening loader: shown until the 3D hero is ready
   - Scroll progress bar across the top
   - Hero text drifts and fades as you scroll
   - Magnetic hero buttons that follow the cursor
   - Section headlines reveal word by word
   - Service panels, gallery tiles and review cards enter in a stagger
   Hidden states only apply when html.vx-anim is set here, so if this
   script does not run, all content is visible. Reduced-motion visitors
   and touch screens get the static page.
   ========================================= */
(function () {
    "use strict";

    var root = document.documentElement;
    var reduceMotion = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var canHover = window.matchMedia &&
        window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    /* ---------- 1. Opening loader ---------- */
    var loader = document.getElementById("vxLoader");

    function hideLoader() {
        root.classList.remove("vx-loading");
        if (!loader) {
            return;
        }
        loader.classList.add("is-done");
        window.setTimeout(function () {
            if (loader.parentNode) {
                loader.parentNode.removeChild(loader);
            }
        }, 900);
    }

    if (loader && !reduceMotion) {
        var startedAt = Date.now();
        var pageLoaded = document.readyState === "complete";
        var MIN_MS = 1400;
        var MAX_MS = 3500;

        var maybeHide = function () {
            var elapsed = Date.now() - startedAt;
            if (pageLoaded && elapsed >= MIN_MS) {
                hideLoader();
            } else {
                window.setTimeout(maybeHide, 120);
            }
        };

        window.addEventListener("load", function () { pageLoaded = true; });
        maybeHide();
    } else {
        hideLoader();
    }

    /* ---------- 2. Scroll progress + hero drift ---------- */
    var progress = document.getElementById("vxScrollProgress");
    var ticking = false;

    function onScroll() {
        var max = document.documentElement.scrollHeight - window.innerHeight;
        var p = max > 0 ? window.scrollY / max : 0;
        if (progress) {
            progress.style.transform = "scaleX(" + p.toFixed(4) + ")";
        }
        var thread = document.querySelector("#vxThread path");
        if (thread) {
            thread.style.strokeDashoffset = (1 - p).toFixed(4);
        }
        var heroP = Math.max(0, Math.min(1, window.scrollY / Math.max(window.innerHeight, 1)));
        root.style.setProperty("--vx-scroll", heroP.toFixed(4));
        ticking = false;
    }

    if (!reduceMotion) {
        window.addEventListener("scroll", function () {
            if (!ticking) {
                ticking = true;
                window.requestAnimationFrame(onScroll);
            }
        }, { passive: true });
        onScroll();
    }

    if (reduceMotion) {
        return;
    }

    /* From here on: scroll choreography. Hidden states only apply
       while html.vx-anim is set, which this script sets itself. */
    root.classList.add("vx-anim");

    /* Shared "reveal once when visible" helper */
    function revealOnce(targets, onIn, threshold) {
        if (!("IntersectionObserver" in window)) {
            targets.forEach(onIn);
            return;
        }
        var io = new IntersectionObserver(function (entries, obs) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    onIn(entry.target);
                    obs.unobserve(entry.target);
                }
            });
        }, { threshold: threshold || 0.2, rootMargin: "0px 0px -8% 0px" });
        targets.forEach(function (el) { io.observe(el); });
    }

    /* Sections draw their gold hairline when they arrive */
    var sections = document.querySelectorAll(
        ".vx-about-preview, .vx-services-preview, .vx-founder, .vx-reviews, " +
        ".vx-gallery-preview-section, .vx-brands"
    );
    revealOnce(Array.prototype.slice.call(sections), function (el) {
        el.classList.add("vx-seen");
    }, 0.25);

    /* ---------- 3. Headlines reveal word by word ----------
       Words are wrapped in spans; the text content and the line
       breaks (<br>) stay exactly the same. */
    function splitWords(el) {
        var idx = 0;
        Array.prototype.slice.call(el.childNodes).forEach(function (node) {
            if (node.nodeType !== 3) {
                return;
            }
            var frag = document.createDocumentFragment();
            node.textContent.split(/(\s+)/).forEach(function (part) {
                if (!part) {
                    return;
                }
                if (/^\s+$/.test(part)) {
                    frag.appendChild(document.createTextNode(" "));
                    return;
                }
                var word = document.createElement("span");
                word.className = "vx-word";
                word.style.setProperty("--i", idx++);
                var inner = document.createElement("span");
                inner.textContent = part;
                word.appendChild(inner);
                frag.appendChild(word);
            });
            node.parentNode.replaceChild(frag, node);
        });
    }

    var headings = document.querySelectorAll(
        ".vx-about-preview .vx-h2, .vx-services-preview .vx-h2, .vx-reviews .vx-h2, " +
        ".vx-gallery-preview-section .vx-h2, .vx-brands .vx-h2"
    );

    headings.forEach(splitWords);

    revealOnce(Array.prototype.slice.call(headings), function (el) {
        el.classList.add("is-in");
    }, 0.6);

    /* ---------- 4. Staggered entrances for card groups ---------- */
    var groups = [
        { container: ".vx-service-panels", child: ".vx-service-panel" },
        { container: ".vx-gallery-preview-grid", child: ".vx-gp-item" },
        { container: ".vx-reviews .row", child: "[class*='col-']" }
    ];

    groups.forEach(function (group) {
        var containers = document.querySelectorAll(group.container);
        containers.forEach(function (container) {
            var items = container.querySelectorAll(group.child);
            if (!items.length) {
                return;
            }
            items.forEach(function (item, i) {
                item.classList.add("vx-stagger-item");
                item.style.setProperty("--i", i);
            });
            revealOnce([container], function () {
                items.forEach(function (item) {
                    item.classList.add("is-in");
                });
                /* Once the entrance has played, drop the helper classes so
                   the cards go back to their normal hover behaviour. */
                window.setTimeout(function () {
                    items.forEach(function (item) {
                        item.classList.remove("vx-stagger-item", "is-in");
                        item.style.removeProperty("--i");
                    });
                }, 2200);
            }, 0.15);
        });
    });

    /* ---------- 5. Magnetic buttons ---------- */
    if (canHover) {
        var magnets = document.querySelectorAll(".vx-buttons a, .vx-center-btn a");
        var RADIUS = 90;
        var STRENGTH = 0.28;

        magnets.forEach(function (el) {
            el.addEventListener("pointermove", function (e) {
                var r = el.getBoundingClientRect();
                var dx = e.clientX - (r.left + r.width / 2);
                var dy = e.clientY - (r.top + r.height / 2);
                var dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < RADIUS + r.width / 2) {
                    el.style.translate = (dx * STRENGTH).toFixed(1) + "px " + (dy * STRENGTH).toFixed(1) + "px";
                }
            });
            el.addEventListener("pointerleave", function () {
                el.style.translate = "";
            });
        });
    }
})();
