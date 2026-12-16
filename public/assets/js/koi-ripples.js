/* ==========================================================================
   Click/touch water ripples for contact.html
   - The koi background image is drawn to a canvas; clicks add disturbances
     to a height-field, and each frame the *actual image pixels* are sampled
     with an offset derived from the field -> real refraction/displacement
     of the original water, no overlay rings or foreign colours.
   - Height field runs at reduced resolution and is upscaled with smoothing,
     which gives the soft, natural blur of water.
   - Ripple colours and refraction are derived from the original background
     palette (deep navy / ocean teal) so the disturbance always belongs
     to the scene.
   ========================================================================== */
(function () {
    const canvas = document.getElementById('water-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const IMG_SRC = 'assets/Koi Pair in Dark Tranquil Waters.png';
    const img = new Image();
    img.src = IMG_SRC;

    const SIM_SCALE = 0.45;          // height-field resolution vs display
    let W = 0, H = 0, dpr = 1;       // display size
    let sw = 0, sh = 0;              // sim size
    let buf1 = null, buf2 = null;    // height field ping-pong buffers
    let base = null, baseCtx = null; // offscreen canvas holding the cover-fit image at sim res
    let baseData = null;             // ImageData of base (source pixels)
    let out = null, outCtx = null;   // sim-res output canvas
    let outData = null;
    let ripplesActive = false;
    let frameCount = 0;
    let cover = { s: 1, dx: 0, dy: 0, dw: 0, dh: 0 };
    let overlayCanvas = null; // full-screen overlay for graded vignette tint

    function computeCover(iw, ih, w, h) {
        const s = Math.max(w / iw, h / ih);
        const dw = iw * s, dh = ih * s;
        return { s, dx: (w - dw) / 2, dy: (h - dh) / 2, dw, dh };
    }

    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        sw = Math.max(2, Math.round(W * SIM_SCALE));
        sh = Math.max(2, Math.round(H * SIM_SCALE));
        buf1 = new Int16Array(sw * sh);
        buf2 = new Int16Array(sw * sh);

        base = document.createElement('canvas');
        base.width = sw; base.height = sh;
        baseCtx = base.getContext('2d');

        out = document.createElement('canvas');
        out.width = sw; out.height = sh;
        outCtx = out.getContext('2d');

        overlayCanvas = document.createElement('canvas');
        overlayCanvas.width = Math.round(W * dpr);
        overlayCanvas.height = Math.round(H * dpr);
        const octx = overlayCanvas.getContext('2d');
        // draw a soft vignette into the overlay
        const g = octx.createRadialGradient(W/2, H/2, 0, W/2, H/2, Math.max(W, H)/2);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(0.55, 'rgba(0, 8, 20, 0.4)');
        g.addColorStop(1, 'rgba(0, 8, 20, 0.75)');
        octx.fillStyle = g;
        octx.fillRect(0, 0, W, H);

        if (img.complete && img.naturalWidth) {
            cover = computeCover(img.naturalWidth, img.naturalHeight, sw, sh);
            baseCtx.drawImage(img, cover.dx, cover.dy, cover.dw, cover.dh);
            baseData = baseCtx.getImageData(0, 0, sw, sh);
        }
        outData = outCtx.createImageData(sw, sh);
        ripplesActive = false;
        drawClean();
    }

    function drawClean() {
        if (img.complete && img.naturalWidth) {
            const c = computeCover(img.naturalWidth, img.naturalHeight, W, H);
            ctx.imageSmoothingEnabled = true;
            ctx.globalCompositeOperation = 'source-over';
            ctx.drawImage(img, c.dx, c.dy, c.dw, c.dh);
            ctx.globalCompositeOperation = 'source-over';
        } else {
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, W, H);
        }
    }

    img.onload = function () {
        cover = computeCover(img.naturalWidth, img.naturalHeight, sw, sh);
        baseCtx.drawImage(img, cover.dx, cover.dy, cover.dw, cover.dh);
        baseData = baseCtx.getImageData(0, 0, sw, sh);
        if (!ripplesActive) drawClean();
    };

    /* ---------- ripple simulation ---------- */
    function addDrop(x, y, strength) {
        // x, y in CSS pixels -> sim coords
        const sx = Math.round(x * SIM_SCALE);
        const sy = Math.round(y * SIM_SCALE);
        const r = 6;   // larger ripple radius
        for (let j = -r; j <= r; j++) {
            for (let i = -r; i <= r; i++) {
                if (i * i + j * j > r * r) continue;
                const px = sx + i, py = sy + j;
                if (px < 1 || py < 1 || px >= sw - 1 || py >= sh - 1) continue;
                buf1[py * sw + px] += strength;
            }
        }
        ripplesActive = true;
        startLoop();
    }

    function stepSim() {
        for (let y = 1; y < sh - 1; y++) {
            const row = y * sw;
            for (let x = 1; x < sw - 1; x++) {
                const i = row + x;
                let v = ((buf1[i - 1] + buf1[i + 1] + buf1[i - sw] + buf1[i + sw]) >> 1) - buf2[i];
                v -= v >> 7;              // damping -> ripple fades over ~2s
                if (v < -65535) v = -65535;
                if (v > 65535) v = 65535;
                buf2[i] = v;
            }
        }
        const t = buf1; buf1 = buf2; buf2 = t;
    }

    function renderRipples() {
        const src = baseData.data;
        const dst = outData.data;
        for (let y = 1; y < sh - 1; y++) {
            const row = y * sw;
            for (let x = 1; x < sw - 1; x++) {
                const i = row + x;
                // displacement from height gradient (refraction shift)
                const dx = (buf1[i - 1] - buf1[i + 1]) >> 1;  // stronger shift
                const dy = (buf1[i - sw] - buf1[i + sw]) >> 1;
                let sx = x + dx, sy = y + dy;
                if (sx < 0) sx = 0; else if (sx >= sw) sx = sw - 1;
                if (sy < 0) sy = 0; else if (sy >= sh) sy = sh - 1;
                const si = (sy * sw + sx) * 4;
                const di = i * 4;
                // pure refraction + subtle crest tint: where the wave crest
                // (height > 0) pulls a faint teal/navy shift from the deep
                // background palette, preserving the exact pixel texture.
                const h = buf1[i];
                if (h > 0) {
                    // very soft teal addition inherited from the original water
                    // sample the source at the displaced location, then nudge toward teal
                    const r = src[si];
                    const g = src[si + 1];
                    const b = src[si + 2];
                    // nudge gently toward deep-ocean teal
                    dst[di]     = r + (12 - (h >> 5)) * 0.08;    // tiny teal trace
                    dst[di + 1] = g - (h >> 6) * 0.12;           // slightly desaturize/teal
                    dst[di + 2] = b - (h >> 5) * 0.10;           // deepen blue
                } else {
                    dst[di]     = src[si];
                    dst[di + 1] = src[si + 1];
                    dst[di + 2] = src[si + 2];
                }
                dst[di + 3] = 255;
            }
        }
        outCtx.putImageData(outData, 0, 0);
        ctx.imageSmoothingEnabled = true;
        ctx.globalCompositeOperation = 'source-over';
        ctx.drawImage(out, 0, 0, sw, sh, 0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
    }

    function anyEnergy() {
        // keep ripple alive until energy is well and truly gone
        if ((frameCount & 15) !== 0) return true;
        let max = 0;
        for (let i = 0; i < buf1.length; i += 7) {
            const v = buf1[i] < 0 ? -buf1[i] : buf1[i];
            if (v > max) max = v;
        }
        return max > 3;
    }

    let rippleRafId = null;

    function startLoop() {
        if (rippleRafId === null && ripplesActive && !document.hidden) {
            rippleRafId = requestAnimationFrame(loop);
        }
    }

    function stopLoop() {
        if (rippleRafId !== null) {
            cancelAnimationFrame(rippleRafId);
            rippleRafId = null;
        }
    }

    function loop() {
        rippleRafId = null;
        if (!ripplesActive || document.hidden) return;
        frameCount++;
        stepSim();
        renderRipples();
        if (!anyEnergy()) {
            ripplesActive = false;
            buf1.fill(0); buf2.fill(0);
            drawClean();   // blend perfectly back into the original image
            return;
        }
        rippleRafId = requestAnimationFrame(loop);
    }

    /* ---------- input: mouse clicks + touch ---------- */
    function pointerRipple(clientX, clientY) {
        addDrop(clientX, clientY, 1400);
    }
    window.addEventListener('pointerdown', function (e) {
        pointerRipple(e.clientX, e.clientY);
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopLoop();
        else startLoop();
    });

    window.addEventListener('resize', resize, { passive: true });
    resize();
})();
