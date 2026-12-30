/* =========================================================
   VALENTINO X · REELS
   Plain JavaScript, no libraries.
   - Nothing autoplays. A reel starts only when someone presses
     play, muted by default. Sound is switched on only by a
     separate button press.
   - The video file is requested on first play (preload="none"
     and data-src), so the page stays light until a reel is used.
   - One reel plays at a time. A reel pauses when it leaves the
     viewport, and every reel pauses when the tab is hidden or the
     page is left.
   - Reduced motion changes nothing here: playback is always a
     visitor's own choice, and no motion is added by the page.
   ========================================================= */
(function () {
    "use strict";

    var VX = window.VX || {};
    var onDestroy = VX.onDestroy || function () {};

    var reels = Array.prototype.slice.call(document.querySelectorAll("[data-reel]"));
    if (!reels.length) {
        return;
    }

    function videoOf(reel) {
        return reel.querySelector("video");
    }

    function labelOf(reel) {
        var play = reel.querySelector("[data-reel-play]");
        return play ? play.getAttribute("aria-label").replace(/^(Play|Pause) /, "") : "";
    }

    function allVideos() {
        return reels.map(videoOf);
    }

    function pauseAll(except) {
        reels.forEach(function (reel) {
            var v = videoOf(reel);
            if (v !== except && !v.paused) {
                v.pause();
            }
        });
    }

    function syncState(reel) {
        var v = videoOf(reel);
        var playing = !v.paused && !v.ended;
        var play = reel.querySelector("[data-reel-play]");
        reel.classList.toggle("is-playing", playing);
        play.setAttribute("aria-pressed", playing ? "true" : "false");
        play.setAttribute("aria-label", (playing ? "Pause " : "Play ") + labelOf(reel));
    }

    function start(reel) {
        var v = videoOf(reel);
        if (!v.getAttribute("src")) {
            v.setAttribute("src", v.getAttribute("data-src"));
        }
        pauseAll(v);
        var p = v.play();
        if (p && typeof p.catch === "function") {
            p.catch(function () {
                // Playback was refused or interrupted: the poster stays, nothing is forced
                syncState(reel);
            });
        }
    }

    function setSound(reel, on) {
        var v = videoOf(reel);
        var btn = reel.querySelector("[data-reel-sound]");
        v.muted = !on;
        btn.setAttribute("aria-pressed", on ? "true" : "false");
        btn.textContent = on ? "Sound on" : "Sound off";
        btn.setAttribute("aria-label", (on ? "Turn sound off" : "Turn sound on") + " for reel " + reel.querySelector(".vx-pf-reel__no").textContent);
    }

    reels.forEach(function (reel) {
        var v = videoOf(reel);
        var play = reel.querySelector("[data-reel-play]");
        var sound = reel.querySelector("[data-reel-sound]");

        v.muted = true;
        v.defaultMuted = true;

        play.addEventListener("click", function () {
            if (v.paused) {
                start(reel);
            } else {
                v.pause();
            }
        });

        sound.addEventListener("click", function () {
            setSound(reel, v.muted);
        });

        v.addEventListener("play", function () { syncState(reel); });
        v.addEventListener("pause", function () { syncState(reel); });
        v.addEventListener("ended", function () { syncState(reel); });
        v.addEventListener("error", function () { reel.classList.add("is-error"); });

        syncState(reel);
    });

    /* Pause a reel that scrolls out of view */
    var io = null;
    if ("IntersectionObserver" in window) {
        io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) {
                    var reel = entry.target.closest("[data-reel]");
                    var v = videoOf(reel);
                    if (!v.paused) {
                        v.pause();
                    }
                }
            });
        }, { threshold: 0.15 });
        reels.forEach(function (reel) {
            io.observe(reel.querySelector("[data-reel-frame]"));
        });
    }

    /* Pause everything when the tab is hidden or the page is left */
    var pauseEverything = function () { pauseAll(null); };
    document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "hidden") {
            pauseEverything();
        }
    });
    window.addEventListener("pagehide", pauseEverything);

    onDestroy(function () {
        pauseEverything();
        if (io) {
            io.disconnect();
        }
    });
})();
