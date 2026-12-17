/* ==========================================================================
   PROJECT CARDS & VISUALS SCRIPT
   Handles project-specific visuals (3D DNA helix) and optional interactive cards.
   Water, bubbles, and lakebed animations live separately in water-theme.js.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    // Procedural weathered cold-steel plate texture matching the forged metal surface reference
    function createSteelTextureDataUrl() {
        const w = 440;
        const h = 180;
        const texCanvas = document.createElement('canvas');
        texCanvas.width = w;
        texCanvas.height = h;
        const ctx = texCanvas.getContext('2d');
        if (!ctx) return '';

        // 1. Rich forged steel base lighting (bright chrome upper edge -> dark weathered steel lower body)
        const baseGrad = ctx.createLinearGradient(0, 0, 95, h);
        baseGrad.addColorStop(0.00, '#ffffff');
        baseGrad.addColorStop(0.22, '#e2e9f1');
        baseGrad.addColorStop(0.48, '#95a0ae');
        baseGrad.addColorStop(0.74, '#56606d');
        baseGrad.addColorStop(1.00, '#8993a0');
        ctx.fillStyle = baseGrad;
        ctx.fillRect(0, 0, w, h);

        let seed = 42917;
        function rand() {
            seed = (seed * 1664525 + 1013904223) >>> 0;
            return seed / 4294967296;
        }

        // 2. Organic mottled forged patina clouds (alternating darker slate & silver highlights)
        for (let i = 0; i < 125; i++) {
            const x = rand() * w;
            const y = rand() * h;
            const r = 14 + rand() * 40;
            const g = ctx.createRadialGradient(x, y, 0, x, y, r);
            if (i % 2 === 0) {
                g.addColorStop(0, `rgba(22, 27, 34, ${(0.09 + rand() * 0.16).toFixed(3)})`);
            } else {
                g.addColorStop(0, `rgba(255, 255, 255, ${(0.09 + rand() * 0.16).toFixed(3)})`);
            }
            g.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
        }

        // 3. Soft upper metallic light sheen
        const hotSpot = ctx.createRadialGradient(w * 0.50, h * 0.18, 6, w * 0.50, h * 0.18, h * 0.65);
        hotSpot.addColorStop(0, 'rgba(255, 255, 255, 0.58)');
        hotSpot.addColorStop(0.55, 'rgba(235, 242, 250, 0.20)');
        hotSpot.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = hotSpot;
        ctx.fillRect(0, 0, w, h);

        // 4. Fine forged steel grain & subtle pitting (zero scratch lines across letters)
        for (let i = 0; i < 3400; i++) {
            const x = rand() * w;
            const y = rand() * h;
            const s = 0.6 + rand() * 1.5;
            const light = rand() > 0.55;
            ctx.fillStyle = light
                ? `rgba(255, 255, 255, ${(0.06 + rand() * 0.18).toFixed(3)})`
                : `rgba(16, 20, 26, ${(0.08 + rand() * 0.22).toFixed(3)})`;
            ctx.fillRect(x, y, s, s);
        }

        return texCanvas.toDataURL('image/png');
    }

    // Sanhith fixed-slot fluid Gaussian wave typography: middle normal at rest, others thin, smoothly tracks cursor
    const introName = document.getElementById('intro-name');
    if (introName) {
        const metalTexUrl = createSteelTextureDataUrl();
        if (metalTexUrl) {
            introName.style.setProperty('--metal-tex', `url("${metalTexUrl}")`);
        }

        const letters = Array.from(introName.querySelectorAll('.intro-letter'));
        if (letters.length > 0) {
            const restingThinSx = 0.26;
            const maxWideSx = 0.96;
            const minWght = 100;
            const maxWght = 560; // Sleek medium-semibold stroke cap so tall bars never look blocky
            const verticalSy = 2.15; // Tall monolithic letter height across the viewport
            const defaultFocus = (letters.length - 1) / 2; // Center letter "R"

            let slotCenters = [];
            let isHovered = false;
            let targetFocus = defaultFocus;
            let curFocus = defaultFocus;
            let velFocus = 0;
            let targetIntensity = 0;
            let curIntensity = 0;
            let velIntensity = 0;

            let rafId = null;
            let lastTime = 0;

            function computeGaussianState(idx, focusPos, intensity) {
                const dist = idx - focusPos;
                const bell = Math.exp(-0.38 * dist * dist) * intensity;
                const wghtBell = Math.exp(-0.46 * dist * dist) * intensity;
                const metalBell = Math.exp(-0.48 * dist * dist) * intensity;

                return {
                    sx: restingThinSx + (maxWideSx - restingThinSx) * bell,
                    wght: minWght + (maxWght - minWght) * wghtBell,
                    metal: metalBell
                };
            }

            function renderLetters() {
                for (let i = 0; i < letters.length; i++) {
                    const el = letters[i];
                    const st = computeGaussianState(i, curFocus, curIntensity);
                    el.style.fontVariationSettings = `'wght' ${st.wght.toFixed(1)}`;
                    el.style.transform = `scale(${st.sx.toFixed(4)}, ${verticalSy})`;
                    el.style.setProperty('--metal-amt', st.metal.toFixed(3));
                }
            }

            function lockFixedLetterSlots() {
                for (let i = 0; i < letters.length; i++) {
                    letters[i].style.width = '';
                    letters[i].style.fontVariationSettings = `'wght' ${maxWght}`;
                    letters[i].style.transform = 'none';
                }
                const naturalMaxWidths = letters.map(el => el.getBoundingClientRect().width);
                for (let i = 0; i < letters.length; i++) {
                    letters[i].style.width = `${(naturalMaxWidths[i] * maxWideSx).toFixed(2)}px`;
                }
                slotCenters = letters.map(el => {
                    const r = el.getBoundingClientRect();
                    return r.left + r.width * 0.5;
                });
            }

            function getContinuousFocus(clientX) {
                if (slotCenters.length === 0) return defaultFocus;
                if (clientX <= slotCenters[0]) return 0;
                const last = slotCenters.length - 1;
                if (clientX >= slotCenters[last]) return last;

                for (let i = 0; i < last; i++) {
                    if (clientX >= slotCenters[i] && clientX <= slotCenters[i + 1]) {
                        const span = Math.max(1, slotCenters[i + 1] - slotCenters[i]);
                        return i + (clientX - slotCenters[i]) / span;
                    }
                }
                return defaultFocus;
            }

            function stepAnimation(now) {
                const dt = lastTime ? Math.min(0.033, (now - lastTime) / 1000) : 0.016;
                lastTime = now;

                // Critically damped smooth liquid springs on both focus position and intensity
                const fStiff = 190;
                const fDamp = 23;
                const fAccel = (targetFocus - curFocus) * fStiff - velFocus * fDamp;
                velFocus += fAccel * dt;
                curFocus += velFocus * dt;

                const iStiff = isHovered ? 210 : 120;
                const iDamp = isHovered ? 24 : 20;
                const iAccel = (targetIntensity - curIntensity) * iStiff - velIntensity * iDamp;
                velIntensity += iAccel * dt;
                curIntensity = Math.max(0, Math.min(1.08, curIntensity + velIntensity * dt));

                renderLetters();

                const settledFocus = Math.abs(targetFocus - curFocus) < 0.001 && Math.abs(velFocus) < 0.004;
                const settledIntensity = Math.abs(targetIntensity - curIntensity) < 0.001 && Math.abs(velIntensity) < 0.004;

                if (settledFocus && settledIntensity) {
                    curFocus = targetFocus;
                    velFocus = 0;
                    curIntensity = targetIntensity;
                    velIntensity = 0;
                    renderLetters();
                    rafId = null;
                    lastTime = 0;
                } else {
                    rafId = requestAnimationFrame(stepAnimation);
                }
            }

            function wakeAnimation() {
                if (!rafId) {
                    lastTime = performance.now();
                    rafId = requestAnimationFrame(stepAnimation);
                }
            }

            const fontsReady = document.fonts && document.fonts.ready
                ? Promise.race([document.fonts.ready, new Promise(resolve => setTimeout(resolve, 400))])
                : Promise.resolve();

            fontsReady.then(() => {
                lockFixedLetterSlots();
                renderLetters();
                introName.classList.add('is-ready');

                const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                if (!prefersReducedMotion) {
                    introName.addEventListener('mousemove', (e) => {
                        const nextFocus = getContinuousFocus(e.clientX);
                        if (!isHovered) {
                            isHovered = true;
                            targetIntensity = 1;
                            if (curIntensity < 0.06) {
                                curFocus = nextFocus;
                                velFocus = 0;
                            }
                        }
                        targetFocus = nextFocus;
                        wakeAnimation();
                    });

                    introName.addEventListener('mouseleave', () => {
                        isHovered = false;
                        targetIntensity = 0;
                        wakeAnimation();
                    });
                }

                window.addEventListener('resize', () => {
                    lockFixedLetterSlots();
                    renderLetters();
                }, { passive: true });
            });
        }
    }

    // 3D Canvas DNA Helix Generation (Phenopredict Card)
    const dnaContainer = document.getElementById('dna-container');
    if (dnaContainer) {
        const canvas = document.createElement('canvas');
        canvas.width = 300;
        canvas.height = 500;
        canvas.className = 'dna-canvas';
        dnaContainer.appendChild(canvas);

        const ctx = canvas.getContext('2d');
        let angle = 0;
        let lastTime = 0;
        let dnaRafId = null;
        let dnaVisible = true;
        const r = 55;
        const heightStr = 450;
        const yOffset = 25;

        function draw(now) {
            dnaRafId = null;
            if (!dnaVisible || document.hidden) return;

            const dt = lastTime ? Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)) : 1 / 60;
            lastTime = now;

            ctx.clearRect(0, 0, canvas.width, canvas.height);
            angle += 0.18 * dt;

            const segments = [];
            const steps = 150;

            for (let i = 0; i < steps; i++) {
                const t1 = i / steps;
                const t2 = (i + 1) / steps;

                const y1 = yOffset + (t1 * heightStr);
                const y2 = yOffset + (t2 * heightStr);

                const a1 = t1 * Math.PI * 4.5 + angle;
                const a2 = t2 * Math.PI * 4.5 + angle;

                const p1_1 = { x: Math.cos(a1) * r, y: y1, z: Math.sin(a1) * r };
                const p1_2 = { x: Math.cos(a2) * r, y: y2, z: Math.sin(a2) * r };

                const p2_1 = { x: Math.cos(a1 + Math.PI) * r, y: y1, z: Math.sin(a1 + Math.PI) * r };
                const p2_2 = { x: Math.cos(a2 + Math.PI) * r, y: y2, z: Math.sin(a2 + Math.PI) * r };

                segments.push({
                    type: 'backbone',
                    color: '#ffe680',
                    p1: p1_1,
                    p2: p1_2,
                    z: (p1_1.z + p1_2.z) / 2
                });

                segments.push({
                    type: 'backbone',
                    color: '#ffdb4d',
                    p1: p2_1,
                    p2: p2_2,
                    z: (p2_1.z + p2_2.z) / 2
                });

                if (i % 6 === 0 && i > 0 && i < steps - 6) {
                    segments.push({
                        type: 'rung',
                        color: 'rgba(255, 230, 128, 0.5)',
                        p1: p1_1,
                        p2: p2_1,
                        z: (p1_1.z + p2_1.z) / 2
                    });
                }
            }

            segments.sort((a, b) => a.z - b.z);

            const fov = 350;
            const viewerDistance = 400;

            ctx.lineCap = 'round';

            for (let i = 0; i < segments.length; i++) {
                const seg = segments[i];
                const scale1 = fov / (viewerDistance - seg.p1.z);
                const px1 = 150 + seg.p1.x * scale1;
                const py1 = 200 + (seg.p1.y - 200) * scale1;

                const scale2 = fov / (viewerDistance - seg.p2.z);
                const px2 = 150 + seg.p2.x * scale2;
                const py2 = 200 + (seg.p2.y - 200) * scale2;

                ctx.beginPath();
                ctx.moveTo(px1, py1);
                ctx.lineTo(px2, py2);

                const depthAlpha = Math.max(0.1, (seg.z + r) / (2 * r));

                if (seg.type === 'backbone') {
                    ctx.lineWidth = 6 * ((seg.z + r) / (2 * r) + 0.8);
                    ctx.strokeStyle = seg.color;
                    ctx.globalAlpha = depthAlpha * 0.5 + 0.3;
                } else {
                    ctx.lineWidth = 4;
                    ctx.strokeStyle = seg.color;
                    ctx.globalAlpha = depthAlpha * 0.5 + 0.2;
                }

                ctx.stroke();
            }

            ctx.globalAlpha = 1.0;
            dnaRafId = requestAnimationFrame(draw);
        }

        function startDna() {
            if (dnaRafId === null && dnaVisible && !document.hidden) {
                lastTime = 0;
                dnaRafId = requestAnimationFrame(draw);
            }
        }

        function stopDna() {
            if (dnaRafId !== null) {
                cancelAnimationFrame(dnaRafId);
                dnaRafId = null;
            }
            lastTime = 0;
        }

        if (typeof IntersectionObserver !== 'undefined') {
            const dnaObserver = new IntersectionObserver((entries) => {
                for (let i = 0; i < entries.length; i++) {
                    dnaVisible = entries[i].isIntersecting;
                    if (dnaVisible) startDna();
                    else stopDna();
                }
            }, { threshold: 0 });
            dnaObserver.observe(canvas);
        } else {
            startDna();
        }

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stopDna();
            else startDna();
        });
    }

    // Spatial UI 3D Card Engine & Specular Cursor Light Tracking (applies only to cards without .non-interactive-card)
    const projectCards = document.querySelectorAll('.card-content:not(.non-interactive-card)');
    projectCards.forEach(card => {
        let isHovered = false;
        let rafId = null;
        let targetX = 0, targetY = 0;
        let currentX = 0, currentY = 0;

        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            card.style.setProperty('--mouse-x', `${x}px`);
            card.style.setProperty('--mouse-y', `${y}px`);

            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            targetX = -((y - centerY) / centerY) * 8;
            targetY = ((x - centerX) / centerX) * 8;

            if (!isHovered) {
                isHovered = true;
                animateTilt();
            }
        });

        function animateTilt() {
            if (!isHovered && Math.abs(currentX) < 0.05 && Math.abs(currentY) < 0.05) {
                card.style.setProperty('--rotate-x', '0deg');
                card.style.setProperty('--rotate-y', '0deg');
                cancelAnimationFrame(rafId);
                return;
            }

            currentX += (targetX - currentX) * 0.14;
            currentY += (targetY - currentY) * 0.14;

            card.style.setProperty('--rotate-x', `${currentX.toFixed(2)}deg`);
            card.style.setProperty('--rotate-y', `${currentY.toFixed(2)}deg`);

            rafId = requestAnimationFrame(animateTilt);
        }

        card.addEventListener('mouseleave', () => {
            isHovered = false;
            targetX = 0;
            targetY = 0;
        });
    });

    // Ambient Golden Cursor Fog: softly trails pointer motion and fades away when still.
    // Restricted to the HOME part (#home intro section): once the user scrolls past it,
    // no new puffs are emitted and the remaining mist fades out.
    (function initGoldCursorFog() {
        const fogCanvas = document.getElementById('cursor-fog-canvas');
        if (!fogCanvas) return;

        const homeSec = document.getElementById('home');
        const surfaceCanvas = document.getElementById('water-surface-canvas');
        let slosh = 0;                       // mirrors water-theme.js sloshEnergy
        let lastSloshScroll = window.scrollY;

        // Front water-surface wave in canvas coords — mirrors getFrontWaveY() in water-theme.js
        function frontWaveY(x, timeSec, sl) {
            const amp = 1 + sl;
            return 64
                + Math.sin(x * 0.0046 + timeSec * 1.15) * (9.5 * amp)
                + Math.sin(x * 0.0112 - timeSec * 1.75 + 1.4) * (5.2 * amp)
                + Math.sin(x * 0.0225 + timeSec * 2.4 + 2.8) * (2.2 * amp);
        }
        // Conservative viewport Y of the water's highest surface point (for gating/clamping)
        function waterTopViewY() {
            let y = window.innerHeight;
            if (homeSec) y = Math.min(y, homeSec.offsetTop + homeSec.offsetHeight - window.scrollY);
            if (surfaceCanvas) {
                const r = surfaceCanvas.getBoundingClientRect();
                if (r.top < y) y = r.top + 64 - 17 * (1 + slosh);   // canvas top + wave base − max amplitude
            }
            return y;
        }
        function inHomePart() {
            return waterTopViewY() > 0;   // black home area still visible above the water
        }

        const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReducedMotion) return;

        const ctx = fogCanvas.getContext('2d');
        if (!ctx) return;

        let vw = window.innerWidth;
        let vh = window.innerHeight;

        function resizeFogCanvas() {
            const dpr = Math.min(window.devicePixelRatio || 1, 2);
            vw = window.innerWidth;
            vh = window.innerHeight;
            fogCanvas.width = vw * dpr;
            fogCanvas.height = vh * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resizeFogCanvas();
        window.addEventListener('resize', resizeFogCanvas, { passive: true });

        const goldShades = [
            { core: '255, 255, 255', mid: '224, 228, 235', outer: '160, 168, 178' },
            { core: '248, 250, 252', mid: '210, 216, 224', outer: '148, 156, 166' },
            { core: '240, 244, 248', mid: '200, 208, 216', outer: '136, 144, 154' }
        ];

        const puffs = [];
        const maxPuffs = 70;

        let hasCursor = false;
        let targetX = vw * 0.5;
        let targetY = vh * 0.5;
        let fogX = targetX;
        let fogY = targetY;
        let lastEventX = targetX;
        let lastEventY = targetY;
        let lastEmitX = targetX;
        let lastEmitY = targetY;

        let lastMoveTime = 0;
        let activity = 0;
        let emitCooldown = 0;
        let rafId = null;
        let lastTime = 0;

        function spawnPuff(x, y, vx, vy, strength) {
            if (puffs.length >= maxPuffs) puffs.shift();
            const shade = goldShades[Math.floor(Math.random() * goldShades.length)];
            const angle = Math.random() * Math.PI * 2;
            const driftSpeed = 8 + Math.random() * 18;
            const initVx = vx * 0.08 + Math.cos(angle) * driftSpeed;
            const initVy = vy * 0.08 + Math.sin(angle) * driftSpeed - 7;
            puffs.push({
                x: x + (Math.random() - 0.5) * 18,
                y: y + (Math.random() - 0.5) * 18,
                vx: initVx,
                vy: initVy,
                angle: Math.atan2(initVy, initVx),
                r: 32 + Math.random() * 32,
                growth: 17 + Math.random() * 20,
                alpha: (0.068 + Math.random() * 0.046) * strength,
                age: 0,
                life: 1.6 + Math.random() * 0.9,
                phase: Math.random() * Math.PI * 2,
                shade
            });
        }

        function drawSoftMist(x, y, radius, shade, alpha) {
            if (alpha <= 0.001 || radius <= 1) return;
            const g = ctx.createRadialGradient(x, y, 0, x, y, radius);
            g.addColorStop(0.0, `rgba(${shade.core}, ${alpha.toFixed(4)})`);
            g.addColorStop(0.38, `rgba(${shade.mid}, ${(alpha * 0.62).toFixed(4)})`);
            g.addColorStop(0.72, `rgba(${shade.outer}, ${(alpha * 0.22).toFixed(4)})`);
            g.addColorStop(1.0, `rgba(${shade.outer}, 0)`);
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, Math.PI * 2);
            ctx.fill();
        }

        function stepFog(now) {
            const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016;
            lastTime = now;

            const idleSec = (now - lastMoveTime) * 0.001;
            const waterY = waterTopViewY();
            const homeActive = waterY > 0;

            // Track water slosh exactly like water-theme.js so the cutoff wave matches the surface
            const sNow = window.scrollY;
            const dS = sNow - lastSloshScroll;
            lastSloshScroll = sNow;
            if (dS !== 0) slosh = Math.min(0.55, slosh + Math.abs(dS) * 0.003);
            slosh *= Math.pow(0.18, dt);
            if (slosh < 0.002) slosh = 0;
            if (idleSec > 0.14 || !homeActive) {
                // Smoothly fade out fog when cursor stops moving OR when past the home section
                activity *= Math.exp((homeActive ? -2.6 : -7) * dt);
                if (activity < 0.003) activity = 0;
            }

            // Smooth slow follow behind actual pointer
            const follow = 1 - Math.exp(-6.8 * dt);
            const prevFogX = fogX;
            const prevFogY = fogY;
            fogX += (targetX - fogX) * follow;
            fogY += (targetY - fogY) * follow;
            // the fog head never crosses the waterline
            fogY = Math.min(fogY, Math.max(0, waterY - 2));

            const fogVx = dt > 0 ? (fogX - prevFogX) / dt : 0;
            const fogVy = dt > 0 ? (fogY - prevFogY) / dt : 0;

            emitCooldown -= dt;
            const trailDist = Math.hypot(fogX - lastEmitX, fogY - lastEmitY);
            if (homeActive && activity > 0.03 && (trailDist >= 6 || emitCooldown <= 0)) {
                spawnPuff(fogX, fogY, fogVx, fogVy, activity);
                if (activity > 0.35) {
                    spawnPuff(fogX, fogY, fogVx, fogVy, activity * 0.85);
                }
                lastEmitX = fogX;
                lastEmitY = fogY;
                emitCooldown = 0.032;
            }

            ctx.clearRect(0, 0, vw, vh);
            ctx.save();
            ctx.globalCompositeOperation = 'screen';

            // Soft lush core mist around trailing fog head (home part only)
            if (hasCursor && homeActive && activity > 0.005) {
                drawSoftMist(
                    fogX,
                    fogY,
                    62 + activity * 38,
                    goldShades[0],
                    activity * 0.095
                );
            }

            const fadeFactor = idleSec > 0.14 ? 0.85 : 1;
            for (let i = puffs.length - 1; i >= 0; i--) {
                const p = puffs[i];
                p.age += dt;
                if (p.age >= p.life) {
                    puffs.splice(i, 1);
                    continue;
                }

                const t = p.age / p.life;
                const drag = Math.pow(0.25, dt);
                p.vx *= drag;
                p.vy *= drag;
                p.x += (p.vx + Math.sin(now * 0.002 + p.phase) * 7) * dt;
                p.y += p.vy * dt;
                p.r += p.growth * dt;

                const envelope = Math.sin(Math.min(1, t * 2.8) * Math.PI * 0.5) * Math.pow(1 - t, 1.55);
                const drawAlpha = p.alpha * envelope * fadeFactor;
                drawSoftMist(p.x, p.y, p.r, p.shade, drawAlpha);
            }
            ctx.restore();

            // Wave-accurate, soft cutoff: erase everything at/below the ANIMATED front water
            // surface, so the fog melts exactly into the wavy waterline (never enters the water)
            if (surfaceCanvas) {
                const timeSec = now * 0.001;
                const sTop = surfaceCanvas.getBoundingClientRect().top;
                ctx.save();
                ctx.globalCompositeOperation = 'destination-out';
                ctx.beginPath();
                ctx.moveTo(-60, sTop + frontWaveY(0, timeSec, slosh));
                for (let x = 8; x <= vw + 8; x += 8) {
                    ctx.lineTo(x, sTop + frontWaveY(x, timeSec, slosh));
                }
                ctx.lineTo(vw + 60, vh + 80);
                ctx.lineTo(-60, vh + 80);
                ctx.closePath();
                ctx.fillStyle = 'rgba(0, 0, 0, 1)';
                ctx.shadowColor = 'rgba(0, 0, 0, 1)';
                ctx.shadowBlur = 16;   // feathers the edge — fog fades softly into the waterline
                ctx.fill();
                ctx.restore();
            }

            if (activity > 0.003 || puffs.length > 0) {
                rafId = requestAnimationFrame(stepFog);
            } else {
                rafId = null;
                lastTime = 0;
            }
        }

        function wakeFog() {
            if (!rafId) {
                lastTime = performance.now();
                rafId = requestAnimationFrame(stepFog);
            }
        }

        window.addEventListener('mousemove', (e) => {
            const waterY = waterTopViewY();
            const clampedY = Math.min(e.clientY, Math.max(0, waterY - 2));   // never below the waterline
            if (!hasCursor) {
                hasCursor = true;
                targetX = fogX = lastEventX = lastEmitX = e.clientX;
                targetY = fogY = lastEventY = lastEmitY = clampedY;
                lastMoveTime = performance.now();
                return;
            }

            const dx = e.clientX - lastEventX;
            const dy = e.clientY - lastEventY;
            const moveDist = Math.hypot(dx, dy);
            lastEventX = e.clientX;
            lastEventY = e.clientY;
            targetX = e.clientX;
            targetY = clampedY;

            if (moveDist >= 1.2 && e.clientY < waterY) {
                lastMoveTime = performance.now();
                // Smoothly awaken fog even on slow movement (home part only)
                activity = Math.min(1, activity + Math.min(0.32, 0.06 + moveDist * 0.012));
                wakeFog();
            }
        }, { passive: true });

        document.addEventListener('mouseleave', () => {
            lastMoveTime = 0;
        });
    })();
});

/* Nav indicator: sliding bar that follows the section currently in view */
(function () {
    const nav = document.querySelector('.intro-nav');
    const indicator = document.querySelector('.nav-indicator');
    if (!nav || !indicator) return;
    const links = Array.from(nav.querySelectorAll('a'));

    function update() {
        const probe = window.scrollY + window.innerHeight * 0.35;
        let current = links[0];
        links.forEach((link) => {
            const sec = document.querySelector(link.getAttribute('href'));
            if (sec && sec.offsetTop <= probe) current = link;
        });
        links.forEach((link) => link.classList.toggle('active', link === current));
        const r = current.getBoundingClientRect();
        const navR = nav.getBoundingClientRect();
        indicator.style.left = (r.left - navR.left) + 'px';
        indicator.style.width = r.width + 'px';

        // Fade the nav out slowly once past the end of the work section
        const workSec = document.querySelector('#work');
        const pastWork = workSec && (probe > workSec.offsetTop + workSec.offsetHeight);
        nav.classList.toggle('nav-hidden', !!pastWork);
    }

    let navTicking = false;
    function scheduleNavUpdate() {
        if (!navTicking) {
            navTicking = true;
            requestAnimationFrame(() => {
                navTicking = false;
                update();
            });
        }
    }

    window.addEventListener('scroll', scheduleNavUpdate, { passive: true });
    window.addEventListener('resize', scheduleNavUpdate, { passive: true });
    update();
})();

/* Deep links: arriving with a hash like #phenopredict-card (e.g. from a project
   page's "Back to Projects" button) scrolls to that exact project card */
(function () {
    function goToHash() {
        const id = decodeURIComponent((location.hash || '').slice(1));
        if (!id) return;
        const el = document.getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    if (location.hash) {
        // after full load (fonts/images settled) + a fallback in case load already fired
        window.addEventListener('load', () => setTimeout(goToHash, 250));
        setTimeout(goToHash, 700);
    }
})();