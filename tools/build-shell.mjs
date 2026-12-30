#!/usr/bin/env node
/* =========================================================
   Injects the shared shell into every page.

   Source files:  partials/header.html, partials/footer.html,
                  partials/booking-bar.html
   Targets:       each *.html in the repo root, between markers:
                  <!-- vx:shell:header --> ... <!-- /vx:shell:header -->
                  <!-- vx:shell:footer --> ... <!-- /vx:shell:footer -->
                  <!-- vx:shell:bar -->    ... <!-- /vx:shell:bar -->

   Usage:
     node tools/build-shell.mjs           write the shell into the pages
     node tools/build-shell.mjs --check   exit 1 if any page is out of date

   The header partial marks the current page's nav link with
   aria-current="page". Node built-ins only, no dependencies.
   ========================================================= */
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const checkOnly = process.argv.includes("--check");

const partial = (name) => readFileSync(join(root, "partials", name), "utf8").trim();
const parts = {
    header: partial("header.html"),
    footer: partial("footer.html"),
    bar: partial("booking-bar.html"),
};

/* Mark the nav link that points at this page */
function markCurrent(block, page) {
    return block.replace(
        /(<a class="(?:vx-hd-nav__link|vx-mn__link)"[^>]*href="([^"]+)")/g,
        (match, open, href) => (href === page ? `${open} aria-current="page"` : match)
    );
}

const pages = readdirSync(root).filter((name) => name.endsWith(".html")).sort();
const problems = [];
let updated = 0;

for (const page of pages) {
    const file = join(root, page);
    const original = readFileSync(file, "utf8");
    let html = original;

    for (const [key, body] of Object.entries(parts)) {
        const pattern = new RegExp(`<!-- vx:shell:${key} -->[\\s\\S]*?<!-- /vx:shell:${key} -->`);
        if (!pattern.test(html)) {
            problems.push(`${page}: missing vx:shell:${key} markers`);
            continue;
        }
        const block = key === "header" ? markCurrent(body, page) : body;
        html = html.replace(pattern, `<!-- vx:shell:${key} -->\n${block}\n<!-- /vx:shell:${key} -->`);
    }

    if (html !== original) {
        updated += 1;
        if (checkOnly) {
            problems.push(`${page}: out of date, run node tools/build-shell.mjs`);
        } else {
            writeFileSync(file, html);
        }
    }
}

if (checkOnly) {
    if (problems.length) {
        console.error(problems.join("\n"));
        process.exit(1);
    }
    console.log(`Shell is up to date on ${pages.length} pages.`);
} else {
    console.log(`Shell written to ${updated} of ${pages.length} pages.`);
    if (problems.length) {
        console.error(problems.join("\n"));
        process.exit(1);
    }
}
