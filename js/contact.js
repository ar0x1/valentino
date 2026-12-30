/* =========================================================
   VALENTINO X · CONTACT & BOOKING
   Plain JavaScript, no libraries, no backend.

   - Live "open now" status, worked out on Asia/Kolkata time
     (the salon's time zone) whatever the visitor's device says.
   - Appointment enquiry: validates the form, then builds a
     WhatsApp message and opens it. Nothing is sent to a server,
     nothing is stored, and no booking is created or confirmed.
   - Spam protection suited to a static site: a honeypot field
     (silent) and a short cooldown after each open.
   - FAQ accordion with aria-expanded and aria-controls.
   - Light parallax on framed photographs, skipped when the
     visitor prefers reduced motion.
   ========================================================= */
(function () {
    "use strict";

    var VX = window.VX || {};
    var WA_NUMBER = "919006445333";
    var OPEN_MIN = 10 * 60;    // 10:00
    var CLOSE_MIN = 20 * 60;   // 20:00
    var MAX_MESSAGE = 600;
    var COOLDOWN_MS = 4000;

    /* ---------- Time helpers (salon time zone) ---------- */

    function kolkataNow() {
        var now = new Date();
        try {
            var parts = {};
            new Intl.DateTimeFormat("en-GB", {
                timeZone: "Asia/Kolkata",
                year: "numeric", month: "2-digit", day: "2-digit",
                hour: "2-digit", minute: "2-digit", hourCycle: "h23"
            }).formatToParts(now).forEach(function (p) { parts[p.type] = p.value; });
            return {
                date: parts.year + "-" + parts.month + "-" + parts.day,
                minutes: parseInt(parts.hour, 10) * 60 + parseInt(parts.minute, 10)
            };
        } catch (err) {
            // Fallback: the visitor's own clock
            var pad = function (n) { return (n < 10 ? "0" : "") + n; };
            return {
                date: now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate()),
                minutes: now.getHours() * 60 + now.getMinutes()
            };
        }
    }

    function formatClock(totalMinutes) {
        var h = Math.floor(totalMinutes / 60);
        var m = totalMinutes % 60;
        var suffix = h >= 12 ? "PM" : "AM";
        var h12 = h % 12 === 0 ? 12 : h % 12;
        return h12 + ":" + (m < 10 ? "0" : "") + m + " " + suffix;
    }

    function toMinutes(hhmm) {
        var p = hhmm.split(":");
        return parseInt(p[0], 10) * 60 + parseInt(p[1], 10);
    }

    /* ---------- 1. Live open status ---------- */

    var statusTexts = document.querySelectorAll("[data-vx-open-text]");

    function updateOpenStatus() {
        var now = kolkataNow();
        var isOpen = now.minutes >= OPEN_MIN && now.minutes < CLOSE_MIN;
        var text;

        if (isOpen) {
            text = "Open now · closes 8:00 PM";
        } else if (now.minutes < OPEN_MIN) {
            text = "Closed now · opens 10:00 AM today";
        } else {
            text = "Closed now · opens 10:00 AM tomorrow";
        }

        Array.prototype.forEach.call(statusTexts, function (el) {
            el.textContent = text;
            var chip = el.closest(".vx-ct-status-chip");
            if (chip) {
                chip.classList.toggle("is-closed", !isOpen);
            }
        });
    }

    if (statusTexts.length) {
        updateOpenStatus();
        setInterval(updateOpenStatus, 60 * 1000);
    }

    /* ---------- 2. Validation rules ---------- */

    function validateService(form) {
        return form.querySelector("input[name='service']:checked")
            ? ""
            : "Choose the service you’re interested in.";
    }

    function validateName(value) {
        var t = value.trim();
        if (!t) {
            return "Please enter your full name.";
        }
        if (t.length < 2 || t.length > 80 || !/^[\p{L}][\p{L}\p{M} .'\-]*$/u.test(t)) {
            return "Use letters only, 2 to 80 characters.";
        }
        return "";
    }

    /* Indian mobile: 10 digits, starting 6 to 9. Accepts +91, 91 or 0 before it. */
    function normalisePhone(value) {
        var t = value.trim();
        if (!/^[+\d\s\-().]*$/.test(t)) {
            return null;
        }
        var digits = t.replace(/\D/g, "");
        var national = null;

        if (t.charAt(0) === "+") {
            if (digits.indexOf("91") !== 0) {
                return null;
            }
            national = digits.slice(2);
        } else if (digits.length === 12 && digits.indexOf("91") === 0) {
            national = digits.slice(2);
        } else if (digits.length === 11 && digits.charAt(0) === "0") {
            national = digits.slice(1);
        } else {
            national = digits;
        }

        return /^[6-9]\d{9}$/.test(national) ? national : null;
    }

    function validatePhone(value) {
        var t = value.trim();
        if (!t) {
            return "Please enter your phone number.";
        }
        if (/[^\d\s+\-().]/.test(t)) {
            return "Use digits only, for example +91 98765 43210.";
        }
        if (t.charAt(0) === "+" && t.replace(/\D/g, "").indexOf("91") !== 0) {
            return "Indian numbers start with +91.";
        }
        if (normalisePhone(t) === null) {
            return "Enter a valid 10-digit Indian mobile number, starting with 6, 7, 8 or 9.";
        }
        return "";
    }

    function validateDate(value) {
        if (!value) {
            return "";
        }
        var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
        if (!m) {
            return "Enter a valid date.";
        }
        var check = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
        if (check.getUTCFullYear() !== +m[1] || check.getUTCMonth() !== +m[2] - 1 || check.getUTCDate() !== +m[3]) {
            return "Enter a valid date.";
        }
        if (value < kolkataNow().date) {
            return "Choose today or a later date.";
        }
        return "";
    }

    function validateTime(value, dateValue) {
        if (!value) {
            return "";
        }
        if (!/^\d{2}:\d{2}$/.test(value)) {
            return "Enter a valid time.";
        }
        var mins = toMinutes(value);
        if (mins < OPEN_MIN || mins > CLOSE_MIN) {
            return "Choose a time between 10:00 AM and 8:00 PM.";
        }
        if (mins % 15 !== 0) {
            return "Choose a time in 15-minute steps.";
        }
        var now = kolkataNow();
        if (dateValue === now.date && mins <= now.minutes) {
            return "That time has already passed today. Choose a later time or another date.";
        }
        return "";
    }

    function validateMessage(value) {
        return value.length > MAX_MESSAGE ? "Keep your message under 600 characters." : "";
    }

    /* ---------- 3. Form ---------- */

    var form = document.getElementById("vx-ct-form");

    if (form) {

        var el = {
            name: document.getElementById("vx-ct-name"),
            phone: document.getElementById("vx-ct-phone"),
            date: document.getElementById("vx-ct-date"),
            time: document.getElementById("vx-ct-time"),
            message: document.getElementById("vx-ct-message")
        };
        var preview = document.getElementById("vx-ct-preview");
        var counter = document.getElementById("vx-ct-msg-count");
        var summary = document.getElementById("vx-ct-summary");
        var status = document.getElementById("vx-ct-status");
        var statusTitle = status.querySelector("[data-status-title]");
        var statusText = status.querySelector("[data-status-text]");
        var statusFallback = status.querySelector("[data-status-fallback]");
        var statusLink = status.querySelector("[data-status-link]");
        var submitBtn = form.querySelector(".vx-ct-submit");
        var submitLabel = form.querySelector("[data-submit-label]");
        var clearBtn = form.querySelector("[data-clear]");
        var errServiceEl = document.getElementById("vx-ct-err-service");
        var busy = false;
        var touched = {};

        var FIELD_LABELS = {
            service: "service",
            name: "full name",
            phone: "phone number",
            date: "preferred date",
            time: "preferred time",
            message: "details"
        };

        /* Today's date in the salon's time zone */
        el.date.min = kolkataNow().date;

        /* Read the form into plain values */
        function values() {
            var checked = form.querySelector("input[name='service']:checked");
            return {
                service: checked ? checked.value : "",
                name: el.name.value.trim(),
                phone: el.phone.value.trim(),
                date: el.date.value,
                time: el.time.value,
                message: el.message.value.trim()
            };
        }

        function formatDate(iso) {
            var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
            if (!m) {
                return "Flexible";
            }
            return new Intl.DateTimeFormat("en-IN", {
                weekday: "long", day: "numeric", month: "long", year: "numeric"
            }).format(new Date(+m[1], +m[2] - 1, +m[3]));
        }

        function formatTime(hhmm) {
            if (!hhmm) {
                return "Flexible";
            }
            return formatClock(toMinutes(hhmm));
        }

        /* The message that opens in WhatsApp */
        function buildMessage(v) {
            var normal = normalisePhone(v.phone);
            var phoneText = normal
                ? "+91 " + normal.slice(0, 5) + " " + normal.slice(5)
                : v.phone;

            var lines = [
                "Hello Valentino X Salon,",
                "",
                "I’d like to enquire about an appointment.",
                "",
                "Name: " + v.name,
                "Phone: " + phoneText,
                "Service: " + (v.service || "Not chosen"),
                "Preferred date: " + formatDate(v.date),
                "Preferred time: " + formatTime(v.time)
            ];

            if (v.message) {
                lines.push("", "Details: " + v.message);
            }

            lines.push("", "Please confirm availability. Thank you.");
            return lines.join("\n");
        }

        function updatePreview() {
            preview.textContent = buildMessage(values());
        }

        function updateCounter() {
            counter.textContent = el.message.value.length + " / " + MAX_MESSAGE;
        }

        /* Errors */

        function setFieldError(key, message) {
            var wrap = form.querySelector("[data-field='" + key + "']");
            var errEl = document.getElementById("vx-ct-err-" + key);
            var control = el[key];

            if (message) {
                wrap.classList.add("is-invalid");
                errEl.textContent = message;
                control.setAttribute("aria-invalid", "true");
            } else {
                wrap.classList.remove("is-invalid");
                errEl.textContent = "";
                control.removeAttribute("aria-invalid");
            }
        }

        function setServiceError(message) {
            errServiceEl.textContent = message;
            errServiceEl.hidden = !message;
        }

        function validateKey(key) {
            var v = values();
            var message = "";
            if (key === "name") { message = validateName(v.name); }
            if (key === "phone") { message = validatePhone(v.phone); }
            if (key === "date") { message = validateDate(v.date); }
            if (key === "time") { message = validateTime(v.time, v.date); }
            if (key === "message") { message = validateMessage(v.message); }
            if (key === "service") {
                message = validateService(form);
                setServiceError(message);
                return message;
            }
            setFieldError(key, message);
            return message;
        }

        /* Re-check the time when the date changes, since "today" depends on it */
        function revalidateTime() {
            if (touched.time || el.time.value) {
                validateKey("time");
            }
        }

        var KEYS = ["service", "name", "phone", "date", "time", "message"];

        /* Validate everything; returns the list of failing keys */
        function validateAll() {
            var failing = [];
            KEYS.forEach(function (key) {
                if (validateKey(key)) {
                    failing.push(key);
                }
            });
            return failing;
        }

        function hideSummary() {
            summary.hidden = true;
            summary.textContent = "";
        }

        function showSummary(failing) {
            var names = failing.map(function (k) { return FIELD_LABELS[k]; });
            var count = failing.length;
            summary.textContent = (count === 1
                ? "Please check the " + names[0] + "."
                : "Please check " + count + " fields: " + names.join(", ") + ".");
            summary.hidden = false;
        }

        /* Live feedback: after a field is touched, keep it current */

        Object.keys(el).forEach(function (key) {
            el[key].addEventListener("blur", function () {
                touched[key] = true;
                validateKey(key);
            });
            el[key].addEventListener("input", function () {
                if (touched[key] || el[key].getAttribute("aria-invalid") === "true") {
                    validateKey(key);
                }
                if (key === "message") {
                    updateCounter();
                }
                updatePreview();
            });
        });

        el.date.addEventListener("change", function () {
            touched.date = true;
            validateKey("date");
            revalidateTime();
            updatePreview();
        });

        el.time.addEventListener("change", function () {
            touched.time = true;
            validateKey("time");
            updatePreview();
        });

        Array.prototype.forEach.call(form.querySelectorAll("input[name='service']"), function (radio) {
            radio.addEventListener("change", function () {
                touched.service = true;
                validateKey("service");
                updatePreview();
            });
        });

        /* Status panel */

        function showStatus(title, text, url) {
            status.setAttribute("tabindex", "-1");
            statusTitle.textContent = title;
            statusText.textContent = text;
            statusLink.setAttribute("href", url);
            statusFallback.hidden = false;
            status.hidden = false;
            status.focus({ preventScroll: false });
        }

        function setBusy(on) {
            busy = on;
            submitBtn.disabled = on;
            submitLabel.textContent = on ? "Opening WhatsApp…" : "Open WhatsApp To Send";
        }

        /* Submit */

        form.addEventListener("submit", function (e) {
            e.preventDefault();

            // Honeypot: a filled hidden field means a bot. Stop without a message.
            if (form.elements.website && form.elements.website.value) {
                return;
            }

            if (busy) {
                return;
            }

            var failing = validateAll();
            if (failing.length) {
                showSummary(failing);
                status.hidden = true;
                var first = failing[0];
                var target = first === "service"
                    ? form.querySelector("input[name='service']")
                    : el[first];
                target.focus();
                return;
            }

            hideSummary();

            var v = values();
            var url = "https://wa.me/" + WA_NUMBER + "?text=" + encodeURIComponent(buildMessage(v));

            if (typeof window.vxTrackLead === "function") {
                window.vxTrackLead("contact_form");
            }

            // Opens WhatsApp in a new tab. The message is only a draft until the visitor sends it.
            window.open(url, "_blank", "noopener");

            setBusy(true);
            showStatus(
                "WhatsApp is opening",
                "Your message is ready in WhatsApp. Press send there to reach the salon. The salon will reply to confirm availability. Your appointment is not booked until the salon confirms it with you.",
                url
            );

            window.setTimeout(function () {
                setBusy(false);
            }, COOLDOWN_MS);
        });

        /* Clear: removes everything the visitor typed, on request */

        clearBtn.addEventListener("click", function () {
            form.reset();
            touched = {};
            KEYS.forEach(function (key) {
                if (key === "service") {
                    setServiceError("");
                } else {
                    setFieldError(key, "");
                }
            });
            hideSummary();
            status.hidden = true;
            statusFallback.hidden = true;
            updateCounter();
            updatePreview();
            el.name.focus();
        });

        updateCounter();
        updatePreview();
    }

    /* ---------- 4. FAQ accordion ---------- */

    var faqButtons = document.querySelectorAll(".vx-ct-acc__btn");

    Array.prototype.forEach.call(faqButtons, function (btn) {
        btn.addEventListener("click", function () {
            var panel = document.getElementById(btn.getAttribute("aria-controls"));
            var open = btn.getAttribute("aria-expanded") !== "true";
            btn.setAttribute("aria-expanded", open ? "true" : "false");
            if (panel) {
                panel.classList.toggle("is-open", open);
            }
        });
    });

    /* ---------- 5. Parallax on framed photographs ---------- */

    if (!VX.reduced && VX.onScroll) {
        var pars = Array.prototype.slice.call(document.querySelectorAll(".vx-ct-par"));
        var wide = window.matchMedia("(min-width: 768px)");

        VX.onScroll(function () {
            var max = wide.matches ? 0.05 : 0.025;
            pars.forEach(function (node) {
                var box = node.parentElement;
                var r = box.getBoundingClientRect();
                if (r.bottom < 0 || r.top > window.innerHeight) {
                    return;
                }
                var centre = (r.top + r.height / 2) - window.innerHeight / 2;
                var p = Math.max(-1, Math.min(1, centre / (window.innerHeight / 2 + r.height / 2)));
                node.style.transform = "translate3d(0, " + (-p * max * 100).toFixed(2) + "%, 0)";
            });
        });
    }

})();
