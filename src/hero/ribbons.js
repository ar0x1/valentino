/* =========================================
   HOME HERO — FLOWING 3D RIBBONS
   Source for js/hero-ribbons.min.js (bundled with esbuild, see README.md).

   - three.js draws six silk-like ribbons. Their shape is computed in the
     vertex shader, so there is no per-frame geometry work on the CPU.
   - pmndrs `postprocessing` adds a soft bloom glow.
   - Gold dust particles drift in front of the ribbons.
   - Mouse and scroll move the layers at different speeds (parallax).
   - An intro draws the ribbons in from left to right.
   - Pauses when the hero is off screen or the tab is hidden.
   - Reduced motion: renders one still frame, no loop, no intro.
   - Without WebGL the CSS image slides stay visible.
   ========================================= */
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect } from "postprocessing";

var INTRO_MS = 2600;

var RIBBONS = [
    { seed: 0.0, amp: 1.9, width: 0.55, tone: 0, z: 0.0,  y: 0.6  },
    { seed: 1.7, amp: 1.4, width: 0.42, tone: 1, z: -1.2, y: -0.4 },
    { seed: 3.1, amp: 2.3, width: 0.30, tone: 0, z: 0.8,  y: -1.4 },
    { seed: 4.4, amp: 1.2, width: 0.36, tone: 1, z: -2.0, y: 1.6  },
    { seed: 2.2, amp: 1.7, width: 0.25, tone: 0, z: 1.6,  y: 0.2  },
    { seed: 5.0, amp: 1.0, width: 0.50, tone: 1, z: -2.8, y: -2.2 }
];

var RIBBON_VERT = [
    "uniform float uTime;",
    "uniform float uIntro;",
    "uniform float uSeed;",
    "uniform float uAmp;",
    "uniform float uWidth;",
    "varying vec3 vN;",
    "varying vec3 vV;",
    "varying float vReveal;",
    "",
    "vec3 ribbon(float u, float v, float t) {",
    "    float x = (u - 0.5) * 24.0;",
    "    float tw = u * 7.0 + t * 0.7 + uSeed;",
    "    float cy = sin(u * 5.2 + t * 0.55 + uSeed) * uAmp;",
    "    float cz = cos(u * 3.1 - t * 0.35 + uSeed * 1.3) * uAmp * 0.7;",
    "    float off = v * uWidth * (1.0 + 0.25 * sin(u * 11.0 + t));",
    "    return vec3(x, cy + off * cos(tw), cz + off * sin(tw));",
    "}",
    "",
    "void main() {",
    "    float u = uv.x;",
    "    float v = uv.y * 2.0 - 1.0;",
    "    float t = uTime;",
    "    vec3 p = ribbon(u, v, t);",
    "    float e = 0.004;",
    "    vec3 pu = ribbon(u + e, v, t) - p;",
    "    vec3 pv = ribbon(u, v + e, t) - p;",
    "    vec3 n = normalize(cross(pu, pv));",
    "    vec4 mv = modelViewMatrix * vec4(p, 1.0);",
    "    vN = normalize(normalMatrix * n);",
    "    vV = normalize(-mv.xyz);",
    "    vReveal = 1.0 - smoothstep(uIntro - 0.03, uIntro, u);",
    "    gl_Position = projectionMatrix * mv;",
    "}"
].join("\n");

var RIBBON_FRAG = [
    "uniform float uTone;",
    "uniform float uOpacity;",
    "varying vec3 vN;",
    "varying vec3 vV;",
    "varying float vReveal;",
    "",
    "void main() {",
    "    if (vReveal < 0.01) discard;",
    "    vec3 N = normalize(vN);",
    "    if (!gl_FrontFacing) N = -N;",
    "    vec3 V = normalize(vV);",
    "    vec3 L = normalize(vec3(-0.45, 0.75, 0.6));",
    "    vec3 H = normalize(L + V);",
    "    float ndl = max(dot(N, L), 0.0);",
    "    float ndv = clamp(dot(N, V), 0.0, 1.0);",
    "    float spec = pow(max(dot(N, H), 0.0), 40.0);",
    "    float rim = pow(1.0 - ndv, 2.2);",
    "    vec3 col;",
    "    float a;",
    "    if (uTone < 0.5) {",
    "        vec3 base = mix(vec3(0.42, 0.24, 0.04), vec3(1.0, 0.80, 0.40), ndl * 0.85 + 0.15);",
    "        col = base + vec3(1.0, 0.92, 0.65) * spec * 1.1 + vec3(1.0, 0.7, 0.3) * rim * 0.35;",
    "        a = 1.0;",
    "    } else {",
    "        vec3 base = mix(vec3(0.16, 0.04, 0.32), vec3(0.62, 0.36, 0.98), ndl * 0.7 + 0.25);",
    "        col = base + vec3(0.95, 0.85, 1.0) * spec * 0.35 + vec3(0.7, 0.45, 1.0) * rim * 0.6;",
    "        a = (0.45 + 0.4 * rim) * uOpacity;",
    "    }",
    "    gl_FragColor = vec4(col, a * vReveal);",
    "}"
].join("\n");

