/* ==========================================================================
   CINEMATIC INTERACTIVE 3D PARTICLE SPHERE
   - Three.js r160 (vendored locally in assets/lib/three/three.module.js)
   - Curl-advected swirling particle filaments + organic multi-octave form
   - Chiaroscuro key/rim/Fresnel shading & subtle volumetric core atmosphere
   - True 3D ray-space proximity parting, vortex curl wake & kinetic luminance
   - Smooth weightless spring-return physics, touch & reduced-motion support
   ========================================================================== */
import * as THREE from 'three';

const canvas = document.getElementById('particle-sphere-canvas');

if (canvas) {
    initParticleSphere(canvas);
}

function initParticleSphere(canvasEl) {
    const reducedMotionQuery = window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    let prefersReducedMotion = reducedMotionQuery ? reducedMotionQuery.matches : false;

    const isCompactViewport = window.innerWidth <= 768;
    const PARTICLE_COUNT = isCompactViewport ? 11000 : 18000;
    const BASE_RADIUS = 1.62;
    const INTERACTION_RADIUS = 1.28;
    const MAX_DISPLACEMENT = 0.62;
    const SPRING_STIFFNESS = 1.85;
    const SPRING_DAMPING = 3.15;
    const SWIRL_STRENGTH = 2.6;
    const WAKE_STRENGTH = 5.8;
    const LIFT_STRENGTH = 1.4;

    let renderer;
    try {
        renderer = new THREE.WebGLRenderer({
            canvas: canvasEl,
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
        });
    } catch (_err) {
        render2DFallback(canvasEl);
        return;
    }

    if (!renderer || !renderer.getContext()) {
        render2DFallback(canvasEl);
        return;
    }

    const maxDpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(maxDpr);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    camera.position.set(0, 0, 6.55);

    const sphereGroup = new THREE.Group();
    scene.add(sphereGroup);

    const auraUniforms = {
        uEnergy: { value: 0.0 }
    };

    // Subtle deep-space volumetric atmosphere behind the particle formation (restrained, non-neon)
    const auraGeo = new THREE.PlaneGeometry(5.4, 5.4);
    const auraMat = new THREE.ShaderMaterial({
        uniforms: auraUniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
            varying vec2 vUv;
            void main() {
                vUv = uv;
                gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }
        `,
        fragmentShader: /* glsl */ `
            uniform float uEnergy;
            varying vec2 vUv;
            void main() {
                float d = length(vUv - vec2(0.5)) * 2.0;
                if (d > 1.0) discard;
                float core = exp(-d * d * 4.2);
                float outer = pow(max(0.0, 1.0 - d), 3.2) * 0.45;
                vec3 col = mix(vec3(0.09, 0.13, 0.28), vec3(0.13, 0.32, 0.44), core + uEnergy * 0.18);
                float boost = 1.0 + uEnergy * 0.22;
                gl_FragColor = vec4(col, (core * 0.16 + outer * 0.08) * boost);
            }
        `
    });
    const auraMesh = new THREE.Mesh(auraGeo, auraMat);
    auraMesh.position.z = -0.35;
    scene.add(auraMesh);

    // Smooth 3D multi-octave trigonometric field for organic topology & curl streams
    function fbm3(x, y, z) {
        const n1 = Math.sin(x * 1.18 + Math.cos(y * 1.32))
            * Math.cos(y * 1.24 + Math.sin(z * 1.12))
            * Math.sin(z * 1.28 + Math.cos(x * 1.06));
        const n2 = Math.sin(x * 2.45 - z * 1.95 + 1.15)
            * Math.cos(y * 2.55 + x * 1.72 - 0.85);
        const n3 = Math.cos(x * 4.15 + y * 3.55 - z * 3.85 + 2.1)
            * Math.sin(z * 4.25 - y * 3.15 + 0.6);
        return n1 * 0.56 + n2 * 0.30 + n3 * 0.14;
    }

    // Approximate divergence-free tangent curl step on the sphere to form flowing filaments
    function curlTangentStep(x, y, z, stepSize) {
        const eps = 0.08;
        const gx = (fbm3(x + eps, y, z) - fbm3(x - eps, y, z)) / (2 * eps);
        const gy = (fbm3(x, y + eps, z) - fbm3(x, y - eps, z)) / (2 * eps);
        const gz = (fbm3(x, y, z + eps) - fbm3(x, y, z - eps)) / (2 * eps);

        const cx = y * gz - z * gy;
        const cy = z * gx - x * gz;
        const cz = x * gy - y * gx;
        const len = Math.sqrt(cx * cx + cy * cy + cz * cz) || 1.0;

        const nx = x + (cx / len) * stepSize;
        const ny = y + (cy / len) * stepSize;
        const nz = z + (cz / len) * stepSize;
        const nLen = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1.0;
        return [nx / nLen, ny / nLen, nz / nLen];
    }

    function lerp(a, b, t) {
        return a + (b - a) * t;
    }

    const basePositions = new Float32Array(PARTICLE_COUNT * 3);
    const displacements = new Float32Array(PARTICLE_COUNT * 3);
    const velocities = new Float32Array(PARTICLE_COUNT * 3);
    const colors = new Float32Array(PARTICLE_COUNT * 3);
    const sizes = new Float32Array(PARTICLE_COUNT);
    const seeds = new Float32Array(PARTICLE_COUNT);
    const alphas = new Float32Array(PARTICLE_COUNT);

    // Restrained cinematic palette: deep muted violet, icy blue, soft cyan, crisp pale ice
    const colViolet = [0.40, 0.33, 0.68];
    const colIcyBlue = [0.42, 0.69, 0.95];
    const colCyan = [0.27, 0.79, 0.85];
    const colPaleIce = [0.78, 0.93, 1.00];

    let i = 0;
    while (i < PARTICLE_COUNT) {
        const u = Math.random() * 2 - 1;
        const theta = Math.random() * Math.PI * 2;
        const sinPhi = Math.sqrt(Math.max(0, 1 - u * u));
        let nx = sinPhi * Math.cos(theta);
        let ny = sinPhi * Math.sin(theta);
        let nz = u;

        const layerRoll = Math.random();
        let radialLayer;
        let sizeFactor;
        let alphaVal;

        if (layerRoll < 0.56) {
            const advectSteps = 2 + Math.floor(Math.random() * 5);
            for (let s = 0; s < advectSteps; s++) {
                [nx, ny, nz] = curlTangentStep(nx, ny, nz, 0.11);
            }
            radialLayer = 0.89 + (Math.random() - 0.35) * 0.14;
            sizeFactor = 0.95 + Math.pow(Math.random(), 1.35) * 1.90;
            alphaVal = 0.26 + Math.random() * 0.46;
        } else if (layerRoll < 0.85) {
            const densityNoise = fbm3(nx * 2.1 + 1.4, ny * 2.1 - 0.8, nz * 2.1 + 2.3);
            if (Math.random() > 0.62 + 0.38 * (densityNoise * 0.5 + 0.5)) continue;
            radialLayer = 0.34 + Math.pow(Math.random(), 0.58) * 0.56;
            sizeFactor = 0.88 + Math.random() * 1.35;
            alphaVal = 0.12 + Math.random() * 0.24;
        } else {
            [nx, ny, nz] = curlTangentStep(nx, ny, nz, 0.15);
            radialLayer = 1.02 + Math.pow(Math.random(), 2.1) * 0.22;
            sizeFactor = 0.72 + Math.random() * 1.10;
            alphaVal = 0.10 + Math.random() * 0.22;
        }

        const primaryDeform = fbm3(nx * 1.35, ny * 1.35, nz * 1.35);
        const ridgeDeform = fbm3(nx * 2.85 + 3.4, ny * 2.85 - 2.1, nz * 2.85 + 1.0);
        const organicSurface = 1.0 + primaryDeform * 0.155 + ridgeDeform * 0.06;

        const r = BASE_RADIUS * organicSurface * radialLayer;
        const idx3 = i * 3;
        basePositions[idx3] = nx * r;
        basePositions[idx3 + 1] = ny * r;
        basePositions[idx3 + 2] = nz * r;

        const hueField = fbm3(nx * 1.7 - 1.1, ny * 1.7 + 2.4, nz * 1.7 - 0.5) * 0.5 + 0.5;
        const radialNorm = Math.min(1, Math.max(0, (radialLayer - 0.34) / 0.82));

        let cr, cg, cb;
        if (hueField < 0.34) {
            const t = hueField / 0.34;
            cr = lerp(colViolet[0], colIcyBlue[0], t);
            cg = lerp(colViolet[1], colIcyBlue[1], t);
            cb = lerp(colViolet[2], colIcyBlue[2], t);
        } else if (hueField < 0.80) {
            const t = (hueField - 0.34) / 0.46;
            cr = lerp(colIcyBlue[0], colCyan[0], t);
            cg = lerp(colIcyBlue[1], colCyan[1], t);
            cb = lerp(colIcyBlue[2], colCyan[2], t);
        } else {
            const t = (hueField - 0.80) / 0.20;
            cr = lerp(colCyan[0], colPaleIce[0], t * 0.78);
            cg = lerp(colCyan[1], colPaleIce[1], t * 0.78);
            cb = lerp(colCyan[2], colPaleIce[2], t * 0.78);
        }

        const coreShade = 0.65 + 0.35 * radialNorm;
        colors[idx3] = cr * coreShade;
        colors[idx3 + 1] = cg * coreShade;
        colors[idx3 + 2] = cb * coreShade;

        sizes[i] = sizeFactor;
        seeds[i] = Math.random() * 120.0;
        alphas[i] = alphaVal;

        i++;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(basePositions, 3));
    const dispAttr = new THREE.BufferAttribute(displacements, 3);
    dispAttr.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('aDisplacement', dispAttr);
    geometry.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphas, 1));

    const uniforms = {
        uTime: { value: 0 },
        uPixelRatio: { value: maxDpr },
        uScale: { value: 1.0 }
    };

    const material = new THREE.ShaderMaterial({
        uniforms,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        vertexShader: /* glsl */ `
            attribute vec3 aDisplacement;
            attribute vec3 aColor;
            attribute float aSize;
            attribute float aSeed;
            attribute float aAlpha;

            uniform float uTime;
            uniform float uPixelRatio;
            uniform float uScale;

            varying vec3 vColor;
            varying float vAlpha;
            varying float vBrightness;

            void main() {
                float t = uTime * 0.28 + aSeed;
                vec3 pNorm = normalize(position + vec3(0.0001));
                vec3 flowWave = vec3(
                    sin(t + position.y * 1.25 + position.z * 0.6),
                    cos(t * 0.85 + position.z * 1.20 - position.x * 0.55),
                    sin(t * 0.72 + position.x * 1.22 - position.y * 0.65)
                );
                vec3 tangentFlow = flowWave - pNorm * dot(flowWave, pNorm);
                float breath = sin(uTime * 0.38 + length(position) * 1.6) * 0.014;
                vec3 finalPos = position + tangentFlow * 0.042 + pNorm * breath + aDisplacement;

                vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);

                // Chiaroscuro 3D lighting: sculpted key crescent + cool back-rim + Fresnel edge
                vec3 viewNormal = normalize(normalMatrix * normalize(finalPos + vec3(0.0001)));
                vec3 keyLight = normalize(vec3(-0.54, 0.70, 0.46));
                vec3 rimLight = normalize(vec3(0.66, -0.34, -0.66));

                float keyDiff = pow(max(dot(viewNormal, keyLight), 0.0), 1.35);
                float backRim = pow(max(dot(viewNormal, rimLight), 0.0), 2.1) * 0.38;
                float fresnel = pow(1.0 - abs(viewNormal.z), 2.7) * 0.52;

                // Strong depth separation between front and rear hemispheres
                float depthFactor = smoothstep(-8.6, -4.5, mvPosition.z);
                float depthAtten = mix(0.14, 1.0, depthFactor);

                float shimmer = 0.84 + 0.16 * sin(uTime * (0.9 + fract(aSeed) * 1.3) + aSeed * 2.7);

                // Kinetic luminance & cool pale-ice shift when disturbed by the cursor
                float dispMag = length(aDisplacement);
                float kineticGlow = smoothstep(0.02, 0.42, dispMag);

                vec3 shadedBase = mix(aColor * vec3(0.86, 0.84, 1.08), aColor * vec3(1.04, 1.08, 1.12), keyDiff + fresnel * 0.5);
                vColor = mix(shadedBase, vec3(0.72, 0.94, 1.00), kineticGlow * 0.52);
                vBrightness = (0.20 + 0.88 * keyDiff + backRim + fresnel + kineticGlow * 0.62) * depthAtten * shimmer;
                vAlpha = aAlpha * mix(0.24, 0.92, depthFactor) * (1.0 + kineticGlow * 0.35);

                float distSize = aSize * (1.0 + kineticGlow * 0.35) * uPixelRatio * uScale * (24.5 / max(1.0, -mvPosition.z));
                gl_PointSize = clamp(distSize, 1.25, 8.6 * uPixelRatio);
                gl_Position = projectionMatrix * mvPosition;
            }
        `,
        fragmentShader: /* glsl */ `
            varying vec3 vColor;
            varying float vAlpha;
            varying float vBrightness;

            void main() {
                vec2 uv = gl_PointCoord - vec2(0.5);
                float d = length(uv) * 2.0;
                if (d > 1.0) discard;

                float core = exp(-d * d * 8.5) * 0.92;
                float halo = pow(1.0 - d, 2.8) * 0.26;
                float intensity = core + halo;

                vec3 lit = vColor * vBrightness;
                vec3 mapped = lit / (lit + vec3(0.68)) * 1.48;

                gl_FragColor = vec4(mapped, vAlpha * intensity);
            }
        `
    });

    const points = new THREE.Points(geometry, material);
    sphereGroup.add(points);

    // Pointer tracking, 3D parallax, and ray-space velocity wake
    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2(999, 999);
    const smoothNDC = new THREE.Vector2(0, 0);
    const invMatrix = new THREE.Matrix4();
    const localRay = new THREE.Ray();
    const cursor3D = new THREE.Vector3();
    const prevSmoothNDC = new THREE.Vector2(0, 0);
    const cursorVel3D = new THREE.Vector3();
    const tempHit = new THREE.Vector3();
    const tempPrevHit = new THREE.Vector3();

    let pointerActive = false;
    let hasPrevCursor = false;
    let interactionEnvelope = 0;
    let targetTiltX = 0;
    let targetTiltY = 0;
    let targetEnergy = 0;
    let hasActiveDisplacement = false;
    let isVisible = false;
    let rafId = null;
    let lastTime = 0;

    function resize() {
        const w = canvasEl.clientWidth || 640;
        const h = canvasEl.clientHeight || 560;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        renderer.setPixelRatio(dpr);
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();

        uniforms.uPixelRatio.value = dpr;
        uniforms.uScale.value = Math.max(0.75, Math.min(1.15, Math.min(w, h) / 540));

        if (!isVisible || prefersReducedMotion) {
            renderer.render(scene, camera);
        }
    }

    function updatePointerFromEvent(e) {
        if (!isVisible) return;
        const rect = canvasEl.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;

        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;

        // Track slightly beyond canvas edges for silky approach/exit parallax
        const insideExtended = nx >= -1.25 && nx <= 1.25 && ny >= -1.25 && ny <= 1.25;
        if (!insideExtended) {
            if (pointerActive) releasePointer();
            return;
        }

        pointerNDC.x = nx;
        pointerNDC.y = ny;
        if (!pointerActive) {
            smoothNDC.copy(pointerNDC);
        }
        pointerActive = true;

        const clampedX = Math.max(-1, Math.min(1, nx));
        const clampedY = Math.max(-1, Math.min(1, ny));
        targetTiltY = clampedX * 0.11;
        targetTiltX = -clampedY * 0.085;
    }

    function releasePointer() {
        pointerActive = false;
        hasPrevCursor = false;
        targetTiltX = 0;
        targetTiltY = 0;
        targetEnergy = 0;
    }

    window.addEventListener('pointermove', updatePointerFromEvent, { passive: true });
    canvasEl.addEventListener('pointerdown', updatePointerFromEvent, { passive: true });
    document.addEventListener('mouseleave', releasePointer, { passive: true });
    window.addEventListener('pointerup', (e) => {
        if (e.pointerType === 'touch') releasePointer();
    }, { passive: true });
    window.addEventListener('pointercancel', releasePointer, { passive: true });

    window.addEventListener('resize', resize, { passive: true });
    resize();

    function stepPhysics(dt) {
        let hitActive = false;
        let ox = 0, oy = 0, oz = 0;
        let dx = 0, dy = 0, dz = 1;
        let tCenter = 0;
        let cvx = 0, cvy = 0, cvz = 0;

        let targetEnvelope = 0.0;

        if (pointerActive && !prefersReducedMotion) {
            // Silky damped pointer interpolation eliminates mouse-DPI micro-jitter
            const pointerEase = 1.0 - Math.exp(-7.5 * dt);
            prevSmoothNDC.copy(smoothNDC);
            smoothNDC.x = lerp(smoothNDC.x, pointerNDC.x, pointerEase);
            smoothNDC.y = lerp(smoothNDC.y, pointerNDC.y, pointerEase);

            points.updateMatrixWorld();
            raycaster.setFromCamera(smoothNDC, camera);
            invMatrix.copy(points.matrixWorld).invert();
            localRay.copy(raycaster.ray).applyMatrix4(invMatrix);

            ox = localRay.origin.x;
            oy = localRay.origin.y;
            oz = localRay.origin.z;
            dx = localRay.direction.x;
            dy = localRay.direction.y;
            dz = localRay.direction.z;

            tCenter = -(ox * dx + oy * dy + oz * dz);
            const originLenSq = ox * ox + oy * oy + oz * oz;
            const dCenterSq = originLenSq - tCenter * tCenter;
            const outerBound = BASE_RADIUS * 1.18 + INTERACTION_RADIUS;

            if (dCenterSq < outerBound * outerBound) {
                let tHit = tCenter;
                if (dCenterSq < BASE_RADIUS * BASE_RADIUS) {
                    tHit = tCenter - Math.sqrt(Math.max(0, BASE_RADIUS * BASE_RADIUS - dCenterSq));
                }
                tempHit.copy(localRay.origin).addScaledVector(localRay.direction, tHit);
                cursor3D.copy(tempHit);

                if (hasPrevCursor && dt > 0) {
                    // Measure cursor velocity purely from pointer motion (ignore sphere's idle rotation)
                    raycaster.setFromCamera(prevSmoothNDC, camera);
                    localRay.copy(raycaster.ray).applyMatrix4(invMatrix);
                    const pOx = localRay.origin.x, pOy = localRay.origin.y, pOz = localRay.origin.z;
                    const pDx = localRay.direction.x, pDy = localRay.direction.y, pDz = localRay.direction.z;
                    const pTCenter = -(pOx * pDx + pOy * pDy + pOz * pDz);
                    const pDCenterSq = (pOx * pOx + pOy * pOy + pOz * pOz) - pTCenter * pTCenter;
                    let pTHit = pTCenter;
                    if (pDCenterSq < BASE_RADIUS * BASE_RADIUS) {
                        pTHit = pTCenter - Math.sqrt(Math.max(0, BASE_RADIUS * BASE_RADIUS - pDCenterSq));
                    }
                    tempPrevHit.copy(localRay.origin).addScaledVector(localRay.direction, pTHit);

                    const invDt = 1.0 / dt;
                    const rawVx = (cursor3D.x - tempPrevHit.x) * invDt;
                    const rawVy = (cursor3D.y - tempPrevHit.y) * invDt;
                    const rawVz = (cursor3D.z - tempPrevHit.z) * invDt;
                    const velEase = 1.0 - Math.exp(-6.5 * dt);
                    cursorVel3D.x = lerp(cursorVel3D.x, rawVx, velEase);
                    cursorVel3D.y = lerp(cursorVel3D.y, rawVy, velEase);
                    cursorVel3D.z = lerp(cursorVel3D.z, rawVz, velEase);
                    const speedSq = cursorVel3D.lengthSq();
                    if (speedSq > 20.25) cursorVel3D.multiplyScalar(4.5 / Math.sqrt(speedSq));
                }

                hasPrevCursor = true;
                targetEnvelope = 1.0;
                targetEnergy = Math.min(1.0, cursorVel3D.length() * 0.45);
            } else {
                hasPrevCursor = false;
                targetEnergy = 0.0;
            }
        } else {
            targetEnergy = 0.0;
        }

        if (targetEnvelope === 0.0) {
            const decay = Math.exp(-4.0 * dt);
            cursorVel3D.multiplyScalar(decay);
        }

        const envEase = 1.0 - Math.exp(-6.5 * dt);
        interactionEnvelope = lerp(interactionEnvelope, targetEnvelope, envEase);

        const velMagSq = cursorVel3D.lengthSq();
        if (interactionEnvelope > 0.005 && velMagSq > 1e-5) {
            cvx = cursorVel3D.x * WAKE_STRENGTH * interactionEnvelope;
            cvy = cursorVel3D.y * WAKE_STRENGTH * interactionEnvelope;
            cvz = cursorVel3D.z * WAKE_STRENGTH * interactionEnvelope;
            hitActive = true;
        }

        if (!hitActive && !hasActiveDisplacement) {
            return;
        }

        const irSq = INTERACTION_RADIUS * INTERACTION_RADIUS;
        const maxDispSq = MAX_DISPLACEMENT * MAX_DISPLACEMENT;
        const invMaxDispSq = 1.0 / maxDispSq;
        let maxActiveSq = 0;

        for (let idx = 0; idx < PARTICLE_COUNT; idx++) {
            const j = idx * 3;
            let dispX = displacements[j];
            let dispY = displacements[j + 1];
            let dispZ = displacements[j + 2];
            let vx = velocities[j];
            let vy = velocities[j + 1];
            let vz = velocities[j + 2];

            let fx = -SPRING_STIFFNESS * dispX - SPRING_DAMPING * vx;
            let fy = -SPRING_STIFFNESS * dispY - SPRING_DAMPING * vy;
            let fz = -SPRING_STIFFNESS * dispZ - SPRING_DAMPING * vz;

            if (hitActive) {
                const px = basePositions[j] + dispX;
                const py = basePositions[j + 1] + dispY;
                const pz = basePositions[j + 2] + dispZ;

                const tProj = (px - ox) * dx + (py - oy) * dy + (pz - oz) * dz;
                const relDepth = tProj - tCenter;

                if (relDepth < 1.40) {
                    const rx = px - (ox + dx * tProj);
                    const ry = py - (oy + dy * tProj);
                    const rz = pz - (oz + dz * tProj);
                    const perpDistSq = rx * rx + ry * ry + rz * rz;

                    if (perpDistSq < irSq) {
                        const perpDist = Math.sqrt(perpDistSq);
                        const radialFalloff = 1.0 - perpDist / INTERACTION_RADIUS;
                        const smoothFalloff = radialFalloff * radialFalloff * (3.0 - 2.0 * radialFalloff);

                        // C1 smoothstep depth falloff into the rear hemisphere
                        const depthT = Math.min(1.0, Math.max(0.0, (relDepth + 0.20) / 1.60));
                        const frontWeight = 1.0 - depthT * depthT * (3.0 - 2.0 * depthT);
                        const w = smoothFalloff * frontWeight * interactionEnvelope;

                        const pLen = Math.sqrt(px * px + py * py + pz * pz) || 1.0;
                        const nx = px / pLen;
                        const ny = py / pLen;
                        const nz = pz / pLen;

                        const vDotN = cvx * nx + cvy * ny + cvz * nz;
                        const tanVx = cvx - nx * vDotN;
                        const tanVy = cvy - ny * vDotN;
                        const tanVz = cvz - nz * vDotN;

                        // Smooth C-infinity curl field tapering smoothly to zero at ray axis
                        const invSmoothDist = 1.0 / (perpDist + 0.18);
                        const dirX = rx * invSmoothDist;
                        const dirY = ry * invSmoothDist;
                        const dirZ = rz * invSmoothDist;
                        const swirlX = dy * dirZ - dz * dirY;
                        const swirlY = dz * dirX - dx * dirZ;
                        const swirlZ = dx * dirY - dy * dirX;

                        const speedFactor = Math.min(1.0, Math.sqrt(cvx * cvx + cvy * cvy + cvz * cvz) * 0.14);
                        const swirl = SWIRL_STRENGTH * w * speedFactor;
                        const lift = LIFT_STRENGTH * w * speedFactor;

                        // Soft asymptotic headroom avoids hard boundary clamping/jitter
                        const curDispSq = dispX * dispX + dispY * dispY + dispZ * dispZ;
                        const headroom = Math.max(0.0, 1.0 - curDispSq * invMaxDispSq);

                        fx += (tanVx * w + swirlX * swirl + nx * lift) * headroom;
                        fy += (tanVy * w + swirlY * swirl + ny * lift) * headroom;
                        fz += (tanVz * w + swirlZ * swirl + nz * lift) * headroom;
                    }
                }
            }

            vx += fx * dt;
            vy += fy * dt;
            vz += fz * dt;
            dispX += vx * dt;
            dispY += vy * dt;
            dispZ += vz * dt;

            const dSq = dispX * dispX + dispY * dispY + dispZ * dispZ;
            if (dSq > maxDispSq) {
                const scale = MAX_DISPLACEMENT / Math.sqrt(dSq);
                dispX *= scale;
                dispY *= scale;
                dispZ *= scale;
            }

            displacements[j] = dispX;
            displacements[j + 1] = dispY;
            displacements[j + 2] = dispZ;
            velocities[j] = vx;
            velocities[j + 1] = vy;
            velocities[j + 2] = vz;

            const activeMag = dSq + (vx * vx + vy * vy + vz * vz) * 0.01;
            if (activeMag > maxActiveSq) maxActiveSq = activeMag;
        }

        dispAttr.needsUpdate = true;
        hasActiveDisplacement = maxActiveSq > 1e-6;
    }

    function animate(now) {
        rafId = null;
        if (!isVisible) return;

        const dt = lastTime ? Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000)) : 1 / 60;
        lastTime = now;

        if (!prefersReducedMotion) {
            uniforms.uTime.value += dt;
            points.rotation.y += 0.055 * dt;
            points.rotation.x = Math.sin(uniforms.uTime.value * 0.13) * 0.07;

            const tiltEase = 1.0 - Math.exp(-2.4 * dt);
            sphereGroup.rotation.x = lerp(sphereGroup.rotation.x, targetTiltX, tiltEase);
            sphereGroup.rotation.y = lerp(sphereGroup.rotation.y, targetTiltY, tiltEase);
            auraUniforms.uEnergy.value = lerp(auraUniforms.uEnergy.value, targetEnergy, tiltEase);

            stepPhysics(dt);
        }

        renderer.render(scene, camera);

        if (!prefersReducedMotion && isVisible) {
            rafId = requestAnimationFrame(animate);
        }
    }

    function startLoop() {
        if (prefersReducedMotion) {
            renderer.render(scene, camera);
            return;
        }
        if (rafId === null && isVisible) {
            lastTime = 0;
            rafId = requestAnimationFrame(animate);
        }
    }

    function stopLoop() {
        if (rafId !== null) {
            cancelAnimationFrame(rafId);
            rafId = null;
        }
        lastTime = 0;
    }

    if (reducedMotionQuery && typeof reducedMotionQuery.addEventListener === 'function') {
        reducedMotionQuery.addEventListener('change', (e) => {
            prefersReducedMotion = e.matches;
            if (prefersReducedMotion) {
                stopLoop();
                renderer.render(scene, camera);
            } else if (isVisible) {
                startLoop();
            }
        });
    }

    if (typeof IntersectionObserver !== 'undefined') {
        const observer = new IntersectionObserver((entries) => {
            for (let k = 0; k < entries.length; k++) {
                isVisible = entries[k].isIntersecting;
                if (isVisible) {
                    startLoop();
                } else {
                    releasePointer();
                    stopLoop();
                }
            }
        }, { threshold: 0 });
        observer.observe(canvasEl);
    } else {
        isVisible = true;
        startLoop();
    }

    renderer.render(scene, camera);
}

// Graceful 2D canvas fallback if WebGL is unavailable
function render2DFallback(canvasEl) {
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;

    function drawStatic() {
        const w = canvasEl.clientWidth || 640;
        const h = canvasEl.clientHeight || 560;
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvasEl.width = w * dpr;
        canvasEl.height = h * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);

        const cx = w * 0.5;
        const cy = h * 0.5;
        const radius = Math.min(w, h) * 0.28;
        const palette = ['rgba(69, 201, 217, ', 'rgba(107, 176, 242, ', 'rgba(102, 84, 173, '];

        let seed = 9137;
        const rand = () => {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return seed / 4294967296;
        };

        for (let i = 0; i < 2400; i++) {
            const a = rand() * Math.PI * 2;
            const z = rand() * 2 - 1;
            const sinP = Math.sqrt(1 - z * z);
            const wobble = 1 + Math.sin(a * 3 + z * 2) * 0.09 + Math.cos(a * 5 - z * 4) * 0.05;
            const layer = 0.42 + Math.pow(rand(), 0.65) * 0.65;
            const r = radius * wobble * layer;
            const x = cx + sinP * Math.cos(a) * r;
            const y = cy + z * r;
            const depth = (sinP * Math.sin(a) + 1) * 0.5;
            const dotR = 0.5 + rand() * 1.2;
            const alpha = (0.08 + depth * 0.54).toFixed(3);
            ctx.fillStyle = palette[i % palette.length] + alpha + ')';
            ctx.beginPath();
            ctx.arc(x, y, dotR, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    drawStatic();
    window.addEventListener('resize', drawStatic, { passive: true });
}
