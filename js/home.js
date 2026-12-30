/* =========================================================
   VALENTINO X · HOME
   Plain JavaScript, no libraries. Runs after the foundation
   scripts (core, nav, motion), so VX is already defined.
   - Hero slideshow: crossfade, dots, pause control, 6s hold.
     Autoplay stops for reduced motion and for anyone who uses
     the controls. Inactive slides are inert.
   - Counters: count up once when the stats enter the screen.
     The final numbers are already in the HTML.
   - Services: the row nearest the middle of the screen drives
     the sticky photograph (desktop) and the active state.
   - Footage: videos play muted only while on screen. Reduced
     motion shows the posters with native controls instead.
   ========================================================= */
(function () {
    "use strict";

    var VX = window.VX || {};
    var onDestroy = VX.onDestroy || function () {};
    var reduced = !!VX.reduced;
    var root = document.documentElement;

    /* ---------- 1. Hero slideshow ---------- */
    var hero = document.querySelector("[data-vx-hero]");

    if (hero) {
        var slides = Array.prototype.slice.call(hero.querySelectorAll(".vx-hm-slide"));
        var dots = Array.prototype.slice.call(hero.querySelectorAll("[data-vx-dot]"));
        var counter = hero.querySelector("[data-vx-hero-current]");
        var pauseBtn = hero.querySelector("[data-vx-hero-pause]");
        var progress = hero.querySelector(".vx-hm-progress");
        var HOLD = 6000;
        var current = 0;
        var timer = null;
        var userStopped = false;

        hero.style.setProperty("--vx-hm-dur", HOLD + "ms");

        function pad(n) {
            return (n < 10 ? "0" : "") + n;
        }

        function setTitleIn(slide) {
            var title = slide.querySelector("[data-vx-split]");
            if (title) {
                title.classList.add("is-in");
                title.classList.add("in-view");
            }
        }

        function show(index) {
            current = (index + slides.length) % slides.length;

            slides.forEach(function (slide, i) {
                var on = i === current;
                slide.classList.toggle("is-active", on);
                slide.inert = !on;
                slide.setAttribute("aria-hidden", on ? "false" : "true");
            });

            dots.forEach(function (dot, i) {
                var on = i === current;
                dot.classList.toggle("is-active", on);
                if (on) {
                    dot.setAttribute("aria-current", "true");
                } else {
                    dot.removeAttribute("aria-current");
                }
            });

            if (counter) {
                counter.textContent = pad(current + 1);
            }

            setTitleIn(slides[current]);
            restartProgress();
        }

        function restartProgress() {
            if (!progress) {
                return;
            }
            var bar = progress.firstElementChild;
            hero.removeAttribute("data-playing");
            bar.style.animation = "none";
            void bar.offsetWidth; // force a reflow so the bar restarts
            bar.style.animation = "";
            if (timerRunning()) {
                hero.setAttribute("data-playing", "");
            }
        }

        function timerRunning() {
            return timer !== null;
        }

        function schedule() {
            clearTimeout(timer);
            timer = setTimeout(function () {
                timer = null;
                show(current + 1);
                schedule();
            }, HOLD);
            hero.setAttribute("data-playing", "");
            hero.removeAttribute("data-paused");
        }

        function stop() {
            clearTimeout(timer);
            timer = null;
            hero.removeAttribute("data-playing");
            hero.setAttribute("data-paused", "");
            if (pauseBtn) {
                pauseBtn.setAttribute("aria-label", "Play slideshow");
            }
        }

        function resume() {
            if (reduced || userStopped) {
                return;
            }
            schedule();
            if (pauseBtn) {
                pauseBtn.setAttribute("aria-label", "Pause slideshow");
            }
        }

        dots.forEach(function (dot, i) {
            dot.addEventListener("click", function () {
                userStopped = true;
                stop();
                show(i);
            });
        });

        if (pauseBtn) {
            if (reduced) {
                pauseBtn.hidden = true;
                if (progress) {
                    progress.hidden = true;
                }
            } else {
                pauseBtn.addEventListener("click", function () {
                    if (timer !== null) {
                        userStopped = true;
                        stop();
                    } else {
                        userStopped = false;
                        resume();
                    }
                });
            }
        }

        // Pause while the tab is hidden; carry on when it returns
        function onVisibility() {
            if (document.hidden) {
                clearTimeout(timer);
                timer = null;
            } else if (!userStopped) {
                resume();
            }
        }
        document.addEventListener("visibilitychange", onVisibility);
        onDestroy(function () {
            clearTimeout(timer);
            document.removeEventListener("visibilitychange", onVisibility);
        });

        show(0);
        if (!reduced) {
            schedule();
        }
    }

    /* ---------- 2. Counters ---------- */
    var counters = Array.prototype.slice.call(document.querySelectorAll("[data-count]"));

    function countTo(el) {
        var target = parseInt(el.getAttribute("data-count"), 10);
        if (!target || reduced || !("requestAnimationFrame" in window)) {
            return;
        }
        var start = null;
        var DURATION = 1400;
        el.textContent = "0";

        function step(now) {
            if (start === null) {
                start = now;
            }
            var t = Math.min(1, (now - start) / DURATION);
            var eased = 1 - Math.pow(1 - t, 3);
            el.textContent = String(Math.round(target * eased));
            if (t < 1) {
                requestAnimationFrame(step);
            }
        }
        requestAnimationFrame(step);
    }

    if (counters.length && "IntersectionObserver" in window && !reduced) {
        var countObserver = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    if (entry.isIntersecting) {
                        countTo(entry.target);
                        countObserver.unobserve(entry.target);
                    }
                });
            },
            { threshold: 0.6 }
        );
        counters.forEach(function (el) {
            countObserver.observe(el);
        });
        onDestroy(function () {
            countObserver.disconnect();
        });
    }

    /* ---------- 3. Services: active row and sticky photograph ---------- */
    var rows = Array.prototype.slice.call(document.querySelectorAll("[data-vx-svc]"));
    var frames = Array.prototype.slice.call(document.querySelectorAll(".vx-hm-services__frame img"));

    function activate(index) {
        rows.forEach(function (row, i) {
            row.classList.toggle("is-active", i === index);
        });
        frames.forEach(function (img, i) {
            img.classList.toggle("is-active", i === index);
        });
    }

    if (rows.length) {
        rows.forEach(function (row, i) {
            row.addEventListener("mouseenter", function () {
                if (window.matchMedia("(min-width: 1024px) and (hover: hover)").matches) {
                    activate(i);
                }
            });
            row.querySelector("a").addEventListener("focus", function () {
                activate(i);
            });
        });

        if ("IntersectionObserver" in window) {
            var rowObserver = new IntersectionObserver(
                function (entries) {
                    entries.forEach(function (entry) {
                        if (entry.isIntersecting) {
                            activate(parseInt(entry.target.getAttribute("data-vx-svc"), 10));
                        }
                    });
                },
                { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
            );
            rows.forEach(function (row) {
                rowObserver.observe(row);
            });
            onDestroy(function () {
                rowObserver.disconnect();
            });
        }
    }

    /* ---------- 4. Footage: play only while on screen ---------- */
    var videos = Array.prototype.slice.call(document.querySelectorAll("video[poster]"));

    if (reduced) {
        videos.forEach(function (video) {
            video.controls = true;
        });
    } else if (videos.length && "IntersectionObserver" in window) {
        var videoObserver = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    var video = entry.target;
                    if (entry.isIntersecting) {
                        var playing = video.play();
                        if (playing && typeof playing.catch === "function") {
                            playing.catch(function () {
                                /* autoplay refused: the poster stays */
                            });
                        }
                    } else {
                        video.pause();
                    }
                });
            },
            { threshold: 0.35 }
        );
        videos.forEach(function (video) {
            videoObserver.observe(video);
        });
        onDestroy(function () {
            videoObserver.disconnect();
            videos.forEach(function (video) {
                video.pause();
            });
        });
    }

    root.classList.add("vx-home-ready");
})();
