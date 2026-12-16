/* ==========================================================================
   Tropical Aquarium background (contact.html)
   - Three.js 0.160.0 (MIT), vendored locally in assets/lib/three/
   - Two CC BY 4.0 fish GLBs (see ASSET-CREDITS.md) with Swim animation clips
   - Procedural water gradient + caustics, god rays, drifting particles
   - Independent smooth swimming paths per fish (Catmull-Rom loops)
   ========================================================================== */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const canvas = document.getElementById('aquarium-canvas');
const isMobile = window.innerWidth < 768;
const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let renderer;
try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
} catch (e) {
    // WebGL unavailable — keep the CSS gradient fallback, hide the canvas
    canvas.style.display = 'none';
    throw e;
}
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.setClearColor(0x0a3a58, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x0d4a6e, 11, 30);   // depth falloff

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 80);
camera.position.set(0, 0.4, 10.5);

/* ---------- lights: sun filtering down through water ---------- */
scene.add(new THREE.HemisphereLight(0xcfeeff, 0x08304a, 0.85));
const sun = new THREE.DirectionalLight(0xfff3d9, 1.7);
sun.position.set(2.5, 9, 5);
scene.add(sun);

/* ---------- water backdrop: gradient + animated caustics + vignette ---------- */
const bgMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    depthWrite: false,
    vertexShader: `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        float caustic(vec2 p, float t) {
            float c = 0.0;
            c += sin(p.x * 6.0 + t * 0.7 + sin(p.y * 4.0 - t * 0.5) * 1.6);
            c += sin(p.x * 9.0 - t * 0.9 + p.y * 7.0 + t * 0.6);
            c += sin((p.x + p.y) * 5.0 + t * 1.1);
            c /= 3.0;
            return pow(max(c, 0.0), 3.0);
        }
        void main() {
            vec3 top = vec3(0.52, 0.82, 0.90);
            vec3 mid = vec3(0.09, 0.40, 0.58);
            vec3 bot = vec3(0.012, 0.12, 0.22);
            vec3 col = mix(bot, mid, smoothstep(0.0, 0.55, vUv.y));
            col = mix(col, top, smoothstep(0.55, 1.0, vUv.y));
            float c = caustic(vUv * vec2(14.0, 9.0), uTime);
            col += vec3(0.72, 0.94, 1.0) * c * 0.15 * smoothstep(0.2, 1.0, vUv.y);
            vec2 d = vUv - 0.5;
            col *= 1.0 - dot(d, d) * 0.55;
            gl_FragColor = vec4(col, 1.0);
        }
    `
});
const bg = new THREE.Mesh(new THREE.PlaneGeometry(80, 40), bgMat);
bg.position.set(0, 0, -16);
scene.add(bg);

/* ---------- soft god rays from the surface (gradient planes, no hard edges) ---------- */
function rayTexture() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 256;
    const x = c.getContext('2d');
    // horizontal falloff (soft edges across the ray)
    const gx = x.createLinearGradient(0, 0, 64, 0);
    gx.addColorStop(0, 'rgba(255,255,255,0)');
    gx.addColorStop(0.5, 'rgba(255,255,255,1)');
    gx.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = gx;
    x.fillRect(0, 0, 64, 256);
    // vertical falloff (fade out toward the bottom) via destination-in
    const gy = x.createLinearGradient(0, 0, 0, 256);
    gy.addColorStop(0, 'rgba(0,0,0,1)');
    gy.addColorStop(0.75, 'rgba(0,0,0,0.35)');
    gy.addColorStop(1, 'rgba(0,0,0,0)');
    x.globalCompositeOperation = 'destination-in';
    x.fillStyle = gy;
    x.fillRect(0, 0, 64, 256);
    return new THREE.CanvasTexture(c);
}
const rayTex = rayTexture();
const rays = [];
for (let i = 0; i < 6; i++) {
    const w = 1.1 + Math.random() * 1.6;
    const mat = new THREE.MeshBasicMaterial({
        map: rayTex, color: 0x9fd8f5, transparent: true, opacity: 0.10 + Math.random() * 0.10,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false
    });
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(w, 24), mat);
    ray.position.set(-8 + i * 3.2 + (Math.random() - 0.5) * 2.2, 5.5, -9 + Math.random() * 6);
    ray.rotation.z = (Math.random() - 0.5) * 0.14;
    ray.userData = { baseZ: ray.rotation.z, phase: Math.random() * Math.PI * 2, baseOp: mat.opacity, w };
    scene.add(ray);
    rays.push(ray);
}

/* ---------- drifting suspended particles ---------- */
function softCircleTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.5)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    return t;
}
const P_COUNT = isMobile ? 110 : 220;
const pGeo = new THREE.BufferGeometry();
const pPos = new Float32Array(P_COUNT * 3);
const pSpeed = new Float32Array(P_COUNT);
const pPhase = new Float32Array(P_COUNT);
for (let i = 0; i < P_COUNT; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 20;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 11;
    pPos[i * 3 + 2] = -9 + Math.random() * 12;
    pSpeed[i] = 0.05 + Math.random() * 0.14;
    pPhase[i] = Math.random() * Math.PI * 2;
}
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
const particles = new THREE.Points(pGeo, new THREE.PointsMaterial({
    size: 0.07, map: softCircleTexture(), color: 0xd8f0ff, transparent: true,
    opacity: 0.4, depthWrite: false, sizeAttenuation: true
}));
scene.add(particles);

/* ---------- fish ---------- */
const loader = new GLTFLoader();
const fishes = [];   // { group, mixer, u, speed, pts, targets, timer, phase, lane }

