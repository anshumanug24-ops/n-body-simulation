# 🌌 N-Body Gravitational Simulation

A computational simulation modeling gravitational interactions of multiple celestial bodies using Newtonian mechanics and numerical integration methods.

![Python](https://img.shields.io/badge/Python-3.8+-blue?logo=python&logoColor=white)
![NumPy](https://img.shields.io/badge/NumPy-Scientific_Computing-013243?logo=numpy)
![Matplotlib](https://img.shields.io/badge/Matplotlib-Visualization-11557c)

## 📖 Overview

**[🌍 Try the Live Web Simulation Here!](https://anshumanug24-ops.github.io/n-body-simulation/)**

This project implements an N-body gravitational simulation that models the motion of celestial bodies under mutual gravitational attraction. The simulation supports multiple numerical integration schemes and provides real-time visualization of orbital trajectories.

## ✨ Features

- **Multiple Integration Methods**: Euler, Velocity Verlet, and Runge-Kutta 4th order (RK4)
- **Modular Physics Engine**: Clean architecture with configurable initial conditions
- **Real-time Visualization**: Animated orbital trajectories using Matplotlib
- **Energy Conservation Analysis**: Track total system energy to validate numerical accuracy
- **Preset Scenarios**: Solar system, binary star, figure-eight three-body problem

## 🛠️ Tech Stack

- **Language**: Python 3.8+
- **Scientific Computing**: NumPy, SciPy
- **Visualization**: Matplotlib
- **Data Analysis**: Pandas (optional, for energy logs)

## 🚀 Getting Started

### Prerequisites
```bash
pip install numpy matplotlib scipy
```

### Run the Simulation
```bash
# Run with default solar system configuration
python simulation.py

# Run with custom scenario
python simulation.py --scenario binary_star --integrator rk4 --dt 0.001 --steps 10000
```

## 📁 Project Structure

```
n-body-simulation/
├── README.md
├── requirements.txt
├── simulation.py          # Main simulation entry point
├── physics/
│   ├── __init__.py
│   ├── body.py            # Celestial body class
│   ├── gravity.py         # Gravitational force calculations
│   └── integrators.py     # Euler, Verlet, RK4 integrators
├── visualization/
│   ├── __init__.py
│   └── plotter.py         # Real-time trajectory plotting
└── scenarios/
    ├── __init__.py
    └── presets.py          # Predefined system configurations
```

## 🔬 Numerical Methods

| Method | Order | Energy Conservation | Speed |
|--------|-------|-------------------|-------|
| Euler | 1st | Poor | Fast |
| Velocity Verlet | 2nd | Excellent (symplectic) | Medium |
| RK4 | 4th | Good | Slow |

### Gravitational Force
The simulation computes pairwise gravitational forces using Newton's law:

$$F = G \frac{m_1 m_2}{r^2}$$

### Integration
Positions and velocities are updated at each timestep using the selected numerical integrator. The Velocity Verlet method is recommended for long-term orbital simulations due to its symplectic (energy-preserving) nature.

## 📊 Results

- Successfully simulates stable orbits for 2-body through 10-body systems
- Velocity Verlet maintains < 0.01% energy drift over 10,000 timesteps
- RK4 provides highest accuracy for short-duration, high-precision simulations

## 📄 License

This project is open source under the [MIT License](LICENSE).

## 👤 Author

**Anshuman Upadhyay**  
B.Tech Electrical Engineering, NIT Silchar  
📧 anshuman_ug_24@ee.nits.ac.in  
🔗 [LinkedIn](https://www.linkedin.com/in/anshuman-upadhyay-a336193a1/) | [GitHub](https://github.com/anshumanug24-ops)
