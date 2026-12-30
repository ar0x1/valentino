/* =========================================================
   VALENTINO X · SERVICES & PRICING
   Plain JavaScript, no libraries. Runs after the foundation
   scripts (core, nav, motion), so VX is already defined.
   - Gender tabs: For Her / For Him. Switching keeps the same
     category where the other gender has one (hair, colour…).
   - Category list: one panel at a time, with a short entrance.
   - Deep links: service.html#himGrooming opens that category.
   - Search: word-prefix match over every row of both genders.
     Results are copies of the original rows, grouped by
     category. Empty state says so and offers WhatsApp.
   - Light drift on the hero and closing photographs (desktop
     and tablet only). Reduced motion turns all of it off.
   Prices and names are never rewritten: rows are cloned.
   ========================================================= */
(function () {
    "use strict";

    var VX = window.VX || {};
    var onDestroy = VX.onDestroy || function () {};
    var reduced = !!VX.reduced;
    var root = document.documentElement;

    var tabs = Array.prototype.slice.call(document.querySelectorAll("[data-sv-tabs] .vx-sv-tab"));
    var rule = document.querySelector(".vx-sv-tabs__rule");
    var catLists = Array.prototype.slice.call(document.querySelectorAll(".vx-sv-cats"));
    var panels = Array.prototype.slice.call(document.querySelectorAll("[data-sv-panel]"));
    var panelsWrap = document.querySelector("[data-sv-panels]");
    var stage = document.querySelector(".vx-sv-stage");
    var search = document.getElementById("vxSvcSearch");
    var clearBtn = document.getElementById("vxSvcClear");
    var results = document.querySelector("[data-sv-results]");
    var resultsCount = document.querySelector("[data-sv-count]");
    var resultsList = document.querySelector("[data-sv-list]");
    var empty = document.querySelector("[data-sv-empty]");
    var catalogue = document.getElementById("vx-sv-catalogue");

    if (!panels.length || !tabs.length) {
        return;
    }

    var gender = "her";
    var current = null;

    /* ---------- Helpers ---------- */

    function byId(id) {
        for (var i = 0; i < panels.length; i++) {
            if (panels[i].id === id) {
                return panels[i];
            }
        }
        return null;
    }

    function genderOf(panel) {
        return panel.getAttribute("data-gender");
    }

    function keyOf(panel) {
        return panel.getAttribute("data-key");
    }

    /* Same folding as the data-q keys written at build time. */
    function fold(text) {
        return text
            .normalize("NFKD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase()
            .replace(/[^a-z0-9\u20b9+]+/g, " ")
            .trim();
    }

    function matches(keyText, tokens) {
        var words = keyText.split(" ");
        for (var t = 0; t < tokens.length; t++) {
            var ok = false;
            for (var w = 0; w < words.length; w++) {
                if (words[w].indexOf(tokens[t]) === 0) {
                    ok = true;
                    break;
                }
            }
            if (!ok) {
                return false;
            }
        }
        return true;
    }

    function scrollToCatalogue() {
        var target = panelsWrap || catalogue;
        if (!target) {
            return;
        }
        var offset = parseFloat(getComputedStyle(root).getPropertyValue("--vx-header-h")) || 72;
        var top = target.getBoundingClientRect().top + window.pageYOffset - offset - 16;
        if (window.pageYOffset > top + 8 || window.pageYOffset < top - 8) {
            window.scrollTo({ top: Math.max(0, top), behavior: reduced ? "auto" : "smooth" });
        }
    }

    /* ---------- Tab indicator ---------- */

    function placeRule() {
        if (!rule) {
            return;
        }
        var active = null;
        for (var i = 0; i < tabs.length; i++) {
            if (tabs[i].classList.contains("is-active")) {
                active = tabs[i];
            }
        }
        if (!active) {
            return;
        }
        rule.style.left = active.offsetLeft + "px";
        rule.style.width = active.offsetWidth + "px";
    }

    /* ---------- Gender and category state ---------- */

    function setGenderTabs(g) {
        gender = g;
        tabs.forEach(function (tab) {
            var on = tab.getAttribute("data-gender") === g;
            tab.classList.toggle("is-active", on);
            tab.setAttribute("aria-pressed", on ? "true" : "false");
        });
        catLists.forEach(function (list) {
            list.classList.toggle("is-active", list.getAttribute("data-gender") === g);
        });
        placeRule();
    }

    function markCategory(panel) {
        var list = catLists.filter(function (l) {
            return l.getAttribute("data-gender") === genderOf(panel);
        })[0];
        if (!list) {
            return;
        }
        Array.prototype.forEach.call(list.querySelectorAll(".vx-sv-cat"), function (btn) {
            var on = btn.getAttribute("data-target") === panel.id;
            btn.classList.toggle("is-active", on);
            btn.setAttribute("aria-pressed", on ? "true" : "false");
        });
    }

    function showPanel(panel, opts) {
        opts = opts || {};
        if (!panel) {
            return;
        }
        var changed = current !== panel;
        current = panel;

        panels.forEach(function (p) {
            p.classList.toggle("is-active", p === panel);
        });
        setGenderTabs(genderOf(panel));
        markCategory(panel);

        if (changed && !reduced) {
            panel.classList.remove("is-entering");
            void panel.offsetWidth; // restart the entrance
            panel.classList.add("is-entering");
        }

        if (opts.hash !== false && window.history && window.history.replaceState) {
            window.history.replaceState(null, "", "#" + panel.id);
        }

        if (opts.scroll) {
            scrollToCatalogue();
        }
    }

    function chooseGender(g) {
        var keep = current ? keyOf(current) : null;
        var target = null;
        var inGender = panels.filter(function (p) {
            return genderOf(p) === g;
        });
        for (var i = 0; i < inGender.length; i++) {
            if (keyOf(inGender[i]) === keep) {
                target = inGender[i];
                break;
            }
        }
        showPanel(target || inGender[0], { scroll: false });
    }

    /* ---------- Search ---------- */

    function clearSearch(silent) {
        if (search) {
            search.value = "";
        }
        if (clearBtn) {
            clearBtn.hidden = true;
        }
        if (stage) {
            stage.classList.remove("is-searching");
        }
        if (panelsWrap) {
            panelsWrap.hidden = false;
        }
        if (results) {
            results.hidden = true;
        }
        if (resultsList) {
            resultsList.innerHTML = "";
        }
        if (resultsCount) {
            resultsCount.textContent = "";
        }
        if (empty) {
            empty.hidden = true;
        }
        if (!silent) {
            return;
        }
    }

    function runSearch(raw) {
        var q = fold(raw);
        if (clearBtn) {
            clearBtn.hidden = raw.length === 0;
        }
        if (!q) {
            clearSearch(true);
            return;
        }

        var tokens = q.split(" ");
        var groups = [];
        var total = 0;

        panels.forEach(function (panel) {
            var rows = Array.prototype.slice.call(panel.querySelectorAll(".vx-sv-row"));
            var hits = rows.filter(function (row) {
                return matches(row.getAttribute("data-q") || "", tokens);
            });
            if (hits.length) {
                groups.push({ panel: panel, rows: hits });
                total += hits.length;
            }
        });

        if (stage) {
            stage.classList.add("is-searching");
        }
        if (panelsWrap) {
            panelsWrap.hidden = true;
        }
        if (results) {
            results.hidden = false;
        }

        resultsList.innerHTML = "";
        groups.forEach(function (g) {
            var wrap = document.createElement("div");
            wrap.className = "vx-sv-results__group";

            var label = document.createElement("p");
            label.className = "vx-sv-results__cat";
            var jump = document.createElement("button");
            jump.type = "button";
            jump.className = "vx-sv-results__cat-link";
            jump.setAttribute("data-jump", g.panel.id);
            jump.textContent = g.panel.querySelector(".vx-sv-panel__title").textContent.trim() +
                " \u00b7 " + (genderOf(g.panel) === "her" ? "For Her" : "For Him");
            label.appendChild(jump);
            wrap.appendChild(label);

            var list = document.createElement("ul");
            list.className = "vx-sv-list";
            g.rows.forEach(function (row) {
                list.appendChild(row.cloneNode(true));
            });
            wrap.appendChild(list);
            resultsList.appendChild(wrap);
        });

        if (resultsCount) {
            resultsCount.textContent = total === 0
                ? "No matches for \u201c" + raw.trim() + "\u201d"
                : total + (total === 1 ? " service matches " : " services match ") + "\u201c" + raw.trim() + "\u201d";
        }
        if (empty) {
            empty.hidden = total !== 0;
        }
    }

    /* ---------- Events ---------- */

    tabs.forEach(function (tab) {
        tab.addEventListener("click", function () {
            var g = tab.getAttribute("data-gender");
            clearSearch(true);
            chooseGender(g);
        });
    });

    catLists.forEach(function (list) {
        list.addEventListener("click", function (e) {
            var btn = e.target.closest(".vx-sv-cat");
            if (!btn || !list.contains(btn)) {
                return;
            }
            clearSearch(true);
            showPanel(byId(btn.getAttribute("data-target")), { scroll: true });
        });
    });

    if (search) {
        search.addEventListener("input", function () {
            runSearch(search.value);
        });
        search.addEventListener("keydown", function (e) {
            if (e.key === "Escape" && search.value) {
                e.preventDefault();
                clearSearch(true);
            }
        });
    }

    if (clearBtn) {
        clearBtn.addEventListener("click", function () {
            clearSearch(true);
            if (search) {
                search.focus();
            }
        });
    }

    if (resultsList) {
        resultsList.addEventListener("click", function (e) {
            var jump = e.target.closest("[data-jump]");
            if (!jump) {
                return;
            }
            var panel = byId(jump.getAttribute("data-jump"));
            clearSearch(true);
            showPanel(panel, { scroll: true });
        });
    }

    /* Hash deep links, including the homepage category anchors */
    function fromHash() {
        var id = window.location.hash.replace("#", "");
        var panel = id ? byId(id) : null;
        if (panel && panel !== current) {
            clearSearch(true);
            showPanel(panel, { hash: false, scroll: true });
        }
    }
    window.addEventListener("hashchange", fromHash);

    var resizeFrame = null;
    function onResize() {
        if (resizeFrame) {
            return;
        }
        resizeFrame = window.requestAnimationFrame(function () {
            resizeFrame = null;
            placeRule();
        });
    }
    window.addEventListener("resize", onResize);
    onDestroy(function () {
        window.removeEventListener("resize", onResize);
        window.removeEventListener("hashchange", fromHash);
    });

    /* Entrance animation ends: clear the class so it can run again */
    panelsWrap && panelsWrap.addEventListener("animationend", function (e) {
        if (e.target && e.target.classList) {
            e.target.classList.remove("is-entering");
        }
    });

    /* ---------- Light drift on the two photographs ---------- */
    if (!reduced) {
        var drifts = Array.prototype.slice.call(document.querySelectorAll(".vx-sv-par"));
        var desktopQuery = window.matchMedia("(min-width: 768px)");
        var drift = function () {
            var max = desktopQuery.matches ? 0.08 : 0.04;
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
        if (drifts.length && VX.onScroll) {
            var off = VX.onScroll(drift);
            onDestroy(off);
        }
    }

    /* ---------- Start ---------- */

    var initial = byId(window.location.hash.replace("#", "")) || byId("herHair") || panels[0];
    showPanel(initial, { hash: false, scroll: false });
    setGenderTabs(genderOf(initial));
    placeRule();
    if (window.location.hash) {
        // Deep link: the page already sits at the hash, keep the panel in view
        scrollToCatalogue();
    }
})();
