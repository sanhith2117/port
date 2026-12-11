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
});

window.addEventListener('mousemove', (e) => {
    mouse.targetX = e.clientX;
    mouse.targetY = e.clientY;
});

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

function animate() {
    ctx.clearRect(0, 0, width, height);
    
    // Smoothly ease the current mouse position towards the target position
    // Lower multiplier heavily increases the sluggish 'drag' effect
    mouse.x += (mouse.targetX - mouse.x) * 0.015;
    mouse.y += (mouse.targetY - mouse.y) * 0.015;

    // Map the tilt of the cloud directly to the smoothed mouse position
    ry = (mouse.x - width / 2) * 0.001;
    rx = (mouse.y - height / 2) * 0.001;

    const cosX = Math.cos(rx);
    const sinX = Math.sin(rx);
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);

    let time = Date.now() * 0.002;

    particles.forEach((p, index) => {
        // Add a tiny, unique sine-wave bounce so they never completely freeze
        let wobbleX = Math.sin(time + index * 0.1) * 5;
        let wobbleY = Math.cos(time + index * 0.1) * 5;
        let wobbleZ = Math.sin(time + index * 0.2) * 5;

        // Rotate the particle's wobbling target offset in 3D space
        let x1 = (p.targetX + wobbleX) * cosY - (p.targetZ + wobbleZ) * sinY;
        let z1 = (p.targetZ + wobbleZ) * cosY + (p.targetX + wobbleX) * sinY;
        
        let y2 = (p.targetY + wobbleY) * cosX - z1 * sinX;
        let z2 = z1 * cosX + (p.targetY + wobbleY) * sinX;

        // The absolute target point on screen for this specific particle
        let globalTargetX = mouse.x + x1;
        let globalTargetY = mouse.y + y2;
        let globalTargetZ = z2;

        // Apply independent spring physics to pull the particle towards its target
        // This makes the entire cloud stretch and bounce organically without holding a strict shape!
        let dx = globalTargetX - p.x;
        let dy = globalTargetY - p.y;
        let dz = globalTargetZ - p.z;
        
        p.vx += dx * p.spring;
        p.vy += dy * p.spring;
        p.vz += dz * p.spring;
        
        p.vx *= p.friction;
        p.vy *= p.friction;
        p.vz *= p.friction;
        
        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;

        // 3D Projection scale based on the particle's physical Z position
        let scale = 1000 / (1000 + p.z);

        // Only draw foreground particles (closer to the camera, meaning p.z < 0)
        // This completely removes the lighter, faded 'background' particles
        if (p.z < 0) {
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.baseRadius * Math.abs(scale), 0, Math.PI * 2);
            
            // Calculate physical 2D distance from smoothed cursor to fade them out when close
            let distToCursor = Math.sqrt(Math.pow(p.x - mouse.x, 2) + Math.pow(p.y - mouse.y, 2));
            // Fades completely to 0 opacity when within 100px of the cursor, ramps to full at 500px away
            let intensity = Math.min(1, Math.max(0, (distToCursor - 100) / 400));
            
            ctx.fillStyle = p.color; // Use the subtly blended color assigned to this particle
            ctx.globalAlpha = intensity;
            ctx.fill();
        }
    });

    requestAnimationFrame(animate);
}

animate();
