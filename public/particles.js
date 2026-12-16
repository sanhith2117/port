const canvas = document.createElement('canvas');
canvas.id = 'particle-canvas';
canvas.style.position = 'fixed';
canvas.style.top = '0';
canvas.style.left = '0';
canvas.style.width = '100vw';
canvas.style.height = '100vh';
canvas.style.zIndex = '-1';
canvas.style.pointerEvents = 'none';
document.body.prepend(canvas);

const ctx = canvas.getContext('2d');
let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

const mouse = {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
    targetX: window.innerWidth / 2,
    targetY: window.innerHeight / 2
};

window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
}, { passive: true });

window.addEventListener('mousemove', (e) => {
    mouse.targetX = e.clientX;
    mouse.targetY = e.clientY;
}, { passive: true });

const particles = [];
const particleCount = 200;
const blobRadius = 500;

// Generate particles as a completely random, amorphous cloud (no grid, no rigid shape)
for (let i = 0; i < particleCount; i++) {
    // Generate a random point inside a 3D sphere volume
    const u = Math.random();
    const v = Math.random();
    const theta = u * 2.0 * Math.PI;
    const phi = Math.acos(2.0 * v - 1.0);
    
    // Push the vast majority of particles to the outer edges of the sphere, 
    // AND enforce a strict hollow zone directly around the cursor
    const minRadius = 120;
    const r = minRadius + Math.pow(Math.random(), 0.15) * (blobRadius - minRadius);
    
    // The relative offset this particle wants to be from the center
    let targetX = r * Math.sin(phi) * Math.cos(theta);
    let targetY = r * Math.sin(phi) * Math.sin(theta);
    let targetZ = r * Math.cos(phi);

    particles.push({
        targetX: targetX,
        targetY: targetY,
        targetZ: targetZ,
        x: width / 2 + targetX, // Current physical positions
        y: height / 2 + targetY,
        z: targetZ,
        vx: 0,
        vy: 0,
        vz: 0,
        baseRadius: Math.random() * 3.5 + 1.5, // Mixed sizes: ranging from 1.5 to 5.0
        // Reduced bounciness: lower spring tension and lower friction multiplier (higher damping) so they settle faster
        spring: Math.random() * 0.02 + 0.01,
        friction: Math.random() * 0.05 + 0.75,
        // Assign a subtle blended color (Hues 200-240 create a seamless blend of cyans, blues, and soft indigos)
        color: `hsl(${Math.floor(Math.random() * 40) + 200}, 85%, 60%)`
    });
}

let ry = 0;
let rx = 0;
let lastTime = 0;
let particleRafId = null;

function animate(now) {
    particleRafId = null;
    if (document.hidden) return;

    const dt = lastTime ? Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000)) : 1 / 60;
    lastTime = now;
    const dt60 = dt * 60;

    ctx.clearRect(0, 0, width, height);

    // Frame-rate independent smooth mouse easing
    const mouseEase = 1 - Math.pow(1 - 0.015, dt60);
    mouse.x += (mouse.targetX - mouse.x) * mouseEase;
    mouse.y += (mouse.targetY - mouse.y) * mouseEase;

    ry = (mouse.x - width / 2) * 0.001;
    rx = (mouse.y - height / 2) * 0.001;

    const cosX = Math.cos(rx);
    const sinX = Math.sin(rx);
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);

    const time = now * 0.002;

    for (let index = 0; index < particles.length; index++) {
        const p = particles[index];
        const wobbleX = Math.sin(time + index * 0.1) * 5;
        const wobbleY = Math.cos(time + index * 0.1) * 5;
        const wobbleZ = Math.sin(time + index * 0.2) * 5;

        const x1 = (p.targetX + wobbleX) * cosY - (p.targetZ + wobbleZ) * sinY;
        const z1 = (p.targetZ + wobbleZ) * cosY + (p.targetX + wobbleX) * sinY;

        const y2 = (p.targetY + wobbleY) * cosX - z1 * sinX;
        const z2 = z1 * cosX + (p.targetY + wobbleY) * sinX;

        const globalTargetX = mouse.x + x1;
        const globalTargetY = mouse.y + y2;
        const globalTargetZ = z2;

        const dx = globalTargetX - p.x;
        const dy = globalTargetY - p.y;
        const dz = globalTargetZ - p.z;

        p.vx += dx * p.spring * dt60;
        p.vy += dy * p.spring * dt60;
        p.vz += dz * p.spring * dt60;

        const damp = Math.pow(p.friction, dt60);
        p.vx *= damp;
        p.vy *= damp;
        p.vz *= damp;

        p.x += p.vx * dt60;
        p.y += p.vy * dt60;
        p.z += p.vz * dt60;

        const scale = 1000 / (1000 + p.z);

        if (p.z < 0) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.baseRadius * Math.abs(scale), 0, Math.PI * 2);

            const cx = p.x - mouse.x;
            const cy = p.y - mouse.y;
            const distToCursor = Math.sqrt(cx * cx + cy * cy);
            const intensity = Math.min(1, Math.max(0, (distToCursor - 100) / 400));

            ctx.fillStyle = p.color;
            ctx.globalAlpha = intensity;
            ctx.fill();
        }
    }

    ctx.globalAlpha = 1;
    particleRafId = requestAnimationFrame(animate);
}

document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
        if (particleRafId !== null) {
            cancelAnimationFrame(particleRafId);
            particleRafId = null;
        }
        lastTime = 0;
    } else if (particleRafId === null) {
        lastTime = 0;
        particleRafId = requestAnimationFrame(animate);
    }
});

particleRafId = requestAnimationFrame(animate);
