document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('grass-canvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    let width, height, docHeight;
    let blades = [];
    
    function resize() {
        width = window.innerWidth;
        height = window.innerHeight;
        // Get total scrollable height of the document
        docHeight = document.documentElement.scrollHeight;
        canvas.width = width;
        canvas.height = height;
        initGrass();
    }
    
    class Blade {
        constructor(x, yOffset, h, w) {
            this.x = x;
            this.yOffset = yOffset; // Base offset from bottom
            this.height = h;
            this.width = w;
            
            // Sway animation properties
            this.swayOffset = Math.random() * Math.PI * 2;
            this.swaySpeed = 0.0005 + Math.random() * 0.001;
            this.stiffness = 0.3 + Math.random() * 0.5;
            
            // Deep, realistic green colors
            const r = 0 + Math.random() * 20;
            const g = 80 + Math.random() * 120;
            const b = 20 + Math.random() * 40;
            this.color = `rgba(${r}, ${g}, ${b}, ${0.3 + Math.random() * 0.4})`;
        }
        
        draw(time, currentDocHeight) {
            const actualY = currentDocHeight + this.yOffset;
            
            const sway = Math.sin(time * this.swaySpeed + this.swayOffset) * this.height * 0.2 * this.stiffness;
            const totalBendX = sway;
            
            let cp1x = this.x + totalBendX * 0.5;
            let cp1y = actualY - this.height * 0.5;
            let endx = this.x + totalBendX;
            let endy = actualY - this.height;
            
            let offsetX = this.width * 0.5;
            let tipOffsetX = this.width * 0.1;
            
            ctx.beginPath();
            ctx.moveTo(this.x - offsetX, actualY);
            ctx.quadraticCurveTo(cp1x - tipOffsetX, cp1y, endx - tipOffsetX, endy);
            ctx.lineTo(endx + tipOffsetX, endy);
            ctx.quadraticCurveTo(cp1x + tipOffsetX, cp1y, this.x + offsetX, actualY);
            ctx.closePath();
            
            ctx.fillStyle = this.color;
            ctx.fill();
        }
    }
    
    function initGrass() {
        blades = [];
        
        // Bottom grass only
        const bottomDensity = Math.floor(width / 6); 
        for(let i = 0; i < bottomDensity; i++) {
            const x = Math.random() * width;
            const yOffset = Math.random() * 10;
            const h = 20 + Math.random() * 60; // Shorter
            const w = 3 + Math.random() * 5;   // Thicker
            blades.push(new Blade(x, yOffset, h, w));
        }
    }
    
    let imagePositions = [];
    function updateVines() {
        const imgElements = document.querySelectorAll('.showcase-img');
        imagePositions = [];
        imgElements.forEach((img, i) => {
            const rect = img.getBoundingClientRect();
            // Alternate slight side offsets so vines emerge from the edges of photos
            const isLeft = (i % 2 === 0);
            const xOffset = isLeft ? rect.width * 0.4 : -rect.width * 0.4;
            
            imagePositions.push({
                x: rect.left + rect.width / 2 + xOffset,
                y: rect.top + window.scrollY + rect.height / 2,
                topY: rect.top + window.scrollY,
                centerX: rect.left + rect.width / 2,
                leftX: rect.left,
                width: rect.width
            });
        });
    }

    function drawVineBranch(points, width, color, time, phaseOffset, amplitude) {
        if (points.length < 2) return;
        
        ctx.beginPath();
        for (let i = 0; i < points.length - 1; i++) {
            const p1 = points[i];
            const p2 = points[i + 1];
            
            // Subtly uneven 3D breathing/moving effect
            const timeOffset1 = Math.sin(time * 0.0005 + i + phaseOffset) * amplitude;
            const timeOffset2 = Math.sin(time * 0.0005 + i + 1 + phaseOffset) * amplitude;
            
            const startX = p1.x + timeOffset1;
            const startY = p1.y;
            const endX = p2.x + timeOffset2;
            const endY = p2.y;
            
            if (i === 0) {
                ctx.moveTo(startX, startY);
            }
            
            // Tangled, organic S-curve that twists based on phaseOffset
            // This causes different vines to cross over each other naturally
            const curveWobble1 = Math.sin(i * 7.3 + phaseOffset) * 60;
            const curveWobble2 = Math.cos(i * 5.1 + phaseOffset) * 60;
            
            const cp1x = startX + curveWobble1;
            const cp1y = startY + (endY - startY) * 0.3;
            
            const cp2x = endX + curveWobble2;
            const cp2y = startY + (endY - startY) * 0.7;
            
            ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, endX, endY);
        }
        
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.stroke();
    }
    
    function drawVines(time) {
        // Vine 1 - Thick core vine
        drawVineBranch(imagePositions, 10, 'rgba(1, 15, 5, 0.5)', time, 0, 15); // shadow
        drawVineBranch(imagePositions, 6, '#053b17', time, 0, 15); // body
        drawVineBranch(imagePositions, 2, '#00cc52', time, 0, 15); // highlight
        
        // Vine 2 - Medium twisting vine
        drawVineBranch(imagePositions, 8, 'rgba(1, 15, 5, 0.5)', time, Math.PI * 0.7, 25);
        drawVineBranch(imagePositions, 4, '#074a1d', time, Math.PI * 0.7, 25);
        drawVineBranch(imagePositions, 1.5, '#00ff66', time, Math.PI * 0.7, 25);
        
        // Vine 3 - Thin wilder vine
        drawVineBranch(imagePositions, 6, 'rgba(1, 15, 5, 0.5)', time, Math.PI * 1.4, 35);
        drawVineBranch(imagePositions, 3, '#045e22', time, Math.PI * 1.4, 35); // body (was almost black)
        drawVineBranch(imagePositions, 1, '#33ff88', time, Math.PI * 1.4, 35); // highlight (was pure white)
    }
    
    window.addEventListener('resize', () => {
        resize();
        updateVines();
    }, { passive: true });
    
    window.addEventListener('load', () => {
        docHeight = document.documentElement.scrollHeight;
        updateVines();
    });

    if (typeof ResizeObserver !== 'undefined') {
        const docObserver = new ResizeObserver(() => {
            docHeight = document.documentElement.scrollHeight;
        });
        docObserver.observe(document.body);
    }
    
    resize();
    updateVines();
    
    let grassRafId = null;

    function animate(time) {
        grassRafId = null;
        if (document.hidden) return;

        ctx.clearRect(0, 0, width, height);
        
        const currentDocHeight = docHeight || document.documentElement.scrollHeight;
        const scrollTop = window.scrollY;
        
        ctx.save();
        ctx.translate(0, -scrollTop);
        
        // Draw vines first so they are behind everything
        drawVines(time);
        
        // Draw grass
        for (let i = 0; i < blades.length; i++) {
            const blade = blades[i];
            const actualY = currentDocHeight + blade.yOffset;
            if (actualY > scrollTop - 200 && actualY - blade.height < scrollTop + height + 200) {
                blade.draw(time, currentDocHeight);
            }
        }
        
        // Draw butterfly standing on top of Data History photo (index 5)
        if (imagePositions.length > 5) {
            const dh = imagePositions[5];
            // Position precisely so the mathematically aligned feet touch exactly the top pixel of the photo
            drawButterfly(dh.leftX + dh.width * 0.85, dh.topY - 5, time);
        }
        
        ctx.restore();
        
        grassRafId = requestAnimationFrame(animate);
    }
    
    function drawButterfly(x, y, time) {
        ctx.save();
        
        // Standing perfectly still on the surface
        ctx.translate(x, y);
        
        // Angle the butterfly so its feet rest naturally on the horizontal edge
        ctx.rotate(Math.PI / 10);
        
        // Extremely slow, gentle wing flap, simulating a resting butterfly opening/closing wings
        // flap goes from -1 to 1
        const flap = Math.sin(time * 0.001); 
        
        const wingColor = 'rgba(0, 255, 120, 0.8)';
        const farWingColor = 'rgba(0, 200, 100, 0.8)'; // slightly darker for depth
        const wingEdge = '#00ff66';
        
        // Function to draw a single wing from the side profile
        function drawWing(skewX, skewY, color) {
            ctx.save();
            // Apply skew matrix to simulate the wing rotating in 3D
            ctx.transform(1, skewY, skewX, 1, 0, 0);
            
            // WING SHAPE
            ctx.beginPath();
            ctx.moveTo(2, -4); // Connects to body
            
            // Forewing leading edge (strong curve up and back)
            ctx.bezierCurveTo(-2, -15, 5, -35, 15, -42);
            
            // Forewing outer edge (scalloped and jagged)
            ctx.lineTo(18, -40);
            ctx.lineTo(22, -42);
            ctx.lineTo(25, -35);
            ctx.lineTo(28, -32);
            
            // Curve down to the middle split between forewing and hindwing
            ctx.bezierCurveTo(30, -25, 30, -15, 24, -10);
            
            // Hindwing outer edge
            ctx.bezierCurveTo(32, -5, 28, 2, 18, 0);
            
            // Hindwing bottom edge with a small swallow-tail
            ctx.lineTo(15, 4); // The tail pointing down
            ctx.lineTo(12, -1); // Back up from the tail
            
            // Curve back to the body base
            ctx.bezierCurveTo(8, -1, 5, -2, 2, -4);
            
            ctx.fillStyle = color;
            ctx.fill();
            
            // VEINS (Realistic internal structure branching from the base)
            ctx.beginPath();
            ctx.moveTo(3, -5); ctx.quadraticCurveTo(8, -20, 15, -42);
            ctx.moveTo(3, -5); ctx.quadraticCurveTo(12, -15, 22, -42);
            ctx.moveTo(3, -5); ctx.quadraticCurveTo(15, -10, 28, -32);
            ctx.moveTo(3, -5); ctx.quadraticCurveTo(12, -5, 24, -10);
            ctx.moveTo(3, -5); ctx.quadraticCurveTo(15, 0, 18, 0);
            ctx.strokeStyle = '#011206'; // Dark, subtle veins
            ctx.lineWidth = 0.5;
            ctx.stroke();

            // WING OUTLINE
            ctx.beginPath();
            ctx.moveTo(2, -4);
            ctx.bezierCurveTo(-2, -15, 5, -35, 15, -42);
            ctx.lineTo(18, -40); ctx.lineTo(22, -42); ctx.lineTo(25, -35); ctx.lineTo(28, -32);
            ctx.bezierCurveTo(30, -25, 30, -15, 24, -10);
            ctx.bezierCurveTo(32, -5, 28, 2, 18, 0);
            ctx.lineTo(15, 4); ctx.lineTo(12, -1);
            ctx.bezierCurveTo(8, -1, 5, -2, 2, -4);
            ctx.strokeStyle = wingEdge;
            ctx.lineWidth = 1;
            ctx.stroke();
            
            // DECORATIVE SPOTS
            // Dark outer spots
            ctx.fillStyle = '#011206';
            ctx.beginPath();
            ctx.arc(15, -38, 1.5, 0, Math.PI*2);
            ctx.arc(20, -35, 1.5, 0, Math.PI*2);
            ctx.arc(24, -28, 1.5, 0, Math.PI*2);
            ctx.arc(24, -18, 1.5, 0, Math.PI*2);
            ctx.arc(22, -6, 1.5, 0, Math.PI*2);
            ctx.fill();
            
            // Tiny neon inner highlight spots
            ctx.fillStyle = '#00ff66';
            ctx.beginPath();
            ctx.arc(12, -35, 0.8, 0, Math.PI*2);
            ctx.arc(17, -32, 0.8, 0, Math.PI*2);
            ctx.arc(21, -25, 0.8, 0, Math.PI*2);
            ctx.fill();
            
            ctx.restore();
        }
        
        // Draw the far wing (only visible when wings open)
        // When flap > 0, wings are opening, far wing pushes backward in perspective
        if (flap > 0) {
            drawWing(flap * 0.4, -flap * 0.1, farWingColor);
        }
        
        // Draw the near wing
        // When opening, the near wing slightly tilts forward and down towards the viewer
        const nearFlap = Math.max(0, flap);
        drawWing(-nearFlap * 0.1, nearFlap * 0.05, wingColor);
        
        // BODY CONSTRUCTION - Drawn LAST so it perfectly overlays the wings
        
        // ABDOMEN (Long back section)
        ctx.beginPath();
        ctx.ellipse(3, -2.5, 6, 2, Math.PI / 10, 0, Math.PI * 2);
        ctx.fillStyle = '#021a0a';
        ctx.fill();
        ctx.strokeStyle = '#00ff66';
        ctx.lineWidth = 0.5;
        ctx.stroke();
        
        // Abdomen Segments (Adds realistic texture)
        ctx.beginPath();
        for (let s = 0; s <= 6; s += 2) {
            ctx.moveTo(s + 1, -4.5 + (s * 0.1));
            ctx.quadraticCurveTo(s + 2, -2.5, s, -0.5 + (s * 0.1));
        }
        ctx.strokeStyle = '#053b17';
        ctx.lineWidth = 0.8;
        ctx.stroke();

        // THORAX (Thicker middle section where wings/legs attach)
        ctx.beginPath();
        ctx.ellipse(-4, -4, 3.5, 3, Math.PI / 6, 0, Math.PI * 2);
        ctx.fillStyle = '#032610'; // Slightly different dark green
        ctx.fill();
        ctx.strokeStyle = '#00ff66';
        ctx.lineWidth = 0.5;
        ctx.stroke();

        // HEAD
        ctx.beginPath();
        ctx.arc(-8, -5.5, 2, 0, Math.PI * 2);
        ctx.fillStyle = '#021a0a';
        ctx.fill();
        ctx.stroke();
        
        // Eye (Bright tiny glowing dot)
        ctx.beginPath();
        ctx.arc(-8.5, -6, 0.5, 0, Math.PI * 2);
        ctx.fillStyle = '#00ff66';
        ctx.fill();
        
        // Proboscis (Curled drinking mouth tube)
        ctx.beginPath();
        ctx.moveTo(-9, -4.5);
        ctx.bezierCurveTo(-11, -3.5, -11, -1.5, -9, -0.5);
        ctx.bezierCurveTo(-8, 0.5, -7, -0.5, -8, -1.5);
        ctx.strokeStyle = '#00cc52';
        ctx.lineWidth = 0.5;
        ctx.stroke();
        
        // Antennae (With classic butterfly clubbed tips)
        ctx.beginPath();
        ctx.moveTo(-9, -6.5);
        ctx.quadraticCurveTo(-12, -13, -16, -11);
        ctx.strokeStyle = '#00ff66';
        ctx.lineWidth = 1;
        ctx.stroke();
        // Clubbed tip
        ctx.beginPath();
        ctx.arc(-16, -11, 1, 0, Math.PI*2);
        ctx.fillStyle = '#00ff66';
        ctx.fill();
        
        // LEGS (Jointed femur/tibia, lengths mathematically calculated so all 3 feet land perfectly flat on the horizontal border after the 18-degree rotation)
        ctx.beginPath();
        // Front leg
        ctx.moveTo(-5, -2); ctx.lineTo(-6, 2); ctx.lineTo(-5, 7);
        // Middle leg
        ctx.moveTo(-2, -2); ctx.lineTo(-2, 2); ctx.lineTo(0, 5.5);
        // Back leg
        ctx.moveTo(1, -2); ctx.lineTo(2, 1); ctx.lineTo(4, 4);
        ctx.strokeStyle = '#00cc52';
        ctx.lineWidth = 0.8;
        ctx.lineJoin = 'round';
        ctx.stroke();
        
        ctx.restore();
    }
    
    // Back to Top Button Logic
    const backToTopBtn = document.getElementById('back-to-top');
    if (backToTopBtn) {
        let btnTicking = false;
        window.addEventListener('scroll', () => {
            if (!btnTicking) {
                btnTicking = true;
                requestAnimationFrame(() => {
                    btnTicking = false;
                    backToTopBtn.classList.toggle('visible', window.scrollY > 300);
                });
            }
        }, { passive: true });
        
        backToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });
    }

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            if (grassRafId !== null) {
                cancelAnimationFrame(grassRafId);
                grassRafId = null;
            }
        } else if (grassRafId === null) {
            grassRafId = requestAnimationFrame(animate);
        }
    });

    grassRafId = requestAnimationFrame(animate);
});
