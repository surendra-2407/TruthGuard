require("dotenv").config({ path: require('path').join(__dirname, '.env') });

const cluster = require("cluster");
const os = require("os");
const cors = require("cors");
const express = require("express");
const mongoose = require("mongoose");

const connectDb = require("./utils/connectDb");
const { notFoundHandler, errorHandler } = require("./middleware/errorMiddleware");
const authRoutes = require("./routes/authRoutes");
const analysisRoutes = require("./routes/analysisRoutes");
const adminRoutes = require("./routes/adminRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const { isSupabaseEnabled, probeSupabaseSchema } = require("./services/supabaseService");
const { apiLimiter } = require("./middleware/rateLimiter");

// ─── Cluster / Load Balancer ──────────────────────────────────────────────────
// In production, spawn one worker per CPU core so multiple users are served
// in parallel without blocking each other.
// In development, run single-process for easier debugging.

const NUM_CPUS = os.cpus().length;
const IS_PRODUCTION = process.env.NODE_ENV === "production";

if (IS_PRODUCTION && cluster.isPrimary) {
  console.log(`\n🚀 TruthGuard Master process (PID ${process.pid}) starting ${NUM_CPUS} workers...\n`);

  for (let i = 0; i < NUM_CPUS; i++) {
    cluster.fork();
  }

  cluster.on("exit", (worker, code, signal) => {
    console.warn(`⚠️  Worker ${worker.process.pid} died (code: ${code}, signal: ${signal}). Restarting...`);
    // Auto-restart dead workers to maintain availability
    cluster.fork();
  });

  cluster.on("online", (worker) => {
    console.log(`  ✅ Worker ${worker.process.pid} is online`);
  });

} else {
  // ─── App setup (runs in every worker process) ─────────────────────────────

  const app = express();
  const PORT = process.env.PORT || 5000;

  connectDb();

  // Apply global rate limiter to all /api routes
  app.use("/api", apiLimiter);

  app.use(
    cors({
      origin: process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",") : "*",
      credentials: true
    })
  );
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ extended: true, limit: "50mb" }));

  app.get("/api/health", async (_req, res) => {
    const supabaseStatus = await probeSupabaseSchema();
    res.json({
      status: "ok",
      service: "TruthGuard API",
      timestamp: new Date().toISOString(),
      worker: process.pid,
      cpuCores: NUM_CPUS,
      clusterMode: IS_PRODUCTION,
      connections: {
        mongoConnected: mongoose.connection.readyState === 1,
        supabaseEnabled: isSupabaseEnabled(),
        supabaseReady: supabaseStatus.ready,
        supabaseMessage: supabaseStatus.message
      }
    });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api", analysisRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/payments", paymentRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  const server = app.listen(PORT, () => {
    const workerInfo = IS_PRODUCTION ? ` [Worker PID: ${process.pid}]` : " [Dev Mode]";
    console.log(`TruthGuard API listening on port ${PORT}${workerInfo}`);
  });

  server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
      console.error(`\n⚠️  Port ${PORT} is already in use.`);
      console.error(`   Run: taskkill /F /IM node.exe   (Windows)`);
      console.error(`   Then restart the server.\n`);
      process.exit(1);
    } else {
      throw err;
    }
  });

  // Increase keep-alive timeout for long-running analysis requests
  server.keepAliveTimeout = 120000;
  server.headersTimeout = 125000;
}

