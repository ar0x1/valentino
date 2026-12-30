/* =========================================================
   VALENTINO X · NAVIGATION
   Full-screen menu for phone and tablet.
   - Focus stays inside the menu while it is open
   - Escape closes it and returns focus to the toggle
   - Choosing a link closes it; leaving the phone layout closes it
   - The booking bar slides away while the footer is on screen
   Requires the markup in partials/header.html and booking-bar.html.
   ========================================================= */
(function () {
    "use strict";

    var VX = window.VX || {};
    var onDestroy = VX.onDestroy || function () {};
    var root = document.documentElement;
    var toggle = document.querySelector("[data-vx-menu-toggle]");
    var menu = document.querySelector("[data-vx-menu]");
    if (!toggle || !menu) {
        return;
    }

    var desktop = window.matchMedia("(min-width: 1024px)");

    function isOpen() {
        return root.classList.contains("vx-menu-open");
    }

    function focusable() {
        var links = Array.prototype.slice.call(menu.querySelectorAll("a[href], button:not([disabled])"));
        return [toggle].concat(links);
    }

    function setOpen(open) {
        if (open === isOpen()) {
            return;
        }
        root.classList.toggle("vx-menu-open", open);
        menu.toggleAttribute("inert", !open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        if (open) {
            var first = menu.querySelector("a[href]");
            if (first) {
                window.setTimeout(function () {
                    first.focus({ preventScroll: true });
                }, 60);
            }
        }
    }

    function close(returnFocus) {
        setOpen(false);
        if (returnFocus) {
            toggle.focus({ preventScroll: true });
        }
    }

    function onToggle() {
        setOpen(!isOpen());
    }

    function onKeydown(event) {
        if (!isOpen()) {
            return;
        }
        if (event.key === "Escape") {
            close(true);
            return;
        }
        if (event.key !== "Tab") {
            return;
        }
        var list = focusable();
        var first = list[0];
        var last = list[list.length - 1];
        if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
        }
    }

    function onMenuClick(event) {
        if (event.target.closest && event.target.closest("a[href]")) {
            close(false);
        }
    }

    function onBreakpoint() {
        if (desktop.matches && isOpen()) {
            close(false);
        }
    }

    toggle.addEventListener("click", onToggle);
    document.addEventListener("keydown", onKeydown);
    menu.addEventListener("click", onMenuClick);
    desktop.addEventListener("change", onBreakpoint);
    onDestroy(function () {
        toggle.removeEventListener("click", onToggle);
        document.removeEventListener("keydown", onKeydown);
        menu.removeEventListener("click", onMenuClick);
        desktop.removeEventListener("change", onBreakpoint);
    });

    /* Booking bar: hidden while the footer is in view */
    var bar = document.querySelector("[data-vx-bar]");
    var footer = document.getElementById("vx-footer");
    if (bar && footer && "IntersectionObserver" in window) {
        var io = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {
                    bar.classList.toggle("is-hidden", entry.isIntersecting);
                });
            },
            { threshold: 0.05 }
        );
        io.observe(footer);
        onDestroy(function () {
            io.disconnect();
        });
    }
})();
