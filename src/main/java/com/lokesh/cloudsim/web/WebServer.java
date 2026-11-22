package com.lokesh.cloudsim.web;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.Executors;

public class WebServer {

    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();
    private static final SimulationService simulationService = new SimulationService();
    private static HttpServer serverInstance;

    public static synchronized int start(int preferredPort) throws IOException {
        if (serverInstance != null) {
            return serverInstance.getAddress().getPort();
        }

        int port = preferredPort;
        HttpServer server = null;
        for (int offset = 0; offset < 20; offset++) {
            try {
                server = HttpServer.create(new InetSocketAddress(port), 0);
                break;
            } catch (IOException e) {
                port++;
            }
        }

        if (server == null) {
            throw new IOException("Could not bind HttpServer to any port between " + preferredPort + " and " + port);
        }

        // Static files handler
        server.createContext("/", new StaticHandler());

        // API endpoints
        server.createContext("/api/results", new ResultsHandler());
        server.createContext("/api/simulate", new SimulateHandler());
        server.createContext("/api/config", new ConfigHandler());

        server.setExecutor(Executors.newCachedThreadPool());
        server.start();

        serverInstance = server;
        return server.getAddress().getPort();
    }

    public static synchronized void stop() {
        if (serverInstance != null) {
            serverInstance.stop(1);
            serverInstance = null;
        }
    }

    private static void sendCorsHeaders(HttpExchange exchange) {
        exchange.getResponseHeaders().set("Access-Control-Allow-Origin", "*");
        exchange.getResponseHeaders().set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        exchange.getResponseHeaders().set("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }

    private static void sendJsonResponse(HttpExchange exchange, int statusCode, Object data) throws IOException {
        sendCorsHeaders(exchange);
        byte[] bytes = GSON.toJson(data).getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(statusCode, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static class ResultsHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            sendCorsHeaders(exchange);
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(405, -1);
                return;
            }

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("success", true);
            response.put("timestamp", simulationService.getLastRunTimestamp());
            response.put("results", simulationService.getOrRunSimulation());
            sendJsonResponse(exchange, 200, response);
        }
    }

    private static class SimulateHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            sendCorsHeaders(exchange);
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(405, -1);
                return;
            }

            try {
                Map<String, Object> response = new LinkedHashMap<>();
                response.put("success", true);
                response.put("results", simulationService.runSimulation());
                response.put("timestamp", simulationService.getLastRunTimestamp());
                sendJsonResponse(exchange, 200, response);
            } catch (Exception e) {
                Map<String, Object> error = new LinkedHashMap<>();
                error.put("success", false);
                error.put("error", e.getMessage());
                sendJsonResponse(exchange, 500, error);
            }
        }
    }

    private static class ConfigHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            sendCorsHeaders(exchange);
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(405, -1);
                return;
            }

            Map<String, Object> response = new LinkedHashMap<>();
            response.put("success", true);
            response.put("config", simulationService.getConfig());
            sendJsonResponse(exchange, 200, response);
        }
    }

    private static class StaticHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            sendCorsHeaders(exchange);
            if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(204, -1);
                return;
            }

            String path = exchange.getRequestURI().getPath();
            if (path.equals("/") || path.isBlank()) {
                path = "/index.html";
            }

            // Prevent path traversal
            if (path.contains("..")) {
                exchange.sendResponseHeaders(403, -1);
                return;
            }

            String resourcePath = "/static" + path;
            try (InputStream is = WebServer.class.getResourceAsStream(resourcePath)) {
                if (is == null) {
                    byte[] notFound = "404 Not Found".getBytes(StandardCharsets.UTF_8);
                    exchange.sendResponseHeaders(404, notFound.length);
                    try (OutputStream os = exchange.getResponseBody()) {
                        os.write(notFound);
                    }
                    return;
                }

                String contentType = "text/plain";
                if (path.endsWith(".html")) {
                    contentType = "text/html; charset=UTF-8";
                } else if (path.endsWith(".css")) {
                    contentType = "text/css; charset=UTF-8";
                } else if (path.endsWith(".js")) {
                    contentType = "application/javascript; charset=UTF-8";
                } else if (path.endsWith(".json")) {
                    contentType = "application/json; charset=UTF-8";
                } else if (path.endsWith(".svg")) {
                    contentType = "image/svg+xml";
                } else if (path.endsWith(".png")) {
                    contentType = "image/png";
                } else if (path.endsWith(".ico")) {
                    contentType = "image/x-icon";
                }

                ByteArrayOutputStream buffer = new ByteArrayOutputStream();
                byte[] temp = new byte[4096];
                int read;
                while ((read = is.read(temp)) != -1) {
                    buffer.write(temp, 0, read);
                }
                byte[] data = buffer.toByteArray();

                exchange.getResponseHeaders().set("Content-Type", contentType);
                exchange.sendResponseHeaders(200, data.length);
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(data);
                }
            }
        }
    }
}
