/* =========================================
   ANIMATED CURSOR SET
   CSS cannot animate a cursor image, so this script cycles the
   ar0x-assets "Living Aquarium" frames (cursor/frames/<name>/NN.png)
   by rewriting the --vx-c-* custom properties declared in
   css/cursor.css on <html> at each frame change.

   - Runs only on devices with a fine hover pointer.
   - Leaves the static first frame (set in cursor.css) when the
     visitor has asked for reduced motion.
   - Timing comes from the original .ani files: 12 jiffies
     (200 ms) per frame for most pointers, 8 jiffies (133 ms) for
     the busy/working pointers. A jiffy is 1/60 s.
   ========================================= */
(function () {
    "use strict";

    var hasFinePointer = window.matchMedia &&
        window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    var reduceMotion = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!hasFinePointer || reduceMotion || !window.requestAnimationFrame) {
        return;
    }

    /* Frames live in cursor/frames/, relative to this script */
    var script = document.querySelector('script[src*="cursor-anim.js"]');
    var base = new URL("../cursor/frames/", script ? script.src : document.baseURI).href;

    var MS_PER_JIFFY = 1000 / 60;

    /* dir: folder in cursor/frames/
       frames: number of frames in the .ani
       jif: jiffies per frame (from the .ani file)
       hot: hotspot "x y" from the .ani file
       vars: [custom property, CSS fallback keyword] pairs that use this set */
    var SETS = [
        { dir: "arrow",       frames: 32, jif: 12, hot: "2 2",   vars: [["--vx-c-arrow", "auto"]] },
        { dir: "link",        frames: 32, jif: 12, hot: "12 2",  vars: [["--vx-c-link", "pointer"]] },
        { dir: "text",        frames: 32, jif: 12, hot: "16 16", vars: [["--vx-c-text", "text"]] },
        { dir: "busy",        frames: 48, jif: 8,  hot: "7 5",   vars: [["--vx-c-busy", "wait"]] },
        { dir: "working",     frames: 48, jif: 8,  hot: "2 2",   vars: [["--vx-c-progress", "progress"]] },
        { dir: "help",        frames: 32, jif: 12, hot: "2 2",   vars: [["--vx-c-help", "help"]] },
        { dir: "precision",   frames: 32, jif: 12, hot: "16 16", vars: [["--vx-c-cross", "crosshair"]] },
        { dir: "handwriting", frames: 32, jif: 12, hot: "3 28",  vars: [["--vx-c-handwriting", "crosshair"]] },
        { dir: "unavailable", frames: 32, jif: 12, hot: "16 16", vars: [["--vx-c-unavail", "not-allowed"]] },
        { dir: "ns-resize",   frames: 32, jif: 12, hot: "16 16", vars: [["--vx-c-ns", "ns-resize"]] },
        { dir: "ew-resize",   frames: 32, jif: 12, hot: "16 16", vars: [["--vx-c-ew", "ew-resize"]] },
        { dir: "nwse-resize", frames: 32, jif: 12, hot: "16 16", vars: [["--vx-c-nwse", "nwse-resize"]] },
        { dir: "nesw-resize", frames: 32, jif: 12, hot: "16 16", vars: [["--vx-c-nesw", "nesw-resize"]] },
        { dir: "move",        frames: 32, jif: 12, hot: "16 16", vars: [
            ["--vx-c-move", "move"],
            ["--vx-c-grab", "grab"],
            ["--vx-c-grabbing", "grabbing"]
        ] },
        { dir: "alternate",   frames: 32, jif: 12, hot: "16 2",  vars: [["--vx-c-alt", "default"]] },
        { dir: "pin",         frames: 32, jif: 12, hot: "12 2",  vars: [["--vx-c-pin", "pointer"]] },
        { dir: "person",      frames: 32, jif: 12, hot: "12 2",  vars: [["--vx-c-person", "pointer"]] }
    ];

    function pad(n) {
        return (n < 10 ? "0" : "") + n;
    }

    /* Precompute every CSS value so the frame loop does no string work */
    var anims = SETS.map(function (s) {
        var srcs = [];
        for (var i = 0; i < s.frames; i++) {
            srcs.push(base + s.dir + "/" + pad(i) + ".png");
        }
        return {
            step: s.jif * MS_PER_JIFFY,
            frames: s.frames,
            last: -1,
            names: s.vars.map(function (v) { return v[0]; }),
            values: s.vars.map(function (v) {
                return srcs.map(function (src) {
                    return 'url("' + src + '") ' + s.hot + ", " + v[1];
                });
            }),
            srcs: srcs
        };
    });

    var root = document.documentElement;
    var t0 = null;

    function tick(now) {
        if (t0 === null) {
            t0 = now;
        }

        var t = now - t0;

        for (var a = 0; a < anims.length; a++) {
            var A = anims[a];
            var idx = Math.floor(t / A.step) % A.frames;

            if (idx !== A.last) {
                A.last = idx;
                for (var v = 0; v < A.names.length; v++) {
                    root.style.setProperty(A.names[v], A.values[v][idx]);
                }
            }
        }

        window.requestAnimationFrame(tick);
    }

    /* Warm the browser cache after the page has loaded so the first
       cursor frames do not flash in */
    function preload() {
        window.setTimeout(function () {
            anims.forEach(function (A) {
                A.srcs.forEach(function (src) {
                    var img = new Image();
                    img.src = src;
                });
            });
        }, 800);
    }

    if (document.readyState === "complete") {
        preload();
    } else {
        window.addEventListener("load", preload);
    }

    window.requestAnimationFrame(tick);

})();