function randPt(lane) {
    return new THREE.Vector3(
        (Math.random() - 0.5) * 14,          // keep fish inside the visible glass
        lane + (Math.random() - 0.5) * 2.6,
        -6 + Math.random() * 7.6
    );
}

function addFish(url, targetLen, lane, speed, phase) {
    loader.load(url, (gltf) => {
        const model = gltf.scene;
        // normalise size + centre
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const center = box.getCenter(new THREE.Vector3());
        const s = targetLen / Math.max(size.x, size.y, size.z);
        model.scale.setScalar(s);
        model.position.sub(center.multiplyScalar(s));

        const group = new THREE.Group();
        group.add(model);
        scene.add(group);

        const mixer = new THREE.AnimationMixer(model);
        const clip = THREE.AnimationClip.findByName(gltf.animations, 'Swim') || gltf.animations[0];
        if (clip) {
            const action = mixer.clipAction(clip);
            action.play();
            action.timeScale = 0.85;
        }

        const N = 7;
        const pts = [], targets = [];
        for (let i = 0; i < N; i++) { const p = randPt(lane); pts.push(p); targets.push(randPt(lane)); }

        fishes.push({ group, mixer, u: Math.random(), speed, pts, targets, timer: 10 + Math.random() * 18, phase, lane });
    });
}
addFish('assets/models/fish/clownfish.glb', 1.7, 1.0, 0.55, 0.0);
addFish('assets/models/fish/yellow-tang.glb', 2.0, -1.0, 0.75, 2.1);

/* ---------- per-frame ---------- */
const clock = new THREE.Clock();
const desiredQuat = new THREE.Quaternion();
const lookM = new THREE.Matrix4();
const tmpV = new THREE.Vector3();
const tmpTan = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

function updateFish(f, dt, time) {
    // control points drift toward targets; targets re-randomised occasionally
    f.timer -= dt;
    if (f.timer <= 0) {
        f.timer = 14 + Math.random() * 16;
        for (let i = 0; i < f.targets.length; i++) f.targets[i] = randPt(f.lane);
    }
    const k = 1 - Math.exp(-0.45 * dt);
    for (let i = 0; i < f.pts.length; i++) f.pts[i].lerp(f.targets[i], k);

    const curve = new THREE.CatmullRomCurve3(f.pts, true, 'centripetal');
    const L = curve.getLength();
    f.u = (f.u + (f.speed * dt) / L) % 1;

    const pos = curve.getPointAt(f.u);
    const tan = curve.getTangentAt(f.u);
    f.group.position.copy(pos);
    f.group.position.y += Math.sin(time * 0.9 + f.phase) * 0.15 * dt * 4;   // gentle bob

    // smooth, gradual turning (no snapping)
    tmpTan.copy(tan);
    lookM.lookAt(tmpV.set(0, 0, 0), tmpTan, UP);
    desiredQuat.setFromRotationMatrix(lookM);
    f.group.quaternion.slerp(desiredQuat, 1 - Math.exp(-3.2 * dt));
    // slight banking while turning + idle sway
    f.group.rotateZ(Math.sin(time * 1.4 + f.phase) * 0.05);

    f.mixer.update(dt * (reducedMotion ? 0.25 : 1));
}

function separateFish(dt) {
    if (fishes.length < 2) return;
    const a = fishes[0].group.position, b = fishes[1].group.position;
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
    const d = Math.hypot(dx, dy, dz);
    const min = 2.1;
    if (d > 0.001 && d < min) {
        const push = ((min - d) / min) * 2.4 * dt;
        a.x -= dx / d * push; a.y -= dy / d * push; a.z -= dz / d * push;
        b.x += dx / d * push; b.y += dy / d * push; b.z += dz / d * push;
    }
}

function tick() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const time = clock.elapsedTime;

    bgMat.uniforms.uTime.value = time;

    // god rays sway gently
    for (const r of rays) {
        r.rotation.z = r.userData.baseZ + Math.sin(time * 0.12 + r.userData.phase) * 0.06;
        r.material.opacity = r.userData.baseOp * (0.7 + 0.3 * Math.sin(time * 0.3 + r.userData.phase * 2));
        r.scale.x = 1 + Math.sin(time * 0.17 + r.userData.phase * 1.7) * 0.12;
    }

    // particles drift up slowly + sway
    for (let i = 0; i < P_COUNT; i++) {
        pPos[i * 3 + 1] += pSpeed[i] * dt;
        pPos[i * 3] += Math.sin(time * 0.5 + pPhase[i]) * 0.0016;
        if (pPos[i * 3 + 1] > 5.5) pPos[i * 3 + 1] = -5.5;
    }
    pGeo.attributes.position.needsUpdate = true;

    for (const f of fishes) updateFish(f, dt, time);
    separateFish(dt);

    // camera: stable, with only a subtle cinematic drift
    if (!reducedMotion) {
        camera.position.x = Math.sin(time * 0.12) * 0.55;
        camera.position.y = 0.4 + Math.sin(time * 0.09) * 0.28;
        camera.lookAt(0, 0.3, -2);
    } else {
        camera.position.set(0, 0.4, 10.5);
        camera.lookAt(0, 0.3, -2);
    }

    renderer.render(scene, camera);
}
renderer.setAnimationLoop(() => { if (!document.hidden) tick(); });

// debug/testing hook
window.__aquarium = { scene, camera, renderer, fishes, P_COUNT };

/* ---------- resize ---------- */
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});
