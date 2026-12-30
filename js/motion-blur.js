/* =========================================
   MOTION BLUR (all pages)
   Measures scroll speed and sets --vx-motion on <html> from 0 (still) to 1
   (fast). css/theme-effects.css turns that into a short blur on cards and
   photographs, so they sharpen again when you stop. Reduced-motion visitors
   and browsers without requestAnimationFrame get nothing.
   ========================================= */
(function () {
    "use strict";

    var root = document.documentElement;
    var reduce = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !window.requestAnimationFrame) return;

    var lastY = window.pageYOffset || 0;
    var lastT = performance.now();
    var speed = 0;
    var value = 0;
    var running = false;

    function tick(now) {
        var y = window.pageYOffset || 0;
        var dt = Math.max(1, now - lastT);
        var v = Math.abs(y - lastY) / dt;          /* px per ms */
        lastY = y;
        lastT = now;

        /* Ease the target toward the measured speed, so the blur fades in and out */
        var target = Math.min(1, v / 1.6);
        speed += (target - speed) * 0.25;
        value += (speed - value) * 0.2;
        if (value < 0.002) value = 0;

        root.style.setProperty("--vx-motion", value.toFixed(3));

        if (value === 0 && speed < 0.002) {
            running = false;                       /* idle: stop the loop until the next scroll */
            return;
        }
        window.requestAnimationFrame(tick);
    }

    function kick() {
        if (running) return;
        running = true;
        lastT = performance.now();
        window.requestAnimationFrame(tick);
    }

    window.addEventListener("scroll", kick, { passive: true });
})();