var DUST_VERT = [
    "attribute float aSize;",
    "attribute float aPhase;",
    "uniform float uTime;",
    "uniform float uPixel;",
    "varying float vA;",
    "void main() {",
    "    vec3 p = position;",
    "    p.y += sin(uTime * 0.6 + aPhase) * 0.25;",
    "    p.x += cos(uTime * 0.4 + aPhase * 1.3) * 0.15;",
    "    vec4 mv = modelViewMatrix * vec4(p, 1.0);",
    "    gl_PointSize = aSize * uPixel / -mv.z;",
    "    gl_Position = projectionMatrix * mv;",
    "    vA = 0.5 + 0.5 * sin(uTime * 1.5 + aPhase * 5.0);",
    "}"
].join("\n");

var DUST_FRAG = [
    "varying float vA;",
    "void main() {",
    "    float d = length(gl_PointCoord - 0.5);",
    "    if (d > 0.5) discard;",
    "    float a = smoothstep(0.5, 0.0, d) * (0.35 + 0.65 * vA);",
    "    gl_FragColor = vec4(vec3(1.0, 0.82, 0.45), a);",
    "}"
].join("\n");

var BG_VERT = [
    "varying vec2 vUv;",
    "void main() {",
    "    vUv = uv;",
    "    gl_Position = vec4(position.xy, 0.9999, 1.0);",
    "}"
].join("\n");

var BG_FRAG = [
    "uniform float uAspect;",
    "varying vec2 vUv;",
    "void main() {",
    "    vec2 p = vUv - vec2(0.72, 0.42);",
    "    p.x *= uAspect * 0.6;",
    "    float g = exp(-dot(p, p) * 3.2);",
    "    vec2 q = vUv - vec2(0.05, 0.0);",
    "    float warm = exp(-dot(q, q) * 6.0);",
    "    vec3 col = mix(vec3(0.06, 0.01, 0.14), vec3(0.36, 0.10, 0.62), g);",
    "    col += vec3(0.28, 0.16, 0.03) * warm * 0.55;",
    "    gl_FragColor = vec4(col, 1.0);",
    "}"
].join("\n");

function clamp01(x) {
    return Math.max(0, Math.min(1, x));
}

function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
}

