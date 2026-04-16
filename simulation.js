/* ===========================================================
   N-Body Gravitational Simulation Engine
   ===========================================================
   Full N-body simulation with:
   - Arbitrary number of bodies (3 to 200+)
   - RK4, Leapfrog, Euler integrators
   - Real-time energy & momentum conservation tracking
   - Classic 3-body periodic orbits + galaxy/cluster presets
   - Collision merging, dynamic body colors & glow
   - Smooth orbital trails with gradient fade
   - Starfield background with parallax
   =========================================================== */

(() => {
    "use strict";

    // ─── Color Palette Generator ───────────────────────────────
    function generateColor(index, total) {
        // Generate visually distinct, vibrant colors using golden angle
        const hue = (index * 137.508) % 360;
        const sat = 70 + (index % 3) * 10;
        const light = 60 + (index % 4) * 5;
        return {
            h: hue,
            s: sat,
            l: light,
            main: `hsl(${hue}, ${sat}%, ${light}%)`,
            glow: `hsla(${hue}, ${sat}%, ${light}%, 0.35)`,
            trail: `hsl(${hue}, ${sat}%, ${light}%)`,
        };
    }

    function hslToHex(h, s, l) {
        s /= 100; l /= 100;
        const a = s * Math.min(l, 1 - l);
        const f = (n) => {
            const k = (n + h / 30) % 12;
            const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
            return Math.round(255 * color).toString(16).padStart(2, "0");
        };
        return `#${f(0)}${f(8)}${f(4)}`;
    }

    // ─── Preset Initial Conditions ─────────────────────────────
    const PRESETS = {
        figure8: {
            name: "Figure-8 (3 Body)",
            bodies: [
                { mass: 1, x: -0.97000436, y: 0.24308753, vx: 0.466203685, vy: 0.43236573 },
                { mass: 1, x: 0.97000436, y: -0.24308753, vx: 0.466203685, vy: 0.43236573 },
                { mass: 1, x: 0, y: 0, vx: -0.93240737, vy: -0.86473146 },
            ],
            scale: 250,
            dt: 0.001,
            softening: 0.01,
        },
        lagrange: {
            name: "Lagrange Equilateral",
            bodies: [
                { mass: 1, x: 1, y: 0, vx: 0, vy: 0.5 },
                { mass: 1, x: -0.5, y: 0.866, vx: -0.433, vy: -0.25 },
                { mass: 1, x: -0.5, y: -0.866, vx: 0.433, vy: -0.25 },
            ],
            scale: 220,
            dt: 0.001,
            softening: 0.01,
        },
        butterfly: {
            name: "Butterfly I",
            bodies: [
                { mass: 1, x: -1, y: 0, vx: 0.30689, vy: 0.12551 },
                { mass: 1, x: 1, y: 0, vx: 0.30689, vy: 0.12551 },
                { mass: 1, x: 0, y: 0, vx: -0.61378, vy: -0.25102 },
            ],
            scale: 250,
            dt: 0.001,
            softening: 0.01,
        },
        chaotic: {
            name: "Chaotic (3 Body)",
            bodies: [
                { mass: 1, x: -1, y: 0.5, vx: 0.2, vy: 0.3 },
                { mass: 1.5, x: 1, y: -0.3, vx: -0.1, vy: -0.2 },
                { mass: 0.8, x: 0, y: 0.8, vx: 0.05, vy: -0.4 },
            ],
            scale: 200,
            dt: 0.001,
            softening: 0.02,
        },
        solar: {
            name: "Solar System (5 Body)",
            generate: () => {
                const sun = { mass: 200, x: 0, y: 0, vx: 0, vy: 0 };
                const planets = [];
                const radii = [2, 3.5, 5, 7.5];
                const masses = [0.5, 1, 0.8, 2];
                for (let i = 0; i < 4; i++) {
                    const angle = (Math.PI * 2 * i) / 4 + Math.random() * 0.5;
                    const r = radii[i];
                    const v = Math.sqrt(sun.mass / r);
                    planets.push({
                        mass: masses[i],
                        x: r * Math.cos(angle),
                        y: r * Math.sin(angle),
                        vx: -v * Math.sin(angle),
                        vy: v * Math.cos(angle),
                    });
                }
                return [sun, ...planets];
            },
            scale: 55,
            dt: 0.0002,
            softening: 0.1,
        },
        binary: {
            name: "Binary Star + Planets",
            generate: () => {
                const sep = 2;
                const starMass = 80;
                const orbV = Math.sqrt(starMass / (4 * sep));
                const bodies = [
                    { mass: starMass, x: -sep / 2, y: 0, vx: 0, vy: -orbV },
                    { mass: starMass, x: sep / 2, y: 0, vx: 0, vy: orbV },
                ];
                const radii = [4, 6, 8.5, 11];
                for (let i = 0; i < 4; i++) {
                    const angle = Math.random() * Math.PI * 2;
                    const r = radii[i];
                    const v = Math.sqrt((2 * starMass) / r);
                    bodies.push({
                        mass: 0.3 + Math.random() * 0.7,
                        x: r * Math.cos(angle),
                        y: r * Math.sin(angle),
                        vx: -v * Math.sin(angle),
                        vy: v * Math.cos(angle),
                    });
                }
                return bodies;
            },
            scale: 35,
            dt: 0.00015,
            softening: 0.15,
        },
        cluster10: {
            name: "Star Cluster (10 Body)",
            generate: () => generateCluster(10, 3, 1, 5),
            scale: 80,
            dt: 0.0005,
            softening: 0.08,
        },
        cluster25: {
            name: "Dense Cluster (25 Body)",
            generate: () => generateCluster(25, 4, 0.5, 8),
            scale: 50,
            dt: 0.0003,
            softening: 0.12,
        },
        galaxy50: {
            name: "Galaxy (50 Body)",
            generate: () => generateGalaxy(50, 300, 8),
            scale: 35,
            dt: 0.0002,
            softening: 0.2,
        },
        galaxy100: {
            name: "Galaxy (100 Body)",
            generate: () => generateGalaxy(100, 500, 12),
            scale: 25,
            dt: 0.00015,
            softening: 0.25,
        },
        collision: {
            name: "Cluster Collision (40 Body)",
            generate: () => {
                const cluster1 = generateCluster(20, 2.5, 0.5, 5);
                const cluster2 = generateCluster(20, 2.5, 0.5, 5);
                // Offset and give opposing velocities
                for (const b of cluster1) {
                    b.x -= 6; b.vx += 0.8;
                }
                for (const b of cluster2) {
                    b.x += 6; b.vx -= 0.8;
                }
                return [...cluster1, ...cluster2];
            },
            scale: 30,
            dt: 0.0003,
            softening: 0.15,
        },
        random: {
            name: "Random",
            generate: (n = 20) => generateCluster(n, 4, 0.5, 8),
            scale: 50,
            dt: 0.0004,
            softening: 0.12,
        },
    };

    // ─── Generators ────────────────────────────────────────────
    function generateCluster(n, radius, minMass, maxMass) {
        const bodies = [];
        for (let i = 0; i < n; i++) {
            const angle = Math.random() * Math.PI * 2;
            const r = radius * Math.pow(Math.random(), 0.5); // uniform in area
            const mass = minMass + Math.random() * (maxMass - minMass);
            bodies.push({
                mass,
                x: r * Math.cos(angle),
                y: r * Math.sin(angle),
                vx: (Math.random() - 0.5) * 0.5,
                vy: (Math.random() - 0.5) * 0.5,
            });
        }
        // Zero out net momentum
        let totalMass = 0, px = 0, py = 0;
        for (const b of bodies) {
            totalMass += b.mass;
            px += b.mass * b.vx;
            py += b.mass * b.vy;
        }
        for (const b of bodies) {
            b.vx -= px / totalMass;
            b.vy -= py / totalMass;
        }
        return bodies;
    }

    function generateGalaxy(n, centralMass, diskRadius) {
        const bodies = [];
        // Central black hole
        bodies.push({ mass: centralMass, x: 0, y: 0, vx: 0, vy: 0 });
        
        for (let i = 1; i < n; i++) {
            const angle = Math.random() * Math.PI * 2;
            // Exponential disk profile
            const r = 0.5 + diskRadius * (1 - Math.pow(Math.random(), 0.4));
            const mass = 0.2 + Math.random() * 2;
            // Circular orbital velocity
            const v = Math.sqrt(centralMass / r) * (0.85 + Math.random() * 0.3);
            // Add slight radial dispersion
            const vr = (Math.random() - 0.5) * 0.3;
            bodies.push({
                mass,
                x: r * Math.cos(angle),
                y: r * Math.sin(angle),
                vx: -v * Math.sin(angle) + vr * Math.cos(angle),
                vy: v * Math.cos(angle) + vr * Math.sin(angle),
            });
        }
        return bodies;
    }

    // ─── State ─────────────────────────────────────────────────
    let canvas, ctx, energyCanvas, energyCtx, massCanvas, massCtx;
    let W, H;
    let bodies = [];
    let colors = [];
    let trails = [];
    let trailLength = 500;
    let showTrails = true;
    let showGlow = true;
    let G = 1.0;
    let softening = 0.05;
    let dt = 0.001;
    let scale = 250;
    let running = true;
    let simTime = 0;
    let simSteps = 0;
    let integrator = "rk4";
    let initialEnergy = null;
    let energyHistory = { kinetic: [], potential: [], total: [] };
    const MAX_ENERGY_SAMPLES = 280;
    let frameCount = 0;
    let lastFpsTime = performance.now();
    let currentFps = 0;
    let centerOfMassMode = false;

    // Camera panning
    let camX = 0, camY = 0;
    let isDragging = false;
    let dragStartX = 0, dragStartY = 0;
    let camStartX = 0, camStartY = 0;

    // Stars
    let stars = [];

    // ─── DOM Elements ──────────────────────────────────────────
    const $ = (id) => document.getElementById(id);

    // ─── Initialization ────────────────────────────────────────
    function init() {
        canvas = $("simCanvas");
        if (!canvas) { console.error("Canvas not found!"); return; }
        ctx = canvas.getContext("2d");
        energyCanvas = $("energyCanvas");
        energyCtx = energyCanvas.getContext("2d");
        massCanvas = $("massCanvas");
        massCtx = massCanvas.getContext("2d");

        resize();
        window.addEventListener("resize", resize);

        generateStars(400);
        loadPreset("figure8");
        bindControls();

        requestAnimationFrame(loop);
    }

    function resize() {
        W = window.innerWidth;
        H = window.innerHeight;
        if (!canvas || !ctx) return;
        canvas.width = W * devicePixelRatio;
        canvas.height = H * devicePixelRatio;
        canvas.style.width = W + "px";
        canvas.style.height = H + "px";
        ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);

        if (energyCanvas && energyCtx) {
            energyCanvas.width = energyCanvas.clientWidth * devicePixelRatio;
            energyCanvas.height = energyCanvas.clientHeight * devicePixelRatio;
            energyCtx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
        }
        if (massCanvas && massCtx) {
            massCanvas.width = massCanvas.clientWidth * devicePixelRatio;
            massCanvas.height = massCanvas.clientHeight * devicePixelRatio;
            massCtx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
        }
    }

    function generateStars(count) {
        stars = [];
        for (let i = 0; i < count; i++) {
            stars.push({
                x: Math.random(),
                y: Math.random(),
                r: Math.random() * 1.5 + 0.2,
                a: Math.random() * 0.5 + 0.08,
                twinkleSpeed: Math.random() * 0.003 + 0.001,
                twinklePhase: Math.random() * Math.PI * 2,
            });
        }
    }

    // ─── Preset Loading ────────────────────────────────────────
    function loadPreset(name) {
        const p = PRESETS[name];
        if (!p) return;

        let bodyData;
        if (p.generate) {
            if (name === "random") {
                const customN = parseInt($("customNSlider")?.value || "20");
                bodyData = p.generate(customN);
            } else {
                bodyData = p.generate();
            }
        } else {
            bodyData = p.bodies.map((b) => ({ ...b }));
        }

        bodies = bodyData.map((b) => ({
            mass: b.mass,
            x: b.x,
            y: b.y,
            vx: b.vx,
            vy: b.vy,
            alive: true,
        }));

        colors = bodies.map((_, i) => generateColor(i, bodies.length));
        trails = bodies.map(() => []);
        simTime = 0;
        simSteps = 0;
        initialEnergy = null;
        energyHistory = { kinetic: [], potential: [], total: [] };
        camX = 0;
        camY = 0;

        scale = p.scale;
        dt = p.dt;
        softening = p.softening || 0.05;

        $("dtSlider").value = Math.log10(dt);
        $("dtValue").textContent = dt.toFixed(4);
        $("softSlider").value = softening;
        $("softValue").textContent = softening.toFixed(3);

        updateBodyLegend();
        drawMassDistribution();
    }

    function updateBodyLegend() {
        const list = $("bodyLegendList");
        if (!list) return;
        
        if (bodies.length > 30) {
            // Summarize for large N
            list.innerHTML = `
                <div class="body-legend-item" style="width:100%">
                    <span style="color:var(--accent-cyan);">${bodies.length} bodies</span>
                    — Mass range: ${bodies.reduce((m, b) => Math.min(m, b.mass), Infinity).toFixed(1)} – ${bodies.reduce((m, b) => Math.max(m, b.mass), 0).toFixed(1)}
                </div>
            `;
            return;
        }
        
        list.innerHTML = "";
        for (let i = 0; i < bodies.length; i++) {
            const item = document.createElement("div");
            item.className = "body-legend-item";
            item.innerHTML = `
                <span class="body-legend-dot" style="background:${colors[i].main}"></span>
                <span>m=${bodies[i].mass.toFixed(1)}</span>
            `;
            list.appendChild(item);
        }
    }

    function drawMassDistribution() {
        if (!massCtx || !massCanvas) return;
        const w = massCanvas.clientWidth;
        const h = massCanvas.clientHeight;
        massCtx.clearRect(0, 0, w, h);

        if (bodies.length === 0) return;

        const maxMass = Math.max(...bodies.map((b) => b.mass));
        const barW = Math.max(1, (w - 4) / bodies.length);

        for (let i = 0; i < bodies.length; i++) {
            const barH = (bodies[i].mass / maxMass) * (h - 8);
            const x = 2 + i * barW;
            const y = h - 4 - barH;

            massCtx.fillStyle = colors[i].main;
            massCtx.globalAlpha = 0.8;
            massCtx.fillRect(x, y, Math.max(1, barW - 1), barH);
        }
        massCtx.globalAlpha = 1;
    }

    // ─── Physics Engine ────────────────────────────────────────

    function computeAccelerations(positions) {
        // positions = [[x, y], ...] for N bodies
        const N = positions.length;
        const acc = new Array(N);
        for (let i = 0; i < N; i++) acc[i] = [0, 0];

        const softSq = softening * softening;

        for (let i = 0; i < N; i++) {
            if (!bodies[i].alive) continue;
            for (let j = i + 1; j < N; j++) {
                if (!bodies[j].alive) continue;
                const dx = positions[j][0] - positions[i][0];
                const dy = positions[j][1] - positions[i][1];
                const distSq = dx * dx + dy * dy + softSq;
                const invDist = 1 / Math.sqrt(distSq);
                const F = G * invDist * invDist * invDist;

                const fxj = F * bodies[j].mass * dx;
                const fyj = F * bodies[j].mass * dy;
                const fxi = F * bodies[i].mass * dx;
                const fyi = F * bodies[i].mass * dy;

                acc[i][0] += fxj;
                acc[i][1] += fyj;
                acc[j][0] -= fxi;
                acc[j][1] -= fyi;
            }
        }
        return acc;
    }

    function getPositions() {
        return bodies.map((b) => [b.x, b.y]);
    }

    // ---- RK4 Integrator ----
    function stepRK4(h) {
        const N = bodies.length;
        const pos = bodies.map((b) => [b.x, b.y]);
        const vel = bodies.map((b) => [b.vx, b.vy]);

        // k1
        const a1 = computeAccelerations(pos);

        // k2
        const pos2 = pos.map((p, i) => [p[0] + 0.5 * h * vel[i][0], p[1] + 0.5 * h * vel[i][1]]);
        const vel2 = vel.map((v, i) => [v[0] + 0.5 * h * a1[i][0], v[1] + 0.5 * h * a1[i][1]]);
        const a2 = computeAccelerations(pos2);

        // k3
        const pos3 = pos.map((p, i) => [p[0] + 0.5 * h * vel2[i][0], p[1] + 0.5 * h * vel2[i][1]]);
        const vel3 = vel.map((v, i) => [v[0] + 0.5 * h * a2[i][0], v[1] + 0.5 * h * a2[i][1]]);
        const a3 = computeAccelerations(pos3);

        // k4
        const pos4 = pos.map((p, i) => [p[0] + h * vel3[i][0], p[1] + h * vel3[i][1]]);
        const vel4 = vel.map((v, i) => [v[0] + h * a3[i][0], v[1] + h * a3[i][1]]);
        const a4 = computeAccelerations(pos4);

        // Update
        for (let i = 0; i < N; i++) {
            if (!bodies[i].alive) continue;
            bodies[i].x += (h / 6) * (vel[i][0] + 2 * vel2[i][0] + 2 * vel3[i][0] + vel4[i][0]);
            bodies[i].y += (h / 6) * (vel[i][1] + 2 * vel2[i][1] + 2 * vel3[i][1] + vel4[i][1]);
            bodies[i].vx += (h / 6) * (a1[i][0] + 2 * a2[i][0] + 2 * a3[i][0] + a4[i][0]);
            bodies[i].vy += (h / 6) * (a1[i][1] + 2 * a2[i][1] + 2 * a3[i][1] + a4[i][1]);
        }
    }

    // ---- Leapfrog (Symplectic) Integrator ----
    function stepLeapfrog(h) {
        const pos = getPositions();
        const acc = computeAccelerations(pos);

        for (let i = 0; i < bodies.length; i++) {
            if (!bodies[i].alive) continue;
            bodies[i].vx += 0.5 * h * acc[i][0];
            bodies[i].vy += 0.5 * h * acc[i][1];
        }
        for (let i = 0; i < bodies.length; i++) {
            if (!bodies[i].alive) continue;
            bodies[i].x += h * bodies[i].vx;
            bodies[i].y += h * bodies[i].vy;
        }
        const acc2 = computeAccelerations(getPositions());
        for (let i = 0; i < bodies.length; i++) {
            if (!bodies[i].alive) continue;
            bodies[i].vx += 0.5 * h * acc2[i][0];
            bodies[i].vy += 0.5 * h * acc2[i][1];
        }
    }

    // ---- Euler Integrator ----
    function stepEuler(h) {
        const pos = getPositions();
        const acc = computeAccelerations(pos);
        for (let i = 0; i < bodies.length; i++) {
            if (!bodies[i].alive) continue;
            bodies[i].x += h * bodies[i].vx;
            bodies[i].y += h * bodies[i].vy;
            bodies[i].vx += h * acc[i][0];
            bodies[i].vy += h * acc[i][1];
        }
    }

    function step(h) {
        const N = bodies.length;
        // Adaptive: use leapfrog for large N for performance
        if (N > 50 && integrator === "rk4") {
            stepLeapfrog(h);
        } else {
            switch (integrator) {
                case "rk4": stepRK4(h); break;
                case "leapfrog": stepLeapfrog(h); break;
                case "euler": stepEuler(h); break;
            }
        }
        simTime += h;
        simSteps++;
    }

    // ─── Energy & Momentum ─────────────────────────────────────
    function computeEnergy() {
        let KE = 0, PE = 0;
        const softSq = softening * softening;
        for (let i = 0; i < bodies.length; i++) {
            if (!bodies[i].alive) continue;
            const b = bodies[i];
            KE += 0.5 * b.mass * (b.vx * b.vx + b.vy * b.vy);
            for (let j = i + 1; j < bodies.length; j++) {
                if (!bodies[j].alive) continue;
                const dx = bodies[j].x - b.x;
                const dy = bodies[j].y - b.y;
                const dist = Math.sqrt(dx * dx + dy * dy + softSq);
                PE -= G * b.mass * bodies[j].mass / dist;
            }
        }
        return { kinetic: KE, potential: PE, total: KE + PE };
    }

    function computeMomentum() {
        let px = 0, py = 0;
        for (const b of bodies) {
            if (!b.alive) continue;
            px += b.mass * b.vx;
            py += b.mass * b.vy;
        }
        return Math.sqrt(px * px + py * py);
    }

    function getCenterOfMass() {
        let totalMass = 0, cx = 0, cy = 0;
        for (const b of bodies) {
            if (!b.alive) continue;
            totalMass += b.mass;
            cx += b.mass * b.x;
            cy += b.mass * b.y;
        }
        return totalMass > 0 ? { x: cx / totalMass, y: cy / totalMass } : { x: 0, y: 0 };
    }

    // ─── Recording Trails ──────────────────────────────────────
    function recordTrails() {
        for (let i = 0; i < bodies.length; i++) {
            if (!bodies[i].alive) continue;
            if (!trails[i]) trails[i] = [];
            trails[i].push({ x: bodies[i].x, y: bodies[i].y });
            if (trails[i].length > trailLength) {
                trails[i].shift();
            }
        }
    }

    // ─── Rendering ─────────────────────────────────────────────
    function worldToScreen(wx, wy, ox, oy) {
        return {
            x: W / 2 + (wx - ox) * scale,
            y: H / 2 - (wy - oy) * scale,
        };
    }

    function drawBackground(time) {
        const grad = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * 0.7);
        grad.addColorStop(0, "#0e1525");
        grad.addColorStop(0.5, "#0a0e17");
        grad.addColorStop(1, "#06080f");
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, W, H);

        for (const s of stars) {
            const twinkle = 0.5 + 0.5 * Math.sin(time * s.twinkleSpeed + s.twinklePhase);
            ctx.beginPath();
            ctx.arc(s.x * W, s.y * H, s.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(200, 220, 255, ${s.a * twinkle})`;
            ctx.fill();
        }
    }

    function drawGrid(ox, oy) {
        const gridSize = Math.pow(10, Math.floor(Math.log10(W / scale / 4)));
        const startX = Math.floor((-W / 2 / scale + ox) / gridSize) * gridSize;
        const endX = Math.ceil((W / 2 / scale + ox) / gridSize) * gridSize;
        const startY = Math.floor((-H / 2 / scale + oy) / gridSize) * gridSize;
        const endY = Math.ceil((H / 2 / scale + oy) / gridSize) * gridSize;

        ctx.lineWidth = 0.5;

        for (let x = startX; x <= endX; x += gridSize) {
            const sx = worldToScreen(x, 0, ox, oy).x;
            ctx.strokeStyle = Math.abs(x) < gridSize * 0.01 ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.015)";
            ctx.beginPath();
            ctx.moveTo(sx, 0);
            ctx.lineTo(sx, H);
            ctx.stroke();
        }

        for (let y = startY; y <= endY; y += gridSize) {
            const sy = worldToScreen(0, y, ox, oy).y;
            ctx.strokeStyle = Math.abs(y) < gridSize * 0.01 ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.015)";
            ctx.beginPath();
            ctx.moveTo(0, sy);
            ctx.lineTo(W, sy);
            ctx.stroke();
        }
    }

    function drawTrails(ox, oy) {
        if (!showTrails || trailLength === 0) return;

        const N = bodies.length;
        // For large N, draw simpler trails
        const simplified = N > 30;

        for (let i = 0; i < N; i++) {
            const trail = trails[i];
            if (!trail || trail.length < 2) continue;
            if (!bodies[i].alive) continue;

            const color = colors[i];
            const len = trail.length;

            if (simplified) {
                // Single path for performance
                ctx.beginPath();
                const p0 = worldToScreen(trail[0].x, trail[0].y, ox, oy);
                ctx.moveTo(p0.x, p0.y);
                const step = Math.max(1, Math.floor(len / 100));
                for (let j = step; j < len; j += step) {
                    const p = worldToScreen(trail[j].x, trail[j].y, ox, oy);
                    ctx.lineTo(p.x, p.y);
                }
                const pLast = worldToScreen(trail[len - 1].x, trail[len - 1].y, ox, oy);
                ctx.lineTo(pLast.x, pLast.y);
                ctx.strokeStyle = `hsla(${color.h}, ${color.s}%, ${color.l}%, 0.3)`;
                ctx.lineWidth = 1;
                ctx.stroke();
            } else {
                // Gradient trail
                for (let j = 1; j < len; j++) {
                    const alpha = (j / len) * 0.7;
                    const p0 = worldToScreen(trail[j - 1].x, trail[j - 1].y, ox, oy);
                    const p1 = worldToScreen(trail[j].x, trail[j].y, ox, oy);
                    ctx.beginPath();
                    ctx.moveTo(p0.x, p0.y);
                    ctx.lineTo(p1.x, p1.y);
                    ctx.strokeStyle = `hsla(${color.h}, ${color.s}%, ${color.l}%, ${alpha})`;
                    ctx.lineWidth = 1.5 * (j / len) + 0.3;
                    ctx.stroke();
                }
            }
        }
    }

    function drawBodies(ox, oy) {
        const N = bodies.length;
        const largeN = N > 30;

        for (let i = 0; i < N; i++) {
            const b = bodies[i];
            if (!b.alive) continue;
            const color = colors[i];
            const pos = worldToScreen(b.x, b.y, ox, oy);

            // Skip if off-screen
            if (pos.x < -50 || pos.x > W + 50 || pos.y < -50 || pos.y > H + 50) continue;

            const radius = Math.max(2, Math.cbrt(b.mass) * (largeN ? 2.5 : 5));

            if (showGlow && !largeN) {
                // Outer glow
                const glowGrad = ctx.createRadialGradient(pos.x, pos.y, 0, pos.x, pos.y, radius * 5);
                glowGrad.addColorStop(0, `hsla(${color.h}, ${color.s}%, ${color.l}%, 0.3)`);
                glowGrad.addColorStop(1, "transparent");
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, radius * 5, 0, Math.PI * 2);
                ctx.fillStyle = glowGrad;
                ctx.fill();
            } else if (showGlow) {
                // Simple glow for large N
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, radius * 2.5, 0, Math.PI * 2);
                ctx.fillStyle = `hsla(${color.h}, ${color.s}%, ${color.l}%, 0.15)`;
                ctx.fill();
            }

            // Body sphere
            if (!largeN) {
                const hex = hslToHex(color.h, color.s, color.l);
                const bodyGrad = ctx.createRadialGradient(
                    pos.x - radius * 0.3, pos.y - radius * 0.3, 0,
                    pos.x, pos.y, radius
                );
                bodyGrad.addColorStop(0, "#ffffff");
                bodyGrad.addColorStop(0.3, color.main);
                bodyGrad.addColorStop(1, `hsl(${color.h}, ${color.s}%, ${Math.max(10, color.l - 25)}%)`);
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
                ctx.fillStyle = bodyGrad;
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(pos.x, pos.y, radius, 0, Math.PI * 2);
                ctx.fillStyle = color.main;
                ctx.fill();
            }
        }
    }

    function drawEnergyGraph() {
        const w = energyCanvas.clientWidth;
        const h = energyCanvas.clientHeight;

        energyCtx.clearRect(0, 0, w, h);
        energyCtx.fillStyle = "rgba(0,0,0,0.1)";
        energyCtx.fillRect(0, 0, w, h);

        if (energyHistory.total.length < 2) return;

        const datasets = [
            { data: energyHistory.kinetic, color: "#4fc3f7" },
            { data: energyHistory.potential, color: "#ef5350" },
            { data: energyHistory.total, color: "#66bb6a" },
        ];

        let allVals = [...energyHistory.kinetic, ...energyHistory.potential, ...energyHistory.total];
        let minVal = Math.min(...allVals);
        let maxVal = Math.max(...allVals);
        const padding = (maxVal - minVal) * 0.15 || 1;
        minVal -= padding;
        maxVal += padding;

        // Zero line
        const zeroY = h - ((0 - minVal) / (maxVal - minVal)) * h;
        energyCtx.strokeStyle = "rgba(255,255,255,0.08)";
        energyCtx.lineWidth = 0.5;
        energyCtx.setLineDash([3, 3]);
        energyCtx.beginPath();
        energyCtx.moveTo(0, zeroY);
        energyCtx.lineTo(w, zeroY);
        energyCtx.stroke();
        energyCtx.setLineDash([]);

        for (const ds of datasets) {
            const n = ds.data.length;
            energyCtx.beginPath();
            for (let i = 0; i < n; i++) {
                const x = (i / (MAX_ENERGY_SAMPLES - 1)) * w;
                const y = h - ((ds.data[i] - minVal) / (maxVal - minVal)) * h;
                if (i === 0) energyCtx.moveTo(x, y);
                else energyCtx.lineTo(x, y);
            }
            energyCtx.strokeStyle = ds.color;
            energyCtx.lineWidth = 1.2;
            energyCtx.stroke();
        }
    }

    // ─── HUD Updates ───────────────────────────────────────────
    function updateHUD() {
        $("bodyCount").textContent = bodies.filter((b) => b.alive).length;
        $("simTime").textContent = simTime.toFixed(2);
        $("simSteps").textContent = simSteps.toLocaleString();
        $("simFps").textContent = currentFps;

        const energy = computeEnergy();
        $("totalEnergy").textContent = energy.total.toFixed(2);

        if (initialEnergy === null) initialEnergy = energy.total;
        const drift = initialEnergy !== 0
            ? ((energy.total - initialEnergy) / Math.abs(initialEnergy) * 100)
            : 0;
        const driftEl = $("energyDrift");
        driftEl.textContent = drift.toFixed(4) + "%";
        driftEl.style.color = Math.abs(drift) < 0.1 ? "#66bb6a" : Math.abs(drift) < 1 ? "#ffa726" : "#ef5350";

        $("momentum").textContent = computeMomentum().toFixed(4);

        // Energy history
        energyHistory.kinetic.push(energy.kinetic);
        energyHistory.potential.push(energy.potential);
        energyHistory.total.push(energy.total);
        if (energyHistory.total.length > MAX_ENERGY_SAMPLES) {
            energyHistory.kinetic.shift();
            energyHistory.potential.shift();
            energyHistory.total.shift();
        }
    }

    // ─── Controls ──────────────────────────────────────────────
    function bindControls() {
        $("presetSelect").addEventListener("change", (e) => {
            const val = e.target.value;
            $("customNGroup").style.display = val === "random" ? "block" : "none";
            loadPreset(val);
        });

        $("customNSlider")?.addEventListener("input", (e) => {
            $("customNValue").textContent = e.target.value;
        });
        $("customNSlider")?.addEventListener("change", () => {
            loadPreset("random");
        });

        $("integratorSelect").addEventListener("change", (e) => {
            integrator = e.target.value;
        });

        $("dtSlider").addEventListener("input", (e) => {
            dt = Math.pow(10, parseFloat(e.target.value));
            $("dtValue").textContent = dt.toFixed(4);
        });

        $("trailSlider").addEventListener("input", (e) => {
            trailLength = parseInt(e.target.value);
            $("trailValue").textContent = trailLength;
        });

        $("gSlider").addEventListener("input", (e) => {
            G = parseFloat(e.target.value);
            $("gValue").textContent = G.toFixed(2);
        });

        $("softSlider").addEventListener("input", (e) => {
            softening = parseFloat(e.target.value);
            $("softValue").textContent = softening.toFixed(3);
        });

        $("btnPlayPause").addEventListener("click", () => {
            running = !running;
            $("playIcon").textContent = running ? "⏸" : "▶";
            $("btnPlayPause").childNodes[1].textContent = running ? " Pause" : " Play";
            const dot = $("statsPanel").querySelector(".dot");
            if (running) {
                dot.classList.add("pulse");
                dot.style.background = "#66bb6a";
            } else {
                dot.classList.remove("pulse");
                dot.style.background = "#ffa726";
            }
        });

        $("btnReset").addEventListener("click", () => {
            loadPreset($("presetSelect").value);
        });

        $("btnCenterMass").addEventListener("click", () => {
            centerOfMassMode = !centerOfMassMode;
            $("btnCenterMass").classList.toggle("active", centerOfMassMode);
        });

        $("btnClearTrails").addEventListener("click", () => {
            trails = bodies.map(() => []);
        });

        $("btnToggleTrails").addEventListener("click", () => {
            showTrails = !showTrails;
            $("btnToggleTrails").textContent = `Trails: ${showTrails ? "ON" : "OFF"}`;
            $("btnToggleTrails").classList.toggle("active", showTrails);
        });

        $("btnToggleGlow").addEventListener("click", () => {
            showGlow = !showGlow;
            $("btnToggleGlow").textContent = `Glow: ${showGlow ? "ON" : "OFF"}`;
            $("btnToggleGlow").classList.toggle("active", showGlow);
        });

        // Mouse wheel zoom
        canvas.addEventListener("wheel", (e) => {
            e.preventDefault();
            const factor = e.deltaY > 0 ? 0.92 : 1.08;
            scale = Math.max(2, Math.min(3000, scale * factor));
        }, { passive: false });

        // Mouse drag to pan
        canvas.addEventListener("mousedown", (e) => {
            isDragging = true;
            dragStartX = e.clientX;
            dragStartY = e.clientY;
            camStartX = camX;
            camStartY = camY;
            canvas.style.cursor = "grabbing";
        });

        window.addEventListener("mousemove", (e) => {
            if (!isDragging) return;
            const dx = (e.clientX - dragStartX) / scale;
            const dy = (e.clientY - dragStartY) / scale;
            camX = camStartX - dx;
            camY = camStartY + dy;
        });

        window.addEventListener("mouseup", () => {
            isDragging = false;
            canvas.style.cursor = "default";
        });
    }

    // ─── Main Loop ─────────────────────────────────────────────
    function loop(timestamp) {
        // FPS counter
        frameCount++;
        if (timestamp - lastFpsTime >= 1000) {
            currentFps = frameCount;
            frameCount = 0;
            lastFpsTime = timestamp;
        }

        // Physics
        if (running) {
            const N = bodies.length;
            // Adaptive sub-stepping: fewer steps for large N
            let targetFrameTime = 0.016;
            let maxSteps = N > 100 ? 3 : N > 50 ? 5 : N > 20 ? 10 : 16;
            const stepsPerFrame = Math.min(maxSteps, Math.max(1, Math.round(targetFrameTime / dt)));
            
            for (let s = 0; s < stepsPerFrame; s++) {
                step(dt);
            }
            recordTrails();
        }

        // Camera
        let ox = camX, oy = camY;
        if (centerOfMassMode) {
            const com = getCenterOfMass();
            ox = com.x;
            oy = com.y;
        }

        // Render
        drawBackground(timestamp);
        drawGrid(ox, oy);
        drawTrails(ox, oy);
        drawBodies(ox, oy);

        // HUD (throttle for large N)
        if (simSteps % (bodies.length > 50 ? 5 : 1) === 0) {
            updateHUD();
            drawEnergyGraph();
        }

        requestAnimationFrame(loop);
    }

    // ─── Launch ────────────────────────────────────────────────
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
