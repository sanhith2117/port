/* ==========================================================================
   WATER ENVIRONMENT THEME (Self-Contained)
   Handles:
   1. Top black blank intro page -> scroll-driven golden water fill
   2. Silky 3-layer fluid water surface
   3. Scroll-coupled bubbles + video-style popping splashes
   4. Lakebed rocks, 3 aquatic plant species, and bubble emitters
   5. Clean cutoff into the bottom black blank outro page
   Automatically adapts to any number of cards inside <section class="projects-list">.
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    const goldWaterLayer = document.getElementById('gold-water-layer');
    const waterFill = document.getElementById('gold-water-fill');
    const waterSurfaceCanvas = document.getElementById('water-surface-canvas');
    const bubblesContainer = document.getElementById('bubbles-container');
    const bubblesClip = document.getElementById('bubbles-water-clip');
    const bubblesCanvas = document.getElementById('bubbles-canvas');
    const lakebedStage = document.getElementById('lakebed-stage');
    const lakebedCanvas = document.getElementById('lakebed-canvas');
    const projectsList = document.querySelector('.projects-list');

    if (!waterFill || !bubblesClip || !bubblesCanvas) return;

    let currentTranslateY = window.innerHeight + 105;
    let rawTranslateY = window.innerHeight + 105;
    let lastScrollY = window.scrollY;
    let fillProgress = 0;
    let sloshEnergy = 0;
    let lakebedTopViewport = window.innerHeight * 2;
    let lakebedVisible = false;
    const firstProjectCard = projectsList ? projectsList.querySelector('.project-section') : null;

    const bubbles = [];
    const pops = [];

    function updateLakebedClip() {
        if (!lakebedStage) return;
        const rect = lakebedStage.getBoundingClientRect();
        const vh = window.innerHeight;
        lakebedTopViewport = rect.top;
        lakebedVisible = rect.top < vh + 40 && rect.bottom > -40;

        // Cut off fixed water & bubbles cleanly at the dark lakebed floor line (~245px inside 300px stage)
        const floorViewportY = rect.top + 245;
        const bottomClip = Math.max(0, vh - floorViewportY);
        const clipVal = bottomClip > 0 ? `inset(0 0 ${bottomClip.toFixed(1)}px 0)` : 'none';

        if (goldWaterLayer) goldWaterLayer.style.clipPath = clipVal;
        if (bubblesContainer) bubblesContainer.style.clipPath = clipVal;
    }

    function updateWaterFill() {
        const scrollNow = window.scrollY;
        const dScrollY = scrollNow - lastScrollY;
        lastScrollY = scrollNow;

        if (dScrollY !== 0) {
            sloshEnergy = Math.min(0.55, sloshEnergy + Math.abs(dScrollY) * 0.003);
        }

        const prevRaw = rawTranslateY;
        const anchorEl = firstProjectCard || projectsList;
        if (anchorEl) {
            // Keep the front water surface line cleanly ~68px above the first project card
            // (front wave sits ~36px above #gold-water-fill top, so cardTop - 32 puts it ~68px above the card)
            rawTranslateY = anchorEl.getBoundingClientRect().top - 32;
        } else {
            const fillDistance = Math.max(window.innerHeight * 0.85, 1);
            const fallbackProgress = Math.min(1, Math.max(0, scrollNow / fillDistance));
            rawTranslateY = (1 - fallbackProgress) * (window.innerHeight + 105);
        }

        currentTranslateY = Math.max(0, rawTranslateY);
        const hiddenOffset = window.innerHeight + 105;
        fillProgress = Math.min(1, Math.max(0, 1 - currentTranslateY / Math.max(hiddenOffset, 1)));

        waterFill.style.transform = `translate3d(0, ${currentTranslateY.toFixed(1)}px, 0)`;

        if (waterSurfaceCanvas) {
            const surfaceScrollOut = Math.max(-130, Math.min(0, rawTranslateY));
            waterSurfaceCanvas.style.transform = `translate3d(0, ${surfaceScrollOut.toFixed(1)}px, 0)`;
        }

        // Keep active splash droplets and underwater bubbles tracking smoothly with scroll
        if (dScrollY !== 0) {
            const wasSubmerged = prevRaw <= 0;
            const isSubmerged = rawTranslateY <= 0;
            if (isSubmerged && wasSubmerged) {
                const pageShift = -dScrollY * 0.45;
                for (let i = 0; i < bubbles.length; i++) {
                    bubbles[i].depth += pageShift;
                }
                for (let i = 0; i < pops.length; i++) {
                    pops[i].y += pageShift;
                    for (let j = 0; j < pops[i].droplets.length; j++) {
                        pops[i].droplets[j].y += pageShift;
                    }
                }
            } else {
                for (let i = 0; i < pops.length; i++) {
                    pops[i].y -= dScrollY;
                    for (let j = 0; j < pops[i].droplets.length; j++) {
                        pops[i].droplets[j].y -= dScrollY;
                    }
                }
            }
        }

        updateLakebedClip();
    }

    window.addEventListener('scroll', updateWaterFill, { passive: true });
    window.addEventListener('resize', updateWaterFill, { passive: true });
    window.addEventListener('load', updateLakebedClip);

    // Keep lakebed alignment accurate automatically whenever project cards are added/resized
    if (projectsList && typeof ResizeObserver !== 'undefined') {
        const listObserver = new ResizeObserver(() => updateLakebedClip());
        listObserver.observe(projectsList);
    }

    updateWaterFill();

    const bCtx = bubblesCanvas.getContext('2d');
    const wsCtx = waterSurfaceCanvas ? waterSurfaceCanvas.getContext('2d') : null;
    const lbCtx = lakebedCanvas ? lakebedCanvas.getContext('2d') : null;
    const wsHeight = 120;
    const lbHeight = 300;

    // Offscreen scratch canvas for tearing open the bubble shell (destination-out hole rupture)
    const popScratch = document.createElement('canvas');
    const popScratchSize = 180;
    popScratch.width = popScratchSize;
    popScratch.height = popScratchSize;
    const psCtx = popScratch.getContext('2d');

    let vw = window.innerWidth;
    let vh = window.innerHeight;

    function resizeCanvases() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        vw = window.innerWidth;
        vh = window.innerHeight;

        bubblesCanvas.width = vw * dpr;
        bubblesCanvas.height = vh * dpr;
        bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

        if (waterSurfaceCanvas && wsCtx) {
            waterSurfaceCanvas.width = vw * dpr;
            waterSurfaceCanvas.height = wsHeight * dpr;
            wsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        if (lakebedCanvas && lbCtx) {
            lakebedCanvas.width = vw * dpr;
            lakebedCanvas.height = lbHeight * dpr;
            lbCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
    }
    resizeCanvases();
    window.addEventListener('resize', resizeCanvases, { passive: true });

    function getFrontWaveY(x, timeSec, slosh) {
        const amp = 1 + slosh;
        return 64
            + Math.sin(x * 0.0046 + timeSec * 1.15) * (9.5 * amp)
            + Math.sin(x * 0.0112 - timeSec * 1.75 + 1.4) * (5.2 * amp)
            + Math.sin(x * 0.0225 + timeSec * 2.4 + 2.8) * (2.2 * amp);
    }

    function getMidWaveY(x, timeSec, slosh) {
        const amp = 1 + slosh * 0.85;
        return 56
            + Math.sin(x * 0.0040 - timeSec * 1.0 + 2.1) * (8.5 * amp)
            + Math.sin(x * 0.0102 + timeSec * 1.5 + 0.5) * (4.5 * amp);
    }

    function getBackWaveY(x, timeSec, slosh) {
        const amp = 1 + slosh * 0.7;
        return 48
            + Math.sin(x * 0.0036 + timeSec * 0.8 + 0.8) * (9 * amp)
            + Math.sin(x * 0.0092 - timeSec * 1.3 + 2.4) * (4 * amp);
    }

    function drawWaterSurface(timeSec, slosh) {
        if (!wsCtx) return;
        wsCtx.clearRect(0, 0, vw, wsHeight);

        const step = 8;

        // 1. Far back sheer golden-amber horizon wave
        wsCtx.beginPath();
        wsCtx.moveTo(0, wsHeight);
        for (let x = 0; x <= vw + step; x += step) {
            wsCtx.lineTo(x, getBackWaveY(x, timeSec, slosh));
        }
        wsCtx.lineTo(vw + step, wsHeight);
        wsCtx.closePath();

        const backGrad = wsCtx.createLinearGradient(0, 32, 0, wsHeight);
        backGrad.addColorStop(0, 'rgba(218, 165, 32, 0.15)');
        backGrad.addColorStop(0.45, 'rgba(92, 68, 10, 0.22)');
        backGrad.addColorStop(1, 'rgba(28, 23, 1, 0)');
        wsCtx.fillStyle = backGrad;
        wsCtx.fill();

        wsCtx.beginPath();
        for (let x = 0; x <= vw + step; x += step) {
            const y = getBackWaveY(x, timeSec, slosh);
            if (x === 0) wsCtx.moveTo(x, y);
            else wsCtx.lineTo(x, y);
        }
        wsCtx.strokeStyle = 'rgba(255, 224, 130, 0.18)';
        wsCtx.lineWidth = 0.65;
        wsCtx.stroke();

        // 2. Mid translucent liquid-gold depth wave
        wsCtx.beginPath();
        wsCtx.moveTo(0, wsHeight);
        for (let x = 0; x <= vw + step; x += step) {
            wsCtx.lineTo(x, getMidWaveY(x, timeSec, slosh));
        }
        wsCtx.lineTo(vw + step, wsHeight);
        wsCtx.closePath();

        const midGrad = wsCtx.createLinearGradient(0, 40, 0, wsHeight);
        midGrad.addColorStop(0, 'rgba(138, 102, 12, 0.40)');
        midGrad.addColorStop(0.42, 'rgba(54, 41, 4, 0.72)');
        midGrad.addColorStop(1, 'rgba(28, 23, 1, 0)');
        wsCtx.fillStyle = midGrad;
        wsCtx.fill();

        // 3. Front liquid-gold body blending seamlessly into #1c1701
        wsCtx.beginPath();
        wsCtx.moveTo(0, wsHeight);
        for (let x = 0; x <= vw + step; x += step) {
            wsCtx.lineTo(x, getFrontWaveY(x, timeSec, slosh));
        }
        wsCtx.lineTo(vw + step, wsHeight);
        wsCtx.closePath();

        const frontGrad = wsCtx.createLinearGradient(0, 48, 0, wsHeight);
        frontGrad.addColorStop(0, 'rgba(84, 63, 6, 0.93)');
        frontGrad.addColorStop(0.28, 'rgba(46, 35, 3, 0.98)');
        frontGrad.addColorStop(0.74, '#1c1701');
        frontGrad.addColorStop(1, '#1c1701');
        wsCtx.fillStyle = frontGrad;
        wsCtx.fill();

        // 4. Soft diffused sub-surface golden sheen
        wsCtx.save();
        wsCtx.clip();
        const sheenGrad = wsCtx.createLinearGradient(0, 48, 0, 96);
        sheenGrad.addColorStop(0, 'rgba(255, 224, 125, 0.14)');
        sheenGrad.addColorStop(0.5, 'rgba(218, 165, 32, 0.05)');
        sheenGrad.addColorStop(1, 'rgba(28, 23, 1, 0)');
        wsCtx.fillStyle = sheenGrad;
        wsCtx.fillRect(0, 44, vw, 60);
        wsCtx.restore();

        // 5. Delicate, thin natural meniscus highlight along the surface
        wsCtx.save();
        wsCtx.beginPath();
        for (let x = 0; x <= vw + step; x += step) {
            const y = getFrontWaveY(x, timeSec, slosh);
            if (x === 0) wsCtx.moveTo(x, y);
            else wsCtx.lineTo(x, y);
        }
        wsCtx.strokeStyle = 'rgba(255, 238, 175, 0.46)';
        wsCtx.lineWidth = 0.9;
        wsCtx.shadowColor = 'rgba(255, 215, 0, 0.4)';
        wsCtx.shadowBlur = 5;
        wsCtx.stroke();
        wsCtx.restore();
    }

    // Real-world asymmetric riverbed layout: raised left & right rocky banks + sparser center channel
    function getLakebedFloorY(x) {
        const u = vw > 0 ? x / vw : 0.5;
        const leftBank = -26 * Math.exp(-Math.pow((u - 0.16) / 0.22, 2));
        const rightBank = -19 * Math.exp(-Math.pow((u - 0.84) / 0.20, 2));
        const channelDip = 10 * Math.exp(-Math.pow((u - 0.50) / 0.16, 2));
        return 234 + leftBank + rightBank + channelDip
            + Math.sin(x * 0.006 + 0.5) * 4.5
            + Math.cos(x * 0.015 - 1.1) * 2.2;
    }

    function getBackBankY(x) {
        return getLakebedFloorY(x) - 18 + Math.sin(x * 0.008 + 1.8) * 5;
    }

    // Helper for realistic water-worn boulder geometry, stone grain, fissures, and moss tufts
    function createBoulderData(rx, ry, seed, hasMoss) {
        const pts = [];
        const steps = 16;
        for (let i = 0; i < steps; i++) {
            const a = (i / steps) * Math.PI * 2;
            const yBias = Math.sin(a) > 0 ? 0.56 : 1.0;
            const wobble = 0.84
                + Math.sin(a * 3 + seed) * 0.12
                + Math.cos(a * 5 - seed * 1.7) * 0.05
                + Math.sin(a * 2 + seed * 0.8) * 0.06;
            pts.push({
                x: Math.cos(a) * rx * wobble,
                y: Math.sin(a) * ry * wobble * yBias
            });
        }

        const facets = [
            {
                x: -rx * (0.18 + (Math.sin(seed * 2.1) * 0.1)),
                y: -ry * 0.28,
                rx: rx * 0.52,
                ry: ry * 0.38,
                rot: -0.25 + Math.sin(seed) * 0.2,
                light: true
            },
            {
                x: rx * 0.26,
                y: ry * 0.05,
                rx: rx * 0.48,
                ry: ry * 0.34,
                rot: 0.2 + Math.cos(seed) * 0.15,
                light: false
            }
        ];

        const cracks = [];
        const crackCount = rx > 28 ? 3 : 2;
        for (let c = 0; c < crackCount; c++) {
            const yOff = (-0.35 + c * 0.28 + Math.sin(seed + c) * 0.1) * ry;
            const span = (0.35 + (c % 2) * 0.25) * rx;
            const xC = (Math.sin(seed * 3.1 + c * 2) * 0.25) * rx;
            cracks.push({
                x1: xC - span,
                y1: yOff + Math.sin(seed + c) * 3,
                cx: xC,
                cy: yOff - 2.5 + Math.cos(seed * 2 + c) * 3,
                x2: xC + span,
                y2: yOff + 2 + Math.cos(seed + c) * 3
            });
        }

        const speckles = [];
        const specCount = Math.max(8, Math.round(rx * 0.42));
        for (let s = 0; s < specCount; s++) {
            const ang = (s * 2.39996 + seed) % (Math.PI * 2);
            const dist = Math.sqrt((s + 0.5) / specCount) * 0.78;
            speckles.push({
                x: Math.cos(ang) * rx * dist,
                y: Math.sin(ang) * ry * dist * 0.65 - ry * 0.1,
                r: 0.7 + ((s * 7) % 3) * 0.55,
                light: s % 3 === 0
            });
        }

        const mossTufts = [];
        if (hasMoss) {
            const clusterCenters = [
                { cx: -rx * 0.32, cy: -ry * 0.52 },
                { cx: rx * 0.24, cy: -ry * 0.42 }
            ];
            for (let m = 0; m < clusterCenters.length; m++) {
                const cc = clusterCenters[m];
                const count = m === 0 ? 11 : 8;
                for (let k = 0; k < count; k++) {
                    const a = (k / count) * Math.PI * 2 + seed;
                    const d = ((k % 3) / 3) * rx * 0.18;
                    mossTufts.push({
                        x: cc.cx + Math.cos(a) * d,
                        y: cc.cy + Math.sin(a) * d * 0.55,
                        r: (2.2 + (k % 3) * 1.3) * Math.min(1.2, rx / 40),
                        bright: k % 2 === 0
                    });
                }
            }
        }

        return { pts, facets, cracks, speckles, mossTufts };
    }

    function buildRock(xNorm, rx, ry, rot, tone, sink, moss, seed, layer = 1) {
        return { xNorm, rx, ry, rot, tone, sink, moss, layer, geo: createBoulderData(rx, ry, seed, moss) };
    }

    const lakebedRocks = [
        // Heavy Left Bank
        buildRock(0.03, 48, 24, -0.06, 0.88, 9, true, 1.1, 0),
        buildRock(0.10, 66, 32, 0.04, 1.0, 12, true, 2.4, 0),
        buildRock(0.16, 34, 17, 0.14, 0.84, 8, false, 3.7, 1),
        buildRock(0.07, 24, 12, -0.1, 0.78, 12, false, 2.9, 1),
        buildRock(0.21, 56, 26, -0.07, 0.94, 10, true, 4.9, 0),
        buildRock(0.24, 21, 11, 0.16, 0.80, 11, false, 5.5, 1),
        buildRock(0.27, 29, 14, 0.12, 0.78, 7, false, 6.2, 1),
        buildRock(0.32, 19, 10, -0.15, 0.72, 5, false, 7.1, 1),
        buildRock(0.35, 13, 7, 0.18, 0.68, 3, false, 8.3, 1),

        // Middle Channel
        buildRock(0.40, 16, 8.5, -0.12, 0.74, 4, false, 9.2, 1),
        buildRock(0.45, 27, 13, 0.08, 0.82, 5, true, 10.4, 1),
        buildRock(0.51, 13, 7, -0.1, 0.70, 3, false, 11.1, 1),
        buildRock(0.56, 24, 12, 0.14, 0.80, 5, false, 11.6, 1),
        buildRock(0.62, 18, 9, -0.09, 0.76, 4, false, 12.1, 1),

        // Secondary Right Bank
        buildRock(0.68, 31, 15, 0.08, 0.84, 6, false, 13.5, 1),
        buildRock(0.74, 58, 28, -0.05, 0.96, 11, true, 14.8, 0),
        buildRock(0.77, 22, 11, 0.15, 0.82, 11, false, 15.2, 1),
        buildRock(0.81, 25, 12, 0.16, 0.78, 6, false, 15.9, 1),
        buildRock(0.86, 50, 24, 0.05, 0.92, 10, true, 17.2, 0),
        buildRock(0.92, 34, 16, -0.11, 0.82, 7, false, 18.4, 1),
        buildRock(0.97, 43, 21, 0.07, 0.88, 9, true, 19.6, 0)
    ];

    const gravelChips = [];
    for (let i = 0; i < 42; i++) {
        const xNorm = 0.02 + ((i * 0.0237 + Math.sin(i * 3.1) * 0.02 + 1) % 0.96);
        gravelChips.push({
            xNorm,
            yOff: 1 + (i % 5) * 2.2,
            rx: 2.2 + (i % 4) * 1.4,
            ry: 1.3 + (i % 3) * 0.8,
            rot: (i * 0.7) % Math.PI,
            tone: 0.55 + (i % 4) * 0.1
        });
    }

    const botanicalClusters = [];
    const currentBias = 10;

    function addTuftCluster(xNorm, scale, depthAlpha, phase) {
        const filaments = [];
        const count = 34;
        for (let i = 0; i < count; i++) {
            const u = i / (count - 1);
            const spread = (u - 0.5) * 1.9 + 0.12;
            const len = (34 + Math.sin(u * Math.PI) * 26 + (Math.sin(i * 7.3) * 0.5 + 0.5) * 12) * scale;
            filaments.push({
                baseOff: (u - 0.5) * 24 * scale,
                angle: spread,
                len,
                bend: ((u - 0.5) * 20 + 6) * scale,
                width: (0.9 + (i % 3) * 0.35) * scale,
                bright: 0.55 + (Math.cos(i * 4.1) * 0.5 + 0.5) * 0.45
            });
        }
        botanicalClusters.push({ type: 'tuft', xNorm, scale, depthAlpha, phase, filaments });
    }

    function addKelpCluster(xNorm, scale, depthAlpha, phase, stalkCount) {
        const stalks = [];
        for (let s = 0; s < stalkCount; s++) {
            const offset = (s - (stalkCount - 1) * 0.5) * 16 * scale;
            const h = (126 + (s % 2) * 34 + (s === 1 ? 18 : 0)) * scale;
            const lean = ((s - (stalkCount - 1) * 0.5) * 18 + currentBias) * scale;
            const leafPairs = [];
            const nodes = 7 + (s % 3);
            for (let n = 1; n <= nodes; n++) {
                const frac = 0.16 + (n / (nodes + 0.4)) * 0.82;
                const side = (n + s) % 2 === 0 ? 1 : -1;
                leafPairs.push({
                    frac,
                    side,
                    len: (25 + Math.sin(frac * Math.PI) * 20) * scale,
                    wid: (5.2 + Math.sin(frac * Math.PI) * 4.2) * scale,
                    tilt: (0.35 + (n % 3) * 0.18) * side,
                    ripplePhase: n * 1.1 + s
                });
            }
            stalks.push({ offset, h, lean, leafPairs, phaseOff: s * 0.9 });
        }
        botanicalClusters.push({ type: 'kelp', xNorm, scale, depthAlpha, phase, stalks });
    }

    function addSeaRodCluster(xNorm, scale, depthAlpha, phase, rodCount) {
        const rods = [];
        for (let rIdx = 0; rIdx < rodCount; rIdx++) {
            const off = (rIdx - (rodCount - 1) * 0.5) * 13 * scale;
            const h = (84 + ((rIdx * 29) % 52)) * scale;
            const lean = ((rIdx - (rodCount - 1) * 0.5) * 13 + currentBias * 0.8) * scale;
            const radius = (6.2 + (rIdx % 2) * 2.2) * scale;
            const bristles = [];
            const steps = Math.round(h / 2.8);
            for (let b = 2; b < steps; b++) {
                const frac = b / steps;
                const taper = frac > 0.86 ? Math.max(0.3, 1 - (frac - 0.86) / 0.16) : (0.78 + Math.sin(frac * Math.PI) * 0.25);
                bristles.push({
                    frac,
                    lenL: radius * taper * (0.85 + Math.sin(b * 3.7) * 0.25),
                    lenR: radius * taper * (0.85 + Math.cos(b * 4.3) * 0.25),
                    lit: b % 2 === 0 ? 1 : 0.68
                });
            }
            rods.push({ off, h, lean, radius, bristles, phaseOff: rIdx * 0.8 });
        }
        botanicalClusters.push({ type: 'searod', xNorm, scale, depthAlpha, phase, rods });
    }

    // Background silhouette plants
    addKelpCluster(0.08, 0.78, 0.45, 0.4, 2);
    addSeaRodCluster(0.23, 0.74, 0.44, 1.0, 3);
    addTuftCluster(0.31, 0.78, 0.48, 1.6);
    addTuftCluster(0.47, 0.62, 0.42, 2.1);
    addKelpCluster(0.57, 0.62, 0.44, 2.4, 1);
    addSeaRodCluster(0.72, 0.76, 0.45, 2.7, 3);
    addKelpCluster(0.89, 0.78, 0.46, 3.4, 2);

    // Main Foreground Banks + Sparser Middle Plants
    addSeaRodCluster(0.05, 0.98, 0.95, 0.2, 4);
    addKelpCluster(0.12, 1.04, 0.97, 0.8, 3);
    addTuftCluster(0.19, 1.06, 0.98, 1.3);
    addSeaRodCluster(0.25, 0.92, 0.94, 1.9, 3);
    addTuftCluster(0.31, 0.82, 0.96, 2.3);

    addTuftCluster(0.41, 0.72, 0.90, 2.5);
    addSeaRodCluster(0.51, 0.66, 0.88, 2.7, 2);
    addKelpCluster(0.59, 0.68, 0.88, 2.9, 1);
    addTuftCluster(0.66, 0.78, 0.94, 3.1);

    addSeaRodCluster(0.73, 0.96, 0.95, 3.3, 4);
    addTuftCluster(0.80, 1.05, 0.98, 3.8);
    addKelpCluster(0.87, 1.0, 0.97, 4.3, 3);
    addSeaRodCluster(0.95, 0.90, 0.93, 4.8, 3);

    const bubbleEmitters = [
        { xNorm: 0.05, yOffset: -54 },
        { xNorm: 0.12, yOffset: -72 },
        { xNorm: 0.19, yOffset: -42 },
        { xNorm: 0.25, yOffset: -52 },
        { xNorm: 0.41, yOffset: -28 },
        { xNorm: 0.51, yOffset: -36 },
        { xNorm: 0.66, yOffset: -32 },
        { xNorm: 0.73, yOffset: -56 },
        { xNorm: 0.80, yOffset: -42 },
        { xNorm: 0.87, yOffset: -68 },
        { xNorm: 0.95, yOffset: -50 }
    ];

    const microEmitterBubbles = [];
    for (let i = 0; i < 26; i++) {
        const em = bubbleEmitters[i % bubbleEmitters.length];
        microEmitterBubbles.push({
            emitter: em,
            xOff: (Math.random() - 0.5) * 20,
            rise: Math.random() * 165,
            maxRise: 100 + Math.random() * 85,
            speed: 24 + Math.random() * 28,
            r: 1.5 + Math.random() * 2.5,
            phase: Math.random() * Math.PI * 2
        });
    }

    function drawTuftMound(cluster, timeSec) {
        const cx = cluster.xNorm * vw;
        const cy = getLakebedFloorY(cx) + 5;
        lbCtx.save();
        lbCtx.globalAlpha = cluster.depthAlpha;

        const coreGrad = lbCtx.createRadialGradient(cx, cy - 8 * cluster.scale, 2, cx, cy - 6 * cluster.scale, 34 * cluster.scale);
        coreGrad.addColorStop(0, 'rgba(22, 20, 3, 0.95)');
        coreGrad.addColorStop(1, 'rgba(22, 20, 3, 0)');
        lbCtx.fillStyle = coreGrad;
        lbCtx.beginPath();
        lbCtx.arc(cx, cy - 4 * cluster.scale, 34 * cluster.scale, Math.PI, 0);
        lbCtx.fill();

        for (let i = 0; i < cluster.filaments.length; i++) {
            const f = cluster.filaments[i];
            const sway = Math.sin(timeSec * 1.45 + cluster.phase + f.angle * 1.8) * 6 * cluster.scale;
            const sx = cx + f.baseOff;
            const sy = cy;
            const tx = sx + Math.sin(f.angle) * f.len + sway;
            const ty = sy - Math.cos(f.angle * 0.85) * f.len;
            const mx = sx + Math.sin(f.angle) * f.len * 0.48 + f.bend * 0.3 + sway * 0.45;
            const my = sy - Math.cos(f.angle * 0.85) * f.len * 0.55;

            const fg = lbCtx.createLinearGradient(sx, sy, tx, ty);
            fg.addColorStop(0, '#171603');
            fg.addColorStop(0.5, `rgba(98, 96, 18, ${(0.85 * f.bright).toFixed(2)})`);
            fg.addColorStop(1, `rgba(198, 190, 56, ${(0.95 * f.bright).toFixed(2)})`);

            lbCtx.beginPath();
            lbCtx.moveTo(sx, sy);
            lbCtx.quadraticCurveTo(mx, my, tx, ty);
            lbCtx.strokeStyle = fg;
            lbCtx.lineWidth = f.width;
            lbCtx.lineCap = 'round';
            lbCtx.stroke();

            if (f.bright > 0.72) {
                lbCtx.beginPath();
                lbCtx.arc(tx, ty, f.width * 0.72, 0, Math.PI * 2);
                lbCtx.fillStyle = 'rgba(232, 224, 102, 0.85)';
                lbCtx.fill();
            }
        }
        lbCtx.restore();
    }

    function drawKelpCluster(cluster, timeSec) {
        const baseX = cluster.xNorm * vw;
        const baseY = getLakebedFloorY(baseX) + 6;
        lbCtx.save();
        lbCtx.globalAlpha = cluster.depthAlpha;

        for (let s = 0; s < cluster.stalks.length; s++) {
            const st = cluster.stalks[s];
            const sx = baseX + st.offset;
            const sy = baseY;
            const sway = Math.sin(timeSec * 1.15 + cluster.phase + st.phaseOff) * 18 * cluster.scale;
            const tx = sx + st.lean + sway;
            const ty = sy - st.h;
            const cx1 = sx + st.lean * 0.25 - sway * 0.35;
            const cy1 = sy - st.h * 0.35;
            const cx2 = sx + st.lean * 0.75 + sway * 0.65;
            const cy2 = sy - st.h * 0.72;

            const evalBezier = (t) => {
                const mt = 1 - t;
                return {
                    x: mt * mt * mt * sx + 3 * mt * mt * t * cx1 + 3 * mt * t * t * cx2 + t * t * t * tx,
                    y: mt * mt * mt * sy + 3 * mt * mt * t * cy1 + 3 * mt * t * t * cy2 + t * t * t * ty
                };
            };

            for (let l = 0; l < st.leafPairs.length; l++) {
                const lf = st.leafPairs[l];
                const pt = evalBezier(lf.frac);
                const leafWave = Math.sin(timeSec * 1.9 + lf.ripplePhase) * 6 * cluster.scale;
                const tipX = pt.x + lf.side * lf.len * 0.82 + leafWave;
                const tipY = pt.y - lf.len * 0.65;
                const midX = (pt.x + tipX) * 0.5 + lf.side * 6 * cluster.scale;
                const midY = (pt.y + tipY) * 0.5 - lf.wid * 0.5;

                const leafGrad = lbCtx.createLinearGradient(pt.x, pt.y, tipX, tipY);
                const litBoost = 0.45 + lf.frac * 0.55;
                leafGrad.addColorStop(0, `rgba(48, 44, 6, ${(0.88 * litBoost).toFixed(2)})`);
                leafGrad.addColorStop(0.55, `rgba(128, 114, 24, ${(0.82 * litBoost).toFixed(2)})`);
                leafGrad.addColorStop(1, `rgba(218, 192, 62, ${(0.78 * litBoost).toFixed(2)})`);

                lbCtx.beginPath();
                lbCtx.moveTo(pt.x, pt.y);
                lbCtx.bezierCurveTo(
                    midX - lf.wid * 0.9 * lf.side, midY - lf.wid,
                    tipX - lf.wid * 0.35 * lf.side, tipY - lf.wid * 0.5,
                    tipX, tipY
                );
                lbCtx.bezierCurveTo(
                    midX + lf.wid * 0.9 * lf.side, midY + lf.wid * 0.85,
                    pt.x + lf.wid * 0.45 * lf.side, pt.y + lf.wid * 0.35,
                    pt.x, pt.y
                );
                lbCtx.closePath();
                lbCtx.fillStyle = leafGrad;
                lbCtx.fill();

                lbCtx.beginPath();
                lbCtx.moveTo(pt.x, pt.y);
                lbCtx.quadraticCurveTo(midX, midY, tipX, tipY);
                lbCtx.strokeStyle = `rgba(245, 222, 105, ${(0.28 * litBoost).toFixed(2)})`;
                lbCtx.lineWidth = 0.7;
                lbCtx.stroke();
            }

            const stemGrad = lbCtx.createLinearGradient(sx, sy, tx, ty);
            stemGrad.addColorStop(0, '#191603');
            stemGrad.addColorStop(0.6, '#4d440b');
            stemGrad.addColorStop(1, '#9c8a22');

            lbCtx.beginPath();
            lbCtx.moveTo(sx, sy);
            lbCtx.bezierCurveTo(cx1, cy1, cx2, cy2, tx, ty);
            lbCtx.strokeStyle = stemGrad;
            lbCtx.lineWidth = 2.1 * cluster.scale;
            lbCtx.lineCap = 'round';
            lbCtx.stroke();
        }
        lbCtx.restore();
    }

    function drawSeaRodCluster(cluster, timeSec) {
        const baseX = cluster.xNorm * vw;
        const baseY = getLakebedFloorY(baseX) + 5;
        lbCtx.save();
        lbCtx.globalAlpha = cluster.depthAlpha;

        for (let rIdx = 0; rIdx < cluster.rods.length; rIdx++) {
            const rd = cluster.rods[rIdx];
            const sx = baseX + rd.off;
            const sy = baseY;
            const sway = Math.sin(timeSec * 1.1 + cluster.phase + rd.phaseOff) * 12 * cluster.scale;
            const tx = sx + rd.lean + sway;
            const ty = sy - rd.h;
            const cx = sx + rd.lean * 0.45 + sway * 0.45;
            const cy = sy - rd.h * 0.55;

            for (let b = 0; b < rd.bristles.length; b++) {
                const br = rd.bristles[b];
                const t = br.frac;
                const mt = 1 - t;
                const px = mt * mt * sx + 2 * mt * t * cx + t * t * tx;
                const py = mt * mt * sy + 2 * mt * t * cy + t * t * ty;

                const dxdt = 2 * mt * (cx - sx) + 2 * t * (tx - cx);
                const dydt = 2 * mt * (cy - sy) + 2 * t * (ty - cy);
                const lenT = Math.hypot(dxdt, dydt) || 1;
                const nx = -dydt / lenT;
                const ny = dxdt / lenT;

                const lightFactor = (0.45 + t * 0.55) * br.lit;
                lbCtx.strokeStyle = `rgba(188, 168, 72, ${(0.62 * lightFactor).toFixed(2)})`;
                lbCtx.lineWidth = 0.85 * cluster.scale;

                lbCtx.beginPath();
                lbCtx.moveTo(px - nx * br.lenL, py - ny * br.lenL - 1.5);
                lbCtx.lineTo(px + nx * br.lenR, py + ny * br.lenR - 1.5);
                lbCtx.stroke();
            }

            for (let a = 0; a < 7; a++) {
                const ang = -Math.PI + (a / 6) * Math.PI;
                lbCtx.beginPath();
                lbCtx.moveTo(tx, ty);
                lbCtx.lineTo(tx + Math.cos(ang) * rd.radius * 0.85, ty + Math.sin(ang) * rd.radius * 0.85);
                lbCtx.strokeStyle = 'rgba(218, 198, 95, 0.72)';
                lbCtx.lineWidth = 0.85 * cluster.scale;
                lbCtx.stroke();
            }

            const coreGrad = lbCtx.createLinearGradient(sx, sy, tx, ty);
            coreGrad.addColorStop(0, '#0f0d02');
            coreGrad.addColorStop(0.65, '#2b2505');
            coreGrad.addColorStop(1, '#5e5214');

            lbCtx.beginPath();
            lbCtx.moveTo(sx, sy);
            lbCtx.quadraticCurveTo(cx, cy, tx, ty);
            lbCtx.strokeStyle = coreGrad;
            lbCtx.lineWidth = 2.6 * cluster.scale;
            lbCtx.lineCap = 'round';
            lbCtx.stroke();
        }
        lbCtx.restore();
    }

    function drawLakebed(timeSec, dt) {
        if (!lbCtx) return;
        lbCtx.clearRect(0, 0, vw, lbHeight);

        const step = 10;
        lbCtx.beginPath();
        lbCtx.moveTo(0, lbHeight);
        for (let x = 0; x <= vw + step; x += step) {
            lbCtx.lineTo(x, getBackBankY(x));
        }
        lbCtx.lineTo(vw + step, lbHeight);
        lbCtx.closePath();
        const backRidgeGrad = lbCtx.createLinearGradient(0, 175, 0, 260);
        backRidgeGrad.addColorStop(0, 'rgba(32, 25, 4, 0.52)');
        backRidgeGrad.addColorStop(1, 'rgba(10, 8, 2, 0.9)');
        lbCtx.fillStyle = backRidgeGrad;
        lbCtx.fill();

        for (let i = 0; i < botanicalClusters.length; i++) {
            const cl = botanicalClusters[i];
            if (cl.type === 'tuft') drawTuftMound(cl, timeSec);
            else if (cl.type === 'kelp') drawKelpCluster(cl, timeSec);
            else if (cl.type === 'searod') drawSeaRodCluster(cl, timeSec);
        }

        for (let i = 0; i < microEmitterBubbles.length; i++) {
            const m = microEmitterBubbles[i];
            m.rise += m.speed * dt;
            m.phase += dt * 2.2;
            if (m.rise > m.maxRise) {
                m.rise = 0;
                m.xOff = (Math.random() - 0.5) * 20;
            }
            const ex = m.emitter.xNorm * vw + m.xOff + Math.sin(m.phase) * 5 + (m.rise * 0.08);
            const startY = getLakebedFloorY(ex) + m.emitter.yOffset;
            const ey = startY - m.rise;
            const t = m.rise / m.maxRise;
            const alpha = Math.sin(t * Math.PI) * 0.65;

            if (ey > 4 && alpha > 0.02) {
                lbCtx.save();
                lbCtx.beginPath();
                lbCtx.arc(ex, ey, m.r, 0, Math.PI * 2);
                lbCtx.fillStyle = `rgba(255, 240, 180, ${(alpha * 0.22).toFixed(3)})`;
                lbCtx.fill();
                lbCtx.strokeStyle = `rgba(255, 245, 200, ${(alpha * 0.75).toFixed(3)})`;
                lbCtx.lineWidth = 0.65;
                lbCtx.shadowColor = 'rgba(255, 215, 0, 0.7)';
                lbCtx.shadowBlur = 6;
                lbCtx.stroke();
                lbCtx.restore();
            }
        }

        lbCtx.beginPath();
        lbCtx.moveTo(0, lbHeight);
        for (let x = 0; x <= vw + step; x += step) {
            lbCtx.lineTo(x, getLakebedFloorY(x));
        }
        lbCtx.lineTo(vw + step, lbHeight);
        lbCtx.closePath();

        const bedGrad = lbCtx.createLinearGradient(0, 198, 0, lbHeight);
        bedGrad.addColorStop(0, '#2e2405');
        bedGrad.addColorStop(0.26, '#151102');
        bedGrad.addColorStop(0.65, '#050401');
        bedGrad.addColorStop(1, '#000000');
        lbCtx.fillStyle = bedGrad;
        lbCtx.fill();

        lbCtx.beginPath();
        for (let x = 0; x <= vw + step; x += step) {
            const y = getLakebedFloorY(x);
            if (x === 0) lbCtx.moveTo(x, y);
            else lbCtx.lineTo(x, y);
        }
        lbCtx.strokeStyle = 'rgba(218, 165, 32, 0.20)';
        lbCtx.lineWidth = 1;
        lbCtx.stroke();

        for (let i = 0; i < gravelChips.length; i++) {
            const gc = gravelChips[i];
            const gx = gc.xNorm * vw;
            const gy = getLakebedFloorY(gx) + gc.yOff;
            lbCtx.save();
            lbCtx.translate(gx, gy);
            lbCtx.rotate(gc.rot);
            lbCtx.beginPath();
            lbCtx.ellipse(0, 0, gc.rx, gc.ry, 0, 0, Math.PI * 2);
            const c = Math.round(52 * gc.tone);
            lbCtx.fillStyle = `rgb(${c}, ${Math.round(c * 0.78)}, ${Math.round(c * 0.14)})`;
            lbCtx.fill();
            lbCtx.restore();
        }

        for (let layerPass = 0; layerPass <= 1; layerPass++) {
            for (let i = 0; i < lakebedRocks.length; i++) {
                const rk = lakebedRocks[i];
                if (rk.layer !== layerPass) continue;

                const rxPos = rk.xNorm * vw;
                const ryPos = getLakebedFloorY(rxPos) + rk.sink;
                const geo = rk.geo;

                lbCtx.save();
                lbCtx.translate(rxPos, ryPos);
                lbCtx.rotate(rk.rot);

                lbCtx.beginPath();
                lbCtx.ellipse(0, rk.ry * 0.36, rk.rx * 1.06, rk.ry * 0.36, 0, 0, Math.PI * 2);
                lbCtx.fillStyle = 'rgba(0, 0, 0, 0.55)';
                lbCtx.fill();

                const pts = geo.pts;
                const traceStonePath = () => {
                    lbCtx.beginPath();
                    const mid0X = (pts[pts.length - 1].x + pts[0].x) * 0.5;
                    const mid0Y = (pts[pts.length - 1].y + pts[0].y) * 0.5;
                    lbCtx.moveTo(mid0X, mid0Y);
                    for (let p = 0; p < pts.length; p++) {
                        const curr = pts[p];
                        const next = pts[(p + 1) % pts.length];
                        lbCtx.quadraticCurveTo(curr.x, curr.y, (curr.x + next.x) * 0.5, (curr.y + next.y) * 0.5);
                    }
                    lbCtx.closePath();
                };

                traceStonePath();

                const rockGrad = lbCtx.createLinearGradient(-rk.rx * 0.45, -rk.ry, rk.rx * 0.4, rk.ry * 0.65);
                const cTop = Math.round(68 * rk.tone);
                const cMid = Math.round(32 * rk.tone);
                rockGrad.addColorStop(0, `rgb(${cTop}, ${Math.round(cTop * 0.78)}, ${Math.round(cTop * 0.22)})`);
                rockGrad.addColorStop(0.48, `rgb(${cMid}, ${Math.round(cMid * 0.76)}, ${Math.round(cMid * 0.18)})`);
                rockGrad.addColorStop(1, '#060502');
                lbCtx.fillStyle = rockGrad;
                lbCtx.fill();

                lbCtx.save();
                lbCtx.clip();

                for (let f = 0; f < geo.facets.length; f++) {
                    const fc = geo.facets[f];
                    lbCtx.save();
                    lbCtx.translate(fc.x, fc.y);
                    lbCtx.rotate(fc.rot);
                    lbCtx.beginPath();
                    lbCtx.ellipse(0, 0, fc.rx, fc.ry, 0, 0, Math.PI * 2);
                    lbCtx.fillStyle = fc.light
                        ? `rgba(135, 108, 42, ${(0.18 * rk.tone).toFixed(3)})`
                        : 'rgba(4, 3, 1, 0.34)';
                    lbCtx.fill();
                    lbCtx.restore();
                }

                for (let s = 0; s < geo.speckles.length; s++) {
                    const sp = geo.speckles[s];
                    lbCtx.beginPath();
                    lbCtx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
                    lbCtx.fillStyle = sp.light
                        ? `rgba(195, 165, 85, ${(0.16 * rk.tone).toFixed(3)})`
                        : 'rgba(6, 5, 2, 0.35)';
                    lbCtx.fill();
                }

                lbCtx.lineCap = 'round';
                for (let c = 0; c < geo.cracks.length; c++) {
                    const cr = geo.cracks[c];
                    lbCtx.beginPath();
                    lbCtx.moveTo(cr.x1, cr.y1);
                    lbCtx.quadraticCurveTo(cr.cx, cr.cy, cr.x2, cr.y2);
                    lbCtx.strokeStyle = 'rgba(8, 6, 2, 0.45)';
                    lbCtx.lineWidth = 0.9;
                    lbCtx.stroke();

                    lbCtx.beginPath();
                    lbCtx.moveTo(cr.x1, cr.y1 + 0.8);
                    lbCtx.quadraticCurveTo(cr.cx, cr.cy + 0.8, cr.x2, cr.y2 + 0.8);
                    lbCtx.strokeStyle = 'rgba(180, 148, 70, 0.14)';
                    lbCtx.lineWidth = 0.55;
                    lbCtx.stroke();
                }

                lbCtx.save();
                lbCtx.beginPath();
                lbCtx.rect(-rk.rx * 1.2, -rk.ry * 1.2, rk.rx * 2.4, rk.ry * 1.15);
                lbCtx.clip();
                lbCtx.translate(0.8, 1.5);
                traceStonePath();
                lbCtx.strokeStyle = `rgba(255, 224, 130, ${(0.24 * rk.tone).toFixed(3)})`;
                lbCtx.lineWidth = 1.6;
                lbCtx.stroke();
                lbCtx.restore();

                const siltFade = lbCtx.createLinearGradient(0, rk.ry * 0.05, 0, rk.ry * 0.65);
                siltFade.addColorStop(0, 'rgba(18, 14, 3, 0)');
                siltFade.addColorStop(1, 'rgba(10, 8, 2, 0.82)');
                lbCtx.fillStyle = siltFade;
                lbCtx.fillRect(-rk.rx * 1.2, 0, rk.rx * 2.4, rk.ry * 0.8);

                lbCtx.restore();

                if (geo.mossTufts.length > 0) {
                    for (let m = 0; m < geo.mossTufts.length; m++) {
                        const mt = geo.mossTufts[m];
                        lbCtx.beginPath();
                        lbCtx.arc(mt.x, mt.y, mt.r, 0, Math.PI * 2);
                        lbCtx.fillStyle = mt.bright
                            ? 'rgba(98, 96, 22, 0.68)'
                            : 'rgba(46, 48, 10, 0.78)';
                        lbCtx.fill();
                    }
                }

                traceStonePath();
                lbCtx.strokeStyle = 'rgba(5, 4, 1, 0.65)';
                lbCtx.lineWidth = 0.8;
                lbCtx.stroke();

                lbCtx.restore();
            }
        }
    }

    const bubbleCount = 15;

    function resetBubbleData(b, depthOverride) {
        const size = Math.random() * 40 + 10;
        const r = size / 2;
        const emitter = bubbleEmitters[Math.floor(Math.random() * bubbleEmitters.length)];
        b.size = size;
        b.r = r;
        b.x = emitter.xNorm * vw + (Math.random() - 0.5) * 26;

        if (typeof depthOverride === 'number') {
            b.depth = depthOverride;
        } else {
            const clipViewportTop = currentTranslateY - 56;
            const emitterViewportY = lakebedTopViewport + getLakebedFloorY(b.x) + emitter.yOffset;
            const spawnViewportY = Math.min(vh + 40, emitterViewportY);
            b.depth = Math.max(120, spawnViewportY - clipViewportTop + r + Math.random() * 35);
        }

        b.speed = 36 + Math.random() * 44;
        b.swayAmp = 12 + Math.random() * 18;
        b.swaySpeed = 0.8 + Math.random() * 0.8;
        b.swayPhase = Math.random() * Math.PI * 2;
        b.el.style.width = `${size.toFixed(1)}px`;
        b.el.style.height = `${size.toFixed(1)}px`;
        const initX = b.x + Math.sin(b.swayPhase) * b.swayAmp;
        b.el.style.transform = `translate3d(${(initX - r).toFixed(1)}px, ${(b.depth - r).toFixed(1)}px, 0)`;
    }

    for (let i = 0; i < bubbleCount; i++) {
        const el = document.createElement('div');
        el.className = 'bubble';
        bubblesClip.appendChild(el);
        const b = { el };
        resetBubbleData(b, 60 + Math.random() * vh);
        bubbles.push(b);
    }

    function spawnPop(x, y, r) {
        const droplets = [];
        const dropletCount = Math.max(8, Math.min(14, Math.round(r * 0.58)));
        for (let i = 0; i < dropletCount; i++) {
            const baseAngle = (i / dropletCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
            const spd = (55 + Math.random() * 85) * (0.75 + r / 36);
            droplets.push({
                x: x + Math.cos(baseAngle) * r * 0.72,
                y: y + Math.sin(baseAngle) * r * 0.72,
                vx: Math.cos(baseAngle) * spd,
                vy: Math.sin(baseAngle) * spd - 16,
                size: 1.4 + Math.random() * 2.4,
                stretch: 1.5 + Math.random() * 1.4,
                life: 0.45 + Math.random() * 0.35
            });
        }

        const holeCount = 3 + Math.floor(Math.random() * 2);
        const holes = [];
        const startAng = Math.random() * Math.PI * 2;
        for (let i = 0; i < holeCount; i++) {
            const ang = startAng + (i / holeCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
            const dist = r * (0.18 + Math.random() * 0.36);
            holes.push({
                ox: Math.cos(ang) * dist,
                oy: Math.sin(ang) * dist,
                rxRatio: 0.75 + Math.random() * 0.45,
                ryRatio: 0.65 + Math.random() * 0.45,
                rot: ang,
                delay: i * 0.04
            });
        }

        const flickCount = 3;
        const flicks = [];
        for (let i = 0; i < flickCount; i++) {
            const ang = Math.random() * Math.PI * 2;
            flicks.push({
                ang,
                span: 0.35 + Math.random() * 0.45,
                speed: 1.0 + Math.random() * 0.6,
                curveDir: Math.random() > 0.5 ? 1 : -1
            });
        }

        pops.push({
            x,
            y,
            r,
            age: 0,
            duration: 0.46,
            droplets,
            holes,
            flicks
        });
    }

    function drawRupturingShell(p, t) {
        if (t > 0.48) return;
        const st = t / 0.48;
        const shellR = p.r * (1 + Math.sin(st * Math.PI * 0.5) * 0.24);
        const cx = popScratchSize / 2;
        const cy = popScratchSize / 2;
        const shellAlpha = 1 - Math.pow(st, 1.8);

        psCtx.clearRect(0, 0, popScratchSize, popScratchSize);
        psCtx.save();
        psCtx.globalAlpha = shellAlpha;

        const grad = psCtx.createRadialGradient(
            cx - shellR * 0.5, cy - shellR * 0.5, shellR * 0.05,
            cx, cy, shellR
        );
        grad.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
        grad.addColorStop(0.6, 'rgba(255, 215, 0, 0.14)');
        grad.addColorStop(1, 'rgba(255, 215, 0, 0.32)');

        psCtx.beginPath();
        psCtx.arc(cx, cy, shellR, 0, Math.PI * 2);
        psCtx.fillStyle = grad;
        psCtx.fill();

        psCtx.lineWidth = Math.max(0.8, 1.6 * (1 - st * 0.5));
        psCtx.strokeStyle = 'rgba(255, 245, 200, 0.85)';
        psCtx.stroke();

        psCtx.globalCompositeOperation = 'destination-out';
        for (let i = 0; i < p.holes.length; i++) {
            const h = p.holes[i];
            const ht = Math.max(0, (st - h.delay) / (1 - h.delay));
            if (ht <= 0) continue;
            const ease = Math.pow(ht, 0.72);
            const hRx = shellR * (0.18 + ease * 0.88) * h.rxRatio;
            const hRy = shellR * (0.18 + ease * 0.88) * h.ryRatio;

            psCtx.beginPath();
            psCtx.ellipse(
                cx + h.ox * (0.6 + ease * 0.8),
                cy + h.oy * (0.6 + ease * 0.8),
                hRx,
                hRy,
                h.rot,
                0,
                Math.PI * 2
            );
            psCtx.fillStyle = '#000';
            psCtx.fill();
        }
        psCtx.restore();

        bCtx.save();
        bCtx.shadowColor = 'rgba(255, 215, 0, 0.75)';
        bCtx.shadowBlur = 12;
        bCtx.drawImage(popScratch, p.x - cx, p.y - cy);
        bCtx.restore();
    }

    function drawTeardropBlob(x, y, vx, vy, size, stretch, alpha) {
        const speed = Math.hypot(vx, vy);
        const angle = Math.atan2(vy, vx);
        const tailLen = size * (1 + Math.min(2.4, speed / 55) * (stretch * 0.45));

        bCtx.save();
        bCtx.translate(x, y);
        bCtx.rotate(angle);
        bCtx.beginPath();
        bCtx.moveTo(size, 0);
        bCtx.quadraticCurveTo(0, size * 0.95, -tailLen, 0);
        bCtx.quadraticCurveTo(0, -size * 0.95, size, 0);
        bCtx.closePath();

        bCtx.fillStyle = `rgba(255, 238, 165, ${alpha.toFixed(3)})`;
        bCtx.shadowColor = 'rgba(255, 215, 0, 0.85)';
        bCtx.shadowBlur = 6;
        bCtx.fill();

        bCtx.beginPath();
        bCtx.arc(size * 0.25, -size * 0.15, Math.max(0.5, size * 0.32), 0, Math.PI * 2);
        bCtx.fillStyle = `rgba(255, 255, 255, ${(alpha * 0.85).toFixed(3)})`;
        bCtx.shadowBlur = 0;
        bCtx.fill();
        bCtx.restore();
    }

    let lastTime = performance.now();
    let bubbleRafId = null;

    function animateBubbles(now) {
        bubbleRafId = null;
        if (document.hidden) return;

        const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
        lastTime = now;
        const timeSec = now * 0.001;

        sloshEnergy *= Math.pow(0.18, dt);
        if (sloshEnergy < 0.002) sloshEnergy = 0;

        const clipViewportTop = currentTranslateY - 56;
        const waterVisible = fillProgress > 0.005 && (currentTranslateY - 100) < vh;
        const waterClippedOut = lakebedStage ? (lakebedTopViewport + 245 <= 0) : false;
        const waterOnScreen = waterVisible && !waterClippedOut;

        if (waterOnScreen && rawTranslateY > -130) {
            drawWaterSurface(timeSec, sloshEnergy);
        }

        if (lakebedVisible) {
            drawLakebed(timeSec, dt);
        }

        if (waterOnScreen) {
            bCtx.clearRect(0, 0, vw, vh);

            for (let i = 0; i < bubbles.length; i++) {
                const b = bubbles[i];
                b.depth -= b.speed * dt;
                b.swayPhase += b.swaySpeed * dt;
                const drawX = b.x + Math.sin(b.swayPhase) * b.swayAmp;

                const waveYInCanvas = getFrontWaveY(drawX, timeSec, sloshEnergy);
                // The surface canvas itself is shifted up by surfaceScrollOut once the water is
                // fully risen — include it so the pop line matches the TRUE animated surface line
                // (in viewport coords) instead of a stale line near the top of the screen
                const surfaceScrollOut = Math.max(-130, Math.min(0, rawTranslateY));
                const popDepth = waveYInCanvas - 44 + surfaceScrollOut;

                if (b.depth - b.r > vh + 140) {
                    resetBubbleData(b, popDepth + b.r + Math.random() * 90);
                    continue;
                }

                if (b.depth - b.r <= popDepth) {
                    const popViewportY = clipViewportTop + popDepth + b.r * 0.35;
                    // Show the pop splash only when the water surface itself is on screen;
                    // if the surface is above the viewport, the bubble just silently recycles
                    if (popViewportY > -40 && popViewportY < vh - 4) {
                        spawnPop(drawX, popViewportY, b.r);
                    }
                    resetBubbleData(b);
                    continue;
                }

                b.el.style.transform = `translate3d(${(drawX - b.r).toFixed(1)}px, ${(b.depth - b.r).toFixed(1)}px, 0)`;
            }

            for (let i = pops.length - 1; i >= 0; i--) {
                const p = pops[i];
                p.age += dt;
                const t = p.age / p.duration;

                if (t >= 1) {
                    pops.splice(i, 1);
                    continue;
                }

                drawRupturingShell(p, t);

                if (t < 0.65) {
                    const ft = t / 0.65;
                    const flickAlpha = (1 - ft) * 0.8;
                    bCtx.save();
                    bCtx.strokeStyle = `rgba(255, 244, 195, ${flickAlpha.toFixed(3)})`;
                    bCtx.lineWidth = Math.max(0.5, (1 - ft) * 2.0);
                    bCtx.lineCap = 'round';
                    bCtx.shadowColor = 'rgba(255, 215, 0, 0.75)';
                    bCtx.shadowBlur = 7;
                    for (let f = 0; f < p.flicks.length; f++) {
                        const fl = p.flicks[f];
                        const fR = p.r * (1.05 + ft * 1.15 * fl.speed);
                        const rot = fl.ang + ft * 0.28 * fl.curveDir;
                        const span = fl.span * (1 - ft * 0.55);
                        bCtx.beginPath();
                        bCtx.arc(p.x, p.y, fR, rot, rot + span);
                        bCtx.stroke();
                    }
                    bCtx.restore();
                }

                const drag = Math.pow(0.28, dt);
                for (let j = 0; j < p.droplets.length; j++) {
                    const d = p.droplets[j];
                    if (t > d.life) continue;

                    d.vx *= drag;
                    d.x += d.vx * dt;
                    d.y += d.vy * dt;
                    d.vy += 195 * dt;

                    const dtRatio = t / d.life;
                    const dAlpha = Math.max(0, (1 - dtRatio * dtRatio) * 0.94);
                    const dSize = d.size * (1 - dtRatio * 0.55);

                    drawTeardropBlob(d.x, d.y, d.vx, d.vy, dSize, d.stretch, dAlpha);
                }
            }
        } else {
            if (pops.length > 0) {
                pops.length = 0;
                bCtx.clearRect(0, 0, vw, vh);
            }
        }

        bubbleRafId = requestAnimationFrame(animateBubbles);
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (bubbleRafId !== null) {
                cancelAnimationFrame(bubbleRafId);
                bubbleRafId = null;
            }
        } else if (bubbleRafId === null) {
            lastTime = performance.now();
            bubbleRafId = requestAnimationFrame(animateBubbles);
        }
    });

    bubbleRafId = requestAnimationFrame(animateBubbles);
});
