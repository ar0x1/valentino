# Home hero scene (source)

`threads.js` is the source for `js/hero-threads.min.js`, the web-threads hero on
`index.html`, in the site's black and gold. The site has no build step, so the built
file is committed and this source is kept for editing.

The settings at the top of `threads.js` match the WebThreads props:
`THREAD_COLORS` (colors), `THREAD_CORE` (coreColor), `THREAD_COUNT` (threadCount),
`SPREAD` (spread). `BACKGROUND` is the site's near-black.

## Rebuild

Needs Node.js 18+ and these packages (install them outside the site, for example in `/tmp`):

    npm install three@0.187.0 postprocessing@6.39.6 esbuild@0.25.0

Then, from the project root (the path points at your install):

    NODE_PATH=/path/to/node_modules /path/to/node_modules/.bin/esbuild \
      src/hero/threads.js --bundle --minify --format=iife --target=es2019 \
      --legal-comments=none --outfile=js/hero-threads.min.js

`three` must stay at 0.187.x: `postprocessing` 6.39.x only supports three below 0.188.

## Licenses

- three.js: MIT (https://github.com/mrdoob/three.js)
- postprocessing: Zlib (https://github.com/pmndrs/postprocessing)
