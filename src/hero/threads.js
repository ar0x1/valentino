/* =========================================
   HOME HERO — WEB THREADS (black & gold)
   Source for js/hero-threads.min.js (bundled with esbuild, see README.md).

   Matches the WebThreads component props used as the brief:
     colors      -> THREAD_COLORS  (brand gold, from the site's CSS)
     coreColor   -> THREAD_CORE    (#FFFFFF, as specified)
     threadCount -> THREAD_COUNT   (6)
     spread      -> SPREAD         (0.18 of the visible height)
   The background is the site's near-black (#0A0A0A).

   - Each thread is a GPU-drawn curve with a bright white core, a gold
     glow and a travelling light pulse. Shape is computed in the shader.
   - Threads bend toward the mouse; the stack drifts with scroll and fades.
   - pmndrs `postprocessing` adds bloom so the cores glow.
   - An intro draws the threads in from left to right.
   - Pauses when off screen or the tab is hidden.
   - Reduced motion: one still frame, no loop, no intro.
   - Without WebGL the page keeps its photo slides.
   ========================================= */
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect } from "postprocessing";

/* ---- Props (edit here, then rebuild) ---- */
var THREAD_COLORS = ["#B38728", "#FCF6BA"];
var THREAD_CORE = "#FFFFFF";
var THREAD_COUNT = 6;
var SPREAD = 0.18;
var BACKGROUND = "#0A0A0A";
var INTRO_MS = 2600;

var THREAD_VERT = [
    "uniform float uTime;",
    "uniform float uIntro;",
    "uniform float uPhase;",
    "uniform float uSpeed;",
    "uniform float uAmp;",
    "uniform float uWidth;",
    "uniform float uYOff;",
    "uniform float uSpan;",
    "uniform vec2 uMouse;",
    "varying float vU;",
    "varying float vV;",
    "varying float vReveal;",
    "",
    "vec3 thread(float u, float v, float t) {",
    "    float x = (u - 0.5) * uSpan;",
    "    float y = uYOff",
    "        + sin(u * 4.2 + t * uSpeed + uPhase) * uAmp",
    "        + sin(u * 9.0 - t * uSpeed * 1.7 + uPhase * 1.3) * uAmp * 0.35;",
    "    float d = x - uMouse.x;",
    "    y += uMouse.y * exp(-d * d * 0.012);",
    "    return vec3(x, y + v * uWidth, 0.0);",
    "}",
    "",
    "void main() {",
    "    float u = uv.x;",
    "    float v = uv.y * 2.0 - 1.0;",
    "    vU = u;",
    "    vV = v;",
    "    vReveal = 1.0 - smoothstep(uIntro - 0.03, uIntro, u);",
    "    vec3 p = thread(u, v, uTime);",
    "    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);",
    "}"
].join("\n");

var THREAD_FRAG = [
    "uniform vec3 uColA;",
    "uniform vec3 uColB;",
    "uniform vec3 uCore;",
    "uniform float uTime;",
    "uniform float uSpeed;",
    "uniform float uOpacity;",
    "varying float vU;",
    "varying float vV;",
    "varying float vReveal;",
    "",
    "void main() {",
    "    if (vReveal < 0.01) discard;",
    "    float a = abs(vV);",
    "    float glow = exp(-a * a * 5.0);",
    "    float core = exp(-a * a * 120.0);",
    "    float pulse = 0.5 + 0.5 * sin(vU * 26.0 - uTime * uSpeed * 3.0);",
    "    float ends = smoothstep(0.0, 0.06, vU) * smoothstep(1.0, 0.94, vU);",
    "    vec3 grad = mix(uColA, uColB, 0.5 + 0.5 * sin(vU * 6.2831 + uTime * 0.25));",
    "    vec3 col = grad * glow * (0.35 + 0.65 * pulse) + uCore * core * (0.55 + 0.45 * pulse);",
    "    float alpha = clamp(glow * 0.85 + core, 0.0, 1.0) * uOpacity * vReveal * ends;",
    "    gl_FragColor = vec4(col, alpha);",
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
    "uniform vec3 uBase;",
    "varying vec2 vUv;",
    "void main() {",
    "    vec2 p = vUv - vec2(0.5, 0.45);",
    "    float g = exp(-dot(p, p) * 4.0);",
    "    vec3 col = uBase + vec3(0.12, 0.085, 0.02) * g * 0.22;",
    "    gl_FragColor = vec4(col, 1.0);",
    "}"
].join("\n");

