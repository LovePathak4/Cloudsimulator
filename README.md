# ☁️ Cloud Resource Scheduling Simulator

A Java-based cloud scheduling simulator built with **CloudSim Plus**. It models datacenter hosts, virtual machines and cloudlets (tasks), then compares four classic scheduling algorithms on the same deterministic workload, with an interactive dashboard to visualize the results.

![Java](https://img.shields.io/badge/Java-24-orange)
![Maven](https://img.shields.io/badge/Build-Maven-blue)
![CloudSim Plus](https://img.shields.io/badge/CloudSim%20Plus-8.5.7-green)
![Tests](https://img.shields.io/badge/Tests-JUnit%205-brightgreen)

---

## 📸 Dashboard Preview

> Add your screenshots to a `docs/images/` folder and update the file names below.

| Benchmark Comparison | Gantt Timeline |
|---|---|
| ![Benchmark](docs/images/benchmark.png.png) | ![Gantt](docs/images/gantt.png.png) |

| Performance Charts | Execution Audit Log |
|---|---|
| ![Charts](docs/images/charts.png.png) | ![Audit Log](docs/images/audit-log.png.png) |

---

## 🎯 Problem Statement

In a cloud environment, the order in which tasks are assigned to virtual machines affects how fast a batch finishes, how long tasks wait, and how well resources are used. This project simulates that behavior and compares scheduling strategies using measurable metrics, so the trade-offs between them are visible.

---

## ✨ Features

- Multi-host cloud datacenter simulation
- Configurable VM and cloudlet workloads
- Four scheduling algorithms:
  - **FCFS**: First Come First Served
  - **Round Robin**
  - **SJF**: Shortest Job First
  - **LJF**: Longest Job First
- Performance metrics:
  - Makespan
  - Average waiting time
  - Average turnaround time
  - Average execution time
  - Throughput (tasks/sec)
  - Aggregate VM utilization
- Interactive dashboard:
  - Algorithm benchmark table with best-value highlighting
  - Comparison charts (makespan, waiting, turnaround, execution, utilization, throughput)
  - Per-VM Gantt timeline for each algorithm
  - Per-cloudlet execution audit log, filterable by algorithm and VM
  - JSON export of results
- JUnit 5 tests for the schedulers

---

## 🧪 Simulation Setup

| Parameter | Value |
|---|---|
| Datacenter hosts | 2 |
| Virtual machines | 4 |
| Cloudlets (tasks) | 20 |
| Workload | Deterministic (identical for every algorithm) |
| Cloudlet length range | 5,000 – 50,000 MI |

Every algorithm runs on the same workload, so the comparison is fair and reproducible.

---

## 📊 Results

| Algorithm | Makespan (s) | Avg Wait (s) | Avg Turnaround (s) | Avg Execution (s) | Throughput (task/s) | VM Utilization |
|---|---|---|---|---|---|---|
| FCFS | 254.78 | **88.41** | **134.67** | 46.26 | 0.0785 | 90.78% |
| Round Robin | 282.95 | 94.87 | 141.15 | 46.28 | 0.0707 | 81.78% |
| SJF | 268.94 | 93.06 | 139.34 | 46.28 | 0.0744 | 86.04% |
| LJF | **233.01** | 97.27 | 143.55 | 46.28 | **0.0858** | **99.31%** |

**Key observations**

- **LJF** gives the lowest makespan, the highest throughput and the highest VM utilization, so it suits finishing a whole batch quickly.
- **FCFS** gives the lowest average waiting and turnaround time, so it suits latency-sensitive tasks.
- **Round Robin** performed worst on makespan and utilization in this workload.
- Average execution time is nearly identical across algorithms because the total work is the same. The differences come from task ordering and placement.
- No single algorithm wins on every metric. The best choice depends on the optimization goal.

> These results come from one small deterministic workload and should not be read as universal.

---

## 🏗️ Architecture

```
Main
  |
  v
SimulationManager
  |
  +--> DatacenterManager --> HostManager
  +--> BrokerManager
  +--> VmManager
  +--> CloudletManager
  +--> Scheduler
  |      +--> FCFS
  |      +--> Round Robin
  |      +--> SJF
  |      +--> LJF
  |
  +--> MetricsManager --> SimulationResult
```

| Component | Responsibility |
|---|---|
| `SimulationManager` | Orchestrates the full simulation run |
| `DatacenterManager` / `HostManager` | Create the datacenter and physical hosts |
| `BrokerManager` | Submits VMs and cloudlets to the datacenter |
| `VmManager` / `CloudletManager` | Build the VM and task workloads |
| `Scheduler` | Interface implemented by each algorithm |
| `MetricsManager` | Calculates metrics and produces `SimulationResult` |

---

## 🛠️ Tech Stack

- **Java 24**
- **Maven** (with Maven Wrapper)
- **CloudSim Plus 8.5.7**
- **JUnit 5**
- Dashboard: *(add your frontend stack here, e.g. HTML/CSS/JavaScript, Chart.js)*

---

## 🚀 Getting Started

### Prerequisites

- JDK 24 (or the version set in `pom.xml`)
- No Maven install needed, since the Maven Wrapper is included

### Clone the repository

```bash
git clone https://github.com/LovePathak4/Cloudsimulator.git
cd Cloudsimulator
```

### Option 1: Maven Wrapper

**Run tests**

```bash
# Windows
.\mvnw.cmd test

# Linux / macOS
./mvnw test
```

**Run the simulation**

```bash
# Windows
.\mvnw.cmd compile exec:java

# Linux / macOS
./mvnw compile exec:java
```

### Option 2: Executable JAR

```bash
.\mvnw.cmd clean package
java -jar target/cloud-resource-scheduling-simulator-1.0.0.jar
```

### Option 3: From an IDE

Run `main()` in `com.lokesh.cloudsim.simulation.Main` from IntelliJ IDEA or any Java IDE.

---

## 📁 Project Structure

```
Cloudsimulator/
├── src/
│   ├── main/java/...      # Simulation, schedulers, managers
│   └── test/java/...      # JUnit tests
├── docs/images/           # Dashboard screenshots
├── pom.xml
├── mvnw / mvnw.cmd
└── README.md
```

---

## 🔮 Future Improvements

- Add Min-Min, Max-Min and priority-based scheduling
- Add metaheuristic schedulers (Genetic Algorithm, PSO)
- Support randomized and larger workloads, with multiple runs and averages
- Add energy consumption and cost metrics
- Let users configure hosts, VMs and cloudlets from the dashboard

---

## 📚 What This Project Demonstrates

Java OOP and interfaces, scheduling algorithm design, cloud computing concepts, discrete-event simulation, performance analysis, modular architecture and automated testing.

---

## 👤 Author

**Love Pathak**
GitHub: [@LovePathak4](https://github.com/LovePathak4)

---

## 📄 License

This project is open source. Add a `LICENSE` file (for example MIT) to specify the terms.
