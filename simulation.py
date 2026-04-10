"""
N-Body Gravitational Simulation
================================
A computational simulation modeling gravitational interactions of multiple
celestial bodies using Newtonian mechanics and numerical integration methods.

Author: Anshuman Upadhyay
"""

import numpy as np
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation
import argparse


# ======================== PHYSICS ENGINE ========================

class Body:
    """Represents a celestial body with mass, position, and velocity."""
    
    def __init__(self, name, mass, position, velocity, color='white'):
        self.name = name
        self.mass = mass
        self.position = np.array(position, dtype=np.float64)
        self.velocity = np.array(velocity, dtype=np.float64)
        self.acceleration = np.zeros(2, dtype=np.float64)
        self.color = color
        self.trajectory = [self.position.copy()]

    def update_trajectory(self):
        self.trajectory.append(self.position.copy())


# Gravitational constant (scaled for simulation)
G = 6.674e-11


def compute_gravitational_forces(bodies):
    """Compute pairwise gravitational forces on all bodies."""
    n = len(bodies)
    forces = np.zeros((n, 2), dtype=np.float64)
    
    for i in range(n):
        for j in range(i + 1, n):
            r_vec = bodies[j].position - bodies[i].position
            r_mag = np.linalg.norm(r_vec)
            
            # Softening parameter to avoid singularity
            epsilon = 1e-5
            r_mag = max(r_mag, epsilon)
            
            # Newton's law of gravitation
            force_mag = G * bodies[i].mass * bodies[j].mass / (r_mag ** 2)
            force_vec = force_mag * r_vec / r_mag
            
            forces[i] += force_vec
            forces[j] -= force_vec
    
    return forces


# ======================== INTEGRATORS ========================

def euler_step(bodies, dt):
    """Euler method integration (1st order)."""
    forces = compute_gravitational_forces(bodies)
    
    for i, body in enumerate(bodies):
        body.acceleration = forces[i] / body.mass
        body.position += body.velocity * dt
        body.velocity += body.acceleration * dt
        body.update_trajectory()


def verlet_step(bodies, dt):
    """Velocity Verlet integration (2nd order, symplectic)."""
    # Half-step velocity update
    forces_old = compute_gravitational_forces(bodies)
    
    for i, body in enumerate(bodies):
        body.acceleration = forces_old[i] / body.mass
        body.position += body.velocity * dt + 0.5 * body.acceleration * dt ** 2
    
    # Compute new forces at updated positions
    forces_new = compute_gravitational_forces(bodies)
    
    for i, body in enumerate(bodies):
        acc_new = forces_new[i] / body.mass
        body.velocity += 0.5 * (body.acceleration + acc_new) * dt
        body.acceleration = acc_new
        body.update_trajectory()


def rk4_step(bodies, dt):
    """Runge-Kutta 4th order integration."""
    n = len(bodies)
    
    # Save initial state
    pos0 = np.array([b.position.copy() for b in bodies])
    vel0 = np.array([b.velocity.copy() for b in bodies])
    
    def get_accelerations(positions):
        """Compute accelerations for given positions."""
        acc = np.zeros((n, 2), dtype=np.float64)
        for i in range(n):
            for j in range(i + 1, n):
                r_vec = positions[j] - positions[i]
                r_mag = max(np.linalg.norm(r_vec), 1e-5)
                force_mag = G * bodies[i].mass * bodies[j].mass / (r_mag ** 2)
                force_vec = force_mag * r_vec / r_mag
                acc[i] += force_vec / bodies[i].mass
                acc[j] -= force_vec / bodies[j].mass
        return acc
    
    # k1
    a1 = get_accelerations(pos0)
    k1v = a1 * dt
    k1x = vel0 * dt
    
    # k2
    a2 = get_accelerations(pos0 + 0.5 * k1x)
    k2v = a2 * dt
    k2x = (vel0 + 0.5 * k1v) * dt
    
    # k3
    a3 = get_accelerations(pos0 + 0.5 * k2x)
    k3v = a3 * dt
    k3x = (vel0 + 0.5 * k2v) * dt
    
    # k4
    a4 = get_accelerations(pos0 + k3x)
    k4v = a4 * dt
    k4x = (vel0 + k3v) * dt
    
    # Update
    for i, body in enumerate(bodies):
        body.position = pos0[i] + (k1x[i] + 2*k2x[i] + 2*k3x[i] + k4x[i]) / 6
        body.velocity = vel0[i] + (k1v[i] + 2*k2v[i] + 2*k3v[i] + k4v[i]) / 6
        body.update_trajectory()


# ======================== ENERGY ANALYSIS ========================

def compute_total_energy(bodies):
    """Compute total kinetic + potential energy of the system."""
    kinetic = sum(0.5 * b.mass * np.dot(b.velocity, b.velocity) for b in bodies)
    
    potential = 0.0
    for i in range(len(bodies)):
        for j in range(i + 1, len(bodies)):
            r = np.linalg.norm(bodies[j].position - bodies[i].position)
            r = max(r, 1e-5)
            potential -= G * bodies[i].mass * bodies[j].mass / r
    
    return kinetic + potential


# ======================== SCENARIOS ========================