function clamp01(x) {
    return Math.max(0, Math.min(1, x));
}

function easeOutCubic(x) {
    return 1 - Math.pow(1 - x, 3);
}

function mountThreadHero(container) {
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
    renderer.setClearColor(new THREE.Color(BACKGROUND), 1);

    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);

    /* ---- background ---- */
    var bgUniforms = { uBase: { value: new THREE.Color(BACKGROUND) } };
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

    /* ---- threads ---- */
    var threadGroup = new THREE.Group();
    scene.add(threadGroup);

    var threadGeo = new THREE.PlaneGeometry(1, 1, 420, 1);
    var threadMats = [];
    var colA = new THREE.Color(THREAD_COLORS[0]);
    var colB = new THREE.Color(THREAD_COLORS[1] || THREAD_COLORS[0]);
    var core = new THREE.Color(THREAD_CORE);

    for (var i = 0; i < THREAD_COUNT; i++) {
        var mat = new THREE.ShaderMaterial({
            vertexShader: THREAD_VERT,
            fragmentShader: THREAD_FRAG,
            uniforms: {
                uTime: { value: 0 },
                uIntro: { value: 0 },
                uPhase: { value: i * 1.37 },
                uSpeed: { value: 0.5 + 0.08 * i },
                uAmp: { value: 1 },
                uWidth: { value: 0.1 },
                uYOff: { value: 0 },
                uSpan: { value: 20 },
                uMouse: { value: new THREE.Vector2(0, 0) },
                uColA: { value: colA },
                uColB: { value: colB },
                uCore: { value: core },
                uOpacity: { value: 1 }
            },
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });
        var mesh = new THREE.Mesh(threadGeo, mat);
        mesh.frustumCulled = false;
        threadGroup.add(mesh);
        threadMats.push(mat);
    }

    /* ---- post-processing: bloom on the cores ---- */
    var composer = new EffectComposer(renderer, { multisampling: 4 });
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new EffectPass(camera, new BloomEffect({
        intensity: 1.0,
        luminanceThreshold: 0.3,
        luminanceSmoothing: 0.2,
        mipmapBlur: true
    })));

    /* ---- sizing: spread and widths follow the visible height ---- */
    var viewW = 1, viewH = 1;

    function resize() {
        var w = container.clientWidth || 1;
        var h = container.clientHeight || 1;
        renderer.setSize(w, h, false);
        composer.setSize(w, h);
        var aspect = w / h;
        camera.aspect = aspect;
        camera.position.z = aspect < 1 ? 26 : 17;
        camera.updateProjectionMatrix();

        viewH = 2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        viewW = viewH * aspect;

        for (var t = 0; t < threadMats.length; t++) {
            var u = threadMats[t].uniforms;
            u.uYOff.value = (t - (THREAD_COUNT - 1) / 2) * SPREAD * viewH;
            u.uAmp.value = viewH * 0.05;
            u.uWidth.value = viewH * 0.012;
            u.uSpan.value = viewW * 1.2;
        }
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

        mx += (targetX - mx) * 0.06;
        my += (targetY - my) * 0.06;
        var p = reduceMotion ? 0 : scrollProgress();

        threadGroup.position.y = -p * viewH * 0.4;
        camera.position.x = mx * 0.3;
        camera.position.y = my * 0.15;
        camera.lookAt(0, 0, 0);

        var pullX = mx * viewW * 0.5;
        var pullY = -my * viewH * 0.22;
        var fade = 1 - p * 0.7;

        for (var t = 0; t < threadMats.length; t++) {
            var u = threadMats[t].uniforms;
            u.uTime.value = time;
            u.uIntro.value = intro;
            u.uMouse.value.set(pullX, pullY);
            u.uOpacity.value = fade;
        }

        composer.render(0.016);

        if (!readyFired) {
            readyFired = true;
            hero.classList.add("vx-hero-on");
            document.dispatchEvent(new CustomEvent("vx:hero-ready"));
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
    var nodes = document.querySelectorAll("[data-web-threads]");
    for (var i = 0; i < nodes.length; i++) {
        var parent = nodes[i].parentElement;
        if (!mountThreadHero(nodes[i]) && parent) {
            parent.classList.add("vx-hero-failed");
        }
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
} else {
    boot();
}
