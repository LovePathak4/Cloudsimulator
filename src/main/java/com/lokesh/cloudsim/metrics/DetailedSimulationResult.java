package com.lokesh.cloudsim.metrics;

import java.util.List;

public record DetailedSimulationResult(
        SimulationResult summary,
        List<CloudletExecutionRecord> cloudletDetails
) {
}
