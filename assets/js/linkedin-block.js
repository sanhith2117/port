/* ==========================================================================
    3D LinkedIn block for contact.html
    - Three.js 0.160.0 (MIT), vendored locally in assets/lib/three/
    - BoxGeometry with per-face materials -> perfect centered logo on all 6 faces
    - Corner vertices rounded inward -> smooth curved vertices
    - Transparent renderer so the koi water background shows through
    ========================================================================== */
import * as THREE from 'three';

const canvas = document.getElementById('linkedin-canvas');

if (canvas) {
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 3.8);

    scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x0a1a2a, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(4, 6, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x40a0ff, 1.3);
    rim.position.set(-5, -3, -4);
    scene.add(rim);

    const BLOCK_SIZE = 1.25;
    const ROUND = 0.14; // corner rounding radius

    const LINKEDIN_PATH =
        'M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z';

    function drawLogo(ctx, cx, cy, size) {
        const scale = size / 24;
        ctx.save();
        ctx.translate(cx - (24 * scale) / 2, cy - (24 * scale) / 2);
        ctx.scale(scale, scale);
        ctx.shadowColor = 'rgba(255, 255, 255, 0.7)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ffffff';
        ctx.fill(new Path2D(LINKEDIN_PATH));
        ctx.restore();
    }

    function makeFaceTexture() {
        const S = 512;
        const c = document.createElement('canvas');
        c.width = c.height = S;
        const ctx = c.getContext('2d');

        const g = ctx.createRadialGradient(S * 0.35, S * 0.3, S * 0.05, S * 0.5, S * 0.5, S * 0.78);
        g.addColorStop(0, '#0077b5');
        g.addColorStop(0.65, '#004b76');
        g.addColorStop(1, '#00263e');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, S, S);

        drawLogo(ctx, S / 2, S / 2, S * 0.85);

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        return tex;
    }

    const tex = makeFaceTexture();

    const geo = new THREE.BoxGeometry(BLOCK_SIZE, BLOCK_SIZE, BLOCK_SIZE);

    // Round the corners: pull corner vertices inward so the cube has smooth curved vertices
    const pos = geo.attributes.position;
    const half = BLOCK_SIZE / 2;
    for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        const isCorner =
            Math.abs(Math.abs(x) - half) < 0.01 &&
            Math.abs(Math.abs(y) - half) < 0.01 &&
            Math.abs(Math.abs(z) - half) < 0.01;
        if (isCorner) {
            pos.setXYZ(
                i,
                Math.sign(x) * (half - ROUND),
                Math.sign(y) * (half - ROUND),
                Math.sign(z) * (half - ROUND)
            );
        }
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();

    // BoxGeometry material order: right, left, top, bottom, front, back
    // Each face gets its own centred logo texture -> perfect alignment on all 6 faces
    const mats = [
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.2, metalness: 0.4 }),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.2, metalness: 0.4 }),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.2, metalness: 0.4 }),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.2, metalness: 0.4 }),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.2, metalness: 0.4 }),
        new THREE.MeshStandardMaterial({ map: tex, roughness: 0.2, metalness: 0.4 }),
    ];

    const block = new THREE.Mesh(geo, mats);
    scene.add(block);

    function resize() {
        const w = canvas.clientWidth || 72;
        const h = canvas.clientHeight || 72;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
    }
    resize();
    window.addEventListener('resize', () => {
        resize();
        if (reducedMotion) renderer.render(scene, camera);
    }, { passive: true });

    const clock = new THREE.Clock();
    let rafId = null;

    function tick() {
        rafId = null;
        if (document.hidden) return;
        const t = clock.getElapsedTime();
        if (!reducedMotion) {
            block.rotation.y = t * 0.5 + 0.5;
            block.rotation.x = Math.sin(t * 0.4 + 0.8) * 0.18;
            block.position.y = Math.sin(t * 0.9 + 0.5) * 0.08;
        }
        renderer.render(scene, camera);
        if (!reducedMotion) {
            rafId = requestAnimationFrame(tick);
        }
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (rafId !== null) {
                cancelAnimationFrame(rafId);
                rafId = null;
            }
        } else if (!reducedMotion && rafId === null) {
            rafId = requestAnimationFrame(tick);
        }
    });

    tick();
}
