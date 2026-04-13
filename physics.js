export class Particle {
    constructor(x, y, vx, vy, mass, radius, color) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.mass = mass;
        this.radius = radius;
        this.color = color;
    }
}

export function updatePhysics(particles, dt, G, softening) {
    const n = particles.length;
    // Arrays to store accelerations
    const ax = new Float64Array(n);
    const ay = new Float64Array(n);

    // Calculate forces -> accelerations (O(N^2))
    for (let i = 0; i < n; i++) {
        const p1 = particles[i];
        for (let j = i + 1; j < n; j++) {
            const p2 = particles[j];
            
            const dx = p2.x - p1.x;
            const dy = p2.y - p1.y;
            // softening added to denominator to avoid infinite forces and extreme velocity spikes
            const distSq = dx * dx + dy * dy + softening * softening; 
            const dist = Math.sqrt(distSq);
            
            // F = G * m1 * m2 / d^2
            // a = F / m
            const force = (G * p1.mass * p2.mass) / distSq;
            
            const fx = force * (dx / dist);
            const fy = force * (dy / dist);
            
            ax[i] += fx / p1.mass;
            ay[i] += fy / p1.mass;
            
            ax[j] -= fx / p2.mass;
            ay[j] -= fy / p2.mass;
        }
    }

    // Update velocities and positions (Symplectic Euler)
    for (let i = 0; i < n; i++) {
        const p = particles[i];
        
        p.vx += ax[i] * dt;
        p.vy += ay[i] * dt;
        
        p.x += p.vx * dt;
        p.y += p.vy * dt;
    }
}
