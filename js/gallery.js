/* =========================================================
   VALENTINO X · PORTFOLIO & GALLERY
   Plain JavaScript, no libraries. Runs after the foundation
   scripts (core, nav, motion), so VX is already defined.
   - Filters: All Work, Hair, Bridal & Makeup, Beauty, Salon &
     Team. Leaving tiles fade out, then the matching tiles enter
     with a short stagger. Counts and the viewer follow the filter.
   - Loading state: a photograph fades in once it has decoded.
   - Image viewer: native <dialog> (focus stays inside, Escape
     closes). Previous and next with buttons, arrow keys and a
     horizontal swipe. Click on the backdrop closes. Scroll locks.
   - Light drift on the photographs in the frames (desktop and
     tablet only). Reduced motion turns all movement off.
   ========================================================= */
(function () {
    "use strict";

    var VX = window.VX || {};
    var onDestroy = VX.onDestroy || function () {};
    var reduced = !!VX.reduced;
    var root = document.documentElement;

    var grid = document.querySelector("[data-pf-grid]");
    var tiles = Array.prototype.slice.call(document.querySelectorAll("[data-pf-tile]"));
    var filterBtns = Array.prototype.slice.call(document.querySelectorAll("[data-pf-filter]"));
    var countEl = document.querySelector("[data-pf-count]");

    /* ---------- Loading state ---------- */

    Array.prototype.forEach.call(document.querySelectorAll("[data-pf-img], .vx-pf-par img"), function (img) {
        var mark = function () { img.classList.add("is-loaded"); };
        if (img.complete && img.naturalWidth > 0) {
            mark();
        } else {
            img.addEventListener("load", mark, { once: true });
            img.addEventListener("error", function () { img.classList.add("is-loaded"); }, { once: true });
        }
    });

    /* ---------- Filters ---------- */

    var current = "all";
    var swapTimer = null;

    function updateCount(n) {
        if (countEl) {
            countEl.textContent = n + (n === 1 ? " work" : " works");
        }
    }

    function applyFilter(cat) {
        if (cat === current) {
            return;
        }
        current = cat;

        filterBtns.forEach(function (btn) {
            var on = btn.getAttribute("data-pf-filter") === cat;
            btn.classList.toggle("is-active", on);
            btn.setAttribute("aria-pressed", on ? "true" : "false");
        });

        var show = [];
        var hide = [];
        tiles.forEach(function (t) {
            var match = cat === "all" || t.getAttribute("data-cat") === cat;
            (match ? show : hide).push(t);
        });

        var swap = function () {
            swapTimer = null;
            hide.forEach(function (t) {
                t.classList.remove("is-leaving", "is-entering");
                t.hidden = true;
            });
            show.forEach(function (t) {
                t.hidden = false;
                t.classList.remove("is-leaving");
                if (!reduced) {
                    t.classList.remove("is-entering");
                    void t.offsetWidth; // restart the entrance
                    t.classList.add("is-entering");
                }
            });
            updateCount(show.length);
        };

        if (swapTimer) {
            clearTimeout(swapTimer);
            swapTimer = null;
        }
        // Clear any leftover leaving state before deciding what leaves now
        tiles.forEach(function (t) { t.classList.remove("is-leaving"); });

        if (reduced || hide.length === 0) {
            swap();
        } else {
            hide.forEach(function (t) {
                if (!t.hidden) {
                    t.classList.add("is-leaving");
                }
            });
            swapTimer = setTimeout(swap, 240);
        }
    }

    filterBtns.forEach(function (btn) {
        btn.addEventListener("click", function () {
            applyFilter(btn.getAttribute("data-pf-filter"));
        });
    });

    /* ---------- Image viewer ---------- */

    var lb = document.getElementById("vxPfLb");
    if (lb) {
        var stage = lb.querySelector("[data-lb-stage]");
        var figure = lb.querySelector(".vx-pf-lb__figure");
        var img = lb.querySelector("[data-lb-img]");
        var titleEl = lb.querySelector("[data-lb-title]");
        var descEl = lb.querySelector("[data-lb-desc]");
        var curEl = lb.querySelector("[data-lb-current]");
        var totEl = lb.querySelector("[data-lb-total]");
        var btnPrev = lb.querySelector("[data-lb-prev]");
        var btnNext = lb.querySelector("[data-lb-next]");
        var btnClose = lb.querySelector("[data-lb-close]");

        var list = [];
        var index = 0;
        var trigger = null;
        var touchX = null;
        var touchY = null;
        var lastX = null;
        var lastY = null;
        var closeTimer = null;

        function visibleTiles() {
            return tiles.filter(function (t) { return !t.hidden; });
        }

        function tileImage(tile) {
            return tile.querySelector("[data-pf-img]");
        }

        function preload(i) {
            if (list.length < 2) {
                return;
            }
            var src = tileImage(list[i]).getAttribute("src");
            var pre = new Image();
            pre.src = src;
        }

        function render() {
            var tile = list[index];
            var source = tileImage(tile);
            var swapping = img.getAttribute("src") !== source.getAttribute("src");
            if (swapping) {
                img.classList.add("is-swapping");
                img.onload = function () { img.classList.remove("is-swapping"); img.onload = null; };
                img.src = source.getAttribute("src");
            }
            img.width = Number(source.getAttribute("width")) || 640;
            img.height = Number(source.getAttribute("height")) || 960;
            img.alt = source.getAttribute("alt") || "";
            titleEl.textContent = source.getAttribute("data-title") || "";
            descEl.textContent = source.getAttribute("data-desc") || "";
            descEl.hidden = !source.getAttribute("data-desc");
            curEl.textContent = String(index + 1);
            totEl.textContent = String(list.length);
            preload((index + 1) % list.length);
            preload((index - 1 + list.length) % list.length);
        }

        function step(dir) {
            if (list.length < 2) {
                return;
            }
            index = (index + dir + list.length) % list.length;
            render();
        }

        function lock(on) {
            root.classList.toggle("vx-pf-locked", on);
        }

        function open(tile) {
            list = visibleTiles();
            index = Math.max(0, list.indexOf(tile));
            trigger = tile.querySelector("[data-pf-open]");
            img.removeAttribute("src");
            render();
            lock(true);
            if (!lb.open) {
                lb.showModal();
            }
            if (btnClose) {
                btnClose.focus();
            }
        }

        function finish() {
            if (closeTimer) {
                clearTimeout(closeTimer);
                closeTimer = null;
            }
            lb.classList.remove("is-closing");
            // Release the scroll lock now: the native close event can arrive late
            lock(false);
            if (lb.open) {
                lb.close();
            }
        }

        function close() {
            if (!lb.open || lb.classList.contains("is-closing")) {
                return;
            }
            if (reduced) {
                finish();
                return;
            }
            lb.classList.add("is-closing");
            // Fallback: close even if the animation end event never arrives
            closeTimer = setTimeout(finish, 420);
        }

        lb.addEventListener("animationend", function (e) {
            if (e.target === lb && lb.classList.contains("is-closing")) {
                finish();
            }
        });

        lb.addEventListener("cancel", function (e) {
            // Escape: play the closing motion, then close
            e.preventDefault();
            close();
        });

        lb.addEventListener("close", function () {
            lock(false);
            lb.classList.remove("is-closing");
            if (trigger) {
                trigger.focus({ preventScroll: true });
            }
        });

        lb.addEventListener("keydown", function (e) {
            if (e.key === "ArrowRight") {
                e.preventDefault();
                step(1);
            } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                step(-1);
            }
        });

        // Click outside the photograph closes; clicks on the image or caption do not
        lb.addEventListener("click", function (e) {
            var t = e.target;
            if (t === lb || t === stage || t === figure) {
                close();
            }
        });

        btnPrev.addEventListener("click", function () { step(-1); });
        btnNext.addEventListener("click", function () { step(1); });
        btnClose.addEventListener("click", close);

        // Swipe on touch screens
        stage.addEventListener("touchstart", function (e) {
            if (e.touches.length !== 1) {
                touchX = null;
                return;
            }
            touchX = lastX = e.touches[0].clientX;
            touchY = lastY = e.touches[0].clientY;
        }, { passive: true });

        stage.addEventListener("touchmove", function (e) {
            if (touchX === null || !e.touches.length) {
                return;
            }
            lastX = e.touches[0].clientX;
            lastY = e.touches[0].clientY;
        }, { passive: true });

        stage.addEventListener("touchend", function (e) {
            if (touchX === null) {
                return;
            }
            var end = e.changedTouches && e.changedTouches.length ? e.changedTouches[0] : null;
            var x = end ? end.clientX : lastX;
            var y = end ? end.clientY : lastY;
            var dx = x - touchX;
            var dy = y - touchY;
            touchX = null;
            if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                step(dx < 0 ? 1 : -1);
            }
        }, { passive: true });

        // Open from any visible tile
        grid.addEventListener("click", function (e) {
            var btn = e.target.closest("[data-pf-open]");
            if (!btn) {
                return;
            }
            open(btn.closest("[data-pf-tile]"));
        });

        onDestroy(function () {
            lock(false);
            if (lb.open) {
                lb.close();
            }
        });
    }

    /* ---------- Light drift on the framed photographs ---------- */

    if (!reduced && VX.onScroll) {
        var drifts = Array.prototype.slice.call(document.querySelectorAll(".vx-pf-par"));
        var desktop = window.matchMedia("(min-width: 768px)");
        var drift = function () {
            var max = desktop.matches ? 0.08 : 0.04;
            drifts.forEach(function (el) {
                var box = el.parentElement;
                var r = box.getBoundingClientRect();
                if (r.bottom < 0 || r.top > window.innerHeight) {
                    return;
                }
                var centre = (r.top + r.height / 2) - window.innerHeight / 2;
                var p = Math.max(-1, Math.min(1, centre / (window.innerHeight / 2 + r.height / 2)));
                el.style.transform = "translate3d(0," + (-p * max * r.height).toFixed(1) + "px,0)";
            });
        };
        if (drifts.length) {
            onDestroy(VX.onScroll(drift));
        }
    }
})();
