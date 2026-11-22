package com.lokesh.cloudsim.simulation;

import com.lokesh.cloudsim.metrics.MetricsManager;
import com.lokesh.cloudsim.metrics.SimulationResult;
import com.lokesh.cloudsim.scheduler.FCFSScheduler;
import com.lokesh.cloudsim.scheduler.LJFScheduler;
import com.lokesh.cloudsim.scheduler.RoundRobinScheduler;
import com.lokesh.cloudsim.scheduler.SJFScheduler;
import com.lokesh.cloudsim.scheduler.Scheduler;
import com.lokesh.cloudsim.web.WebServer;

import java.util.List;

public class Main {
    public static void main(String[] args) {
        List<Scheduler> schedulers = List.of(
                new FCFSScheduler(),
                new RoundRobinScheduler(),
                new SJFScheduler(),
                new LJFScheduler()
        );

        SimulationManager simulationManager = new SimulationManager();
        MetricsManager metricsManager = new MetricsManager();

        System.out.println("====================================================");
        System.out.println("        CLOUD RESOURCE SCHEDULING SIMULATOR        ");
        System.out.println("====================================================");

        List<SimulationResult> results = schedulers.stream()
                .map(simulationManager::run)
                .toList();

        metricsManager.printComparison(results);

        System.out.println("\nSimulation completed successfully.");

        // Check command-line options
        boolean cliOnly = false;
        int port = 8080;
        for (String arg : args) {
            if ("--cli".equalsIgnoreCase(arg) || "--no-web".equalsIgnoreCase(arg)) {
                cliOnly = true;
            } else if (arg.startsWith("--port=")) {
                try {
                    port = Integer.parseInt(arg.substring(7));
                } catch (NumberFormatException ignored) {}
            }
        }

        if (!cliOnly) {
            try {
                int actualPort = WebServer.start(port);
                System.out.println("\n====================================================");
                System.out.println("🚀 Web Dashboard running at: http://localhost:" + actualPort + "/");
                System.out.println("====================================================");
                System.out.println("Open the URL in your browser to view charts & timelines.");
                System.out.println("Press Ctrl+C to stop the server.\n");

                // Keep main thread alive for the web server
                Thread.currentThread().join();
            } catch (InterruptedException e) {
                System.out.println("Server interrupted. Shutting down...");
                WebServer.stop();
            } catch (Exception e) {
                System.err.println("Could not start Web Dashboard: " + e.getMessage());
            }
        }
    }
}
