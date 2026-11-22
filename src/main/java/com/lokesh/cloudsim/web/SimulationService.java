package com.lokesh.cloudsim.web;

import com.lokesh.cloudsim.config.SimulationConfig;
import com.lokesh.cloudsim.metrics.DetailedSimulationResult;
import com.lokesh.cloudsim.scheduler.FCFSScheduler;
import com.lokesh.cloudsim.scheduler.LJFScheduler;
import com.lokesh.cloudsim.scheduler.RoundRobinScheduler;
import com.lokesh.cloudsim.scheduler.SJFScheduler;
import com.lokesh.cloudsim.scheduler.Scheduler;
import com.lokesh.cloudsim.simulation.SimulationManager;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class SimulationService {

    private final SimulationManager simulationManager = new SimulationManager();
    private List<DetailedSimulationResult> latestResults = new ArrayList<>();
    private long lastRunTimestamp = 0;

    public synchronized List<DetailedSimulationResult> getOrRunSimulation() {
        if (latestResults.isEmpty()) {
            return runSimulation();
        }
        return latestResults;
    }

    public synchronized List<DetailedSimulationResult> runSimulation() {
        List<Scheduler> schedulers = List.of(
                new FCFSScheduler(),
                new RoundRobinScheduler(),
                new SJFScheduler(),
                new LJFScheduler()
        );

        List<DetailedSimulationResult> results = new ArrayList<>();
        for (Scheduler scheduler : schedulers) {
            results.add(simulationManager.runDetailed(scheduler));
        }

        this.latestResults = results;
        this.lastRunTimestamp = System.currentTimeMillis();
        return results;
    }

    public long getLastRunTimestamp() {
        return lastRunTimestamp;
    }

    public Map<String, Object> getConfig() {
        Map<String, Object> config = new LinkedHashMap<>();
        config.put("hostCount", SimulationConfig.HOST_COUNT);
        config.put("hostPes", SimulationConfig.HOST_PES);
        config.put("hostMips", SimulationConfig.HOST_MIPS);
        config.put("hostRam", SimulationConfig.HOST_RAM);
        config.put("hostBw", SimulationConfig.HOST_BW);
        config.put("hostStorage", SimulationConfig.HOST_STORAGE);

        config.put("vmCount", SimulationConfig.VM_COUNT);
        config.put("vmPes", SimulationConfig.VM_PES);
        config.put("vmMips", SimulationConfig.VM_MIPS);
        config.put("vmRam", SimulationConfig.VM_RAM);
        config.put("vmBw", SimulationConfig.VM_BW);
        config.put("vmSize", SimulationConfig.VM_SIZE);

        config.put("cloudletPes", SimulationConfig.CLOUDLET_PES);
        config.put("cloudletCount", SimulationConfig.CLOUDLET_LENGTHS.length);
        config.put("cloudletLengths", SimulationConfig.CLOUDLET_LENGTHS);
        return config;
    }
}
