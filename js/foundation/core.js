/* =========================================================
   VALENTINO X · FOUNDATION CORE
   Shared by every page. Loads with defer, no dependencies.
   - VX.reduced: reduced-motion flag, read once
   - VX.onDestroy / VX.destroy: one cleanup registry
   - VX.onScroll: the only scroll listener on the site. Subscribers
     receive { y, progress } once per animation frame.
   - Header state and scroll progress
   - Opening loader (home only): holds 2.4s, covers asset loading,
     never blocks past 3s; reduced motion shortens it to 0.3s
   - Page transitions: a short fade for same-site links where the
     browser has no native cross-document View Transitions
   ========================================================= */
(function () {
    "use strict";

    var root = document.documentElement;
    var reducedQuery = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

    var VX = (window.VX = window.VX || {});
    VX.reduced = !!(reducedQuery && reducedQuery.matches);

    /* ---------- Cleanup registry ---------- */
    VX.cleanups = [];
    VX.onDestroy = function (fn) {
        VX.cleanups.push(fn);
    };
    VX.destroy = function () {
        while (VX.cleanups.length) {
            try {
                VX.cleanups.pop()();
            } catch (err) {
                /* keep tearing down the rest */
            }
        }
    };
    window.addEventListener("pagehide", VX.destroy);

    /* ---------- Scroll bus ---------- */
    var subscribers = [];
    var frame = null;
    var lastY = -1;

    function emit() {
        frame = null;
        var y = window.pageYOffset || 0;
        var max = root.scrollHeight - window.innerHeight;
        var state = {
            y: y,
            progress: max > 0 ? Math.min(1, Math.max(0, y / max)) : 0,
            moved: y !== lastY
        };
        lastY = y;
        subscribers.forEach(function (fn) {
            fn(state);
        });
    }

    function requestEmit() {
        if (frame === null) {
            frame = window.requestAnimationFrame(emit);
        }
    }

    VX.onScroll = function (fn) {
        subscribers.push(fn);
        fn({ y: window.pageYOffset || 0, progress: 0, moved: true });
        return function () {
            subscribers = subscribers.filter(function (s) {
                return s !== fn;
            });
        };
    };

    window.addEventListener("scroll", requestEmit, { passive: true });
    window.addEventListener("resize", requestEmit);
    VX.onDestroy(function () {
        window.removeEventListener("scroll", requestEmit);
        window.removeEventListener("resize", requestEmit);
        if (frame !== null) {
            window.cancelAnimationFrame(frame);
        }
    });

    /* ---------- Header state and scroll progress ---------- */
    var header = document.querySelector("[data-vx-header]");
    var progressEl = document.querySelector("[data-vx-progress]");

    VX.onScroll(function (state) {
        if (header) {
            header.classList.toggle("is-scrolled", state.y > 8);
        }
        root.style.setProperty("--vx-progress", state.progress.toFixed(4));
    });

    if (progressEl && !VX.reduced) {
        progressEl.setAttribute("data-ready", "");
    }

    /* ---------- Footer year ---------- */
    var year = document.getElementById("vxYear");
    if (year) {
        year.textContent = String(new Date().getFullYear());
    }

    /* ---------- Opening loader ---------- */
    var loader = document.getElementById("vxLoader");

    function finishLoading() {
        if (!loader) {
            return;
        }
        var el = loader;
        loader = null;
        var remove = function () {
            if (el.parentNode) {
                el.parentNode.removeChild(el);
            }
        };
        el.setAttribute("aria-hidden", "true");
        if (VX.reduced) {
            remove();
            return;
        }
        el.classList.add("is-done");
        try {
            window.sessionStorage.setItem("vx-intro", "1");
        } catch (err) {
            // Storage is unavailable (private mode): the intro simply plays again next time
        }
        window.setTimeout(remove, 1000);
    }

    /* The intro plays once per browser session. It is skipped on back and
       forward navigation, for reduced motion, and on every later visit. */
    var introSeen = false;
    try {
        introSeen = window.sessionStorage.getItem("vx-intro") === "1";
    } catch (err) {
        introSeen = false;
    }
    var backForward = false;
    try {
        var navEntry = window.performance.getEntriesByType("navigation")[0];
        backForward = !!navEntry && navEntry.type === "back_forward";
    } catch (err) {
        backForward = false;
    }
    if (loader && (introSeen || backForward || VX.reduced)) {
        if (loader.parentNode) {
            loader.parentNode.removeChild(loader);
        }
        loader = null;
    }

    if (loader) {
        var startedAt = Date.now();
        var MIN_MS = 900;
        var MAX_MS = 1800;
        var pageLoaded = document.readyState === "complete";
        window.addEventListener("load", function () {
            pageLoaded = true;
        });
        var timer = window.setInterval(function () {
            var elapsed = Date.now() - startedAt;
            if ((pageLoaded && elapsed >= MIN_MS) || elapsed >= MAX_MS) {
                window.clearInterval(timer);
                finishLoading();
            }
        }, 60);
        VX.onDestroy(function () {
            window.clearInterval(timer);
        });
    } else {
    }

    /* ---------- Page transitions ----------
       Native cross-document transitions handle this where supported.
       Elsewhere a short fade covers same-site links. */
    var nativeTransitions = "onpageswap" in window;

    function onLinkClick(event) {
        if (VX.reduced || nativeTransitions || event.defaultPrevented) {
            return;
        }
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
            return;
        }
        var link = event.target && event.target.closest ? event.target.closest("a[href]") : null;
        if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) {
            return;
        }
        var url = new URL(link.href, window.location.href);
        if (url.origin !== window.location.origin) {
            return;
        }
        if (url.pathname === window.location.pathname && url.hash) {
            return;
        }
        root.classList.add("vx-leaving");
    }

    function onPageShow(event) {
        if (event.persisted) {
            root.classList.remove("vx-leaving");
        }
    }

    document.addEventListener("click", onLinkClick);
    window.addEventListener("pageshow", onPageShow);
    VX.onDestroy(function () {
        document.removeEventListener("click", onLinkClick);
        window.removeEventListener("pageshow", onPageShow);
    });

    /* Initial paint of header state and progress */
    requestEmit();
})();
