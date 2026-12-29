/* =========================================
   HOME PAGE MOTION (index.html only)
   - Opening loader: shown until the 3D hero is ready
   - Scroll progress bar across the top
   - Hero text drifts and fades as you scroll
   - Magnetic hero buttons that follow the cursor
   Everything here is skipped for reduced-motion visitors
   and for touch screens (no hover).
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
        if (!loader) {
            root.classList.remove("vx-loading");
            return;
        }
        loader.classList.add("is-done");
        root.classList.remove("vx-loading");
        window.setTimeout(function () {
            if (loader && loader.parentNode) {
                loader.parentNode.removeChild(loader);
            }
        }, 900);
    }

    if (loader && !reduceMotion) {
        var startedAt = Date.now();
        var pageLoaded = document.readyState === "complete";
        var sceneReady = false;
        var MIN_MS = 1400;
        var MAX_MS = 3500;

        var maybeHide = function () {
            var elapsed = Date.now() - startedAt;
            if (pageLoaded && (sceneReady || elapsed >= MAX_MS) && elapsed >= MIN_MS) {
                hideLoader();
            } else {
                window.setTimeout(maybeHide, 120);
            }
        };

        window.addEventListener("load", function () { pageLoaded = true; });
        document.addEventListener("vx:ribbons-ready", function () { sceneReady = true; });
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

    /* ---------- 3. Magnetic buttons ---------- */
    if (!reduceMotion && canHover) {
        var magnets = document.querySelectorAll(".vx-buttons a");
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
