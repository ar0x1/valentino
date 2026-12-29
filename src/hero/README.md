# Home hero scene (source)

`ribbons.js` is the source for `js/hero-ribbons.min.js`, the 3D ribbon hero on
`index.html`. The site has no build step, so the built file is committed and
this source is kept for editing.

## Rebuild

Needs Node.js 18+ and these packages (install them anywhere outside the site, for example `/tmp`):

    npm install three@0.187.0 postprocessing@6.39.6 esbuild@0.25.0

Then, from the project root (the path points at your install):

    NODE_PATH=/path/to/node_modules /path/to/node_modules/.bin/esbuild \
      src/hero/ribbons.js --bundle --minify --format=iife --target=es2019 \
      --legal-comments=none --outfile=js/hero-ribbons.min.js

`three` must stay at 0.187.x: `postprocessing` 6.39.x only supports three below 0.188.

## Licenses

- three.js: MIT (https://github.com/mrdoob/three.js)
- postprocessing: Zlib (https://github.com/pmndrs/postprocessing)
