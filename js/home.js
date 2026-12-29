document.addEventListener("DOMContentLoaded", function () {

    /* Reveal hero text only once fonts are loaded (prevents the
       font-swap flash that looked like the text reloading). */
    var root = document.documentElement;
    var vxReady = function () { root.classList.add("vx-ready"); };
    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(vxReady);
        setTimeout(vxReady, 1500);
    } else {
        vxReady();
    }

    /* =========================================
       FOOTER YEAR
    ========================================= */
    var yearEl = document.getElementById("vxYear");
    if (yearEl) {
        yearEl.textContent = new Date().getFullYear();
    }


    /* =========================================
       RESPONSIVE HERO BACKGROUNDS
       (Swaps in a cropped, mobile-sized image for
       each slide below 768px so the hero looks
       sharp on phones instead of a huge desktop
       photo stretched/cropped to fit a tall,
       narrow screen. Falls back to the desktop
       image automatically if a slide has no
       data-bg-mobile set.)
    ========================================= */
    var heroSlides = document.querySelectorAll(".vx-slide[data-bg-mobile]");

    if (heroSlides.length) {

        var heroMQ = window.matchMedia("(max-width: 768px)");

        var setHeroBackgrounds = function () {

            heroSlides.forEach(function (slide) {

                var src = heroMQ.matches
                    ? slide.getAttribute("data-bg-mobile")
                    : slide.getAttribute("data-bg-desktop");

                if (src) {
                    slide.style.backgroundImage = "url('" + src + "')";
                }

            });

        };

        setHeroBackgrounds();

        if (heroMQ.addEventListener) {
            heroMQ.addEventListener("change", setHeroBackgrounds);
        } else if (heroMQ.addListener) {
            heroMQ.addListener(setHeroBackgrounds);
        }

    }


    /* =========================================
       SCROLL REVEAL (ambient, auto-play on scroll)
    ========================================= */
    var revealEls = document.querySelectorAll(".vx-reveal");

    if ("IntersectionObserver" in window && revealEls.length) {

        var revealObserver = new IntersectionObserver(function (entries, obs) {

            entries.forEach(function (entry) {

                if (entry.isIntersecting) {
                    entry.target.classList.add("in-view");
                    obs.unobserve(entry.target);
                }

            });

        }, {
            threshold: 0.15,
            rootMargin: "0px 0px -60px 0px"
        });

        revealEls.forEach(function (el) {
            revealObserver.observe(el);
        });

    } else {

        revealEls.forEach(function (el) {
            el.classList.add("in-view");
        });

    }


    /* =========================================
       STAT COUNTERS (auto-play once in view)
    ========================================= */
    var counters = document.querySelectorAll(".vx-counter");

    if (counters.length) {

        var animateCounter = function (el) {

            var target = parseInt(el.getAttribute("data-count"), 10) || 0;
            var duration = 1400;
            var start = null;

            function step(timestamp) {

                if (!start) start = timestamp;

                var progress = Math.min((timestamp - start) / duration, 1);
                var value = Math.floor(progress * target);

                el.textContent = value;

                if (progress < 1) {
                    requestAnimationFrame(step);
                } else {
                    el.textContent = target;
                }

            }

            requestAnimationFrame(step);

        };

        if ("IntersectionObserver" in window) {

            var counterObserver = new IntersectionObserver(function (entries, obs) {

                entries.forEach(function (entry) {

                    if (entry.isIntersecting) {
                        animateCounter(entry.target);
                        obs.unobserve(entry.target);
                    }

                });

            }, { threshold: 0.5 });

            counters.forEach(function (el) {
                counterObserver.observe(el);
            });

        } else {

            counters.forEach(function (el) {
                el.textContent = el.getAttribute("data-count");
            });

        }

    }


    /* =========================================
       TEAM SECTION — SUBTLE EXTRA PARALLAX
       (adds a gentle background-position drift
       on top of the CSS fixed-attachment effect)
    ========================================= */
    var teamSection = document.getElementById("vxTeamParallax");

    if (teamSection) {

        window.addEventListener("scroll", function () {

            var rect = teamSection.getBoundingClientRect();

            if (rect.bottom > 0 && rect.top < window.innerHeight) {

                var offset = rect.top * 0.06;
                teamSection.style.backgroundPosition = "center " + (50 + offset) + "%";

            }

        }, { passive: true });

    }

});