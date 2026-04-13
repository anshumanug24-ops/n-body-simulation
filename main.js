import { Particle, updatePhysics } from './physics.js';

const canvas = document.getElementById('sim-canvas');
const ctx = canvas.getContext('2d');

let width, height;
let particles = [];

// UI Elements
const particleCountInput = document.getElementById('particle-count');
const countVal = document.getElementById('count-val');
const gravityInput = document.getElementById('gravity-strength');
const gravityVal = document.getElementById('gravity-val');
const softeningInput = document.getElementById('softening');
const softeningVal = document.getElementById('softening-val');
const btnReset = document.getElementById('btn-reset');
const btnGalaxy = document.getElementById('btn-galaxy');

// Simulation settings
let G = parseFloat(gravityInput.value);
let softening = parseFloat(softeningInput.value);
const dt = 1; // Time step per frame

function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}

window.addEventListener('resize', resize);
resize();

function spawnRandom(count) {
    particles = [];
    for (let i = 0; i < count; i++) {
        // Neon colors for premium aesthetic
        const colors = ['#66FCF1', '#45A29E', '#c026d3', '#38bdf8', '#fbbf24'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        
        const mass = Math.random() * 5 + 1;
        const radius = Math.max(1, Math.sqrt(mass)); // Area roughly proportional to mass
        
        particles.push(new Particle(
            Math.random() * width,
            Math.random() * height,
            (Math.random() - 0.5) * 2, // minor initial velocity
            (Math.random() - 0.5) * 2,
            mass,
            radius,
            color
        ));
    }
}

function spawnGalaxy(count) {
    particles = [];
    const centerX = width / 2;
    const centerY = height / 2;
    
    // Supermassive black hole in the center
    particles.push(new Particle(
        centerX, centerY, 0, 0, 2000, 12, '#ffffff'
    ));

    // Outer orbiting stars
    for (let i = 1; i < count; i++) {
        const colors = ['#66FCF1', '#45A29E', '#38bdf8', '#818cf8'];
        const color = colors[Math.floor(Math.random() * colors.length)];
        
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * Math.min(width, height) / 2.2 + 20;
        
        const mass = Math.random() * 2 + 0.1;
        const radius = Math.max(1, Math.sqrt(mass));
        
        // Orbital velocity for roughly circular orbit v = sqrt(GM/r)
        const velocity = Math.sqrt(G * 2000 / dist) * 0.8; 
        
        const vx = -Math.sin(angle) * velocity;
        const vy = Math.cos(angle) * velocity;
        
        particles.push(new Particle(
            centerX + Math.cos(angle) * dist,
            centerY + Math.sin(angle) * dist,
            vx, vy,
            mass, radius, color
        ));
    }
}

// Event Listeners for UI
particleCountInput.addEventListener('input', (e) => {
    countVal.textContent = e.target.value;
});
particleCountInput.addEventListener('change', (e) => {
    spawnRandom(parseInt(e.target.value));
});

gravityInput.addEventListener('input', (e) => {
    G = parseFloat(e.target.value);
    gravityVal.textContent = G.toFixed(1);
});

softeningInput.addEventListener('input', (e) => {
    softening = parseFloat(e.target.value);
    softeningVal.textContent = softening.toFixed(1);
});

btnReset.addEventListener('click', () => {
    spawnRandom(parseInt(particleCountInput.value));
});

btnGalaxy.addEventListener('click', () => {
    spawnGalaxy(parseInt(particleCountInput.value));
});

// Main Animation Loop
function loop() {
    // Fill background with low opacity to create motion trails
    ctx.fillStyle = 'rgba(11, 12, 16, 0.2)'; 
    ctx.fillRect(0, 0, width, height);

    // Perform physics step
    updatePhysics(particles, dt, G, softening);

    // Draw all particles
    for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        
        // Screen wrap-around boundary logic
        if (p.x < 0) p.x += width;
        if (p.x > width) p.x -= width;
        if (p.y < 0) p.y += height;
        if (p.y > height) p.y -= height;
        
        ctx.beginPath();
        
        // Optional glowing shadow effect
        ctx.shadowBlur = Math.min(10, p.radius * 2);
        ctx.shadowColor = p.color;
        ctx.fillStyle = p.color;
        
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
        
        // Reset shadow to avoid massive penalty globally and bleed
        ctx.shadowBlur = 0;
    }

    requestAnimationFrame(loop);
}

// Start simulation
spawnRandom(parseInt(particleCountInput.value));
loop();