function mountRibbonHero(container) {
    var hero = container.parentElement || container;
    var reduceMotion = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    var canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    container.appendChild(canvas);

    var renderer;
    try {
        renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    } catch (err) {
        container.remove();
        return false;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x14052b, 1);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

    /* ---- background gradient (drawn first, ignores depth) ---- */
    var bgUniforms = { uAspect: { value: 1 } };
    var bg = new THREE.Mesh(
        new THREE.PlaneGeometry(2, 2),
        new THREE.ShaderMaterial({
            vertexShader: BG_VERT,
            fragmentShader: BG_FRAG,
            uniforms: bgUniforms,
            depthTest: false,
            depthWrite: false
        })
    );
    bg.frustumCulled = false;
    bg.renderOrder = -1;
    scene.add(bg);

    /* ---- ribbons ---- */
    var ribbonGroup = new THREE.Group();
    scene.add(ribbonGroup);

    var ribbonGeo = new THREE.PlaneGeometry(1, 1, 220, 10);
    var ribbonMats = [];

    RIBBONS.forEach(function (r) {
        var mat = new THREE.ShaderMaterial({
            vertexShader: RIBBON_VERT,
            fragmentShader: RIBBON_FRAG,
            uniforms: {
                uTime: { value: 0 },
                uIntro: { value: 0 },
                uSeed: { value: r.seed },
                uAmp: { value: r.amp },
                uWidth: { value: r.width },
                uTone: { value: r.tone },
                uOpacity: { value: 0.8 }
            },
            side: THREE.DoubleSide,
            transparent: true,
            depthWrite: r.tone === 0
        });
        var mesh = new THREE.Mesh(ribbonGeo, mat);
        mesh.frustumCulled = false;
        mesh.position.set(0, r.y, r.z);
        ribbonGroup.add(mesh);
        ribbonMats.push(mat);
    });

    /* ---- gold dust ---- */
    var DUST = 900;
    var dustPos = new Float32Array(DUST * 3);
    var dustSize = new Float32Array(DUST);
    var dustPhase = new Float32Array(DUST);
    for (var i = 0; i < DUST; i++) {
        dustPos[i * 3]     = (Math.random() - 0.5) * 26;
        dustPos[i * 3 + 1] = (Math.random() - 0.5) * 12;
        dustPos[i * 3 + 2] = (Math.random() - 0.5) * 8;
        dustSize[i] = 0.6 + Math.random() * 2.2;
        dustPhase[i] = Math.random() * Math.PI * 2;
    }
    var dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    dustGeo.setAttribute("aSize", new THREE.BufferAttribute(dustSize, 1));
    dustGeo.setAttribute("aPhase", new THREE.BufferAttribute(dustPhase, 1));
    var dustMat = new THREE.ShaderMaterial({
        vertexShader: DUST_VERT,
        fragmentShader: DUST_FRAG,
        uniforms: { uTime: { value: 0 }, uPixel: { value: 1 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending
    });
    var dust = new THREE.Points(dustGeo, dustMat);
    dust.frustumCulled = false;
    scene.add(dust);

    /* ---- post-processing: soft bloom ---- */
    var composer = new EffectComposer(renderer, { multisampling: 4 });
    composer.addPass(new RenderPass(scene, camera));
    var bloom = new BloomEffect({
        intensity: 0.9,
        luminanceThreshold: 0.35,
        luminanceSmoothing: 0.2,
        mipmapBlur: true
    });
    composer.addPass(new EffectPass(camera, bloom));

    /* ---- sizing ---- */
    function resize() {
        var w = container.clientWidth || 1;
        var h = container.clientHeight || 1;
        renderer.setSize(w, h, false);
        composer.setSize(w, h);
        var aspect = w / h;
        camera.aspect = aspect;
        camera.position.z = aspect < 1 ? 26 : 17;
        camera.updateProjectionMatrix();
        bgUniforms.uAspect.value = aspect;
        dustMat.uniforms.uPixel.value = renderer.getPixelRatio() * 28;
    }
    resize();

    var ro = new ResizeObserver(function () {
        resize();
        if (reduceMotion) render(0);
    });
    ro.observe(container);

    /* ---- input ---- */
    var targetX = 0, targetY = 0, mx = 0, my = 0;
    if (!reduceMotion) {
        window.addEventListener("pointermove", function (e) {
            targetX = (e.clientX / window.innerWidth) * 2 - 1;
            targetY = (e.clientY / window.innerHeight) * 2 - 1;
        }, { passive: true });
    }

    /* ---- loop control ---- */
    var time = 0;
    var introStart = null;
    var visible = true;
    var frameId = null;
    var lastNow = null;
    var readyFired = false;

    function scrollProgress() {
        var rect = hero.getBoundingClientRect();
        return clamp01(-rect.top / Math.max(rect.height, 1));
    }

    function render(now) {
        if (introStart === null) introStart = now;
        var introT = clamp01((now - introStart) / INTRO_MS);
        var intro = reduceMotion ? 1.05 : easeOutCubic(introT) * 1.05;
        if (!reduceMotion && lastNow !== null) {
            time += Math.min((now - lastNow) / 1000, 0.05);
        }
        lastNow = now;

        mx += (targetX - mx) * 0.05;
        my += (targetY - my) * 0.05;
        var p = reduceMotion ? 0 : scrollProgress();

        ribbonGroup.rotation.y = mx * 0.18 + p * 0.5;
        ribbonGroup.rotation.x = my * 0.1;
        ribbonGroup.position.y = -p * 1.8;
        dust.position.x = -mx * 0.4;
        dust.position.y = -p * 1.2 - my * 0.2;
        camera.position.x = mx * 0.4;
        camera.position.y = my * 0.2;
        camera.lookAt(0, 0, 0);

        for (var m = 0; m < ribbonMats.length; m++) {
            ribbonMats[m].uniforms.uTime.value = time;
            ribbonMats[m].uniforms.uIntro.value = intro;
        }
        dustMat.uniforms.uTime.value = time;

        composer.render(0.016);

        if (!readyFired) {
            readyFired = true;
            hero.classList.add("vx-ribbon-on");
            document.dispatchEvent(new CustomEvent("vx:ribbons-ready"));
        }
    }

    function loop(now) {
        frameId = null;
        if (!visible || document.hidden) return;
        render(now);
        frameId = requestAnimationFrame(loop);
    }

    function start() {
        if (reduceMotion || frameId !== null || !visible || document.hidden) return;
        lastNow = null;
        frameId = requestAnimationFrame(loop);
    }

    if (reduceMotion) {
        requestAnimationFrame(function (now) { render(now); });
    } else {
        var io = new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            if (visible) start();
        });
        io.observe(container);
        document.addEventListener("visibilitychange", function () {
            if (!document.hidden) start();
        });
        start();
    }

    return true;
}

function boot() {
    var nodes = document.querySelectorAll("[data-ribbon-hero]");
    for (var i = 0; i < nodes.length; i++) {
        var ok = mountRibbonHero(nodes[i]);
        if (!ok) {
            nodes[i].parentElement && nodes[i].parentElement.classList.add("vx-ribbon-failed");
        }
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
} else {
    boot();
}
