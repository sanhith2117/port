/* ==========================================================================
    3D GitHub block for contact.html
    - Three.js 0.160.0 (MIT), vendored locally in assets/lib/three/
    - Rounded-rectangle shape extruded with a bevel -> curved borders
    - GitHub logo drawn to a canvas and used as the front-face texture
    - Transparent renderer so the koi water background shows through
    ========================================================================== */
import * as THREE from 'three';

const canvas = document.getElementById('github-canvas');

if (canvas) {
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0); // fully transparent

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 50);
    camera.position.set(0, 0, 3.8); // close enough that the block fills the canvas

    /* ---------- lights ---------- */
    scene.add(new THREE.HemisphereLight(0xdfe9ff, 0x0a1a2a, 1.1));
    const key = new THREE.DirectionalLight(0xffffff, 2.2);
    key.position.set(4, 6, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x7fb8ff, 1.3);
    rim.position.set(-5, -3, -4);
    scene.add(rim);

    const BLOCK_SIZE = 1.25; // face edge length; extrude cap UVs span ±BLOCK_SIZE/2

    /* ---------- GitHub logo texture (official mark path, 24x24 viewBox) ---------- */
    const GITHUB_PATH =
        'M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 ' +
        '0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 ' +
        '1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 ' +
        '0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 ' +
        '2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 ' +
        '0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12';

    function makeFaceTexture() {
        const S = 512;
        const c = document.createElement('canvas');
        c.width = c.height = S;
        const ctx = c.getContext('2d');

        // face background: vibrant ocean cyan gradient for maximum contrast against dark background
        const g = ctx.createRadialGradient(S * 0.35, S * 0.3, S * 0.05, S * 0.5, S * 0.5, S * 0.78);
        g.addColorStop(0, '#38a5e4');
        g.addColorStop(0.65, '#165782');
        g.addColorStop(1, '#0b3552');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, S, S);

        // GitHub mark, nearly filling the face but slightly smaller than the cube
        const scale = (S * 0.85) / 24;
        ctx.save();
        ctx.translate((S - 24 * scale) / 2, (S - 24 * scale) / 2);
        ctx.scale(scale, scale);
        ctx.shadowColor = 'rgba(255, 255, 255, 0.7)';
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ffffff';
        ctx.fill(new Path2D(GITHUB_PATH));
        ctx.restore();

        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        // ExtrudeGeometry cap UVs are raw shape coords (±BLOCK_SIZE/2), not 0..1 —
        // remap them onto the full texture so the logo lands centred on the face
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(1 / BLOCK_SIZE, 1 / BLOCK_SIZE);
        tex.offset.set(0.5, 0.5);
        return tex;
    }

    /* ---------- rounded rectangle shape -> extruded with bevel (curved borders) ---------- */
    function roundedRect(w, h, r) {
        const s = new THREE.Shape();
        const x = -w / 2, y = -h / 2;
        s.moveTo(x + r, y);
        s.lineTo(x + w - r, y);
        s.quadraticCurveTo(x + w, y, x + w, y + r);
        s.lineTo(x + w, y + h - r);
        s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        s.lineTo(x + r, y + h);
        s.quadraticCurveTo(x, y + h, x, y + h - r);
        s.lineTo(x, y + r);
        s.quadraticCurveTo(x, y, x + r, y);
        return s;
    }

    const geo = new THREE.ExtrudeGeometry(roundedRect(BLOCK_SIZE, BLOCK_SIZE, 0.20), {
        depth: 0.30,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.06,
        bevelSegments: 5,
        curveSegments: 32
    });
    geo.center();

    // ExtrudeGeometry groups: 0 = front/back caps (logo face), 1 = side walls
    const faceMat = new THREE.MeshStandardMaterial({ map: makeFaceTexture(), roughness: 0.25, metalness: 0.3 });
    const sideMat = new THREE.MeshStandardMaterial({ color: 0x1d6a9c, roughness: 0.3, metalness: 0.5 });
    const block = new THREE.Mesh(geo, [faceMat, sideMat]);
    scene.add(block);

    /* ---------- sizing ---------- */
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

    /* ---------- animation loop ---------- */
    const clock = new THREE.Clock();
    let rafId = null;

    function tick() {
        rafId = null;
        if (document.hidden) return;
        const t = clock.getElapsedTime();
        if (!reducedMotion) {
            block.rotation.y = t * 0.5;
            block.rotation.x = Math.sin(t * 0.4) * 0.18;
            block.position.y = Math.sin(t * 0.9) * 0.08;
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