def create_binary_star():
    """Two stars in mutual orbit."""
    return [
        Body("Star A", 1e30, [-1e11, 0], [0, 2e4], color='#FFD700'),
        Body("Star B", 1e30, [1e11, 0], [0, -2e4], color='#FF6347'),
    ]


def create_three_body():
    """Three-body figure-eight solution."""
    v = 0.347111
    return [
        Body("Body 1", 1.0, [-0.97, 0], [v, v], color='#00BFFF'),
        Body("Body 2", 1.0, [0.97, 0], [v, v], color='#FF69B4'),
        Body("Body 3", 1.0, [0, 0], [-2*v, -2*v], color='#7FFF00'),
    ]


def create_solar_system_inner():
    """Simplified inner solar system (Sun + 3 planets)."""
    return [
        Body("Sun", 1.989e30, [0, 0], [0, 0], color='#FFD700'),
        Body("Mercury", 3.285e23, [5.79e10, 0], [0, 4.74e4], color='#B0B0B0'),
        Body("Venus", 4.867e24, [1.082e11, 0], [0, 3.5e4], color='#FFA500'),
        Body("Earth", 5.972e24, [1.496e11, 0], [0, 2.978e4], color='#4169E1'),
    ]


SCENARIOS = {
    'binary_star': create_binary_star,
    'three_body': create_three_body,
    'solar_system': create_solar_system_inner,
}


# ======================== VISUALIZATION ========================

def run_simulation(scenario='solar_system', integrator='verlet', dt=1000, steps=5000):
    """Run and visualize the N-body simulation."""
    
    # Setup
    bodies = SCENARIOS[scenario]()
    integrate = {'euler': euler_step, 'verlet': verlet_step, 'rk4': rk4_step}[integrator]
    
    print(f"🌌 N-Body Simulation")
    print(f"   Scenario:   {scenario}")
    print(f"   Integrator: {integrator}")
    print(f"   Timestep:   {dt}")
    print(f"   Steps:      {steps}")
    print(f"   Bodies:     {len(bodies)}")
    print()
    
    # Track energy
    energies = []
    
    # Run simulation
    print("Running simulation...")
    for step in range(steps):
        integrate(bodies, dt)
        if step % 100 == 0:
            e = compute_total_energy(bodies)
            energies.append(e)
            if step % 1000 == 0:
                print(f"  Step {step:>6d}/{steps}  |  Energy: {e:.6e}")
    
    print("\n✅ Simulation complete!")
    
    # Energy conservation analysis
    if energies:
        e0 = energies[0]
        drift = abs((energies[-1] - e0) / e0) * 100 if e0 != 0 else 0
        print(f"   Energy drift: {drift:.4f}%")
    
    # Plot trajectories
    fig, axes = plt.subplots(1, 2, figsize=(16, 7))
    fig.patch.set_facecolor('#0a0a2e')
    
    # Trajectory plot
    ax1 = axes[0]
    ax1.set_facecolor('#0a0a2e')
    ax1.set_title('Orbital Trajectories', color='white', fontsize=14, fontweight='bold')
    
    for body in bodies:
        traj = np.array(body.trajectory)
        ax1.plot(traj[:, 0], traj[:, 1], color=body.color, alpha=0.6, linewidth=0.5)
        ax1.scatter(traj[-1, 0], traj[-1, 1], color=body.color, s=50, zorder=5,
                   edgecolors='white', linewidth=0.5, label=body.name)
    
    ax1.set_xlabel('x (m)', color='white')
    ax1.set_ylabel('y (m)', color='white')
    ax1.tick_params(colors='white')
    ax1.legend(facecolor='#1a1a4e', edgecolor='white', labelcolor='white', fontsize=9)
    ax1.set_aspect('equal')
    ax1.grid(True, alpha=0.15, color='white')
    
    # Energy plot
    ax2 = axes[1]
    ax2.set_facecolor('#0a0a2e')
    ax2.set_title('Energy Conservation', color='white', fontsize=14, fontweight='bold')
    ax2.plot(energies, color='#00ff88', linewidth=1.5)
    ax2.set_xlabel('Sample (×100 steps)', color='white')
    ax2.set_ylabel('Total Energy (J)', color='white')
    ax2.tick_params(colors='white')
    ax2.grid(True, alpha=0.15, color='white')
    
    plt.tight_layout()
    plt.savefig('simulation_output.png', dpi=150, facecolor='#0a0a2e', bbox_inches='tight')
    plt.show()
    print("📊 Plot saved to simulation_output.png")


# ======================== MAIN ========================

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='N-Body Gravitational Simulation')
    parser.add_argument('--scenario', choices=list(SCENARIOS.keys()), default='solar_system',
                       help='Simulation scenario (default: solar_system)')
    parser.add_argument('--integrator', choices=['euler', 'verlet', 'rk4'], default='verlet',
                       help='Integration method (default: verlet)')
    parser.add_argument('--dt', type=float, default=1000,
                       help='Timestep in seconds (default: 1000)')
    parser.add_argument('--steps', type=int, default=5000,
                       help='Number of simulation steps (default: 5000)')
    
    args = parser.parse_args()
    run_simulation(args.scenario, args.integrator, args.dt, args.steps)
