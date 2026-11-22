package com.lokesh.cloudsim.metrics;

public record CloudletExecutionRecord(
        long id,
        long vmId,
        long length,
        double startTime,
        double finishTime,
        double executionTime,
        double waitingTime,
        double turnaroundTime
) {
}
